import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { access, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { v2 as cloudinary } from "cloudinary";
import { setTestDb } from "../../lib/recruitment/db.mjs";
import { setTestAuthVerifier } from "../../lib/recruitment/server.mjs";
import { RequestError } from "../../lib/recruitment/validation.mjs";
import jobsHandler from "../../pages/api/admin/jobs/index.js";
import reorderHandler from "../../pages/api/admin/jobs/reorder.js";
import editJobHandler from "../../pages/api/admin/jobs/[id].js";
import openJobsHandler from "../../pages/api/recruitment/jobs.js";
import jobDetailsHandler from "../../pages/api/recruitment/jobs/[id].js";
import applyHandler from "../../pages/api/recruitment/applications.js";
import applicationsListHandler from "../../pages/api/admin/applications/index.js";
import reviewHandler from "../../pages/api/admin/applications/[id]/index.js";
import cvHandler, {
  buildContentDisposition,
  resolveCvFilename,
} from "../../pages/api/admin/applications/[id]/cv.js";
import overviewHandler from "../../pages/api/admin/overview.js";
import cleanupHandler from "../../pages/api/admin/cv-cleanup.js";
import publicLiveHandler from "../../pages/api/recruitment/live.js";

test("full recruitment flow on Postgres + Cloudinary + per-position applicant counts", async (t) => {
  const pglite = new PGlite();
  const schema = await readFile(new URL("../../db/schema.sql", import.meta.url), "utf8");
  await pglite.exec(schema);
  await pglite.query(
    "INSERT INTO public.recruitment_admins (email) VALUES ('admin@anondohousing.com')"
  );

  const adminId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const uploads = [];
  const destroyed = [];
  let failDestroy = false;

  const settings = {
    CLOUDINARY_CLOUD_NAME: "test-cloud",
    CLOUDINARY_API_KEY: "test-key",
    CLOUDINARY_API_SECRET: "test-secret",
    NEON_REALTIME_URL: "wss://realtime.example.test/v1",
    NEON_REALTIME_SECRET: "nrt_live_1" + Buffer.alloc(32, 7).toString("base64url"),
    DATABASE_URL: "postgresql://user:pass@localhost:5432/neondb",
  };
  const previous = Object.fromEntries(
    Object.keys(settings).map((key) => [key, process.env[key]])
  );
  Object.assign(process.env, settings);

  setTestDb({
    query: (sql, params) => pglite.query(sql, params),
  });
  setTestAuthVerifier(async (req) => {
    const auth = req.headers?.authorization;
    if (!auth) throw new RequestError("Please sign in to continue.", 401);
    if (auth === "Bearer viewer") {
      return { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", email: "viewer@example.test" };
    }
    if (auth === "Bearer admin") {
      return { id: adminId, email: "admin@anondohousing.com" };
    }
    throw new RequestError("Your session has expired.", 401);
  });

  t.after(async () => {
    setTestDb(null);
    setTestAuthVerifier(null);
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await pglite.close();
  });

  t.mock.method(cloudinary.uploader, "upload", async (path, options) => {
    uploads.push({ path, options });
    return {
      public_id: options.public_id,
      secure_url: `https://res.cloudinary.com/test-cloud/raw/authenticated/${options.public_id}`,
    };
  });
  t.mock.method(cloudinary.uploader, "destroy", async (id, options) => {
    if (failDestroy) throw new Error("Provider unavailable");
    assert.equal(options.resource_type, "raw");
    assert.equal(options.type, "authenticated");
    destroyed.push(id);
    return { result: "ok" };
  });

  async function call(handler, req = {}) {
    const res = {
      headers: {},
      setHeader(key, value) {
        this.headers[key] = value;
      },
      status(code) {
        this.code = code;
        return this;
      },
      json(body) {
        this.body = body;
      },
      end(body) {
        this.rawBody = body;
      },
    };
    await handler({ method: "GET", headers: {}, query: {}, ...req }, res);
    return res;
  }

  async function multipart(
    jobId,
    email = "applicant@example.test",
    file = "%PDF-1.7\n" + "fixture".repeat(50),
    fileName = "CV update 29th Nov.pdf"
  ) {
    const data = new FormData();
    for (const [key, value] of Object.entries({
      job_id: jobId,
      full_name: "Test Applicant",
      email,
      phone: "01700000000",
      address: "Dhaka",
      education: "BBA",
      experience: "Fresh graduate",
      availability: "Now",
      consent: "true",
    })) {
      data.set(key, value);
    }
    data.set("cv", new Blob([file], { type: "application/pdf" }), fileName);
    const request = new Request("http://localhost/api/recruitment/applications", {
      method: "POST",
      body: data,
    });
    const buffer = Buffer.from(await request.arrayBuffer());
    const stream = Readable.from([buffer]);
    stream.headers = {
      "content-type": request.headers.get("content-type"),
      "content-length": String(buffer.length),
    };
    stream.method = "POST";
    stream.socket = { remoteAddress: "127.0.0.1" };
    const res = {
      setHeader() {},
      status(code) {
        this.code = code;
        return this;
      },
      json(body) {
        this.body = body;
      },
      end(body) {
        this.rawBody = body;
      },
    };
    await applyHandler(stream, res);
    return res;
  }

  const baseJob = {
    title: "Assistant Manager, Sales & Marketing",
    department: "Sales & Marketing",
    location: "Dhaka",
    type: "Full-time",
    experience: "2 years",
    description: "Fixture job",
    requirements: ["Communication"],
    responsibilities: ["Client support"],
    status: "draft",
  };

  assert.equal((await call(jobsHandler, { method: "POST", body: baseJob })).code, 401);
  assert.equal(
    (await call(jobsHandler, { headers: { authorization: "Bearer viewer" } })).code,
    403
  );

  const adminHeaders = { authorization: "Bearer admin" };

  // Seal Realtime public query check
  const liveRes = await call(publicLiveHandler, { method: "POST" });
  assert.equal(liveRes.code, 200);
  assert.equal(liveRes.body.enabled, true);
  assert.ok(liveRes.body.sealedQuery?.capability);

  // Create Job 1 (draft -> publish) & Job 2 (published)
  const created1 = await call(jobsHandler, {
    method: "POST",
    headers: adminHeaders,
    body: baseJob,
  });
  assert.equal(created1.code, 201);
  const jobId = created1.body.job.id;

  assert.equal((await call(openJobsHandler)).body.jobs.length, 0);
  assert.equal((await call(jobDetailsHandler, { query: { id: jobId } })).code, 404);

  const pub1 = await call(editJobHandler, {
    method: "PATCH",
    headers: adminHeaders,
    query: { id: jobId },
    body: {
      ...baseJob,
      vacancy: "10",
      education: ["MBA", "BBA"],
      freshers_allowed: true,
      status: "published",
    },
  });
  assert.equal(pub1.code, 200);

  const created2 = await call(jobsHandler, {
    method: "POST",
    headers: adminHeaders,
    body: { ...baseJob, title: "ড্রাফটসম্যান (Draftsman)", status: "published" },
  });
  assert.equal(created2.code, 201);
  const job2Id = created2.body.job.id;

  // Test admin reorder
  const beforeOrder = (await call(jobsHandler, { headers: adminHeaders })).body.jobs;
  const moveRes = await call(reorderHandler, {
    method: "POST",
    headers: adminHeaders,
    body: {
      id: beforeOrder[0].id,
      direction: "down",
      neighborId: beforeOrder[1].id,
    },
  });
  assert.equal(moveRes.code, 200);

  // Apply to Job 1 twice (second duplicate rejected) & Job 2 once
  const submitted = await multipart(jobId, "applicant1@example.test");
  assert.equal(submitted.code, 201, JSON.stringify(submitted.body));
  await assert.rejects(access(uploads[0].path), /ENOENT/);

  assert.equal((await multipart(jobId, "applicant1@example.test")).code, 409);
  assert.equal(uploads.length, 1, "Duplicate does not upload a second CV");

  const submitted2 = await multipart(job2Id, "draftsman1@example.test");
  assert.equal(submitted2.code, 201);
  const submitted3 = await multipart(job2Id, "draftsman2@example.test");
  assert.equal(submitted3.code, 201);

  // Verify Applications endpoint returns exact per-position breakdown (`jobCounts`)!
  const appsList = await call(applicationsListHandler, { headers: adminHeaders });
  assert.equal(appsList.code, 200);
  assert.equal(appsList.body.total, 3);
  assert.equal(appsList.body.allPositionsTotal, 3);
  const draftsmanCount = appsList.body.jobCounts.find((j) => j.id === job2Id);
  const salesCount = appsList.body.jobCounts.find((j) => j.id === jobId);
  assert.equal(draftsmanCount.count, 2);
  assert.equal(draftsmanCount.new_count, 2);
  assert.equal(salesCount.count, 1);

  // Also verify Jobs list includes application_count
  const adminJobsWithCounts = (await call(jobsHandler, { headers: adminHeaders })).body.jobs;
  assert.equal(
    adminJobsWithCounts.find((j) => j.id === job2Id).application_count,
    2
  );

  // Review & signed CV download
  const query = { id: submitted.body.id };
  const saved = await call(reviewHandler, {
    method: "PATCH",
    headers: adminHeaders,
    query,
    body: { status: "shortlisted", notes: "Test review" },
  });
  assert.equal(saved.body.application.status, "shortlisted");

  const cv = await call(cvHandler, {
    headers: { ...adminHeaders, host: "localhost:3000" },
    query,
  });
  assert.equal(cv.code, 200);
  assert.equal(cv.body.name, "CV update 29th Nov.pdf");
  const download = new URL(cv.body.url);
  assert.equal(download.origin, "http://localhost:3000");
  assert.ok(download.searchParams.get("signature"));

  const sampleBytes = Buffer.from("%PDF-1.7\nsample-cv-payload");
  const realFetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (String(url).includes("api.cloudinary.com/v1_1/test-cloud/raw/download")) {
      return new Response(sampleBytes, {
        status: 200,
        headers: {
          "content-type": "application/octet-stream",
          "content-disposition": 'attachment; filename="rh8nhfkrmtwm1hwykrlu0lv6m.pdf"',
        },
      });
    }
    return realFetch(url, init);
  });

  // 1) Immediate admin download preserves original uploaded cv_name (never Cloudinary temp ID)
  const directCv = await call(cvHandler, {
    headers: adminHeaders,
    query: { id: submitted.body.id, download: "1" },
  });
  assert.equal(directCv.code, 200);
  assert.equal(directCv.headers["Content-Type"], "application/pdf");
  assert.match(
    directCv.headers["Content-Disposition"],
    /filename="CV update 29th Nov\.pdf"/
  );
  assert.match(
    directCv.headers["Content-Disposition"],
    /filename\*=UTF-8''CV%20update%2029th%20Nov\.pdf/
  );
  assert.deepEqual(directCv.rawBody, sampleBytes);

  // 2) Shareable 5-minute signed link downloads without admin session and keeps original cv_name
  const signedCv = await call(cvHandler, {
    query: {
      id: submitted.body.id,
      download: download.searchParams.get("download"),
      expires_at: download.searchParams.get("expires_at"),
      signature: download.searchParams.get("signature"),
    },
  });
  assert.equal(signedCv.code, 200);
  assert.match(
    signedCv.headers["Content-Disposition"],
    /filename="CV update 29th Nov\.pdf"/
  );

  // 3) Tampered or expired signed link is rejected with 401
  const badSig = await call(cvHandler, {
    query: {
      id: submitted.body.id,
      download: "1",
      expires_at: download.searchParams.get("expires_at"),
      signature: "0".repeat(64),
    },
  });
  assert.equal(badSig.code, 401);

  assert.equal(
    resolveCvFilename("CV update 29th Nov", "recruitment/cvs/abc.docx"),
    "CV update 29th Nov.docx"
  );
  assert.match(
    buildContentDisposition("MAHFUJUR RAHAMAN CV ( MGI).pdf"),
    /filename\*=UTF-8''MAHFUJUR%20RAHAMAN%20CV%20%28%20MGI%29\.pdf/
  );
  assert.match(
    buildContentDisposition("আনন্দ সিভি.pdf"),
    /filename="cv\.pdf"; filename\*=UTF-8''%E0%A6%86%E0%A6%A8%E0%A6%A8%E0%A7%8D%E0%A6%A6/
  );

  // Overview stats
  const overview = await call(overviewHandler, { headers: adminHeaders });
  assert.equal(overview.body.stats.jobs, 2);
  assert.equal(overview.body.stats.applications, 3);

  // ZIP exports use the same filters, but never paginate the manifest or expose CV URLs.
  const manifest = { cv_manifest: "1", job_id: job2Id };
  assert.equal((await call(applicationsListHandler, { query: manifest })).code, 401);
  assert.equal((await call(applicationsListHandler, {
    headers: { authorization: "Bearer viewer" }, query: manifest,
  })).code, 403);
  const exportList = (filters) => call(applicationsListHandler, {
    headers: adminHeaders, query: { cv_manifest: "1", ...filters },
  });
  assert.equal((await exportList({})).code, 400);
  assert.equal((await exportList({ status: "unknown" })).code, 400);
  const shortlisted = await exportList({ status: "shortlisted" });
  assert.deepEqual(shortlisted.body.applications.map(a => a.id), [submitted.body.id]);
  assert.deepEqual(Object.keys(shortlisted.body.applications[0]).sort(), ["cv_bytes", "full_name", "id"]);
  await pglite.query(
    `INSERT INTO public.recruitment_applications
      (job_id,full_name,email,phone,address,education,experience,availability,consent_at,
       cv_url,cv_public_id,cv_name,cv_bytes)
     SELECT $1,'Batch ' || n,'batch' || n || '@example.test','123','Dhaka','SSC',
       '2 years','Now',now(),'https://example.test/cv','batch-' || n,'CV.pdf',100
     FROM generate_series(1, 25) n`,
    [job2Id]
  );
  const batch = await exportList({ ...manifest, page: "2", status: "new", search: "batch" });
  assert.equal(batch.body.applications.length, 25);
  assert.equal(new Set(batch.body.applications.map(a => a.id)).size, 25);
  assert.equal((await exportList(manifest)).body.applications.length, 27);
  assert.deepEqual((await exportList({ ...manifest, status: "shortlisted" })).body.applications, []);

  // Archive & permanent delete with durable CV cleanup retry
  await call(editJobHandler, {
    method: "DELETE",
    headers: adminHeaders,
    query: { id: jobId },
  });
  failDestroy = true;
  const purged = await call(editJobHandler, {
    method: "DELETE",
    headers: adminHeaders,
    query: { id: jobId, permanent: "true" },
    body: { confirmation: baseJob.title },
  });
  assert.equal(purged.code, 200);
  assert.equal(purged.body.cleanup.pending, 1);

  failDestroy = false;
  assert.equal(
    (await call(cleanupHandler, { method: "POST", headers: adminHeaders })).body
      .pending,
    0
  );
  assert.ok(destroyed.includes(uploads[0].options.public_id));
});
