// Storage layer. Uses Postgres when DATABASE_URL / POSTGRES_URL is set (Vercel + Neon),
// otherwise an in-memory store persisted to .data/dev.json for local development.
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

// Vercel's Neon integration sets DATABASE_URL / POSTGRES_URL, or PREFIX_DATABASE_URL when a custom prefix was chosen.
function findDbUrl() {
  const env = process.env;
  if (env.DATABASE_URL || env.POSTGRES_URL) return env.DATABASE_URL || env.POSTGRES_URL;
  const key = Object.keys(env).sort().find((k) => /(^|_)(DATABASE_URL|POSTGRES_URL)$/.test(k) && env[k]);
  return key ? env[key] : "";
}
const url = findDbUrl();

export const hasDb = () => Boolean(url);

const SCHEMA = `
CREATE TABLE IF NOT EXISTS bn_events (
  id text PRIMARY KEY,
  code text UNIQUE NOT NULL,
  title text NOT NULL,
  starts_at timestamptz,
  location text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'upcoming',
  signups_open boolean NOT NULL DEFAULT true,
  voting_open boolean NOT NULL DEFAULT false,
  winner_revealed boolean NOT NULL DEFAULT false,
  current_speaker_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS bn_speakers (
  id text PRIMARY KEY,
  event_id text NOT NULL REFERENCES bn_events(id) ON DELETE CASCADE,
  name text NOT NULL,
  project text NOT NULL,
  blurb text NOT NULL DEFAULT '',
  link text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'queued',
  position double precision NOT NULL DEFAULT 0,
  device_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  spoke_at timestamptz
);
CREATE INDEX IF NOT EXISTS bn_speakers_event_idx ON bn_speakers (event_id);
ALTER TABLE bn_speakers ADD COLUMN IF NOT EXISTS email text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS bn_attendees (
  id text PRIMARY KEY,
  event_id text NOT NULL REFERENCES bn_events(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  opt_in boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, device_id)
);
CREATE INDEX IF NOT EXISTS bn_attendees_event_idx ON bn_attendees (event_id);
ALTER TABLE bn_events ADD COLUMN IF NOT EXISTS format text NOT NULL DEFAULT 'in_person';
ALTER TABLE bn_events ADD COLUMN IF NOT EXISTS prize text NOT NULL DEFAULT '';
ALTER TABLE bn_attendees ADD COLUMN IF NOT EXISTS attendance text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS bn_votes (
  event_id text NOT NULL REFERENCES bn_events(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  speaker_id text NOT NULL REFERENCES bn_speakers(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, device_id)
);
`;

const EVENT_COLS = ["code", "title", "format", "starts_at", "location", "description", "prize", "status", "signups_open", "voting_open", "winner_revealed", "current_speaker_id"];
const SPEAKER_COLS = ["name", "email", "project", "blurb", "link", "status", "position", "device_id", "spoke_at"];

const iso = (v) => (v instanceof Date ? v.toISOString() : v ?? null);
const normEvent = (r) => r && { ...r, starts_at: iso(r.starts_at), created_at: iso(r.created_at), updated_at: iso(r.updated_at) };
const normSpeaker = (r) => r && { ...r, position: Number(r.position), created_at: iso(r.created_at), spoke_at: iso(r.spoke_at) };

// ---------- Postgres ----------
let pool = null;
let ready = null;
async function db() {
  if (!pool) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    pool = new pg.Pool({ connectionString: url, max: 3, ssl: local ? false : { rejectUnauthorized: false } });
  }
  if (!ready) ready = pool.query(SCHEMA).catch((e) => { ready = null; throw e; });
  await ready;
  return pool;
}

function pick(obj, cols) {
  return Object.keys(obj).filter((k) => cols.includes(k));
}

const normAttendee = (r) => r && { ...r, created_at: iso(r.created_at) };

const pgStore = {
  async listAttendees(eventId) {
    const p = await db();
    const { rows } = await p.query("SELECT * FROM bn_attendees WHERE event_id = $1 ORDER BY created_at", [eventId]);
    return rows.map(normAttendee);
  },
  async upsertAttendee(a) {
    const p = await db();
    const { rows } = await p.query(
      `INSERT INTO bn_attendees (id, event_id, device_id, name, email, opt_in, attendance) VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (event_id, device_id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email, opt_in = EXCLUDED.opt_in, attendance = EXCLUDED.attendance RETURNING *`,
      [a.id, a.event_id, a.device_id, a.name, a.email, a.opt_in, a.attendance || ""]
    );
    return normAttendee(rows[0]);
  },
  async listEvents() {
    const p = await db();
    const { rows } = await p.query("SELECT * FROM bn_events ORDER BY starts_at DESC NULLS LAST, created_at DESC LIMIT 200");
    return rows.map(normEvent);
  },
  async getEventByCode(code) {
    const p = await db();
    const { rows } = await p.query("SELECT * FROM bn_events WHERE code = $1", [code]);
    return normEvent(rows[0]) || null;
  },
  async insertEvent(e) {
    const p = await db();
    const keys = ["id", ...pick(e, EVENT_COLS)];
    const { rows } = await p.query(
      `INSERT INTO bn_events (${keys.join(",")}) VALUES (${keys.map((_, i) => "$" + (i + 1)).join(",")}) RETURNING *`,
      keys.map((k) => e[k])
    );
    return normEvent(rows[0]);
  },
  async updateEvent(id, patch) {
    const p = await db();
    const keys = pick(patch, EVENT_COLS);
    if (!keys.length) return;
    await p.query(
      `UPDATE bn_events SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")}, updated_at = now() WHERE id = $1`,
      [id, ...keys.map((k) => patch[k])]
    );
  },
  async deleteEvent(id) {
    const p = await db();
    await p.query("DELETE FROM bn_events WHERE id = $1", [id]);
  },
  async listSpeakers(eventId) {
    const p = await db();
    const { rows } = await p.query("SELECT * FROM bn_speakers WHERE event_id = $1", [eventId]);
    return rows.map(normSpeaker);
  },
  async insertSpeaker(s) {
    const p = await db();
    const keys = ["id", "event_id", ...pick(s, SPEAKER_COLS)];
    const { rows } = await p.query(
      `INSERT INTO bn_speakers (${keys.join(",")}) VALUES (${keys.map((_, i) => "$" + (i + 1)).join(",")}) RETURNING *`,
      keys.map((k) => s[k])
    );
    return normSpeaker(rows[0]);
  },
  async updateSpeaker(id, patch) {
    const p = await db();
    const keys = pick(patch, SPEAKER_COLS);
    if (!keys.length) return;
    await p.query(`UPDATE bn_speakers SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")} WHERE id = $1`, [id, ...keys.map((k) => patch[k])]);
  },
  async deleteSpeaker(id) {
    const p = await db();
    await p.query("DELETE FROM bn_speakers WHERE id = $1", [id]);
  },
  async listVotes(eventId) {
    const p = await db();
    const { rows } = await p.query("SELECT event_id, device_id, speaker_id FROM bn_votes WHERE event_id = $1", [eventId]);
    return rows;
  },
  async setVote(eventId, deviceId, speakerId) {
    const p = await db();
    if (!speakerId) {
      await p.query("DELETE FROM bn_votes WHERE event_id = $1 AND device_id = $2", [eventId, deviceId]);
      return;
    }
    await p.query(
      `INSERT INTO bn_votes (event_id, device_id, speaker_id) VALUES ($1, $2, $3)
       ON CONFLICT (event_id, device_id) DO UPDATE SET speaker_id = EXCLUDED.speaker_id, created_at = now()`,
      [eventId, deviceId, speakerId]
    );
  },
  async clearVotes(eventId, speakerId) {
    const p = await db();
    if (speakerId) await p.query("DELETE FROM bn_votes WHERE event_id = $1 AND speaker_id = $2", [eventId, speakerId]);
    else await p.query("DELETE FROM bn_votes WHERE event_id = $1", [eventId]);
  },
};

// ---------- Local in-memory store (dev only) ----------
const FILE = path.join(process.cwd(), ".data", "dev.json");
let mem = null;
function load() {
  if (mem) return mem;
  try { mem = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { mem = { events: [], speakers: [], votes: [] }; }
  mem.attendees ||= [];
  return mem;
}
function save() {
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(mem, null, 2)); } catch {}
}
const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
const now = () => new Date().toISOString();

const memStore = {
  async listAttendees(eventId) {
    return clone(load().attendees.filter((a) => a.event_id === eventId));
  },
  async upsertAttendee(a) {
    const m = load();
    const cur = m.attendees.find((x) => x.event_id === a.event_id && x.device_id === a.device_id);
    if (cur) Object.assign(cur, { name: a.name, email: a.email, opt_in: a.opt_in, attendance: a.attendance || "" });
    else m.attendees.push({ ...a, created_at: now() });
    save();
    return clone(cur || m.attendees[m.attendees.length - 1]);
  },
  async listEvents() {
    return clone(load().events).sort((a, b) => String(b.starts_at || "").localeCompare(String(a.starts_at || "")));
  },
  async getEventByCode(code) {
    return clone(load().events.find((e) => e.code === code)) || null;
  },
  async insertEvent(e) {
    const m = load();
    if (m.events.some((x) => x.code === e.code)) throw Object.assign(new Error("duplicate code"), { code: "23505" });
    const row = { format: "in_person", location: "", description: "", prize: "", status: "upcoming", signups_open: true, voting_open: false, winner_revealed: false, current_speaker_id: null, starts_at: null, ...e, created_at: now(), updated_at: now() };
    m.events.push(row); save();
    return clone(row);
  },
  async updateEvent(id, patch) {
    const e = load().events.find((x) => x.id === id);
    if (e) { for (const k of pick(patch, EVENT_COLS)) e[k] = patch[k]; e.updated_at = now(); save(); }
  },
  async deleteEvent(id) {
    const m = load();
    m.events = m.events.filter((e) => e.id !== id);
    m.speakers = m.speakers.filter((s) => s.event_id !== id);
    m.attendees = m.attendees.filter((a) => a.event_id !== id);
    m.votes = m.votes.filter((v) => v.event_id !== id);
    save();
  },
  async listSpeakers(eventId) {
    return clone(load().speakers.filter((s) => s.event_id === eventId));
  },
  async insertSpeaker(s) {
    const row = { email: "", blurb: "", link: "", status: "queued", position: 0, device_id: null, spoke_at: null, ...s, created_at: now() };
    load().speakers.push(row); save();
    return clone(row);
  },
  async updateSpeaker(id, patch) {
    const s = load().speakers.find((x) => x.id === id);
    if (s) { for (const k of pick(patch, SPEAKER_COLS)) s[k] = patch[k]; save(); }
  },
  async deleteSpeaker(id) {
    const m = load();
    m.speakers = m.speakers.filter((s) => s.id !== id);
    m.votes = m.votes.filter((v) => v.speaker_id !== id);
    save();
  },
  async listVotes(eventId) {
    return clone(load().votes.filter((v) => v.event_id === eventId));
  },
  async setVote(eventId, deviceId, speakerId) {
    const m = load();
    m.votes = m.votes.filter((v) => !(v.event_id === eventId && v.device_id === deviceId));
    if (speakerId) m.votes.push({ event_id: eventId, device_id: deviceId, speaker_id: speakerId });
    save();
  },
  async clearVotes(eventId, speakerId) {
    const m = load();
    m.votes = m.votes.filter((v) => !(v.event_id === eventId && (!speakerId || v.speaker_id === speakerId)));
    save();
  },
};

export const store = hasDb() ? pgStore : memStore;
