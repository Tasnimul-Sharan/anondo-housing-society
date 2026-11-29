import { apiHandler } from "../../../lib/recruitment/server.mjs";
import {
  getRealtimeServer,
  publicJobsLiveQuery,
} from "../../../lib/recruitment/realtime-server.mjs";

export default apiHandler(["POST"], async (_req, res) => {
  const rt = getRealtimeServer();
  if (!rt) {
    return res.status(200).json({ enabled: false });
  }
  const sealedQuery = await rt.server.seal({ query: publicJobsLiveQuery() });
  res.status(200).json({ enabled: true, url: rt.url, sealedQuery });
});
