import { PrizeLine } from "../components/Prize.jsx";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Page, Cursor, StatusChip, FormatChip, Spinner, ErrorBox } from "../components/Layout.jsx";
import { Arrow } from "../components/Icons.jsx";
import { api } from "../lib/api.js";
import { usePoll } from "../lib/usePoll.js";
import { fmtDate } from "../lib/format.js";

export function CodeInput({ autoFocus = false }) {
  const [code, setCode] = useState("");
  const nav = useNavigate();
  const clean = (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  return (
    <form
      className="code-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 6) nav(`/e/${code}`);
      }}
    >
      <input
        className="code-input mono"
        value={code}
        onChange={(e) => setCode(clean(e.target.value))}
        placeholder="CODE"
        aria-label="Event code"
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck="false"
        autoFocus={autoFocus}
      />
      <button className="btn primary" disabled={code.length !== 6}>
        Join <Arrow size={16} />
      </button>
    </form>
  );
}

function EventCard({ e }) {
  return (
    <Link to={`/e/${e.code}`} className={`event-card ${e.status}`}>
      <div className="event-card-top">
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
      <span className="event-card-cta mono">
        {e.status === "live" ? "Join the room" : e.status === "upcoming" ? "Sign up to demo" : "See the results"} <Arrow size={14} />
      </span>
    </Link>
  );
}

export default function Portal() {
  const { data, error } = usePoll(() => api("/api/events"), [], 15000);
  const events = data?.events || [];
  const groups = [
    ["live", "Live now"],
    ["upcoming", "Upcoming"],
    ["ended", "Recently wrapped"],
  ];
  return (
    <Page>
      <section className="hero">
        <p className="eyebrow mono">Powered by Coder</p>
        <h1>
          Builders Night
          <Cursor />
        </h1>
        <p className="lede">Show the room what you're building. Grab the mic, demo the thing, and the crowd votes for the top demo of the night.</p>
        <div className="join-card">
          <p className="mono label">Got a code from the screen?</p>
          <CodeInput />
        </div>
      </section>

      <section className="section">
        {!data && !error && <Spinner label="Finding nights" />}
        <ErrorBox error={error} />
        {data && events.length === 0 && (
          <div className="empty">
            <p>No Builders Nights on the calendar yet. Check back soon.</p>
          </div>
        )}
        {groups.map(([status, label]) => {
          const list = events.filter((e) => e.status === status);
          if (!list.length) return null;
          return (
            <div key={status} className="group">
              <h2 className="section-title mono">{label}</h2>
              <div className="event-grid">
                {list.map((e) => (
                  <EventCard key={e.code} e={e} />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <p className="admin-link mono">
        <Link to="/admin">Host login</Link>
      </p>
    </Page>
  );
}
