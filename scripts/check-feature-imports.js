import { readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import {
  isAsExpression,
  isBigIntLiteral,
  isBinaryExpression,
  isCallExpression,
  isConditionalExpression,
  isExportDeclaration,
  isExternalModuleReference,
  isImportDeclaration,
  isImportEqualsDeclaration,
  isImportTypeNode,
  isLiteralTypeNode,
  isNonNullExpression,
  isNumericLiteral,
  isParenthesizedExpression,
  isSatisfiesExpression,
  isStringLiteralLikeNode,
  isTemplateExpression,
  isTypeAssertion,
  SyntaxKind,
} from "typescript/unstable/ast";
import { API } from "typescript/unstable/sync";

// 拡張子のない指定子は、ディレクトリより先にこの順でファイルを探す。
// 値の import は Vite の resolve.extensions の既定値、型だけの import は TypeScript（moduleResolution: bundler）に合わせる
const valueExtensions = ["", ".mjs", ".js", ".mts", ".ts", ".jsx", ".tsx", ".json"];
const typeExtensions = [".ts", ".tsx", ".d.ts"];

// テンプレートリテラルの ${} の代わりに置く文字。機能ディレクトリ名とは一致しない
const placeholder = "\0";

function isFile(path) {
  return statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
}

function skipParenthesesAndAssertions(node) {
  while (
    isParenthesizedExpression(node) ||
    isAsExpression(node) ||
    isSatisfiesExpression(node) ||
    isTypeAssertion(node) ||
    isNonNullExpression(node)
  ) {
    node = node.expression;
  }
  return node;
}

// 動的 import の引数を、とりうる値の一覧に評価する。値は、決まらないことを表す unknown か、
// { path, text, isString, falsy, nullish } である。path は判定に使う文字列、text はエラーに出す文字列、
// falsy は true か false か undefined（どちらにもなりうる）。
// 評価するのは、文字列・数値・BigInt のリテラル、true、false、null、括弧と型アサーション、+、テンプレートリテラル、
// 条件式、&&、||、?? だけで、ほかの式は unknown にする
const unknown = Symbol("unknown");
const maxValues = 64;

// 文字列は空のときだけ falsy になる。決まらない ${} だけでできた文字列は、空にも空でない文字列にもなりうる
function stringValue(path, text = path) {
  const falsy = path === "" ? true : /^\0+$/.test(path) ? undefined : false;
  return { path, text, isString: true, falsy, nullish: false };
}

// 文字列以外のリテラル。path は JavaScript で文字列にしたときの値
function otherValue(path, falsy, nullish = false) {
  return { path, text: path, isString: false, falsy, nullish };
}

// 同じ値をまとめる。まとめた後に上限を超えたら、値を決められないものとして unknown にする
function distinct(values) {
  const byKey = new Map();
  for (const value of values) {
    const key = value === unknown ? value : `${value.isString}:${value.path}`;
    if (!byKey.has(key)) byKey.set(key, value);
  }
  return byKey.size > maxValues ? [unknown] : [...byKey.values()];
}

// + と同じく、2つの一覧の値をすべての組み合わせで文字列としてつなぐ。
// どちらかが unknown の組み合わせと、どちらも文字列でない組み合わせ（数値の足し算など）は unknown になる
function concatenate(lefts, rights) {
  return distinct(
    lefts.flatMap((left) =>
      rights.map((right) =>
        left === unknown || right === unknown || (!left.isString && !right.isString)
          ? unknown
          : stringValue(left.path + right.path, left.text + right.text),
      ),
    ),
  );
}

function mayBeTruthy(value) {
  return value === unknown || value.falsy !== true;
}

function mayBeFalsy(value) {
  return value === unknown || value.falsy !== false;
}

function mayBeNullish(value) {
  return value === unknown || value.nullish;
}

function literalValue(node) {
  if (isStringLiteralLikeNode(node)) return stringValue(node.text);
  if (isNumericLiteral(node)) {
    const number = Number(node.text.replaceAll("_", ""));
    return otherValue(String(number), number === 0 || Number.isNaN(number));
  }
  if (isBigIntLiteral(node)) {
    const bigint = BigInt(node.text.slice(0, -1).replaceAll("_", ""));
    return otherValue(String(bigint), bigint === 0n);
  }
  switch (node.kind) {
    case SyntaxKind.TrueKeyword:
      return otherValue("true", false);
    case SyntaxKind.FalseKeyword:
      return otherValue("false", true);
    case SyntaxKind.NullKeyword:
      return otherValue("null", true, true);
  }
  return undefined;
}

function evaluate(node, source) {
  node = skipParenthesesAndAssertions(node);
  const literal = literalValue(node);
  if (literal) return [literal];
  if (isTemplateExpression(node)) {
    // 決まらない ${} は、Vite が展開する1階層の名前の一部として placeholder にする
    let values = [stringValue(node.head.text)];
    for (const span of node.templateSpans) {
      const wildcard = stringValue(placeholder, `\${${span.expression.getText(source)}}`);
      const parts = evaluate(span.expression, source).map((part) =>
        part === unknown ? wildcard : part,
      );
      values = concatenate(concatenate(values, parts), [stringValue(span.literal.text)]);
    }
    return values;
  }
  if (isConditionalExpression(node)) {
    // 条件の真偽は追わず、両方の分岐をとる
    return distinct([...evaluate(node.whenTrue, source), ...evaluate(node.whenFalse, source)]);
  }
  if (isBinaryExpression(node)) {
    const operator = node.operatorToken.kind;
    if (operator === SyntaxKind.PlusToken) {
      // Vite は + の連結を展開しないので、決まらない値は ${} と違って unknown のままにする
      return concatenate(evaluate(node.left, source), evaluate(node.right, source));
    }
    const lefts = evaluate(node.left, source);
    if (operator === SyntaxKind.AmpersandAmpersandToken) {
      // a && b の結果は、a の falsy な値か b
      const rights = lefts.some(mayBeTruthy) ? evaluate(node.right, source) : [];
      return distinct([...lefts.filter(mayBeFalsy), ...rights]);
    }
    if (operator === SyntaxKind.BarBarToken) {
      // a || b の結果は、a の truthy な値か b
      const rights = lefts.some(mayBeFalsy) ? evaluate(node.right, source) : [];
      return distinct([...lefts.filter(mayBeTruthy), ...rights]);
    }
    if (operator === SyntaxKind.QuestionQuestionToken) {
      // a ?? b の結果は、a の null と undefined でない値か b
      const rights = lefts.some(mayBeNullish) ? evaluate(node.right, source) : [];
      return distinct([...lefts.filter((value) => value === unknown || !value.nullish), ...rights]);
    }
  }
  return [unknown];
}

// source.imports が拾わない動的 import の指定子を集める
function collectDynamicImports(source) {
  const specifiers = [];
  function visit(node) {
    if (isCallExpression(node) && node.expression.kind === SyntaxKind.ImportKeyword) {
      const [argument] = node.arguments;
      // 引数そのものが文字列のときは source.imports に入っている
      if (argument && !isStringLiteralLikeNode(argument)) {
        for (const value of evaluate(argument, source)) {
          if (value === unknown || !value.isString) continue;
          specifiers.push({ node: argument, text: value.text, path: value.path, typeOnly: false });
        }
      }
    }
    node.forEachChild(visit);
  }
  visit(source);
  return specifiers;
}

// 実行時には読み込まれず、TypeScript だけが解決する import か
function isTypeOnlyImport(specifier, source) {
  if (source.isDeclarationFile) return true;
  let parent = specifier.parent;
  if (isLiteralTypeNode(parent)) parent = parent.parent;
  if (isImportTypeNode(parent)) return true;
  if (isExternalModuleReference(parent)) parent = parent.parent;
  if (isImportDeclaration(parent)) {
    return parent.importClause?.phaseModifier === SyntaxKind.TypeKeyword;
  }
  if (isExportDeclaration(parent) || isImportEqualsDeclaration(parent)) return parent.isTypeOnly;
  return false;
}

export function findFeatureImports(rootDir) {
  const featuresDir = join(rootDir, "src/features");
  const featureNames = new Set();
  const files = [];

  function collectFiles(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.name === "node_modules") continue;
      const file = join(directory, entry.name);
      if (entry.isDirectory()) {
        if (directory === featuresDir) featureNames.add(entry.name);
        collectFiles(file);
      } else if (directory !== featuresDir && /\.(?:[cm]?[jt]s|[jt]sx)$/.test(entry.name)) {
        files.push(file);
      }
    }
  }

  function featureOf(file) {
    const [name] = relative(featuresDir, file).split(sep);
    return featureNames.has(name) ? name : undefined;
  }

  function featureOfSpecifier(fromFile, specifier, typeOnly) {
    const [path] = specifier.split(/[?#]/, 1);
    // `/` で始まるパスは、Vite がルート（リポジトリの最上位）から解決する
    const target = path.startsWith("/")
      ? resolve(rootDir, `.${path}`)
      : resolve(dirname(fromFile), path);
    const feature = featureOf(target);
    if (!feature) return undefined;
    // `../beta` のように機能ディレクトリ名だけを指すとき、同名のファイルがあればそちらが先に解決される
    const pointsToDirectoryOnly = /(?:^|\/)\.{0,2}$/.test(path);
    const isFeatureDirectory = target === join(featuresDir, feature);
    const extensions = typeOnly ? typeExtensions : valueExtensions;
    if (
      isFeatureDirectory &&
      !pointsToDirectoryOnly &&
      extensions.some((ext) => isFile(target + ext))
    ) {
      return undefined;
    }
    return feature;
  }

  collectFiles(featuresDir);
  const violations = [];
  const api = new API();
  try {
    const snapshot = api.updateSnapshot({ openFiles: files });
    for (const file of files) {
      const from = featureOf(file);
      const project = snapshot.getDefaultProjectForFile(file);
      const source = project.program.getSourceFile(file);
      const specifiers = [
        ...source.imports.map((node) => ({
          node,
          text: node.text,
          path: node.text,
          typeOnly: isTypeOnlyImport(node, source),
        })),
        ...collectDynamicImports(source),
      ];
      for (const { node, text, path, typeOnly } of specifiers) {
        if (!/^(?:\.{1,2}(?:\/|$)|\/(?!\/))/.test(path)) continue;
        const to = featureOfSpecifier(file, path, typeOnly);
        if (!to || to === from) continue;

        const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source));
        violations.push({ file, line: line + 1, column: character + 1, from, to, specifier: text });
      }
    }
  } finally {
    api.close();
  }
  return violations;
}

if (import.meta.main) {
  const rootDir = resolve(import.meta.dirname, "..");
  for (const { file, line, column, from, to, specifier } of findFeatureImports(rootDir)) {
    console.error(
      `${relative(process.cwd(), file)}:${line}:${column} 機能 ${from} から別の機能 ${to} を import できません（${specifier}、ADR 013）`,
    );
    process.exitCode = 1;
  }
}
