import { join, relative } from "node:path";
import { expect, test } from "vitest";
import { findFeatureImports } from "./check-feature-imports.js";

const rootDir = join(import.meta.dirname, "fixtures/check-feature-imports");
const featuresDir = join(rootDir, "src/features");
const violations = findFeatureImports(rootDir);

function violationsIn(file) {
  return violations
    .filter((violation) => relative(featuresDir, violation.file) === file)
    .map(({ from, to, specifier }) => ({ from, to, specifier }));
}

test("機能の直下のファイルから別の機能を import したときエラーになる", () => {
  expect(violationsIn("alpha/check.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value" },
  ]);
});

test("深い階層のファイルから別の機能を import したときエラーになる", () => {
  expect(violationsIn("alpha/nested/deep/check.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../../../beta/value" },
  ]);
});

test("深い階層のファイルから同じ機能を import したときエラーにならない", () => {
  expect(violationsIn("alpha/nested/deep/same-feature.ts")).toEqual([]);
});

test("動的 import の引数を括弧で囲んだときもエラーになる", () => {
  expect(violationsIn("alpha/nested/deep/parenthesized.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../../../beta/value" },
  ]);
});

test("動的 import の引数に as const を付けたときもエラーになる", () => {
  expect(violationsIn("alpha/nested/deep/as-const.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../../../beta/value" },
  ]);
});

test("動的 import の引数に satisfies を付けたときもエラーになる", () => {
  expect(violationsIn("alpha/nested/deep/satisfies.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../../../beta/value" },
  ]);
});

test("テンプレートリテラルの動的 import で固定部分のディレクトリが別の機能のときエラーになる", () => {
  expect(violationsIn("alpha/nested/deep/template.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../../../beta/${name}.ts" },
  ]);
});

test("テンプレートリテラルの動的 import で固定部分のディレクトリが同じ機能のときエラーにならない", () => {
  expect(violationsIn("alpha/nested/deep/template-same-feature.ts")).toEqual([]);
});

test("機能ディレクトリ名だけを指し、同名のファイルがないときエラーになる", () => {
  expect(violationsIn("alpha/feature-directory.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta" },
  ]);
});

test("機能ディレクトリ名だけを指し、同名のファイルが先に解決されるときエラーにならない", () => {
  expect(violationsIn("alpha/file-beside-feature.ts")).toEqual([]);
});

test("機能ディレクトリ名の後ろに / を付けたとき、同名のファイルがあってもエラーになる", () => {
  expect(violationsIn("alpha/feature-directory-with-slash.ts")).toEqual([
    { from: "alpha", to: "gamma", specifier: "../gamma/" },
  ]);
});

test("動的 import の引数が条件式のとき、別の機能を指す分岐があればエラーになる", () => {
  expect(violationsIn("alpha/conditional.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value" },
  ]);
});

test("動的 import の引数が入れ子の条件式と || や ?? のとき、別の機能を指す分岐があればエラーになる", () => {
  expect(violationsIn("alpha/logical.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value" },
  ]);
});

test("動的 import の引数が固定のパスに決まらないときエラーにならない", () => {
  expect(violationsIn("alpha/variable.ts")).toEqual([]);
});

test("テンプレートリテラルの ${} の後ろの .. で同じ機能に戻るときエラーにならない", () => {
  expect(violationsIn("alpha/template-back-to-same-feature.ts")).toEqual([]);
});

test("テンプレートリテラルの ${} の後ろの .. で別の機能に移るときエラーになる", () => {
  expect(violationsIn("alpha/template-to-other-feature.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../alpha/${name}/../../beta/value.ts" },
  ]);
});

test("型だけの import と export が同名の .d.ts に解決されるときエラーにならない", () => {
  expect(violationsIn("alpha/type-only.ts")).toEqual([]);
});

test(".d.ts のファイルの import が同名の .d.ts に解決されるときエラーにならない", () => {
  expect(violationsIn("alpha/declaration.d.ts")).toEqual([]);
});

test("値の import が同名の .d.ts の横の機能ディレクトリを指すときエラーになる", () => {
  expect(violationsIn("alpha/inline-type.ts")).toEqual([
    { from: "alpha", to: "delta", specifier: "../delta" },
  ]);
});

test("Vite のルートからのパスで別の機能を import したときエラーになる", () => {
  expect(violationsIn("alpha/root-relative.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "/src/features/beta/style.css" },
  ]);
});

test("&& の左辺が文字列で常に右辺に進むとき、左辺の文字列は参照先にならない", () => {
  expect(violationsIn("alpha/logical-and-truthy-left.ts")).toEqual([]);
});

test("&& の左辺が空文字列のとき、右辺は参照先にならない", () => {
  expect(violationsIn("alpha/logical-and-falsy-left.ts")).toEqual([]);
});

test("&& の左辺の値が決まらないとき、右辺が別の機能を指せばエラーになる", () => {
  expect(violationsIn("alpha/logical-and-unknown-left.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value" },
  ]);
});

test("|| の左辺が空でない文字列のとき、右辺は参照先にならない", () => {
  expect(violationsIn("alpha/logical-or-truthy-left.ts")).toEqual([]);
});

test("?? の左辺が文字列のとき、右辺は参照先にならない", () => {
  expect(violationsIn("alpha/nullish-string-left.ts")).toEqual([]);
});

test("文字列リテラルだけを + でつないだパスが別の機能を指すときエラーになる", () => {
  expect(violationsIn("alpha/concat.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value.ts" },
  ]);
});

test("+ でつなぐ値が条件式のとき、別の機能を指す組み合わせだけがエラーになる", () => {
  expect(violationsIn("alpha/concat-conditional.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value.ts" },
  ]);
});

test("+ でつなぐ値に決まらないものがあるときエラーにならない", () => {
  expect(violationsIn("alpha/concat-unknown.ts")).toEqual([]);
});

test("テンプレートリテラルに文字列リテラルを埋め込んだパスが別の機能を指すときエラーになる", () => {
  expect(violationsIn("alpha/template-literal-span.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value.ts" },
  ]);
});

test("テンプレートリテラルに条件式を埋め込んだとき、別の機能を指す組み合わせだけがエラーになる", () => {
  expect(violationsIn("alpha/template-conditional-span.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value.ts" },
  ]);
});

test("組み合わせると同じ値になる候補が64件を超えても、まとめた後の件数が上限以下ならエラーになる", () => {
  expect(violationsIn("alpha/duplicate-values.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value.ts" },
  ]);
});

test("とりうる値がちょうど64件のとき、すべてを判定する", () => {
  expect(violationsIn("alpha/values-at-limit.ts")).toHaveLength(64);
});

test("とりうる値が65件のとき判定しない", () => {
  expect(violationsIn("alpha/values-over-limit.ts")).toEqual([]);
});

test("同じ条件を使う複数の条件式は、成立しない組み合わせも判定してエラーになる", () => {
  expect(violationsIn("alpha/correlated-conditions.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value.ts" },
  ]);
});

test("+ でつなぐ数値リテラルは文字列にして判定する", () => {
  expect(violationsIn("alpha/numeric-concat.ts")).toEqual([
    { from: "alpha", to: "beta2", specifier: "../beta2/value.ts" },
  ]);
});

test("テンプレートリテラルに埋め込んだ数値リテラルは文字列にして判定する", () => {
  expect(violationsIn("alpha/numeric-template.ts")).toEqual([
    { from: "alpha", to: "beta2", specifier: "../beta2/value.ts" },
  ]);
});

test("16進数の数値リテラルは JavaScript と同じ10進数の文字列にする", () => {
  expect(violationsIn("alpha/numeric-hex.ts")).toEqual([
    { from: "alpha", to: "beta2", specifier: "../beta2/value.ts" },
  ]);
});

test("テンプレートリテラルに埋め込んだ null は null という文字列にする", () => {
  expect(violationsIn("alpha/null-template.ts")).toEqual([
    { from: "alpha", to: "betanull", specifier: "../betanull/value.ts" },
  ]);
});

test("数値どうしの + を含むときは判定しない", () => {
  expect(violationsIn("alpha/numeric-arithmetic.ts")).toEqual([]);
});

test("|| の左辺が 0 でない数値リテラルのとき、右辺は参照先にならない", () => {
  expect(violationsIn("alpha/truthy-number-or.ts")).toEqual([]);
});

test("&& の左辺が false のとき、右辺は参照先にならない", () => {
  expect(violationsIn("alpha/false-and.ts")).toEqual([]);
});

test("?? の左辺が null のとき、右辺が別の機能を指せばエラーになる", () => {
  expect(violationsIn("alpha/null-nullish.ts")).toEqual([
    { from: "alpha", to: "beta", specifier: "../beta/value" },
  ]);
});
