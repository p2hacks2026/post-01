import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { randomToken } from "./db/presentations";

const AUDIENCE_COOKIE = "audience_id";
const AUDIENCE_ID_PATTERN = /^[A-Za-z0-9_-]{22}$/;
// cookie の期限の上限
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

// 形の違う cookie はないものとして扱う
export function currentAudienceId(c: Context): string | null {
  const current = getCookie(c, AUDIENCE_COOKIE);
  return current !== undefined && AUDIENCE_ID_PATTERN.test(current) ? current : null;
}

// 聴取者を見分ける乱数で、ないか形が違えば発行し直す
export function audienceId(c: Context): string {
  const current = currentAudienceId(c);
  if (current !== null) return current;
  const issued = randomToken();
  setCookie(c, AUDIENCE_COOKIE, issued, {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/api/join",
    maxAge: MAX_AGE_SECONDS,
  });
  return issued;
}
