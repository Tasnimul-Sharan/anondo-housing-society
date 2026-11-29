import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function loadEnv(filename) {
  const fullPath = path.join(rootDir, filename);
  if (!existsSync(fullPath)) return;
  for (const rawLine of readFileSync(fullPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv(".env");
loadEnv(".env.local");

const rawUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!rawUrl) {
  console.error("ERROR: DATABASE_URL_UNPOOLED or DATABASE_URL is required.");
  process.exit(1);
}
const connectionString = rawUrl.includes("uselibpqcompat=")
  ? rawUrl
  : rawUrl.replace(/([?&])sslmode=(prefer|require|verify-ca)(?=&|$)/, "$1sslmode=verify-full");

const client = new pg.Client({ connectionString });
try {
  await client.connect();
  const sql = await readFile(path.join(rootDir, "db", "schema.sql"), "utf8");
  await client.query(sql);
  const res = await client.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name LIKE 'recruitment_%'
    ORDER BY table_name
  `);
  console.log("Schema applied. Active relations:", res.rows.map((r) => r.table_name).join(", "));
} finally {
  await client.end();
}
