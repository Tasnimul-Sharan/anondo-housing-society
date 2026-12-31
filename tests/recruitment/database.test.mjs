import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { neonConfig } from "@neondatabase/serverless";
import { database } from "../../lib/recruitment/db.mjs";

test("development Neon queries use HTTPS and preserve pg date and row formats", async (t) => {
  const { NODE_ENV, DATABASE_URL } = process.env;
  const previousFetch = neonConfig.fetchFunction;
  t.after(() => {
    neonConfig.fetchFunction = previousFetch;
    for (const [name, value] of Object.entries({ NODE_ENV, DATABASE_URL })) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  process.env.NODE_ENV = "development";
  process.env.DATABASE_URL = "postgresql://test:test@ep-fake.us-east-1.aws.neon.tech/neondb";
  neonConfig.fetchFunction = async (url, init) => {
    assert.equal(new URL(url).protocol, "https:");
    assert.equal(init.cache, "no-store");
    assert.deepEqual(JSON.parse(init.body).params, ["2026-12-30"]);
    return Response.json({
      fields: [
        { name: "deadline", dataTypeID: 1082 },
        { name: "created_at", dataTypeID: 1184 },
      ],
      rows: [["2026-12-30", "2026-12-27 21:00:00+00"]],
      rowCount: 1,
    });
  };
  const result = await database().query("SELECT $1::date AS deadline, now() AS created_at", ["2026-12-30"]);
  assert.equal(result.rowCount, 1);
  assert.deepEqual(result.rows[0], {
    deadline: "2026-12-30",
    created_at: "2026-12-27T21:00:00.000Z",
  });
});

test("Neon Lakebase Postgres schema enforces duplicate prevention, deadlines, rate limits, and permanent deletion", async () => {
  const db = new PGlite();
  try {
    const sql = await readFile(new URL("../../db/schema.sql", import.meta.url), "utf8");
    await db.exec(sql);
    await db.exec(sql); // Idempotent re-run check

    const job = (
      await db.query(
        `INSERT INTO public.recruitment_jobs(title,department,location,type,experience,description,status)
         VALUES ('Test job','Sales','Dhaka','Full-time','1 year','Test','published')
         RETURNING id`
      )
    ).rows[0];

    assert.equal((await db.query("SELECT * FROM public.recruitment_open_jobs")).rows.length, 1);

    const insert = `INSERT INTO public.recruitment_applications(
      job_id,full_name,email,phone,address,education,experience,availability,
      consent_at,cv_url,cv_public_id,cv_name,cv_bytes
    ) VALUES ($1,'Test Applicant',$2,'01700000000','Dhaka','BBA','Fresh graduate','Now',now(),'https://example.test/private',$3,'cv.pdf',200)`;

    await db.query(insert, [job.id, "applicant@example.test", "first"]);
    await assert.rejects(
      db.query(insert, [job.id, "applicant@example.test", "duplicate"]),
      /unique constraint/
    );

    await db.query(
      "UPDATE public.recruitment_jobs SET deadline = (now() AT TIME ZONE 'Asia/Dhaka')::date - 1 WHERE id = $1",
      [job.id]
    );
    assert.equal((await db.query("SELECT * FROM public.recruitment_open_jobs")).rows.length, 0);
    await assert.rejects(
      db.query(insert, [job.id, "new@example.test", "expired"]),
      /not accepting/
    );

    await db.query(
      "UPDATE public.recruitment_jobs SET deadline = NULL, status = 'closed' WHERE id = $1",
      [job.id]
    );
    await assert.rejects(
      db.query(insert, [job.id, "new@example.test", "closed"]),
      /not accepting/
    );
    assert.equal((await db.query("SELECT * FROM public.recruitment_applications")).rows.length, 1);

    for (let attempt = 1; attempt <= 11; attempt++) {
      const result = await db.query(
        "SELECT public.recruitment_take_rate_limit('test-ip') AS allowed"
      );
      assert.equal(result.rows[0].allowed, attempt <= 10);
    }
    await db.exec("UPDATE public.recruitment_rate_limits SET expires_at = now() - interval '1 second'");
    assert.equal(
      (await db.query("SELECT public.recruitment_take_rate_limit('test-ip') AS allowed"))
        .rows[0].allowed,
      true
    );

    await assert.rejects(
      db.query("SELECT public.recruitment_permanently_delete_job($1, 'Test job')", [job.id]),
      /Only jobs in Trash/
    );
    await db.query("UPDATE public.recruitment_jobs SET status = 'archived' WHERE id = $1", [
      job.id,
    ]);
    await assert.rejects(
      db.query("SELECT public.recruitment_permanently_delete_job($1, 'wrong')", [job.id]),
      /exact job title/
    );
    await db.query("SELECT public.recruitment_permanently_delete_job($1, 'Test job')", [
      job.id,
    ]);
    assert.equal((await db.query("SELECT * FROM public.recruitment_jobs")).rows.length, 0);
    assert.equal(
      (await db.query("SELECT * FROM public.recruitment_applications")).rows.length,
      0
    );
    assert.equal(
      (await db.query("SELECT public_id FROM public.recruitment_cv_deletions")).rows[0]
        .public_id,
      "first"
    );
  } finally {
    await db.close();
  }
});
