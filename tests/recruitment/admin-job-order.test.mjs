import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("admin moves swap adjacent active jobs without updating jobs or public careers", async () => {
  const db = new PGlite();
  const sql = name => readFile(new URL(`../../supabase/${name}.sql`, import.meta.url), "utf8");
  const list = async () => (await db.query("select id from recruitment_admin_jobs order by admin_sort_time desc, admin_sort_id desc")).rows.map(row => row.id);
  const move = (id, dir, neighbor = null) => db.query("select recruitment_move_admin_job($1,$2,$3)", [id, dir, neighbor]);
  try {
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key,email text);");
    await db.exec(await sql("recruitment"));
    await db.exec(await sql("recruitment-job-details"));
    // Introduce ties and enough rows to move across a 20-row page boundary.
    await db.exec(`insert into recruitment_jobs(title,department,location,type,experience,description,status,created_at)
      select 'Job ' || i, 'Sales','Dhaka','Full-time','1 year','Test',
        case when i=4 then 'archived' else 'published' end,
        '2026-01-01'::timestamptz + (i/2)*interval '1 day' from generate_series(1,24) i`);
    const snapshot = async () => (await db.query("select * from recruitment_jobs order by id")).rows;
    const publicRows = async () => (await db.query("select * from recruitment_open_jobs order by created_at desc, id desc")).rows;
    const jobs = await snapshot(), publicBefore = await publicRows();
    const migration = await sql("recruitment-admin-job-order");
    await db.exec(migration);
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      await assert.rejects(list(), /permission denied/);
      await assert.rejects(move(jobs[0].id, "down"), /permission denied/);
      await db.exec("reset role");
    }
    await db.exec("set role service_role");
    const original = await list();
    assert.deepEqual(original, publicBefore.map(row => row.id));
    await assert.rejects(move(original[0], "up"), /No matching/);
    await assert.rejects(move(original.at(-1), "down"), /No matching/);
    await assert.rejects(move(jobs.find(job => job.status === "archived").id, "down"), /No matching/);
    await assert.rejects(move(original[0], "sideways"), /Invalid move/);
    await assert.rejects(move(original[0], "down", original[2]), /No matching/);
    await move(original[0], "down", original[1]);
    const expected = original.slice();
    [expected[0], expected[1]] = [expected[1], expected[0]];
    await move(original[19], "down");
    [expected[19], expected[20]] = [expected[20], expected[19]];
    assert.deepEqual(await list(), expected);
    assert.deepEqual(await publicRows(), publicBefore);
    assert.deepEqual(await snapshot(), jobs);
    await db.exec("reset role");
    await db.exec(migration);
    assert.deepEqual(await list(), expected);
    await move(original[19], "up", original[20]);
    await move(original[0], "up", original[1]);
    assert.deepEqual(await list(), original);
    const newId = (await db.query("insert into recruitment_jobs(title,department,location,type,experience,description,created_at) values ('New','IT','Dhaka','Full-time','1 year','Test','2030-01-01') returning id")).rows[0].id;
    assert.deepEqual(await list(), [newId, ...original]);
    await db.query("delete from recruitment_jobs where id=$1", [original[0]]);
    assert.equal((await db.query("select count(*)::int as n from recruitment_admin_job_order where job_id=$1", [original[0]])).rows[0].n, 0);
  } finally { await db.close(); }
});
