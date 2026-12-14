import { useState } from "react";
import { ErrorBox } from "./Layout.jsx";

export default function SpeakerForm({ initial = {}, submitLabel = "Save", onSubmit, onCancel, extra, showEmail = false }) {
  const [f, setF] = useState({ ...(showEmail ? { email: initial.email || "" } : {}), name: initial.name || "", project: initial.project || "", blurb: initial.blurb || "", link: initial.link || "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await onSubmit(f);
    } catch (x) {
      setErr(x);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="form" onSubmit={submit}>
      <label>
        <span>Your name</span>
        <input value={f.name} onChange={set("name")} maxLength={60} required autoComplete="name" placeholder="Ada Lovelace" />
      </label>
      {showEmail && (
        <label>
          <span>
            Email <em>(optional)</em>
          </span>
          <input type="email" value={f.email} onChange={set("email")} maxLength={254} autoCapitalize="off" placeholder="for the attendee list" />
        </label>
      )}
      <label>
        <span>What are you demoing?</span>
        <input value={f.project} onChange={set("project")} maxLength={80} required placeholder="A homelab GPU cluster that runs my AI agents" />
      </label>
      <label>
        <span>
          One-liner <em>(optional)</em>
        </span>
        <textarea value={f.blurb} onChange={set("blurb")} maxLength={280} rows={3} placeholder="What it does and why it's cool" />
      </label>
      <label>
        <span>
          GitHub or link <em>(optional)</em>
        </span>
        <input value={f.link} onChange={set("link")} maxLength={200} placeholder="@your-handle or https://…" autoCapitalize="off" autoCorrect="off" />
      </label>
      {extra}
      <ErrorBox error={err} />
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="btn primary" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
