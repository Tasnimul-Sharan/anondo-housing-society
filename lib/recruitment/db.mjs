import pg from "pg";
import { neon } from "@neondatabase/serverless";
import { attachDatabasePool } from "@vercel/functions";
import { RequestError } from "./validation.mjs";

const { Pool, types } = pg;

// Return Postgres DATE as 'YYYY-MM-DD' and timestamps as ISO strings
// for deterministic JSON and Next.js SSR serialization.
types.setTypeParser(1082, (value) => value);
types.setTypeParser(1184, (value) => new Date(value).toISOString());
types.setTypeParser(1114, (value) => new Date(`${value}Z`).toISOString());

const globalForDb = globalThis;
let testDbOverride = null;

export function setTestDb(mockDb) {
  testDbOverride = mockDb;
}

export function normalizeConnectionString(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return rawUrl;
  if (rawUrl.includes("uselibpqcompat=")) return rawUrl;
  return rawUrl.replace(
    /([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/,
    "$1sslmode=verify-full"
  );
}

export function databaseNameFromUrl(rawUrl = process.env.DATABASE_URL) {
  if (!rawUrl) return "neondb";
  try {
    const parsed = new URL(rawUrl);
    return decodeURIComponent(parsed.pathname.replace(/^\//, "")) || "neondb";
  } catch {
    return "neondb";
  }
}

export function database() {
  if (testDbOverride) return testDbOverride;

  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new RequestError(
      "Recruitment database is not configured yet. Please try again later.",
      503
    );
  }
  // Some development networks allow HTTPS but block PostgreSQL on port 5432.
  if (process.env.NODE_ENV === "development" && new URL(rawUrl).hostname.endsWith(".neon.tech")) {
    const sql = neon(rawUrl, { fullResults: true, fetchOptions: { cache: "no-store" } });
    return {
      query: (text, params = []) => sql.query(text, params, { types }),
    };
  }

  const connectionString = normalizeConnectionString(rawUrl);

  if (
    !globalForDb.__ahsPgPool ||
    globalForDb.__ahsPgUrl !== connectionString
  ) {
    const pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
    pool.on("error", (err) => {
      console.error("Postgres pool idle error:", err?.code || err?.name || "unknown");
    });
    try {
      attachDatabasePool(pool);
    } catch {
      // Safe fallback outside Vercel Fluid compute runtime.
    }
    globalForDb.__ahsPgPool = pool;
    globalForDb.__ahsPgUrl = connectionString;
  }

  return globalForDb.__ahsPgPool;
}
