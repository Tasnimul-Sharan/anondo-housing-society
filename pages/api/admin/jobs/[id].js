import { cleanupCVs, deletionSetupError } from "../../../../lib/recruitment/cv-cleanup.mjs";
import { apiHandler, database, requireAdmin } from "../../../../lib/recruitment/server.mjs";
import {
  isJobOpen,
  RequestError,
  validateJob,
  validId,
} from "../../../../lib/recruitment/validation.mjs";

export default apiHandler(["PATCH", "DELETE"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);
  const id = validId(req.query.id);

  if (req.method === "DELETE" && req.query.permanent === "true") {
    if (typeof req.body?.confirmation !== "string") {
      throw new RequestError("Type the job title to confirm permanent deletion.");
    }
    try {
      await db.query(
        "SELECT public.recruitment_permanently_delete_job($1, $2)",
        [id, req.body.confirmation]
      );
    } catch (error) {
      if (error?.code === "P0002") throw new RequestError("Job not found.", 404);
      if (error?.code === "23514") {
        throw new RequestError(
          "Only jobs in Trash can be permanently deleted.",
          409
        );
      }
      if (error?.code === "22023") {
        throw new RequestError("Type the exact job title to confirm.");
      }
      throw deletionSetupError(error);
    }
    let cleanup;
    try {
      cleanup = await cleanupCVs(db);
    } catch {
      cleanup = { pending: null };
    }
    return res.status(200).json({ deleted: true, cleanup });
  }

  if (req.method === "DELETE") {
    const { rows } = await db.query(
      "UPDATE public.recruitment_jobs SET status = 'archived' WHERE id = $1 RETURNING *",
      [id]
    );
    if (!rows.length) throw new RequestError("Job not found.", 404);
    return res.status(200).json({ job: rows[0] });
  }

  const currentRes = await db.query(
    "SELECT * FROM public.recruitment_jobs WHERE id = $1 LIMIT 1",
    [id]
  );
  if (!currentRes.rows.length) throw new RequestError("Job not found.", 404);
  const current = currentRes.rows[0];

  const update = validateJob(req.body);
  if (update.status === "published" && !isJobOpen(update)) {
    throw new RequestError(
      "Choose a current or future deadline before publishing."
    );
  }

  const merged = { ...current, ...update };
  const { rows } = await db.query(
    `UPDATE public.recruitment_jobs SET
       title = $1,
       department = $2,
       location = $3,
       type = $4,
       experience = $5,
       salary = $6,
       deadline = $7,
       description = $8,
       responsibilities = $9::jsonb,
       requirements = $10::jsonb,
       vacancy = $11,
       age_min = $12,
       age_max = $13,
       education = $14::jsonb,
       preferred_institutions = $15::jsonb,
       experience_industries = $16::jsonb,
       freshers_allowed = $17,
       skills = $18::jsonb,
       benefits = $19::jsonb,
       workplace = $20,
       published_date = $21,
       status = $22
     WHERE id = $23
     RETURNING *`,
    [
      merged.title,
      merged.department,
      merged.location,
      merged.type,
      merged.experience,
      merged.salary ?? "",
      merged.deadline ?? null,
      merged.description,
      JSON.stringify(merged.responsibilities ?? []),
      JSON.stringify(merged.requirements ?? []),
      merged.vacancy ?? null,
      merged.age_min ?? null,
      merged.age_max ?? null,
      JSON.stringify(merged.education ?? []),
      JSON.stringify(merged.preferred_institutions ?? []),
      JSON.stringify(merged.experience_industries ?? []),
      Boolean(merged.freshers_allowed),
      JSON.stringify(merged.skills ?? []),
      JSON.stringify(merged.benefits ?? []),
      merged.workplace ?? "",
      merged.published_date ?? null,
      merged.status,
      id,
    ]
  );
  res.status(200).json({ job: rows[0] });
});
