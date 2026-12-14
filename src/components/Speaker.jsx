import { prettyLink } from "../lib/format.js";
import { Link as LinkIcon, Mic } from "./Icons.jsx";

export function SpeakerLink({ link }) {
  if (!link) return null;
  return (
    <a className="speaker-link mono" href={link} target="_blank" rel="noreferrer noopener" onClick={(e) => e.stopPropagation()}>
      <LinkIcon size={13} /> {prettyLink(link)}
    </a>
  );
}

export function NowCard({ current, event, compact = false }) {
  if (!current) {
    const msg =
      event.status === "ended" ? "That's a wrap. Thanks for building with us." : event.status === "live" ? "Intermission. Next demo up shortly." : "Doors haven't opened yet.";
    return (
      <div className="now-card idle">
        <p className="eyebrow mono">On stage</p>
        <p className="now-idle">{msg}</p>
      </div>
    );
  }
  return (
    <div className={`now-card ${compact ? "compact" : ""}`}>
      <p className="eyebrow mono">
        <span className="live-dot" /> Now demoing
      </p>
      <h2 className="now-name">{current.name}</h2>
      <p className="now-project">{current.project}</p>
      {current.blurb && !compact && <p className="muted now-blurb">{current.blurb}</p>}
      <SpeakerLink link={current.link} />
    </div>
  );
}

export function SpeakerRow({ s, index, tag, children, highlight }) {
  return (
    <li className={`speaker-row ${highlight ? "highlight" : ""} ${s.mine ? "mine" : ""}`}>
      {index != null && <span className="slot mono">{String(index).padStart(2, "0")}</span>}
      <div className="speaker-main">
        <div className="speaker-name">
          {s.name}
          {s.mine && <span className="chip chip-you">You</span>}
          {tag}
        </div>
        <div className="speaker-project">{s.project}</div>
        {s.blurb && <div className="speaker-blurb muted">{s.blurb}</div>}
        <SpeakerLink link={s.link} />
      </div>
      {children && <div className="speaker-actions">{children}</div>}
    </li>
  );
}

export function EmptyLineup({ text = "No one has signed up yet. Be the first!" }) {
  return (
    <div className="empty small">
      <Mic size={18} />
      <span>{text}</span>
    </div>
  );
}
