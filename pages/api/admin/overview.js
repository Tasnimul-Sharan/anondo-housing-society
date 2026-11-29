import { apiHandler, database, requireAdmin } from "../../../lib/recruitment/server.mjs";

export default apiHandler(["GET"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);

  const [jobStats, appStats, recentJobs, recentApps] = await Promise.all([
    db.query(`
      SELECT
        COUNT(*) FILTER (WHERE status <> 'archived')::int AS jobs,
        COUNT(*) FILTER (
          WHERE status = 'published'
            AND (deadline IS NULL OR deadline >= (now() AT TIME ZONE 'Asia/Dhaka')::date)
        )::int AS live
      FROM public.recruitment_jobs
    `),
    db.query(`
      SELECT
        COUNT(*)::int AS applications,
        COUNT(*) FILTER (WHERE status = 'new')::int AS new
      FROM public.recruitment_applications
    `),
    db.query(`
      SELECT
        j.*,
        COALESCE(a.app_count, 0)::int AS application_count
      FROM public.recruitment_jobs j
      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS app_count
        FROM public.recruitment_applications
        WHERE job_id = j.id
      ) a ON true
      WHERE j.status <> 'archived'
      ORDER BY j.created_at DESC
      LIMIT 5
    `),
    db.query(`
      SELECT
        a.id, a.full_name, a.status, a.created_at,
        jsonb_build_object('title', j.title) AS recruitment_jobs
      FROM public.recruitment_applications a
      INNER JOIN public.recruitment_jobs j ON j.id = a.job_id
      ORDER BY a.created_at DESC
      LIMIT 5
    `),
  ]);

  res.status(200).json({
    stats: {
      jobs: jobStats.rows[0]?.jobs ?? 0,
      live: jobStats.rows[0]?.live ?? 0,
      applications: appStats.rows[0]?.applications ?? 0,
      new: appStats.rows[0]?.new ?? 0,
    },
    jobs: recentJobs.rows,
    applications: recentApps.rows,
  });
});
