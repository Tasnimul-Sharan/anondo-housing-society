import { apiHandler, database, requireAdmin } from "../../../../lib/recruitment/server.mjs";
import { validId, RequestError } from "../../../../lib/recruitment/validation.mjs";

export default apiHandler(["POST"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);
  const { id, direction, neighborId } = req.body || {};
  if (!["up", "down"].includes(direction)) throw new RequestError("Invalid move direction.");
  const { error } = await db.rpc("recruitment_move_admin_job", {
    target_id: validId(id), direction, expected_neighbor: neighborId == null ? null : validId(neighborId),
  });
  if (error?.code === "P0002") throw new RequestError("The job list has changed. Check the refreshed order and try again.", 409);
  if (error?.code === "PGRST202") throw new RequestError("Run supabase/recruitment-admin-job-order.sql before reordering jobs.", 503);
  if (error) throw error;
  res.status(200).json({ moved: true });
});
