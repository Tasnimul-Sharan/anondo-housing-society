import { createNeonAuth } from "@neon/auth/next/server";
import { getCookieSecret } from "./cookie-secret.mjs";

export { getCookieSecret };

let cachedAuth = null;
let cachedKey = "";

export function getNeonAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!baseUrl) {
    throw new Error(
      "Neon Auth is not configured yet. Run `neon deploy` to populate NEON_AUTH_BASE_URL."
    );
  }
  const secret = getCookieSecret();
  const key = `${baseUrl}|${secret}`;
  if (!cachedAuth || cachedKey !== key) {
    cachedAuth = createNeonAuth({
      baseUrl,
      cookies: { secret },
    });
    cachedKey = key;
  }
  return cachedAuth;
}
