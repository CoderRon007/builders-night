import crypto from "node:crypto";
import { store } from "./store.js";
import { HttpError } from "./http.js";

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const STATUSES = ["upcoming", "live", "ended"];
export const FORMATS = ["in_person", "virtual", "hybrid"];
const RECENT_DAYS = 3; // ended nights stay on the portal this long

export const newId = () => crypto.randomUUID();
function newCode() {
  let c = "";
  for (const b of crypto.randomBytes(6)) c += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return c;
}

export function normCode(code) {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const cleanMultiline = (v, max) => String(v ?? "").replace(/\r/g, "").trim().slice(0, max);
function cleanLink(v) {
  let s = clean(v, 200);
  if (!s) return "";
  if (/^@?[A-Za-z0-9-]{1,39}$/.test(s)) return "https://github.com/" + s.replace(/^@/, "");
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try { const u = new URL(s); return u.protocol.startsWith("http") ? u.toString() : ""; } catch { return ""; }
}
export function cleanEmail(v, { optional = false } = {}) {
  const s = String(v ?? "").trim().toLowerCase().slice(0, 254);
  if (!s && optional) return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) throw new HttpError(400, "Enter a valid email address");
  return s;
}
function cleanDate(v) {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new HttpError(400, "Invalid date");
  return d.toISOString();
}

export function speakerFields(body, { partial = false } = {}) {
  const out = {};
  if (!partial || "name" in body) out.name = clean(body.name, 60);
  if (!partial || "project" in body) out.project = clean(body.project, 80);
  if (!partial || "blurb" in body) out.blurb = cleanMultiline(body.blurb, 280);
  if (!partial || "link" in body) out.link = cleanLink(body.link);
  if ("email" in body) out.email = cleanEmail(body.email, { optional: true });
  if ("name" in out && !out.name) throw new HttpError(400, "Name is required");
  if ("project" in out && !out.project) throw new HttpError(400, "Tell us what you're demoing");
  return out;
}

export function eventFields(body, { partial = false } = {}) {
  const out = {};
  if (!partial || "title" in body) out.title = clean(body.title, 80);
  if (!partial || "starts_at" in body) out.starts_at = cleanDate(body.starts_at);
  if (!partial || "location" in body) out.location = clean(body.location, 120);
  if (!partial || "description" in body) out.description = cleanMultiline(body.description, 600);
  if (!partial || "prize" in body) out.prize = clean(body.prize, 120);
  if ("status" in body) {
    if (!STATUSES.includes(body.status)) throw new HttpError(400, "Invalid status");
    out.status = body.status;
  }
  if ("format" in body || !partial) {
    const fmt = body.format || "in_person";
    if (!FORMATS.includes(fmt)) throw new HttpError(400, "Invalid format");
    out.format = fmt;
  }
  for (const k of ["signups_open", "voting_open", "winner_revealed"]) if (k in body) out[k] = Boolean(body[k]);
  if ("title" in out && !out.title) throw new HttpError(400, "Title is required");
  return out;
}

export async function createEvent(body) {
  const fields = eventFields(body);
  for (let i = 0; i < 8; i++) {
    try {
      return await store.insertEvent({ id: newId(), code: newCode(), ...fields });
    } catch (e) {
      if (e.code !== "23505") throw e;
    }
  }
  throw new HttpError(500, "Could not allocate an event code");
}

export async function loadEvent(code) {
  const c = normCode(code);
  if (c.length !== 6) throw new HttpError(404, "That code doesn't look right. Codes are 6 characters.");
  const e = await store.getEventByCode(c);
  if (!e) throw new HttpError(404, "No Builders Night with that code");
  return e;
}

export function publicEventSummary(e) {
  const { id, current_speaker_id, ...rest } = e;
  return rest;
}

export async function portalEvents({ all = false } = {}) {
  const events = await store.listEvents();
  const cutoff = Date.now() - RECENT_DAYS * 864e5;
  const visible = all ? events : events.filter((e) => e.status !== "ended" || new Date(e.updated_at).getTime() > cutoff);
  const rank = { live: 0, upcoming: 1, ended: 2 };
  visible.sort((a, b) => {
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
    const ta = a.starts_at ? new Date(a.starts_at).getTime() : Infinity;
    const tb = b.starts_at ? new Date(b.starts_at).getTime() : Infinity;
    return a.status === "ended" ? tb - ta : ta - tb;
  });
  return visible;
}

export function orderSpeakers(speakers) {
  const by = (k) => (a, b) => String(a[k] || "").localeCompare(String(b[k] || ""));
  const queued = speakers.filter((s) => s.status === "queued").sort((a, b) => a.position - b.position || by("created_at")(a, b));
  const speaking = speakers.filter((s) => s.status === "speaking");
  const done = speakers.filter((s) => s.status === "done").sort(by("spoke_at"));
  const removed = speakers.filter((s) => s.status === "removed").sort(by("created_at"));
  return { queued, speaking, done, removed };
}

// Full room state. Admin sees everything; attendees see tallies only once the winner is revealed.
export async function eventState(e, { device = null, admin = false } = {}) {
  const [speakers, votes, attendees] = await Promise.all([store.listSpeakers(e.id), store.listVotes(e.id), store.listAttendees(e.id)]);
  const meRow = device ? attendees.find((a) => a.device_id === device) : null;
  const { queued, speaking, done, removed } = orderSpeakers(speakers);
  const tally = {};
  for (const v of votes) tally[v.speaker_id] = (tally[v.speaker_id] || 0) + 1;
  const showTally = admin || e.winner_revealed;
  const view = (s) => ({
    id: s.id, name: s.name, project: s.project, blurb: s.blurb, link: s.link, status: s.status, spoke_at: s.spoke_at,
    mine: Boolean(device && s.device_id === device),
    email: admin ? s.email || attendees.find((a) => a.device_id && a.device_id === s.device_id)?.email || "" : undefined,
    votes: showTally ? tally[s.id] || 0 : undefined,
  });
  const current = speaking[0] || null;
  const eligible = [...done, ...speaking];
  const leaderboard = showTally
    ? eligible.map((s) => ({ id: s.id, name: s.name, project: s.project, votes: tally[s.id] || 0 }))
        .filter((s) => s.votes > 0)
        .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name))
    : null;
  const mine = device ? queued.find((s) => s.device_id === device) : null;
  return {
    event: admin ? e : publicEventSummary(e),
    current: current && view(current),
    queue: queued.map(view),
    done: done.map(view),
    removed: admin ? removed.map(view) : undefined,
    eligible: eligible.map(view),
    totalVotes: votes.length,
    myVote: device ? votes.find((v) => v.device_id === device)?.speaker_id || null : null,
    mySignup: mine ? view(mine) : null,
    leaderboard,
    me: meRow ? { name: meRow.name, email: meRow.email, attendance: meRow.attendance || "" } : null,
    inRoomCount: admin ? attendees.filter((a) => a.attendance !== "online").length : undefined,
    onlineCount: admin ? attendees.filter((a) => a.attendance === "online").length : undefined,
    attendeeCount: admin ? attendees.length : undefined,
    optInCount: admin ? attendees.filter((a) => a.opt_in).length : undefined,
    serverTime: new Date().toISOString(),
  };
}

export const nextPos = (list) => (list.length ? Math.max(...list.map((s) => s.position)) + 1 : 1);
export const topPos = (list) => (list.length ? Math.min(...list.map((s) => s.position)) - 1 : 1);

export async function signup(e, device, body) {
  if (e.status === "ended") throw new HttpError(400, "This Builders Night has ended");
  if (!e.signups_open) throw new HttpError(400, "Sign-ups are closed for this night");
  const me = await requireCheckIn(e, device);
  const speakers = await store.listSpeakers(e.id);
  if (speakers.some((s) => s.device_id === device && s.status === "queued")) throw new HttpError(400, "You're already on the list. Edit or withdraw your spot instead.");
  if (speakers.filter((s) => s.status !== "removed").length >= 200) throw new HttpError(400, "The list is full");
  const fields = speakerFields(body);
  const queued = speakers.filter((s) => s.status === "queued");
  return store.insertSpeaker({ id: newId(), event_id: e.id, ...fields, email: me.email, status: "queued", position: nextPos(queued), device_id: device });
}

async function ownSpeaker(e, device, id) {
  const s = (await store.listSpeakers(e.id)).find((x) => x.id === id);
  if (!s || s.device_id !== device) throw new HttpError(404, "Spot not found");
  if (s.status !== "queued") throw new HttpError(400, "You can only change your spot before you go on");
  return s;
}

export async function editOwnSignup(e, device, id, body) {
  const s = await ownSpeaker(e, device, id);
  const { email: _email, ...rest } = body; // attendees can't change the email they checked in with
  await store.updateSpeaker(s.id, speakerFields(rest, { partial: true }));
}

export async function withdraw(e, device, id) {
  const s = await ownSpeaker(e, device, id);
  await store.deleteSpeaker(s.id);
}

export async function vote(e, device, speakerId) {
  if (!e.voting_open) throw new HttpError(400, "Voting isn't open");
  await requireCheckIn(e, device);
  if (!speakerId) return store.setVote(e.id, device, null);
  const s = (await store.listSpeakers(e.id)).find((x) => x.id === speakerId);
  if (!s || !["done", "speaking"].includes(s.status)) throw new HttpError(400, "You can only vote for demos that have been shown");
  if (s.device_id && s.device_id === device) throw new HttpError(400, "Nice try. You can't vote for your own demo.");
  await store.setVote(e.id, device, speakerId);
}

// ---------- Attendee check-in ----------
async function requireCheckIn(e, device) {
  const me = (await store.listAttendees(e.id)).find((a) => a.device_id === device);
  if (!me) throw new HttpError(403, "Check in with your name and email first");
  return me;
}

export async function checkIn(e, device, body) {
  const name = clean(body.name, 60);
  if (!name) throw new HttpError(400, "Name is required");
  const email = cleanEmail(body.email);
  const fmt = e.format || "in_person";
  let attendance = fmt === "virtual" ? "online" : "in_room";
  if (fmt === "hybrid") {
    if (!["in_room", "online"].includes(body.attendance)) throw new HttpError(400, "Pick whether you're in the room or online");
    attendance = body.attendance;
  }
  const a = await store.upsertAttendee({ id: newId(), event_id: e.id, device_id: device, name, email, opt_in: Boolean(body.opt_in), attendance });
  return { name: a.name, email: a.email, attendance: a.attendance };
}

// One row per person: attendance + participation, for the host's CSV export.
export async function attendeeReport(e) {
  const [attendees, speakers, votes] = await Promise.all([store.listAttendees(e.id), store.listSpeakers(e.id), store.listVotes(e.id)]);
  const live = speakers.filter((s) => s.status !== "removed");
  const byId = Object.fromEntries(speakers.map((s) => [s.id, s]));
  const rows = attendees.map((a) => {
    const talk = live.find((s) => s.device_id && s.device_id === a.device_id);
    const v = votes.find((x) => x.device_id === a.device_id);
    return {
      name: a.name, email: a.email, attendance: a.attendance === "online" ? "Online" : "In the room", checked_in_at: a.created_at, opt_in: a.opt_in,
      signed_up: Boolean(talk), project: talk?.project || "", demoed: Boolean(talk && ["done", "speaking"].includes(talk.status)),
      voted: Boolean(v), voted_for: v ? byId[v.speaker_id]?.name || "" : "",
    };
  });
  // Walk-ins the host added who never checked in on a device.
  for (const s of live.filter((s) => !s.device_id || !attendees.some((a) => a.device_id === s.device_id))) {
    rows.push({ name: s.name, email: s.email || "", attendance: e.format === "virtual" ? "Online" : "", checked_in_at: "", opt_in: false, signed_up: true, project: s.project, demoed: ["done", "speaking"].includes(s.status), voted: false, voted_for: "" });
  }
  return rows;
}
