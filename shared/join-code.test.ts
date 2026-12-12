import { describe, expect, test } from "vitest";
import {
  displayJoinCode,
  formatJoinCode,
  generateJoinCode,
  JOIN_CODE_ALPHABET,
  JOIN_CODE_LENGTH,
  joinCodeFromInput,
  normalizeJoinCode,
} from "./join-code";

describe("generateJoinCode", () => {
  test("1000回作ったときどれも0と O を含まない6文字の英大文字と数字になる", () => {
    for (let i = 0; i < 1000; i++) {
      expect(generateJoinCode()).toMatch(/^[1-9A-NP-Z]{6}$/);
    }
  });

  test("多く作ったとき使える文字がすべて出る", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      for (const char of generateJoinCode()) seen.add(char);
    }
    expect([...seen].sort().join("")).toBe(JOIN_CODE_ALPHABET);
  });

  test("作った文字列を正規化したとき同じ文字列を返す", () => {
    const code = generateJoinCode();
    expect(normalizeJoinCode(code)).toBe(code);
  });
});

describe("normalizeJoinCode", () => {
  test("大文字のとき同じ文字列を返す", () => {
    expect(normalizeJoinCode("ABC123")).toBe("ABC123");
  });

  test("小文字が混ざるとき大文字にして返す", () => {
    expect(normalizeJoinCode("abC12z")).toBe("ABC12Z");
  });

  test("0を含むとき null を返す", () => {
    expect(normalizeJoinCode("ABC120")).toBeNull();
  });

  test("O を含むとき大文字でも小文字でも null を返す", () => {
    expect(normalizeJoinCode("ABCO12")).toBeNull();
    expect(normalizeJoinCode("abco12")).toBeNull();
  });

  test("5文字のとき null を返す", () => {
    expect(normalizeJoinCode("A".repeat(JOIN_CODE_LENGTH - 1))).toBeNull();
  });

  test("7文字のとき null を返す", () => {
    expect(normalizeJoinCode("A".repeat(JOIN_CODE_LENGTH + 1))).toBeNull();
  });

  test("ハイフンで区切ってあるときハイフンを除いて返す", () => {
    expect(normalizeJoinCode("ABC-123")).toBe("ABC123");
    expect(normalizeJoinCode("abc-123")).toBe("ABC123");
  });

  test("ハイフンを除くと5文字になるとき null を返す", () => {
    expect(normalizeJoinCode("ABC-12")).toBeNull();
  });

  test("空白を含むとき null を返す", () => {
    expect(normalizeJoinCode("ABC 123")).toBeNull();
  });

  test("大文字にすると英字になる別の文字を含むとき null を返す", () => {
    expect(normalizeJoinCode("ABC12ı")).toBeNull();
  });
});

describe("formatJoinCode", () => {
  test("6文字を渡したとき3文字ずつハイフンで区切る", () => {
    expect(formatJoinCode("ABC123")).toBe("ABC-123");
  });

  test("区切った文字列を正規化したとき元の文字列に戻る", () => {
    const code = generateJoinCode();
    expect(normalizeJoinCode(formatJoinCode(code))).toBe(code);
  });
});

describe("joinCodeFromInput", () => {
  test("小文字でも、ハイフンがなくても、参加リンクと同じ形の参加コードにする", () => {
    expect(joinCodeFromInput("abcdef")).toBe("ABC-DEF");
    expect(joinCodeFromInput("abc-def")).toBe("ABC-DEF");
    expect(joinCodeFromInput("ABCDEF")).toBe("ABC-DEF");
    expect(joinCodeFromInput("aBc-DeF")).toBe("ABC-DEF");
  });

  test("6文字でない入力と、参加コードに使わない文字を含む入力は null を返す", () => {
    expect(joinCodeFromInput("")).toBeNull();
    expect(joinCodeFromInput("ABCDE")).toBeNull();
    expect(joinCodeFromInput("ABCDEFG")).toBeNull();
    expect(joinCodeFromInput("ABCDE0")).toBeNull();
    expect(joinCodeFromInput("ABCDEO")).toBeNull();
  });
});

describe("displayJoinCode", () => {
  test("正規化した参加コードを渡したとき3文字ずつハイフンで区切る", () => {
    expect(displayJoinCode("ABC123")).toBe("ABC-123");
  });

  test("小文字やハイフン入りで渡したとき正規化してから区切る", () => {
    expect(displayJoinCode("abc123")).toBe("ABC-123");
    expect(displayJoinCode("abc-123")).toBe("ABC-123");
  });

  test("5文字や7文字のように正規化できないとき渡した文字列をそのまま返す", () => {
    expect(displayJoinCode("abc12")).toBe("abc12");
    expect(displayJoinCode("abc1234")).toBe("abc1234");
  });
});
