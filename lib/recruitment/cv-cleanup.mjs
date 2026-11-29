import { mediaStore } from "./server.mjs";
import { RequestError } from "./validation.mjs";

export function deletionSetupError(error) {
  if (["42P01", "42883"].includes(error?.code)) {
    return new RequestError(
      "Permanent deletion needs a database update. Run `npm run db:migrate`.",
      503
    );
  }
  return error;
}

export async function cleanupCVs(db) {
  let rows;
  try {
    ({ rows } = await db.query(
      "SELECT public_id FROM public.recruitment_cv_deletions ORDER BY created_at ASC LIMIT 20"
    ));
  } catch (err) {
    throw deletionSetupError(err);
  }

  let cleaned = 0;
  if (rows.length) {
    const media = mediaStore();
    for (const item of rows) {
      try {
        const result = await media.uploader.destroy(item.public_id, {
          resource_type: "raw",
          type: "authenticated",
          invalidate: true,
        });
        if (!["ok", "not found"].includes(result.result)) continue;
        await db.query(
          "DELETE FROM public.recruitment_cv_deletions WHERE public_id = $1",
          [item.public_id]
        );
        cleaned++;
      } catch {
        // Retain failed IDs queued for later retry.
      }
    }
  }

  const pendingRes = await db.query(
    "SELECT COUNT(*)::int AS count FROM public.recruitment_cv_deletions"
  );
  return { cleaned, pending: pendingRes.rows[0]?.count ?? 0 };
}
