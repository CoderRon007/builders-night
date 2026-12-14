import { PrizeLine } from "../components/Prize.jsx";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Page, StatusChip, FormatChip, Spinner, ErrorBox, Cursor } from "../components/Layout.jsx";
import EventForm from "../components/EventForm.jsx";
import { Plus, Screen, Arrow } from "../components/Icons.jsx";
import { api, adminToken } from "../lib/api.js";
import { usePoll } from "../lib/usePoll.js";
import { fmtDate } from "../lib/format.js";

export function Login({ onDone }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  return (
    <section className="hero small">
      <p className="eyebrow mono">Host</p>
      <h1>
        Host login
        <Cursor />
      </h1>
      <form
        className="form narrow"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          try {
            const { token } = await api("/api/login", { method: "POST", body: { password: pw } });
            adminToken.set(token);
            onDone();
          } catch (x) {
            setErr(x);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          <span>Admin password</span>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required autoFocus />
        </label>
        <ErrorBox error={err} />
        <button className="btn primary" disabled={busy}>
          {busy ? "Checking…" : "Sign in"}
        </button>
      </form>
    </section>
  );
}

function Dashboard({ onSignOut }) {
  const nav = useNavigate();
  const { data, error, refresh } = usePoll(() => api("/api/events?all=1", { admin: true }), [], 10000);
  const [creating, setCreating] = useState(false);
  if (error?.status === 401) {
    adminToken.clear();
    onSignOut();
  }
  const events = data?.events || [];
  return (
    <>
      <section className="page-head">
        <div>
          <p className="eyebrow mono">Host dashboard</p>
          <h1>Your Builders Nights</h1>
        </div>
        <button className="btn primary" onClick={() => setCreating((v) => !v)}>
          <Plus size={16} /> New night
        </button>
      </section>
      {creating && (
        <div className="card">
          <h3>Create a Builders Night</h3>
          <EventForm
            onCancel={() => setCreating(false)}
            onSubmit={async (f) => {
              const { event } = await api("/api/events", { method: "POST", body: f, admin: true });
              nav(`/admin/e/${event.code}`);
            }}
          />
        </div>
      )}
      {!data && !error && <Spinner />}
      {error && error.status !== 401 && <ErrorBox error={error} />}
      {data && !events.length && !creating && <div className="empty">No nights yet. Create your first one.</div>}
      <ul className="admin-list">
        {events.map((e) => (
          <li key={e.code} className="card admin-row">
            <div className="admin-row-main">
              <div className="room-meta">
                <StatusChip status={e.status} />
        <FormatChip format={e.format} />
                <span className="mono code-tag">{e.code}</span>
              </div>
              <h3>{e.title}</h3>
              <p className="muted">
                {fmtDate(e.starts_at)}
                {e.location ? ` · ${e.location}` : ""}
              </p>
              <PrizeLine prize={e.prize} />
            </div>
            <div className="admin-row-actions">
              <Link className="btn primary sm" to={`/admin/e/${e.code}`}>
                Host <Arrow size={14} />
              </Link>
              <Link className="btn ghost sm" to={`/e/${e.code}/stage`} target="_blank">
                <Screen size={14} /> Stage
              </Link>
              <button
                className="btn ghost sm danger"
                onClick={async () => {
                  if (!confirm(`Delete "${e.title}" and its whole lineup? This can't be undone.`)) return;
                  await api(`/api/event?code=${e.code}`, { method: "DELETE", admin: true });
                  refresh();
                }}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(Boolean(adminToken.get()));
  const signOut = () => {
    adminToken.clear();
    setAuthed(false);
  };
  return (
    <Page
      right={
        authed && (
          <button className="btn ghost sm" onClick={signOut}>
            Sign out
          </button>
        )
      }
    >
      {authed ? <Dashboard onSignOut={() => setAuthed(false)} /> : <Login onDone={() => setAuthed(true)} />}
    </Page>
  );
}
