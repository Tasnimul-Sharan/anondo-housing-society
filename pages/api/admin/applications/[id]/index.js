import { apiHandler, database, requireAdmin } from "../../../../../lib/recruitment/server.mjs";
import {
  APPLICATION_STATUSES,
  RequestError,
  validId,
} from "../../../../../lib/recruitment/validation.mjs";

export default apiHandler(["GET", "PATCH"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);
  const id = validId(req.query.id);

  if (req.method === "PATCH") {
    if (!APPLICATION_STATUSES.includes(req.body?.status)) {
      throw new RequestError("Invalid application status.");
    }
    if (typeof req.body.notes !== "string" || req.body.notes.length > 10000) {
      throw new RequestError("Notes must be under 10,000 characters.");
    }
    const updated = await db.query(
      "UPDATE public.recruitment_applications SET status = $1, notes = $2 WHERE id = $3 RETURNING id",
      [req.body.status, req.body.notes.trim(), id]
    );
    if (!updated.rows.length) {
      throw new RequestError("Application not found.", 404);
    }
  }

  const { rows } = await db.query(
    `SELECT
       a.*,
       jsonb_build_object('title', j.title, 'department', j.department) AS recruitment_jobs
     FROM public.recruitment_applications a
     INNER JOIN public.recruitment_jobs j ON j.id = a.job_id
     WHERE a.id = $1
     LIMIT 1`,
    [id]
  );
  if (!rows.length) {
    throw new RequestError("Application not found.", 404);
  }
  res.status(200).json({ application: rows[0] });
});
