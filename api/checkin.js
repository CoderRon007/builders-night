import { route, requireDevice } from "./_lib/http.js";
import { loadEvent, checkIn } from "./_lib/service.js";

export default route({
  POST: async ({ req, query, body }) => {
    const e = await loadEvent(query.code);
    return { me: await checkIn(e, requireDevice(req), body) };
  },
});
