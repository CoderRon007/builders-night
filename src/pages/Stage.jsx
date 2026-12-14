import { PrizeBanner } from "../components/Prize.jsx";
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { Logo, ThemeToggle, Cursor, Spinner, ErrorBox } from "../components/Layout.jsx";
import { SpeakerLink } from "../components/Speaker.jsx";
import { Expand, Trophy } from "../components/Icons.jsx";
import QR from "../components/QR.jsx";
import { Leaderboard } from "./Room.jsx";
import { api, enc } from "../lib/api.js";
import { usePoll } from "../lib/usePoll.js";
import { joinUrl } from "../lib/format.js";
import { useWakeLock } from "../lib/useWakeLock.js";

function JoinPanel({ code, size = 210, title = "Join the room" }) {
  const host = window.location.host;
  return (
    <div className="stage-join">
      <QR value={joinUrl(code)} size={size} />
      <div>
        <p className="eyebrow mono">{title}</p>
        <p className="stage-join-url mono">{host}</p>
        <p className="stage-code mono">{code}</p>
      </div>
    </div>
  );
}

export default function Stage() {
  useWakeLock();
  const { code: raw } = useParams();
  const code = (raw || "").toUpperCase();
  const { data, error } = usePoll(() => api(`/api/event?code=${enc(code)}`), [code], 2000);
  const ev = data?.event;

  useEffect(() => {
    if (ev) document.title = `Stage · ${ev.title}`;
  }, [ev?.title]);

  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());

  if (!data)
    return (
      <div className="stage">
        {error ? <ErrorBox error={error} /> : <Spinner label="Warming up the stage" />}
      </div>
    );

  const upNext = data.queue.slice(0, 3);
  let body;
  if (ev.winner_revealed) {
    const w = data.leaderboard?.[0];
    body = (
      <div className="stage-winner">
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 36 }).map((_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDuration: `${3 + ((i * 29) % 20) / 10}s`, animationDelay: `-${((i * 53) % 50) / 10}s` }} />
          ))}
        </div>
        <Trophy size={64} />
        <p className="eyebrow mono">Top demo of the night</p>
        <h1 className="stage-hero-name">{w ? w.name : "No votes cast"}</h1>
        {w && <p className="stage-hero-project">{w.project}</p>}
        {w && ev.prize && <p className="stage-winner-prize mono">Wins {ev.prize}</p>}
        <div className="stage-lb">
          <Leaderboard rows={data.leaderboard?.slice(0, 5)} big />
        </div>
      </div>
    );
  } else if (ev.voting_open) {
    body = (
      <div className="stage-vote">
        <div>
          <p className="eyebrow mono">Voting is open</p>
          <h1 className="stage-hero-name">
            Vote for the top demo
            <Cursor />
          </h1>
          <p className="stage-votes mono">
            <span>{data.totalVotes}</span> vote{data.totalVotes === 1 ? "" : "s"} in
          </p>
          <PrizeBanner prize={ev.prize} label="The top demo wins" />
          <ul className="stage-candidates">
            {data.eligible.map((s) => (
              <li key={s.id}>
                <strong>{s.name}</strong> <span className="muted">{s.project}</span>
              </li>
            ))}
          </ul>
        </div>
        <JoinPanel code={ev.code} size={320} title="Scan to vote" />
      </div>
    );
  } else {
    body = (
      <div className="stage-main">
        <div className="stage-now">
          {data.current ? (
            <>
              <p className="eyebrow mono">
                <span className="live-dot" /> Now demoing
              </p>
              <h1 className="stage-hero-name">{data.current.name}</h1>
              <p className="stage-hero-project">{data.current.project}</p>
              {data.current.blurb && <p className="stage-blurb muted">{data.current.blurb}</p>}
              <SpeakerLink link={data.current.link} />
            </>
          ) : (
            <>
              <p className="eyebrow mono">{ev.status === "ended" ? "That's a wrap" : "Powered by Coder"}</p>
              <h1 className="stage-hero-name">
                {ev.title}
                <Cursor />
              </h1>
              <p className="stage-hero-project">{ev.status === "ended" ? "Thanks for building with us." : ev.signups_open ? "Scan the code to sign up and demo." : "Next demo up shortly."}</p>
            </>
          )}
        </div>
        <aside className="stage-side">
          <JoinPanel code={ev.code} title={ev.signups_open ? "Scan to sign up" : "Join the room"} />
          {ev.status !== "ended" && <PrizeBanner prize={ev.prize} />}
          <div className="stage-next">
            <p className="eyebrow mono">Up next</p>
            {upNext.length ? (
              <ol>
                {upNext.map((s, i) => (
                  <li key={s.id} className={i === 0 ? "first" : ""}>
                    <span className="mono slot">{String(i + 1).padStart(2, "0")}</span>
                    <span>
                      <strong>{s.name}</strong>
                      <span className="muted">{s.project}</span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">The list is open. Your demo could be next.</p>
            )}
            {data.queue.length > 3 && <p className="mono muted more">+{data.queue.length - 3} more in line</p>}
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className="stage">
      <div className="glow strong" aria-hidden="true" />
      <header className="stage-top">
        <Link to={`/e/${ev.code}`} className="brand">
          <Logo />
          <span className="brand-divider" />
          <span className="brand-name mono">Builders Night</span>
        </Link>
        <div className="stage-controls">
          <ThemeToggle />
          <button className="icon-btn" onClick={full} title="Full screen" aria-label="Full screen">
            <Expand />
          </button>
        </div>
      </header>
      <main className="stage-body">{body}</main>
      {error && <div className="stage-offline mono">Reconnecting…</div>}
    </div>
  );
}
