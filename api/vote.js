import { route, requireDevice } from "./_lib/http.js";
import { loadEvent, vote } from "./_lib/service.js";

export default route({
  POST: async ({ req, query, body }) => {
    const e = await loadEvent(query.code);
    await vote(e, requireDevice(req), body.speakerId || null);
  },
});
