import { route, requireAdmin, isAdmin } from "./_lib/http.js";
import { portalEvents, createEvent, publicEventSummary } from "./_lib/service.js";

export default route({
  // Public portal list (live, upcoming, recently ended). ?all=1 for the admin.
  GET: async ({ req, query }) => {
    const admin = isAdmin(req);
    const events = await portalEvents({ all: admin && query.all === "1" });
    return { events: events.map((e) => (admin ? e : publicEventSummary(e))) };
  },
  POST: async ({ req, body }) => {
    requireAdmin(req);
    return { event: await createEvent(body) };
  },
});
