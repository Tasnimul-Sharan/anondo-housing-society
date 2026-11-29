import { createHash } from "node:crypto";

export const NEON_AUTH_SESSION_COOKIE = "__Secure-neon-auth.session_token";
export const NEON_AUTH_SESSION_DATA_COOKIE =
  "__Secure-neon-auth.local.session_data";

export function getCookieSecret() {
  if (
    process.env.NEON_AUTH_COOKIE_SECRET &&
    process.env.NEON_AUTH_COOKIE_SECRET.length >= 32
  ) {
    return process.env.NEON_AUTH_COOKIE_SECRET;
  }
  const seed =
    process.env.CLOUDINARY_API_SECRET ||
    process.env.DATABASE_URL ||
    "anondo-housing-society-neon-auth-cookie-secret";
  return createHash("sha256").update(seed).digest("base64");
}
