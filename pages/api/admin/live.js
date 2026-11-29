import { apiHandler, database, requireAdmin } from "../../../lib/recruitment/server.mjs";
import {
  adminApplicationsLiveQuery,
  getRealtimeServer,
} from "../../../lib/recruitment/realtime-server.mjs";

export default apiHandler(["POST"], async (req, res) => {
  const db = database();
  await requireAdmin(req, db);
  const rt = getRealtimeServer();
  if (!rt) {
    return res.status(200).json({ enabled: false });
  }
  const sealedQuery = await rt.server.seal({
    query: adminApplicationsLiveQuery(),
  });
  res.status(200).json({ enabled: true, url: rt.url, sealedQuery });
});
