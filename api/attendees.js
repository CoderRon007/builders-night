import { route, requireAdmin } from "./_lib/http.js";
import { loadEvent, attendeeReport } from "./_lib/service.js";

export default route({
  GET: async ({ req, query }) => {
    requireAdmin(req);
    const e = await loadEvent(query.code);
    return { event: { code: e.code, title: e.title, starts_at: e.starts_at }, rows: await attendeeReport(e) };
  },
});
