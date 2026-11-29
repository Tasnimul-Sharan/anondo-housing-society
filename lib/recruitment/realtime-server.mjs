import { createRealtime, rawSql } from "@neon/realtime/server";
import { databaseNameFromUrl } from "./db.mjs";

let cachedRealtime = null;
let cachedRealtimeKey = "";

export function getRealtimeServer() {
  const secret = process.env.NEON_REALTIME_SECRET;
  const url = process.env.NEON_REALTIME_URL;
  if (!secret || !url) return null;

  const db = databaseNameFromUrl();
  const key = `${secret}|${db}`;
  if (!cachedRealtime || cachedRealtimeKey !== key) {
    cachedRealtime = createRealtime({ secret, db });
    cachedRealtimeKey = key;
  }
  return { server: cachedRealtime, url };
}

export const publicJobsLiveQuery = () =>
  rawSql(
    `SELECT
       id, title, department, location, type, experience, salary, deadline,
       description, vacancy, workplace, freshers_allowed, skills,
       published_date, created_at, updated_at
     FROM public.recruitment_jobs
     WHERE status = 'published'
     ORDER BY created_at DESC
     LIMIT 100`
  );

export const adminApplicationsLiveQuery = () =>
  rawSql(
    `SELECT id, job_id, status, created_at, updated_at
     FROM public.recruitment_applications
     ORDER BY created_at DESC
     LIMIT 500`
  );
