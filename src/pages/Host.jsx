import { PrizeLine } from "../components/Prize.jsx";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Page, StatusChip, FormatChip, Spinner, ErrorBox } from "../components/Layout.jsx";
import { SpeakerRow, EmptyLineup } from "../components/Speaker.jsx";
import SpeakerForm from "../components/SpeakerForm.jsx";
import EventForm from "../components/EventForm.jsx";
import Modal from "../components/Modal.jsx";
import QR from "../components/QR.jsx";
import { Leaderboard } from "./Room.jsx";
import { Login } from "./Admin.jsx";
import * as Ic from "../components/Icons.jsx";
import { api, adminToken, enc } from "../lib/api.js";
import { usePoll } from "../lib/usePoll.js";
import { fmtDate, joinUrl } from "../lib/format.js";
import { useWakeLock } from "../lib/useWakeLock.js";

function Toggle({ on, label, hint, onChange, disabled }) {
  return (
    <button className={`toggle ${on ? "on" : ""}`} role="switch" aria-checked={on} onClick={() => onChange(!on)} disabled={disabled}>
      <span className="toggle-track"><span className="toggle-thumb" /></span>
      <span className="toggle-text">
        <strong>{label}</strong>
        {hint && <span className="muted">{hint}</span>}
      </span>
    </button>
  );
}

function IconBtn({ title, onClick, children, danger, disabled }) {
  return (
    <button className={`icon-btn ${danger ? "danger" : ""}`} title={title} aria-label={title} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

function RunCard({ data, busy, act, setModal }) {
  const next = data.queue[0];
  const cur = data.current;
  return (
    <div className="card run-card">
      <p className="eyebrow mono">{cur ? <><span className="live-dot" /> On stage now</> : "Nobody on stage"}</p>
      {cur ? (
        <>
          <h2 className="now-name">{cur.name}</h2>
          <p className="now-project">{cur.project}</p>
        </>
      ) : (
        <p className="muted">{next ? "Bring up the first demo when you're ready." : "No one in line yet."}</p>
      )}
      <button className="btn primary xl" disabled={busy || (!next && !cur)} onClick={() => act({ action: "next" })}>
        {next ? (
          <><Ic.Next size={18} /> {cur ? "Next up:" : "Start with"} {next.name}</>
        ) : (
          <><Ic.Check size={18} /> Finish this demo</>
        )}
      </button>
      {cur && (
        <div className="run-actions">
          {next && (
            <button className="btn ghost sm" disabled={busy} onClick={() => act({ action: "finish" })}>
              <Ic.Check size={14} /> Finish (intermission)
            </button>
          )}
          <button className="btn ghost sm" disabled={busy} onClick={() => act({ action: "top", id: cur.id })}>
            <Ic.Undo size={14} /> Back to up next
          </button>
          <button className="btn ghost sm" disabled={busy} onClick={() => setModal({ type: "replace", speaker: cur })}>
            <Ic.Swap size={14} /> Replace
          </button>
          <button className="btn ghost sm danger" disabled={busy} onClick={() => act({ action: "remove", id: cur.id })}>
            <Ic.X size={14} /> Remove
          </button>
        </div>
      )}
    </div>
  );
}

function QueueCard({ data, busy, act, setModal }) {
  const q = data.queue;
  return (
    <div className="card">
      <div className="card-head">
        <h3>Up next ({q.length})</h3>
        <button className="btn ghost sm" onClick={() => setModal({ type: "add" })}>
          <Ic.Plus size={14} /> Add speaker
        </button>
      </div>
      {q.length ? (
        <ol className="speaker-list">
          {q.map((s, i) => (
            <SpeakerRow key={s.id} s={s} index={i + 1} highlight={i === 0} tag={i === 0 ? <span className="chip chip-next">Up next</span> : null}>
              <IconBtn title="Move up" disabled={busy || i === 0} onClick={() => act({ action: "move", id: s.id, dir: "up" })}><Ic.Up /></IconBtn>
              <IconBtn title="Move down" disabled={busy || i === q.length - 1} onClick={() => act({ action: "move", id: s.id, dir: "down" })}><Ic.Down /></IconBtn>
              <IconBtn title="Make up next" disabled={busy || i === 0} onClick={() => act({ action: "top", id: s.id })}><Ic.Top /></IconBtn>
              <IconBtn title="Put on stage now" disabled={busy} onClick={() => act({ action: "start", id: s.id })}><Ic.Play /></IconBtn>
              <IconBtn title="Edit" onClick={() => setModal({ type: "edit", speaker: s })}><Ic.Edit /></IconBtn>
              <IconBtn title="Replace with someone else" onClick={() => setModal({ type: "replace", speaker: s })}><Ic.Swap /></IconBtn>
              <IconBtn title="Remove" danger disabled={busy} onClick={() => act({ action: "remove", id: s.id })}><Ic.X /></IconBtn>
            </SpeakerRow>
          ))}
        </ol>
      ) : (
        <EmptyLineup text="Queue is empty. Share the code or add someone." />
      )}
    </div>
  );
}

function DoneCard({ data, busy, act, setModal }) {
  return (
    <>
      <div className="card">
        <h3>Already spoke ({data.done.length})</h3>
        {data.done.length ? (
          <ol className="speaker-list dim">
            {data.done.map((s) => (
              <SpeakerRow key={s.id} s={s} tag={<span className="chip">{s.votes} vote{s.votes === 1 ? "" : "s"}</span>}>
                <IconBtn title="Back in the queue (clears their votes)" disabled={busy} onClick={() => act({ action: "requeue", id: s.id })}><Ic.Undo /></IconBtn>
                <IconBtn title="Edit" onClick={() => setModal({ type: "edit", speaker: s })}><Ic.Edit /></IconBtn>
                <IconBtn title="Remove" danger disabled={busy} onClick={() => act({ action: "remove", id: s.id })}><Ic.X /></IconBtn>
              </SpeakerRow>
            ))}
          </ol>
        ) : (
          <p className="muted">Nobody yet.</p>
        )}
      </div>
      {data.removed?.length > 0 && (
        <div className="card">
          <h3>Removed ({data.removed.length})</h3>
          <ol className="speaker-list dim">
            {data.removed.map((s) => (
              <SpeakerRow key={s.id} s={s}>
                <IconBtn title="Restore to the end of the queue" disabled={busy} onClick={() => act({ action: "restore", id: s.id })}><Ic.Undo /></IconBtn>
                <IconBtn title="Delete for good" danger disabled={busy} onClick={() => confirm(`Delete ${s.name} for good?`) && act({ action: "delete", id: s.id })}><Ic.Trash /></IconBtn>
              </SpeakerRow>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}

function ControlsCard({ data, busy, patch, act }) {
  const ev = data.event;
  const url = joinUrl(ev.code);
  return (
    <>
      <div className="card">
        <h3>Room controls</h3>
        <div className="seg" role="radiogroup" aria-label="Night status">
          {["upcoming", "live", "ended"].map((st) => (
            <button
              key={st}
              role="radio"
              aria-checked={ev.status === st}
              className={ev.status === st ? "on" : ""}
              disabled={busy}
              onClick={() => (st !== "ended" || confirm("End the night? Sign-ups and voting will close.")) && patch({ status: st })}
            >
              {{ upcoming: "Upcoming", live: "Live", ended: "Ended" }[st]}
            </button>
          ))}
        </div>
        <div className="toggles">
          <Toggle on={ev.signups_open} label="Sign-ups open" hint="People can add themselves to the list" disabled={busy} onChange={(v) => patch({ signups_open: v })} />
          <Toggle on={ev.voting_open} label="Voting open" hint="Attendees vote for the top demo" disabled={busy} onChange={(v) => patch({ voting_open: v, ...(v ? { winner_revealed: false } : {}) })} />
          <Toggle on={ev.winner_revealed} label="Reveal the winner" hint="Closes voting and shows results on every screen" disabled={busy} onChange={(v) => patch({ winner_revealed: v })} />
        </div>
      </div>
      <div className="card">
        <div className="card-head">
          <h3>Top demo votes</h3>
          <span className="mono muted">{data.totalVotes} total</span>
        </div>
        <p className="muted small">Only you see the tally until you reveal the winner.</p>
        <Leaderboard rows={data.leaderboard} emptyText={data.event.voting_open ? "No votes yet." : "Votes show up here once voting opens."} />
        {data.totalVotes > 0 && (
          <button className="btn ghost sm danger" disabled={busy} onClick={() => confirm("Clear all votes?") && act({ action: "reset_votes" })}>
            Reset votes
          </button>
        )}
      </div>
      <div className="card join-mini">
        <QR value={url} size={132} />
        <div>
          <p className="eyebrow mono">Join link</p>
          <p className="mono break">{url}</p>
        </div>
      </div>
    </>
  );
}

function HostPanel({ code }) {
  useWakeLock();
  const { data, error, replace } = usePoll(() => api(`/api/event?code=${enc(code)}&host=1`, { admin: true }), [code], 2000);
  const [modal, setModal] = useState(null); // { type: 'edit' | 'replace' | 'add' | 'event', speaker? }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [copied, setCopied] = useState(false);

  // Mutations: swallow errors for button clicks (shown in the banner), rethrow for forms.
  const run = (path, method) => async (body, { rethrow = false } = {}) => {
    setBusy(true);
    setErr(null);
    try {
      replace(await api(path, { method, body, admin: true }));
    } catch (x) {
      if (rethrow) throw x;
      setErr(x);
    } finally {
      setBusy(false);
    }
  };
  const act = run(`/api/host?code=${enc(code)}`, "POST");
  const patch = run(`/api/event?code=${enc(code)}`, "PATCH");

  if (!data) return error ? <ErrorBox error={error} /> : <Spinner />;
  const ev = data.event;
  const url = joinUrl(ev.code);
  const props = { data, busy, act, patch, setModal };

  return (
    <div className="host">
      <section className="page-head">
        <div>
          <div className="room-meta">
            <StatusChip status={ev.status} />
            <FormatChip format={ev.format} />
            <span className="mono code-tag big">{ev.code}</span>
          </div>
          <h1>{ev.title}</h1>
          <p className="muted">
            {fmtDate(ev.starts_at)}
            {ev.location ? ` · ${ev.location}` : ""}
          </p>
          <PrizeLine prize={ev.prize} />
        </div>
        <div className="head-actions">
          <Link className="btn ghost sm" to={`/e/${ev.code}/stage`} target="_blank">
            <Ic.Screen size={14} /> Stage view
          </Link>
          <Link className="btn ghost sm" to={`/e/${ev.code}`} target="_blank">
            Attendee page
          </Link>
          <button
            className="btn ghost sm"
            onClick={() => {
              navigator.clipboard?.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            <Ic.Copy size={14} /> {copied ? "Copied" : "Copy link"}
          </button>
          <button className="btn ghost sm" onClick={() => setModal({ type: "event" })}>
            <Ic.Edit size={14} /> Details
          </button>
        </div>
      </section>

      <ErrorBox error={err} />
      {error && <ErrorBox>Connection hiccup. Retrying…</ErrorBox>}

      <div className="host-grid">
        <div className="stack">
          <RunCard {...props} />
          <QueueCard {...props} />
          <DoneCard {...props} />
        </div>
        <div className="stack">
          <ControlsCard {...props} />
          <AttendeesCard data={data} code={code} />
        </div>
      </div>

      {modal?.type === "event" && (
        <Modal title="Night details" onClose={() => setModal(null)}>
          <EventForm
            initial={ev}
            submitLabel="Save"
            onCancel={() => setModal(null)}
            onSubmit={async (f) => {
              await patch(f, { rethrow: true });
              setModal(null);
            }}
          />
        </Modal>
      )}
      {modal?.type === "edit" && (
        <Modal title={`Edit ${modal.speaker.name}`} onClose={() => setModal(null)}>
          <SpeakerForm showEmail
            initial={modal.speaker}
            onCancel={() => setModal(null)}
            onSubmit={async (f) => {
              await act({ action: "edit", id: modal.speaker.id, ...f }, { rethrow: true });
              setModal(null);
            }}
          />
        </Modal>
      )}
      {modal?.type === "replace" && (
        <Modal title={`Replace ${modal.speaker.name}`} onClose={() => setModal(null)}>
          <p className="muted">The new speaker takes this exact slot. {modal.speaker.name} moves to Removed, so you can restore them later.</p>
          <SpeakerForm showEmail
            submitLabel="Swap them in"
            onCancel={() => setModal(null)}
            onSubmit={async (f) => {
              await act({ action: "replace", id: modal.speaker.id, ...f }, { rethrow: true });
              setModal(null);
            }}
          />
        </Modal>
      )}
      {modal?.type === "add" && <AddModal onClose={() => setModal(null)} act={act} />}
    </div>
  );
}

function AddModal({ onClose, act }) {
  const [top, setTop] = useState(false);
  return (
    <Modal title="Add a speaker" onClose={onClose}>
      <SpeakerForm showEmail
        submitLabel="Add to the list"
        onCancel={onClose}
        extra={
          <label className="check">
            <input type="checkbox" checked={top} onChange={(e) => setTop(e.target.checked)} /> Make them up next
          </label>
        }
        onSubmit={async (f) => {
          await act({ action: "add", top, ...f }, { rethrow: true });
          onClose();
        }}
      />
    </Modal>
  );
}

function HostGate({ code, onExpired }) {
  // Check the token up front so an expired session goes back to the login form.
  const [ok, setOk] = useState(false);
  useEffect(() => {
    api("/api/events?all=1", { admin: true })
      .then(() => setOk(true))
      .catch((e) => {
        if (e.status === 401) {
          adminToken.clear();
          onExpired();
        } else setOk(true);
      });
  }, []);
  if (!ok) return <Spinner />;
  return <HostPanel code={code} />;
}

export default function Host() {
  const { code: raw } = useParams();
  const code = (raw || "").toUpperCase();
  const [authed, setAuthed] = useState(Boolean(adminToken.get()));
  useEffect(() => {
    document.title = `Host · ${code} · Builders Night`;
  }, [code]);
  return (
    <Page
      wide
      right={
        <Link className="btn ghost sm" to="/admin">
          All nights
        </Link>
      }
    >
      {authed ? <HostGate code={code} onExpired={() => setAuthed(false)} /> : <Login onDone={() => setAuthed(true)} />}
    </Page>
  );
}

const csvCell = (v) => {
  const s = v === true ? "yes" : v === false ? "no" : String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function AttendeesCard({ data, code }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const download = async () => {
    setBusy(true);
    setErr(null);
    try {
      const { event, rows } = await api(`/api/attendees?code=${enc(code)}`, { admin: true });
      const head = ["Name", "Email", "Joined", "Checked in", "Wants invites", "Signed up to demo", "Project", "Demoed", "Voted", "Voted for"];
      const lines = rows.map((r) => [r.name, r.email, r.attendance, r.checked_in_at ? new Date(r.checked_in_at).toLocaleString() : "", r.opt_in, r.signed_up, r.project, r.demoed, r.voted, r.voted_for].map(csvCell).join(","));
      const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
      const a = document.createElement("a");
      const day = event.starts_at ? event.starts_at.slice(0, 10) : "undated";
      a.href = URL.createObjectURL(blob);
      a.download = `builders-night-${event.code}-${day}-attendees.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (x) {
      setErr(x);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="card">
      <div className="card-head">
        <h3>Attendees</h3>
        <span className="mono muted">{data.attendeeCount ?? 0} checked in</span>
      </div>
      {data.event.format === "hybrid" && (
        <p className="mono small">
          {data.inRoomCount ?? 0} in the room · {data.onlineCount ?? 0} online
        </p>
      )}
      <p className="muted small">
        {data.optInCount ?? 0} want invites to future events. The CSV has everyone who checked in plus walk-ins you added, with who demoed and who voted.
      </p>
      <ErrorBox error={err} />
      <button className="btn ghost sm" disabled={busy} onClick={download}>
        <Ic.Down size={14} /> {busy ? "Preparing…" : "Download CSV"}
      </button>
    </div>
  );
}
