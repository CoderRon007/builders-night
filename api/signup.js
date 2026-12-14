import { route, requireDevice } from "./_lib/http.js";
import { loadEvent, signup, editOwnSignup, withdraw } from "./_lib/service.js";

export default route({
  POST: async ({ req, query, body }) => {
    const e = await loadEvent(query.code);
    const s = await signup(e, requireDevice(req), body);
    return { id: s.id };
  },
  PATCH: async ({ req, query, body }) => {
    const e = await loadEvent(query.code);
    await editOwnSignup(e, requireDevice(req), query.id, body);
  },
  DELETE: async ({ req, query }) => {
    const e = await loadEvent(query.code);
    await withdraw(e, requireDevice(req), query.id);
  },
});
