export const JOIN_CODE_LENGTH = 6;
export const JOIN_CODE_ALPHABET = "123456789ABCDEFGHIJKLMNPQRSTUVWXYZ";

const GROUP_LENGTH = 3;
const PATTERN = new RegExp(`^[${JOIN_CODE_ALPHABET}]{${JOIN_CODE_LENGTH}}$`, "i");
// 256を文字数で割った余りの分だけ先頭の文字に偏るので、この値以上のバイトは捨てる
const UNBIASED_BYTE_LIMIT = 256 - (256 % JOIN_CODE_ALPHABET.length);

export function generateJoinCode(): string {
  let code = "";
  while (code.length < JOIN_CODE_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(JOIN_CODE_LENGTH))) {
      if (byte >= UNBIASED_BYTE_LIMIT || code.length === JOIN_CODE_LENGTH) continue;
      code += JOIN_CODE_ALPHABET[byte % JOIN_CODE_ALPHABET.length];
    }
  }
  return code;
}

export function normalizeJoinCode(input: string): string | null {
  const code = input.replaceAll("-", "");
  return PATTERN.test(code) ? code.toUpperCase() : null;
}

export function formatJoinCode(joinCode: string): string {
  const groups: string[] = [];
  for (let start = 0; start < joinCode.length; start += GROUP_LENGTH) {
    groups.push(joinCode.slice(start, start + GROUP_LENGTH));
  }
  return groups.join("-");
}

// 参加リンクと画面に出す形にする。形が違う入力は null を返す
export function joinCodeFromInput(input: string): string | null {
  const joinCode = normalizeJoinCode(input);
  return joinCode === null ? null : formatJoinCode(joinCode);
}

export function displayJoinCode(input: string): string {
  return joinCodeFromInput(input) ?? input;
}
