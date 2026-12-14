import { store } from "./store.js";
import { HttpError } from "./http.js";
import { orderSpeakers, speakerFields, newId, nextPos, topPos } from "./service.js";

const nowIso = () => new Date().toISOString();

// Host (admin) queue controls.
export async function hostAction(e, body) {
  const action = String(body.action || "");
  const speakers = await store.listSpeakers(e.id);
  const { queued, speaking } = orderSpeakers(speakers);
  const find = (id) => {
    const s = speakers.find((x) => x.id === id);
    if (!s) throw new HttpError(404, "Speaker not found");
    return s;
  };
  const finishCurrent = async () => {
    for (const s of speaking) await store.updateSpeaker(s.id, { status: "done", spoke_at: s.spoke_at || nowIso() });
  };
  const goLive = e.status === "upcoming" ? { status: "live" } : {};
  const clearIfCurrent = async (s) => {
    if (s.status === "speaking") await store.updateEvent(e.id, { current_speaker_id: null });
  };
  const others = (s) => queued.filter((x) => x.id !== s.id);

  switch (action) {
    case "next": {
      await finishCurrent();
      const nxt = queued[0];
      if (nxt) await store.updateSpeaker(nxt.id, { status: "speaking", spoke_at: nowIso() });
      await store.updateEvent(e.id, { current_speaker_id: nxt ? nxt.id : null, ...goLive });
      return;
    }
    case "start": {
      const s = find(body.id);
      if (s.status === "speaking") return;
      await finishCurrent();
      await store.updateSpeaker(s.id, { status: "speaking", spoke_at: nowIso() });
      await store.updateEvent(e.id, { current_speaker_id: s.id, ...goLive });
      return;
    }
    case "finish": {
      await finishCurrent();
      await store.updateEvent(e.id, { current_speaker_id: null });
      return;
    }
    case "move": {
      const s = find(body.id);
      if (s.status !== "queued") throw new HttpError(400, "Only queued speakers can be moved");
      const i = queued.findIndex((x) => x.id === s.id);
      const j = body.dir === "up" ? i - 1 : i + 1;
      if (j < 0 || j >= queued.length) return;
      const order = queued.map((x) => x.id);
      [order[i], order[j]] = [order[j], order[i]];
      for (let k = 0; k < order.length; k++) {
        const sp = queued.find((x) => x.id === order[k]);
        if (sp.position !== k + 1) await store.updateSpeaker(sp.id, { position: k + 1 });
      }
      return;
    }
    case "top": {
      const s = find(body.id);
      await store.updateSpeaker(s.id, { status: "queued", position: topPos(others(s)), spoke_at: null });
      await clearIfCurrent(s);
      return;
    }
    case "bottom":
    case "requeue":
    case "restore": {
      const s = find(body.id);
      await store.updateSpeaker(s.id, { status: "queued", position: nextPos(others(s)), spoke_at: null });
      if (action === "requeue") await store.clearVotes(e.id, s.id);
      await clearIfCurrent(s);
      return;
    }
    case "remove": {
      const s = find(body.id);
      await store.updateSpeaker(s.id, { status: "removed" });
      await store.clearVotes(e.id, s.id);
      await clearIfCurrent(s);
      return;
    }
    case "delete": {
      const s = find(body.id);
      await store.deleteSpeaker(s.id);
      await clearIfCurrent(s);
      return;
    }
    case "edit": {
      const s = find(body.id);
      await store.updateSpeaker(s.id, speakerFields(body, { partial: true }));
      return;
    }
    case "replace": {
      // Put someone else into this exact slot; the original moves to "Removed" so it can be restored.
      const s = find(body.id);
      if (!["queued", "speaking"].includes(s.status)) throw new HttpError(400, "Only queued or current speakers can be replaced");
      const fields = speakerFields(body);
      const speakingNow = s.status === "speaking";
      const created = await store.insertSpeaker({
        id: newId(), event_id: e.id, ...fields,
        status: s.status, position: s.position, device_id: null, spoke_at: speakingNow ? nowIso() : null,
      });
      await store.updateSpeaker(s.id, { status: "removed" });
      await store.clearVotes(e.id, s.id);
      if (speakingNow) await store.updateEvent(e.id, { current_speaker_id: created.id });
      return;
    }
    case "add": {
      const fields = speakerFields(body);
      await store.insertSpeaker({ id: newId(), event_id: e.id, ...fields, status: "queued", position: body.top ? topPos(queued) : nextPos(queued), device_id: null });
      return;
    }
    case "reset_votes": {
      await store.clearVotes(e.id);
      await store.updateEvent(e.id, { winner_revealed: false });
      return;
    }
    default:
      throw new HttpError(400, "Unknown action");
  }
}
