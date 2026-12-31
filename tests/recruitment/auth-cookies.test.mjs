import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SignJWT } from "jose";
import { PGlite } from "@electric-sql/pglite";
import {
  NEON_AUTH_SESSION_COOKIE,
  NEON_AUTH_SESSION_DATA_COOKIE,
  getCookieSecret,
} from "../../lib/auth/cookie-secret.mjs";
import { setTestDb } from "../../lib/recruitment/db.mjs";
import { setTestAuthVerifier } from "../../lib/recruitment/server.mjs";
import sessionHandler from "../../pages/api/admin/session.js";

async function signSessionCookiePayload(payload, secret) {
  const secretBytes = new TextEncoder().encode(secret);
  const expSeconds = Math.floor((Date.now() + 300_000) / 1000);
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime(expSeconds)
    .setSubject(payload.user.id)
    .sign(secretBytes);
}

test("admin session route authenticates same-origin Neon Auth cookies and rejects missing session_token", async (t) => {
  const pglite = new PGlite();
  const schema = await readFile(new URL("../../db/schema.sql", import.meta.url), "utf8");
  await pglite.exec(schema);
  await pglite.query(
    "INSERT INTO public.recruitment_admins (email) VALUES ('admin@anondohousing.com')"
  );

  const prevSecret = process.env.NEON_AUTH_COOKIE_SECRET;
  const prevBase = process.env.NEON_AUTH_BASE_URL;
  process.env.NEON_AUTH_COOKIE_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef";
  delete process.env.NEON_AUTH_BASE_URL;

  setTestDb({ query: (sql, params) => pglite.query(sql, params) });
  setTestAuthVerifier(null);

  t.after(async () => {
    setTestDb(null);
    if (prevSecret === undefined) delete process.env.NEON_AUTH_COOKIE_SECRET;
    else process.env.NEON_AUTH_COOKIE_SECRET = prevSecret;
    if (prevBase === undefined) delete process.env.NEON_AUTH_BASE_URL;
    else process.env.NEON_AUTH_BASE_URL = prevBase;
    await pglite.close();
  });

  async function callSession(cookieHeader) {
    const res = {
      headers: {},
      setHeader(k, v) {
        this.headers[k] = v;
      },
      getHeader(k) {
        return this.headers[k];
      },
      status(code) {
        this.code = code;
        return this;
      },
      json(body) {
        this.body = body;
      },
    };
    await sessionHandler(
      {
        method: "GET",
        headers: cookieHeader ? { cookie: cookieHeader } : {},
        query: {},
      },
      res
    );
    return res;
  }

  const secret = getCookieSecret();
  const rawSessionToken = "tok_live_abc123";
  const signedCookieToken = `${rawSessionToken}.hmac_sig_xyz`;
  const sessionData = await signSessionCookiePayload(
    {
      session: {
        id: "sess_1",
        token: rawSessionToken,
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      },
      user: {
        id: "52f56a46-3f74-4485-ac87-cfa05fc7ad41",
        email: "admin@anondohousing.com",
      },
    },
    secret
  );

  // 1. Valid session_token + local.session_data succeeds and links user_id
  const okRes = await callSession(
    `${NEON_AUTH_SESSION_COOKIE}=${encodeURIComponent(
      signedCookieToken
    )}; ${NEON_AUTH_SESSION_DATA_COOKIE}=${encodeURIComponent(sessionData)}`
  );
  assert.equal(okRes.code, 200);
  assert.equal(okRes.body?.user?.email, "admin@anondohousing.com");

  // 2. Stale local.session_data WITHOUT session_token (post sign-out) is rejected with 401
  const loggedOutRes = await callSession(
    `${NEON_AUTH_SESSION_DATA_COOKIE}=${encodeURIComponent(sessionData)}`
  );
  assert.equal(loggedOutRes.code, 401);

  // 3. Mismatched session_token vs local.session_data is rejected with 401
  const mismatchRes = await callSession(
    `${NEON_AUTH_SESSION_COOKIE}=different_token.sig; ${NEON_AUTH_SESSION_DATA_COOKIE}=${encodeURIComponent(
      sessionData
    )}`
  );
  assert.equal(mismatchRes.code, 401);

  // 4. Signed-in non-admin user is rejected with 403
  const viewerData = await signSessionCookiePayload(
    {
      session: {
        id: "sess_2",
        token: rawSessionToken,
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      },
      user: {
        id: "11111111-1111-4111-8111-111111111111",
        email: "viewer@anondohousing.com",
      },
    },
    secret
  );
  const forbiddenRes = await callSession(
    `${NEON_AUTH_SESSION_COOKIE}=${encodeURIComponent(
      signedCookieToken
    )}; ${NEON_AUTH_SESSION_DATA_COOKIE}=${encodeURIComponent(viewerData)}`
  );
  assert.equal(forbiddenRes.code, 403);

  // The Auth proxy can return only the session token when its cache cookie fails to mint.
  process.env.NEON_AUTH_BASE_URL = "https://auth.example.test/auth";
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://auth.example.test/auth/get-session");
    assert.equal(options.headers.Cookie, `${NEON_AUTH_SESSION_COOKIE}=${signedCookieToken}`);
    return Response.json({
      session: { token: rawSessionToken, expiresAt: new Date(Date.now() + 300_000).toISOString() },
      user: { id: okRes.body.user.id, email: okRes.body.user.email },
    });
  });
  const refreshed = await callSession(`${NEON_AUTH_SESSION_COOKIE}=${signedCookieToken}`);
  assert.equal(refreshed.code, 200);
  assert.deepEqual(refreshed.body, okRes.body);
  assert.ok(refreshed.headers["Set-Cookie"].startsWith(NEON_AUTH_SESSION_DATA_COOKIE + "="));
});
