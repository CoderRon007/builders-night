import { PrizeBanner, PrizeLine } from "../components/Prize.jsx";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Page, StatusChip, FormatChip, Spinner, ErrorBox } from "../components/Layout.jsx";
import { NowCard, SpeakerRow, EmptyLineup } from "../components/Speaker.jsx";
import SpeakerForm from "../components/SpeakerForm.jsx";
import CheckIn from "../components/CheckIn.jsx";
import { Trophy, Check } from "../components/Icons.jsx";
import { api, enc } from "../lib/api.js";
import { usePoll } from "../lib/usePoll.js";
import { fmtDate } from "../lib/format.js";

export function Leaderboard({ rows, total, big = false, emptyText = "No votes were cast." }) {
  if (!rows?.length) return <p className="muted">{emptyText}</p>;
  const max = Math.max(...rows.map((r) => r.votes), 1);
  return (
    <ol className={`leaderboard ${big ? "big" : ""}`}>
      {rows.map((r, i) => (
        <li key={r.id} className={i === 0 ? "first" : ""}>
          <div className="lb-head">
            <span className="mono lb-rank">{i + 1}</span>
            <span className="lb-name">
              {r.name} <span className="muted">· {r.project}</span>
            </span>
            <span className="mono lb-votes">
              {r.votes} vote{r.votes === 1 ? "" : "s"}
            </span>
          </div>
          <div className="lb-bar">
            <span style={{ width: `${(r.votes / max) * 100}%` }} />
          </div>
        </li>
      ))}
      {total != null && <li className="lb-total mono muted">{total} total votes</li>}
    </ol>
  );
}

export function WinnerBanner({ winner, prize }) {
  if (!winner) return null;
  return (
    <div className="winner">
      <Trophy size={28} />
      <p className="eyebrow mono">Top demo of the night</p>
      <h2>{winner.name}</h2>
      <p className="now-project">{winner.project}</p>
      {prize && <p className="winner-prize">Wins {prize}</p>}
    </div>
  );
}

function SignUp({ state, code, onChange }) {
  const { event, mySignup, queue } = state;
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState(null);
  if (mySignup) {
    const pos = queue.findIndex((s) => s.id === mySignup.id) + 1;
    if (editing)
      return (
        <div className="card">
          <h3>Edit your spot</h3>
          <SpeakerForm
            initial={mySignup}
            submitLabel="Save changes"
            onCancel={() => setEditing(false)}
            onSubmit={async (f) => {
              await api(`/api/signup?code=${enc(code)}&id=${enc(mySignup.id)}`, { method: "PATCH", body: f });
              setEditing(false);
              onChange();
            }}
          />
        </div>
      );
    return (
      <div className="card you-card">
        <p className="eyebrow mono">You're on the list</p>
        <h3 className="big-number">#{pos}</h3>
        <p>
          {pos === 1 ? "You're up next. Get ready!" : `${pos - 1} demo${pos - 1 === 1 ? "" : "s"} ahead of you.`} The host may shuffle the order.
        </p>
        <p className="you-project">
          <strong>{mySignup.name}</strong> · {mySignup.project}
        </p>
        <ErrorBox error={err} />
        <div className="form-actions">
          <button
            className="btn ghost"
            onClick={async () => {
              if (!confirm("Give up your spot?")) return;
              try {
                await api(`/api/signup?code=${enc(code)}&id=${enc(mySignup.id)}`, { method: "DELETE" });
                onChange();
              } catch (x) {
                setErr(x);
              }
            }}
          >
            Withdraw
          </button>
          <button className="btn primary" onClick={() => setEditing(true)}>
            Edit
          </button>
        </div>
      </div>
    );
  }
  if (event.status === "ended") return <div className="empty">This night has wrapped. Catch the next one!</div>;
  if (!event.signups_open) return <div className="empty">Sign-ups are closed right now. Ask the host if there's room.</div>;
  return (
    <div className="card">
      <h3>Sign up to demo</h3>
      <p className="muted">Keep it short and show real stuff. Works in progress welcome.</p>
      <SpeakerForm
        submitLabel="Put me on the list"
        initial={{ name: state.me?.name || "" }}
        onSubmit={async (f) => {
          await api(`/api/signup?code=${enc(code)}`, { method: "POST", body: f });
          onChange();
        }}
      />
    </div>
  );
}

function Vote({ state, code, onChange }) {
  const { event, eligible, myVote, leaderboard, totalVotes } = state;
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(null);
  if (event.winner_revealed) {
    return (
      <div className="stack">
        <WinnerBanner winner={leaderboard?.[0]} prize={event.prize} />
        <div className="card">
          <h3>Final results</h3>
          <Leaderboard rows={leaderboard} total={totalVotes} />
        </div>
      </div>
    );
  }
  if (!event.voting_open)
    return (
      <div className="empty">
        <Trophy size={18} /> Voting for the top demo opens after the demos. Keep this page open.
      </div>
    );
  const cast = async (id) => {
    setBusy(id);
    setErr(null);
    try {
      await api(`/api/vote?code=${enc(code)}`, { method: "POST", body: { speakerId: id === myVote ? null : id } });
      onChange();
    } catch (x) {
      setErr(x);
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="card">
      <h3>Vote for the top demo</h3>
      <PrizeLine prize={event.prize} label="The top demo wins" />
      <p className="muted">One vote per device. You can change it until the host closes voting. Results stay secret until the reveal.</p>
      <ErrorBox error={err} />
      {!eligible.length && <EmptyLineup text="No demos yet." />}
      <ul className="vote-list">
        {eligible.map((s) => {
          const on = myVote === s.id;
          return (
            <li key={s.id}>
              <button className={`vote-option ${on ? "on" : ""}`} disabled={s.mine || busy != null} onClick={() => cast(s.id)} aria-pressed={on}>
                <span className="vote-check">{on ? <Check size={16} /> : null}</span>
                <span className="vote-text">
                  <strong>{s.name}</strong>
                  <span>{s.project}</span>
                </span>
                <span className="mono vote-cta">{s.mine ? "Your demo" : on ? "Your vote" : busy === s.id ? "…" : "Vote"}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Lineup({ state }) {
  const { queue, done } = state;
  return (
    <div className="stack">
      <div className="card">
        <h3>Up next</h3>
        {queue.length ? (
          <ol className="speaker-list">
            {queue.map((s, i) => (
              <SpeakerRow key={s.id} s={s} index={i + 1} highlight={i === 0} tag={i === 0 ? <span className="chip chip-next">Up next</span> : null} />
            ))}
          </ol>
        ) : (
          <EmptyLineup />
        )}
      </div>
      {done.length > 0 && (
        <div className="card">
          <h3>Already demoed</h3>
          <ol className="speaker-list dim">
            {done.map((s) => (
              <SpeakerRow key={s.id} s={s} />
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default function Room() {
  const { code: raw } = useParams();
  const code = (raw || "").toUpperCase();
  const { data, error, refresh } = usePoll(() => api(`/api/event?code=${enc(code)}`), [code], 2500);
  const [tab, setTab] = useState(null);
  const ev = data?.event;

  useEffect(() => {
    if (ev) document.title = `${ev.title} · Builders Night`;
  }, [ev?.title]);

  // Jump to the vote tab when voting opens (once), unless the user picked a tab.
  const [autoVote, setAutoVote] = useState(false);
  useEffect(() => {
    if (ev && (ev.voting_open || ev.winner_revealed) && !autoVote) {
      setTab("vote");
      setAutoVote(true);
    }
  }, [ev?.voting_open, ev?.winner_revealed]);

  if (error && !data)
    return (
      <Page>
        <section className="hero small">
          <ErrorBox error={error} />
          <Link className="btn primary" to="/">
            Back to all nights
          </Link>
        </section>
      </Page>
    );
  if (!data)
    return (
      <Page>
        <Spinner label="Joining" />
      </Page>
    );

  if (!data.me && ev.status !== "ended")
    return (
      <Page>
        <section className="room-head">
          <div className="room-meta">
            <StatusChip status={ev.status} />
          <FormatChip format={ev.format} />
            <span className="mono code-tag">{ev.code}</span>
          </div>
          <h1 className="room-title">{ev.title}</h1>
          <p className="muted">
            {fmtDate(ev.starts_at)}
            {ev.location ? ` · ${ev.location}` : ""}
          </p>
        </section>
        <PrizeBanner prize={ev.prize} />
        <CheckIn code={code} format={ev.format} onDone={refresh} />
      </Page>
    );

  const current = tab || (ev.status === "ended" ? "vote" : "lineup");
  const upNext = data.queue[0];
  const tabs = [
    ["lineup", `Lineup${data.queue.length ? ` (${data.queue.length})` : ""}`],
    ["signup", data.mySignup ? "My spot" : "Sign up"],
    ["vote", ev.winner_revealed ? "Results" : "Vote"],
  ];

  return (
    <Page>
      <section className="room-head">
        <div className="room-meta">
          <StatusChip status={ev.status} />
          <FormatChip format={ev.format} />
          <span className="mono code-tag">{ev.code}</span>
        </div>
        <h1 className="room-title">{ev.title}</h1>
        <p className="muted">
          {fmtDate(ev.starts_at)}
          {ev.location ? ` · ${ev.location}` : ""}
        </p>
        {ev.description && <p className="room-desc">{ev.description}</p>}
        <PrizeBanner prize={ev.prize} />
      </section>

      <NowCard current={data.current} event={ev} />
      {upNext && ev.status !== "ended" && (
        <div className="up-next-strip">
          <span className="mono eyebrow">Up next</span>
          <span className="up-next-name">
            {upNext.name}
            {upNext.mine ? " (you!)" : ""}
          </span>
          <span className="muted up-next-project">{upNext.project}</span>
        </div>
      )}
      {error && <ErrorBox>Connection hiccup. Retrying…</ErrorBox>}

      <nav className="tabs" role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={current === k} className={current === k ? "on" : ""} onClick={() => setTab(k)}>
            {label}
            {k === "vote" && ev.voting_open && <span className="tab-dot" />}
          </button>
        ))}
      </nav>

      <div className="tab-body">
        {current === "lineup" && <Lineup state={data} />}
        {current === "signup" && <SignUp state={data} code={code} onChange={refresh} />}
        {current === "vote" && <Vote state={data} code={code} onChange={refresh} />}
      </div>
    </Page>
  );
}
