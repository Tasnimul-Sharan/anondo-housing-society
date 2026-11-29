import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { validateJob } from "../../lib/recruitment/validation.mjs";
import { formatJobAge, formatJobDate, JOB_DETAIL_LISTS } from "../../lib/recruitment/job-details.mjs";

const legacy = {
  title: "Sales Executive",
  department: "Sales",
  location: "Dhaka",
  experience: "2 to 3 years",
  description: "Context",
  type: "Full-time",
  status: "draft",
  responsibilities: [],
  requirements: [],
};

test("detailed job fields are normalized, bounded and optional for legacy callers", () => {
  const result = validateJob({
    ...legacy,
    vacancy: "10",
    age_min: "18",
    age_max: "35",
    education: [" MBA ", ""],
    freshers_allowed: true,
    published_date: "2026-09-05",
    workplace: " Work at office ",
    company_information: " About us ",
  });
  assert.equal(result.vacancy, 10);
  assert.equal(result.age_min, 18);
  assert.deepEqual(result.education, ["MBA"]);
  assert.equal(Object.hasOwn(result, "company_information"), false);
  assert.equal(result.workplace, "Work at office");
  assert.equal(Object.hasOwn(validateJob(legacy), "education"), false);
  assert.equal(Object.hasOwn(validateJob(legacy), "vacancy"), false);
  assert.equal(validateJob({ ...legacy, vacancy: "", age_min: null }).vacancy, null);
  for (const vacancy of [0, -1, 2.5, true, "1e3", [], {}, 100001]) {
    assert.throws(() => validateJob({ ...legacy, vacancy }), /Vacancy/);
  }
  assert.throws(() => validateJob({ ...legacy, age_min: 36, age_max: 35 }), /Maximum age/);
  assert.throws(() => validateJob({ ...legacy, age_max: 101 }), /Maximum age/);
  assert.throws(() => validateJob({ ...legacy, published_date: "2026-02-30" }), /published date/);
  assert.throws(() => validateJob({ ...legacy, freshers_allowed: "false" }), /freshers/);
  for (const [key] of JOB_DETAIL_LISTS) {
    assert.throws(() => validateJob({ ...legacy, [key]: "text" }), /30 items/);
    assert.throws(() => validateJob({ ...legacy, [key]: Array(31).fill("item") }), /30 items/);
    assert.throws(() => validateJob({ ...legacy, [key]: ["x".repeat(1001)] }), /1,000/);
  }
});

test("public date and age formatting handles date-only values and missing legacy fields", () => {
  assert.equal(formatJobDate("2026-10-05"), "05 Oct 2026");
  assert.equal(formatJobDate("2026-09-04T18:30:00Z"), "05 Sept 2026");
  assert.equal(formatJobDate(null), "Not specified");
  assert.equal(formatJobDate("invalid"), "Not specified");
  assert.equal(formatJobAge({ age_min: 18, age_max: 35 }), "18 to 35 years");
  assert.equal(formatJobAge({ age_min: 18 }), "18 years and above");
  assert.equal(formatJobAge({ age_max: 35 }), "Up to 35 years");
  assert.equal(formatJobAge({}), "Not specified");
});

test("Neon schema stores detailed job fields and sets default published_date on publish", async () => {
  const db = new PGlite();
  try {
    const schema = await readFile(new URL("../../db/schema.sql", import.meta.url), "utf8");
    await db.exec(schema);
    const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    await db.query(
      "INSERT INTO recruitment_jobs(id,title,department,location,type,experience,description,status) VALUES ($1,'Test job','Sales','Dhaka','Full-time','1 year','Original description','published')",
      [id]
    );
    const open = (await db.query("SELECT * FROM recruitment_open_jobs WHERE id = $1", [id]))
      .rows[0];
    assert.equal(open.description, "Original description");
    assert.ok(open.published_date);
    assert.deepEqual(open.education, []);
    await assert.rejects(
      db.query("UPDATE recruitment_jobs SET age_min=40, age_max=20 WHERE id=$1", [id]),
      /check constraint/
    );
  } finally {
    await db.close();
  }
});
