import { v2 as cloudinary } from "cloudinary";
import { createHmac } from "node:crypto";
import { SignJWT, createRemoteJWKSet, jwtVerify } from "jose";
import {
  NEON_AUTH_SESSION_COOKIE,
  NEON_AUTH_SESSION_DATA_COOKIE,
  getCookieSecret,
} from "../auth/cookie-secret.mjs";
import { database } from "./db.mjs";
import { RequestError } from "./validation.mjs";

export { database } from "./db.mjs";

let cachedJwks = null;
let cachedJwksUrl = "";
let testAuthVerifier = null;
const responseByRequest = new WeakMap();

export function setTestAuthVerifier(fn) {
  testAuthVerifier = fn;
}

function parseCookieHeader(cookieHeader) {
  const map = new Map();
  if (!cookieHeader || typeof cookieHeader !== "string") return map;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!name) continue;
    try {
      map.set(name, decodeURIComponent(rawVal));
    } catch {
      map.set(name, rawVal);
    }
  }
  return map;
}

async function mintLocalSessionDataCookie(sessionData) {
  try {
    const sessionExp = new Date(sessionData.session.expiresAt).getTime();
    if (!Number.isFinite(sessionExp) || sessionExp <= Date.now()) return null;
    const expiresAtMs = Math.min(sessionExp, Date.now() + 300_000);
    const secretBytes = new TextEncoder().encode(getCookieSecret());
    const signed = await new SignJWT({
      session: sessionData.session,
      user: sessionData.user,
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuedAt()
      .setExpirationTime(Math.floor(expiresAtMs / 1000))
      .setSubject(String(sessionData.user?.id ?? "anonymous"))
      .sign(secretBytes);
    const maxAge = Math.max(1, Math.floor((expiresAtMs - Date.now()) / 1000));
    return `${NEON_AUTH_SESSION_DATA_COOKIE}=${encodeURIComponent(
      signed
    )}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
  } catch {
    return null;
  }
}

function getJwks() {
  const authBase = process.env.NEON_AUTH_BASE_URL;
  const jwksUrl =
    process.env.NEON_AUTH_JWKS_URL ||
    (authBase ? `${authBase.replace(/\/$/, "")}/.well-known/jwks.json` : "");
  if (!jwksUrl) {
    throw new RequestError(
      "Authentication is not configured yet. Run `neon deploy` and restart.",
      503
    );
  }
  if (!cachedJwks || cachedJwksUrl !== jwksUrl) {
    cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
    cachedJwksUrl = jwksUrl;
  }
  return { jwks: cachedJwks, authBase };
}

export function mediaStore() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new RequestError(
      "CV uploads are not configured yet. Please try again later.",
      503
    );
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

async function resolveIdentityFromRequest(req, db) {
  if (testAuthVerifier) {
    return testAuthVerifier(req);
  }

  const token = req.headers?.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (token) {
    const { jwks, authBase } = getJwks();
    let payload;
    try {
      const issuers = authBase
        ? [new URL(authBase).origin, authBase.replace(/\/$/, "")]
        : undefined;
      ({ payload } = await jwtVerify(
        token,
        jwks,
        issuers ? { issuer: issuers } : undefined
      ));
    } catch {
      throw new RequestError(
        "Your session has expired. Please sign in again.",
        401
      );
    }

    const userId = payload?.sub;
    if (!userId) {
      throw new RequestError("Invalid session token.", 401);
    }

    let email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    if (!email) {
      const userLookup = await db.query(
        'SELECT email FROM neon_auth."user" WHERE id::text = $1 LIMIT 1',
        [String(userId)]
      );
      email = userLookup.rows[0]?.email?.toLowerCase() || "";
    }
    if (!email) {
      throw new RequestError("Your session has expired. Please sign in again.", 401);
    }
    return { id: String(userId), email };
  }

  // Verify same-origin Neon Auth cookies (fast signed cookie cache first, upstream /get-session fallback)
  const cookies = parseCookieHeader(req.headers?.cookie);
  const sessionToken = cookies.get(NEON_AUTH_SESSION_COOKIE);
  if (sessionToken) {
    const sessionDataJwt = cookies.get(NEON_AUTH_SESSION_DATA_COOKIE);
    if (sessionDataJwt) {
      try {
        const secretBytes = new TextEncoder().encode(getCookieSecret());
        const { payload } = await jwtVerify(sessionDataJwt, secretBytes, {
          algorithms: ["HS256"],
        });
        const expMs = payload?.session?.expiresAt
          ? new Date(payload.session.expiresAt).getTime()
          : 0;
        const rawToken = payload?.session?.token;
        const tokenMatches =
          !rawToken ||
          sessionToken === rawToken ||
          sessionToken.startsWith(`${rawToken}.`);
        if (
          tokenMatches &&
          expMs > Date.now() &&
          payload?.user?.id &&
          payload?.user?.email
        ) {
          return {
            id: String(payload.user.id),
            email: String(payload.user.email).toLowerCase(),
          };
        }
      } catch {
        // Expired or rotated session_data cookie; fall through to upstream verification.
      }
    }

    const authBase = process.env.NEON_AUTH_BASE_URL;
    if (authBase) {
      const resp = await fetch(`${authBase.replace(/\/$/, "")}/get-session`, {
        headers: {
          Cookie: `${NEON_AUTH_SESSION_COOKIE}=${encodeURIComponent(sessionToken)}`,
          "x-neon-auth-middleware": "true",
        },
        signal: AbortSignal.timeout(5000),
      }).catch(() => null);
      if (resp?.ok) {
        const sessionData = await resp.json().catch(() => null);
        if (sessionData?.session && sessionData?.user?.id && sessionData?.user?.email) {
          const res = req && typeof req === "object" ? responseByRequest.get(req) : null;
          if (res && typeof res.setHeader === "function") {
            const refreshedCookie = await mintLocalSessionDataCookie(sessionData);
            if (refreshedCookie) {
              const existing =
                typeof res.getHeader === "function" ? res.getHeader("Set-Cookie") : undefined;
              const nextCookies = Array.isArray(existing)
                ? [...existing, refreshedCookie]
                : existing
                ? [existing, refreshedCookie]
                : refreshedCookie;
              res.setHeader("Set-Cookie", nextCookies);
            }
          }
          return {
            id: String(sessionData.user.id),
            email: String(sessionData.user.email).toLowerCase(),
          };
        }
      }
    }
  }

  throw new RequestError("Please sign in to continue.", 401);
}

export async function requireAdmin(req, db = database()) {
  const identity = await resolveIdentityFromRequest(req, db);
  if (!identity) {
    throw new RequestError("Please sign in to continue.", 401);
  }

  const { rows } = await db.query(
    "SELECT email, user_id FROM public.recruitment_admins WHERE email = $1 LIMIT 1",
    [identity.email.toLowerCase()]
  );
  if (!rows.length) {
    throw new RequestError(
      "This account does not have administrator access.",
      403
    );
  }

  if (!rows[0].user_id && /^[0-9a-f-]{36}$/i.test(identity.id)) {
    await db
      .query(
        "UPDATE public.recruitment_admins SET user_id = $1::uuid WHERE email = $2 AND user_id IS NULL",
        [identity.id, identity.email.toLowerCase()]
      )
      .catch(() => {});
  }

  return identity;
}

export function apiHandler(methods, handler) {
  return async (req, res) => {
    if (req && typeof req === "object" && res) {
      responseByRequest.set(req, res);
    }
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (!methods.includes(req.method)) {
      res.setHeader("Allow", methods.join(", "));
      return res.status(405).json({ error: "Method not allowed." });
    }
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof RequestError) {
        return res.status(error.status).json({ error: error.message });
      }
      console.error(
        "Recruitment request failed:",
        error?.code || error?.name || "unknown"
      );
      return res.status(500).json({
        error: "We could not complete this request. Please try again.",
      });
    }
  };
}

export async function limitApplications(req, db) {
  const salt = process.env.CLOUDINARY_API_SECRET;
  if (!salt) {
    throw new RequestError(
      "CV uploads are not configured yet. Please try again later.",
      503
    );
  }
  const ip = process.env.VERCEL
    ? String(req.headers["x-vercel-forwarded-for"] || req.socket?.remoteAddress)
        .split(",")[0]
        .trim()
    : req.socket?.remoteAddress;
  const key = createHmac("sha256", salt)
    .update(ip || "unknown")
    .digest("hex");
  const { rows } = await db.query(
    "SELECT public.recruitment_take_rate_limit($1) AS allowed",
    [key]
  );
  if (!rows[0]?.allowed) {
    throw new RequestError(
      "Too many attempts. Please try again in an hour.",
      429
    );
  }
}

export function pagination(query) {
  const page = Math.max(
    1,
    Math.min(100000, Number.parseInt(query?.page, 10) || 1)
  );
  return { page, limit: 20, offset: (page - 1) * 20 };
}
