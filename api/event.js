import { route, requireAdmin, isAdmin, deviceId } from "./_lib/http.js";
import { loadEvent, eventState, eventFields } from "./_lib/service.js";
import { store } from "./_lib/store.js";

export default route({
  GET: async ({ req, query }) => {
    const e = await loadEvent(query.code);
    return eventState(e, { device: deviceId(req), admin: isAdmin(req) && query.host === "1" });
  },
  PATCH: async ({ req, query, body }) => {
    requireAdmin(req);
    const e = await loadEvent(query.code);
    const patch = eventFields(body, { partial: true });
    if (patch.status === "ended") { patch.signups_open = false; patch.voting_open = false; }
    if (patch.winner_revealed) patch.voting_open = false;
    await store.updateEvent(e.id, patch);
    return eventState({ ...e, ...patch }, { admin: true });
  },
  DELETE: async ({ req, query }) => {
    requireAdmin(req);
    const e = await loadEvent(query.code);
    await store.deleteEvent(e.id);
    return { ok: true };
  },
});
