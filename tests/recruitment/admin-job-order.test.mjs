import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("admin moves swap adjacent active jobs without updating jobs or public careers", async () => {
  const db = new PGlite();
  const schema = await readFile(new URL("../../db/schema.sql", import.meta.url), "utf8");
  const list = async () =>
    (
      await db.query(
        "SELECT id FROM recruitment_admin_jobs ORDER BY admin_sort_time DESC, admin_sort_id DESC"
      )
    ).rows.map((row) => row.id);
  const move = (id, dir, neighbor = null) =>
    db.query("SELECT recruitment_move_admin_job($1,$2,$3)", [id, dir, neighbor]);

  try {
    await db.exec(schema);
    await db.exec(`INSERT INTO recruitment_jobs(title,department,location,type,experience,description,status,created_at)
      SELECT 'Job ' || i, 'Sales','Dhaka','Full-time','1 year','Test',
        CASE WHEN i=4 THEN 'archived' ELSE 'published' END,
        '2026-01-01'::timestamptz + (i/2)*interval '1 day' FROM generate_series(1,24) i`);

    const snapshot = async () =>
      (await db.query("SELECT * FROM recruitment_jobs ORDER BY id")).rows;
    const publicRows = async () =>
      (
        await db.query(
          "SELECT * FROM recruitment_open_jobs ORDER BY created_at DESC, id DESC"
        )
      ).rows;

    const jobs = await snapshot();
    const publicBefore = await publicRows();
    const original = await list();
    assert.deepEqual(original, publicBefore.map((row) => row.id));

    await assert.rejects(move(original[0], "up"), /No matching/);
    await assert.rejects(move(original.at(-1), "down"), /No matching/);
    await assert.rejects(
      move(jobs.find((job) => job.status === "archived").id, "down"),
      /No matching/
    );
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

    await move(original[19], "up", original[20]);
    await move(original[0], "up", original[1]);
    assert.deepEqual(await list(), original);
  } finally {
    await db.close();
  }
});
