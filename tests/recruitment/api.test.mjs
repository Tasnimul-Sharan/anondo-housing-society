import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { access } from "node:fs/promises";
import { v2 as cloudinary } from "cloudinary";
import jobsHandler from "../../pages/api/admin/jobs/index.js";
import reorderHandler from "../../pages/api/admin/jobs/reorder.js";
import editJobHandler from "../../pages/api/admin/jobs/[id].js";
import openJobsHandler from "../../pages/api/recruitment/jobs.js";
import jobDetailsHandler from "../../pages/api/recruitment/jobs/[id].js";
import applyHandler from "../../pages/api/recruitment/applications.js";
import reviewHandler from "../../pages/api/admin/applications/[id]/index.js";
import cvHandler from "../../pages/api/admin/applications/[id]/cv.js";
import overviewHandler from "../../pages/api/admin/overview.js";
import cleanupHandler from "../../pages/api/admin/cv-cleanup.js";

test("mocked providers: publish, apply, upload privately, review, download, close, and failure cleanup", async t => {
  const jobId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const adminId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const jobs = [];
  const applications = [];
  const uploads = [];
  const destroyed = [];
  const deletionQueue = [];
  let failDestroy = false;
  let failInsert = false;
  let rateAllowed = true;
  let orderSetupMissing = false;
  const settings = { NEXT_PUBLIC_SUPABASE_URL: "https://recruitment-test.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "test-server-key", CLOUDINARY_CLOUD_NAME: "test-cloud", CLOUDINARY_API_KEY: "test-key", CLOUDINARY_API_SECRET: "test-secret" };
  const previous = Object.fromEntries(Object.keys(settings).map(key => [key, process.env[key]]));
  Object.assign(process.env, settings);
  t.after(() => { for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete process.env[key]; else process.env[key] = value; } });
  const response = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
  t.mock.method(globalThis, "fetch", async (input, options = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    assert.equal(url.origin, settings.NEXT_PUBLIC_SUPABASE_URL, "No live provider calls are allowed");
    const headers = new Headers(options.headers);
    if (url.pathname === "/auth/v1/user") return response({ id: headers.get("Authorization") === "Bearer admin" ? adminId : "cccccccc-cccc-4ccc-8ccc-cccccccccccc", email: "test@example.test" });
    if (url.pathname.endsWith("/rpc/recruitment_take_rate_limit")) return response(rateAllowed);
    if (url.pathname.endsWith("/rpc/recruitment_permanently_delete_job")) {
      const body = JSON.parse(options.body);
      const job = jobs.find(item => item.id === body.target_id);
      if (!job) return response({ code: "P0002" }, 400);
      if (job.status !== "archived") return response({ code: "23514" }, 400);
      if (body.confirmation !== job.title) return response({ code: "22023" }, 400);
      const removed = applications.filter(item => item.job_id === job.id);
      deletionQueue.push(...removed.map(item => ({ public_id: item.cv_public_id })));
      for (const item of removed) applications.splice(applications.indexOf(item), 1);
      jobs.splice(jobs.indexOf(job), 1);
      return response(removed.length);
    }
    const table = url.pathname.split("/").pop();
    if (table === "recruitment_admin_jobs") {
      if (orderSetupMissing) return response({ code: "PGRST205" }, 404);
      assert.equal(url.searchParams.get("order"), "admin_sort_time.desc,admin_sort_id.desc");
    }
    if (table === "recruitment_move_admin_job") {
      const args = JSON.parse(options.body);
      assert.equal(args.target_id, jobId);
      assert.equal(args.expected_neighbor, null);
      return args.direction === "up" ? response({ code: "P0002" }, 400) : response(null);
    }
    if (table === "recruitment_admins") return response(url.searchParams.get("user_id") === `eq.${adminId}` ? [{ user_id: adminId }] : []);
    let list = table === "recruitment_cv_deletions" ? deletionQueue : table === "recruitment_applications" ? applications : jobs;
    for (const key of ["id", "email", "job_id", "cv_public_id", "public_id"]) {
      const filter = url.searchParams.get(key);
      if (filter) list = list.filter(item => item[key] === filter.slice(3));
    }
    const statusFilter = url.searchParams.get("status");
    if (statusFilter?.startsWith("eq.")) list = list.filter(item => item.status === statusFilter.slice(3));
    if (statusFilter?.startsWith("neq.")) list = list.filter(item => item.status !== statusFilter.slice(4));
    if (table === "recruitment_open_jobs") list = list.filter(item => item.status === "published");
    const body = options.body ? JSON.parse(options.body) : null;
    if (options.method === "POST") {
      if (table === "recruitment_applications") {
        if (failInsert) return response({ code: "database-unavailable" }, 500);
        applications.push({ ...body, status: "new", notes: "", recruitment_jobs: { title: jobs[0].title } });
        return response(null, 201);
      }
      const job = { ...body, id: jobId };
      jobs.push(job);
      return response(job, 201);
    }
    if (options.method === "PATCH") list.forEach(item => Object.assign(item, body));
    if (options.method === "DELETE" && table === "recruitment_cv_deletions") list.forEach(item => deletionQueue.splice(deletionQueue.indexOf(item), 1));
    if (headers.get("Accept")?.includes("vnd.pgrst.object")) return response(list[0] || null);
    return response(list, 200, { "Content-Range": `0-${Math.max(0, list.length - 1)}/${list.length}` });
  });
  t.mock.method(cloudinary.uploader, "upload", async (path, options) => {
    uploads.push({ path, options });
    return { public_id: options.public_id, secure_url: `https://res.cloudinary.com/test-cloud/raw/authenticated/${options.public_id}` };
  });
  t.mock.method(cloudinary.uploader, "destroy", async (id, options) => {
    if (failDestroy) throw new Error("Provider unavailable");
    assert.equal(options.resource_type, "raw"); assert.equal(options.type, "authenticated");
    destroyed.push(id); return { result: "ok" };
  });
  async function call(handler, req) {
    const res = { headers: {}, setHeader(key, value) { this.headers[key] = value; }, status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await handler({ method: "GET", headers: {}, query: {}, ...req }, res);
    return res;
  }
  async function multipart(email = "applicant@example.test", file = "%PDF-1.7\n" + "fixture".repeat(50)) {
    const data = new FormData();
    for (const [key, value] of Object.entries({ job_id: jobId, full_name: "Test Applicant", email, phone: "01700000000", address: "Dhaka", education: "BBA", experience: "Fresh graduate", availability: "Now", consent: "true" })) data.set(key, value);
    data.set("cv", new Blob([file], { type: "application/pdf" }), "cv.pdf");
    const request = new Request("http://localhost/api/recruitment/applications", { method: "POST", body: data });
    const buffer = Buffer.from(await request.arrayBuffer());
    const stream = Readable.from([buffer]);
    stream.headers = { "content-type": request.headers.get("content-type"), "content-length": String(buffer.length) };
    stream.method = "POST";
    stream.socket = { remoteAddress: "127.0.0.1" };
    const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await applyHandler(stream, res);
    return res;
  }
  const job = { title: "Sales Executive", department: "Sales", location: "Dhaka", type: "Full-time", experience: "1 year", description: "Fixture job", requirements: ["Communication"], responsibilities: ["Client support"], status: "draft" };
  assert.equal((await call(jobsHandler, { method: "POST", body: job })).code, 401);
  assert.equal((await call(jobsHandler, { headers: { authorization: "Bearer viewer" } })).code, 403);
  const adminHeaders = { authorization: "Bearer admin" };
  const move = { method: "POST", body: { id: jobId, direction: "down" } };
  assert.equal((await call(reorderHandler, move)).code, 401);
  assert.equal((await call(reorderHandler, { ...move, headers: { authorization: "Bearer viewer" } })).code, 403);
  assert.equal((await call(reorderHandler, { ...move, headers: adminHeaders })).code, 200);
  for (const body of [{ id: jobId, direction: "other" }, { id: "bad", direction: "up" }]) {
    assert.equal((await call(reorderHandler, { ...move, headers: adminHeaders, body })).code, 400);
  }
  assert.equal((await call(reorderHandler, { ...move, headers: adminHeaders, body: { id: jobId, direction: "up" } })).code, 409);
  orderSetupMissing = true;
  assert.equal((await call(jobsHandler, { headers: adminHeaders })).body.orderSetupRequired, true);
  orderSetupMissing = false;
  assert.equal((await call(jobsHandler, { method: "POST", headers: adminHeaders, body: job })).code, 201);
  assert.equal((await call(openJobsHandler)).body.jobs.length, 0);
  assert.equal((await call(jobDetailsHandler, { query: { id: jobId } })).code, 404, "Draft details are private");
  assert.equal((await call(jobDetailsHandler, { query: { id: "invalid" } })).code, 400);
  assert.equal((await call(editJobHandler, { method: "DELETE", query: { id: jobId } })).code, 401);
  assert.equal((await call(editJobHandler, { method: "DELETE", headers: { authorization: "Bearer viewer" }, query: { id: jobId } })).code, 403);
  const removed = await call(editJobHandler, { method: "DELETE", headers: adminHeaders, query: { id: jobId } });
  assert.equal(removed.body.job.status, "archived");
  assert.equal((await call(openJobsHandler)).body.jobs.length, 0);
  assert.equal((await call(jobsHandler, { headers: adminHeaders })).body.jobs.length, 0);
  assert.equal((await call(jobsHandler, { headers: adminHeaders, query: { trash: "true" } })).body.jobs.length, 1);
  const restored = await call(editJobHandler, { method: "PATCH", headers: adminHeaders, query: { id: jobId }, body: job });
  assert.equal(restored.body.job.status, "draft");
  assert.equal((await call(jobsHandler, { headers: adminHeaders })).body.jobs.length, 1);
  assert.equal((await call(jobsHandler, { headers: adminHeaders, query: { trash: "true" } })).body.jobs.length, 0);
  assert.equal((await call(editJobHandler, { method: "PATCH", headers: adminHeaders, query: { id: jobId }, body: { ...job, status: "published" } })).code, 200);
  assert.equal((await call(openJobsHandler)).body.jobs.length, 1);
  const details = { vacancy: "10", age_min: "18", age_max: "35", education: ["MBA", "BBA"], skills: ["CRM"], benefits: ["Festival Bonus: 2"], freshers_allowed: true, published_date: "2026-09-05", workplace: "Work at office" };
  assert.equal((await call(editJobHandler, { method: "PATCH", headers: adminHeaders, query: { id: jobId }, body: { ...job, ...details, status: "published" } })).code, 200);
  const publicJob = (await call(jobDetailsHandler, { query: { id: jobId } })).body.job;
  assert.equal(publicJob.vacancy, 10);
  assert.deepEqual(publicJob.education, ["MBA", "BBA"]);
  assert.equal(publicJob.freshers_allowed, true);
  const submitted = await multipart();
  assert.equal(submitted.code, 201, JSON.stringify(submitted.body));
  assert.equal(uploads[0].options.resource_type, "raw");
  assert.equal(uploads[0].options.type, "authenticated");
  assert.equal(applications[0].cv_url.includes("/authenticated/"), true);
  await assert.rejects(access(uploads[0].path), /ENOENT/);
  assert.equal((await multipart()).code, 409);
  assert.equal(uploads.length, 1, "Duplicate does not upload a second CV");
  assert.equal((await multipart("invalid@example.test", "MZ" + "fake".repeat(100))).code, 400);
  const query = { id: submitted.body.id };
  assert.equal((await call(reviewHandler, { headers: adminHeaders, query })).body.application.full_name, "Test Applicant");
  const saved = await call(reviewHandler, { method: "PATCH", headers: adminHeaders, query, body: { status: "shortlisted", notes: "Test review" } });
  assert.equal(saved.body.application.status, "shortlisted");
  assert.equal((await call(cvHandler, { query })).code, 401);
  const cv = await call(cvHandler, { headers: adminHeaders, query });
  assert.equal(cv.code, 200);
  const download = new URL(cv.body.url);
  assert.equal(download.searchParams.get("type"), "authenticated");
  assert.ok(download.searchParams.get("signature"));
  assert.equal(download.searchParams.get("attachment"), "true");
  assert.ok(Number(download.searchParams.get("expires_at")) <= Date.now() / 1000 + 300);
  failInsert = true;
  assert.equal((await multipart("failure@example.test")).code, 500);
  assert.equal(destroyed.length, 1, "Failed database insert cleans up its CV");
  failInsert = false;
  rateAllowed = false;
  assert.equal((await multipart("rate@example.test")).code, 429);
  rateAllowed = true;
  const overview = await call(overviewHandler, { headers: adminHeaders });
  assert.equal(overview.body.stats.jobs, 1);
  assert.equal(overview.body.stats.live, 1);
  assert.equal(overview.body.stats.applications, 1);
  assert.equal((await call(overviewHandler)).code, 401);
  await call(editJobHandler, { method: "PATCH", headers: adminHeaders, query: { id: jobId }, body: { ...job, status: "closed" } });
  assert.equal((await multipart("closed@example.test")).code, 409);
  assert.equal((await call(jobDetailsHandler, { query: { id: jobId } })).code, 404, "Closed details are private");
  assert.equal((await call(openJobsHandler)).body.jobs.length, 0);
  await call(editJobHandler, { method: "DELETE", headers: adminHeaders, query: { id: jobId } });
  assert.equal(applications.length, 1, "Deleting a job preserves applicant records");
  assert.equal(destroyed.length, 1, "Deleting a job does not destroy applicant CVs");
  assert.equal((await multipart("deleted@example.test")).code, 409);
  const permanentRequest = { method: "DELETE", headers: adminHeaders, query: { id: jobId, permanent: "true" }, body: { confirmation: job.title } };
  assert.equal((await call(editJobHandler, { ...permanentRequest, headers: {} })).code, 401);
  assert.equal((await call(editJobHandler, { ...permanentRequest, headers: { authorization: "Bearer viewer" } })).code, 403);
  assert.equal((await call(editJobHandler, { ...permanentRequest, body: {} })).code, 400);
  assert.equal((await call(editJobHandler, { ...permanentRequest, body: { confirmation: "wrong" } })).code, 400);
  failDestroy = true;
  const purged = await call(editJobHandler, permanentRequest);
  assert.equal(purged.code, 200);
  assert.equal(purged.body.cleanup.pending, 1);
  assert.equal(jobs.length, 0); assert.equal(applications.length, 0);
  assert.equal(deletionQueue.length, 1, "Failed Cloudinary cleanup is retained for retry");
  assert.equal((await call(cleanupHandler, { method: "POST" })).code, 401);
  failDestroy = false;
  assert.equal((await call(cleanupHandler, { method: "POST", headers: adminHeaders })).body.pending, 0);
  assert.equal(deletionQueue.length, 0);
  assert.ok(destroyed.includes(uploads[0].options.public_id));
  assert.equal((await call(editJobHandler, permanentRequest)).code, 404);
  const publishedByDefault = await call(jobsHandler, { method: "POST", headers: adminHeaders, body: { ...job, status: undefined } });
  assert.equal(publishedByDefault.body.job.status, "published");
  assert.equal((await call(editJobHandler, permanentRequest)).code, 409, "A live job cannot be permanently deleted");
  assert.equal((await call(jobsHandler, { method: "POST", headers: adminHeaders, body: { ...job, status: "published", deadline: "2020-01-01" } })).code, 400);
});
