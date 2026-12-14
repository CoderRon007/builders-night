import { route, requireAdmin } from "./_lib/http.js";
import { loadEvent, eventState } from "./_lib/service.js";
import { hostAction } from "./_lib/host.js";
import { store } from "./_lib/store.js";

export default route({
  POST: async ({ req, query, body }) => {
    requireAdmin(req);
    const e = await loadEvent(query.code);
    await hostAction(e, body);
    return eventState(await store.getEventByCode(e.code), { admin: true });
  },
});
