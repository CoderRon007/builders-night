import { useState } from "react";
import { ErrorBox } from "./Layout.jsx";
import { api, enc } from "../lib/api.js";

const KEY = "bn.me";

// Name + email gate shown when someone joins a night. Remembers details on this device for next time.
export default function CheckIn({ code, format = "in_person", onDone }) {
  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  })();
  const [f, setF] = useState({ name: saved.name || "", email: saved.email || "", opt_in: Boolean(saved.opt_in) });
  const [attendance, setAttendance] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  return (
    <div className="card checkin">
      <p className="eyebrow mono">Check in</p>
      <h3>Join the room</h3>
      <p className="muted">Add your name and email to follow the lineup, sign up to demo, and vote for the top demo.</p>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          try {
            await api(`/api/checkin?code=${enc(code)}`, { method: "POST", body: { ...f, attendance } });
            localStorage.setItem(KEY, JSON.stringify(f));
            onDone();
          } catch (x) {
            setErr(x);
            setBusy(false);
          }
        }}
      >
        <label>
          <span>Name</span>
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} required autoComplete="name" placeholder="Ada Lovelace" />
        </label>
        <label>
          <span>Email</span>
          <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={254} required autoComplete="email" inputMode="email" autoCapitalize="off" placeholder="you@example.com" />
        </label>
        {format === "hybrid" && (
          <div className="field">
            <span className="field-label">How are you joining?</span>
            <div className="seg two" role="radiogroup" aria-label="How are you joining?">
              {[["in_room", "In the room"], ["online", "Online"]].map(([v, label]) => (
                <button type="button" key={v} role="radio" aria-checked={attendance === v} className={attendance === v ? "on" : ""} onClick={() => setAttendance(v)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        <label className="check">
          <input type="checkbox" checked={f.opt_in} onChange={(e) => setF({ ...f, opt_in: e.target.checked })} /> Invite me to future Builders Nights and Coder events
        </label>
        <ErrorBox error={err} />
        <button className="btn primary" disabled={busy || (format === "hybrid" && !attendance)}>
          {busy ? "Checking in…" : "Check in"}
        </button>
        <p className="fine-print muted">
          Coder uses this to know who attended and who demoed.{" "}
          <a href="https://coder.com/legal/privacy-policy" target="_blank" rel="noreferrer">
            Privacy policy
          </a>
        </p>
      </form>
    </div>
  );
}
