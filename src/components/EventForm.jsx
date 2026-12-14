import { useState } from "react";
import { ErrorBox } from "./Layout.jsx";
import { toLocalInput, fromLocalInput } from "../lib/format.js";

export default function EventForm({ initial = {}, submitLabel = "Create night", onSubmit, onCancel }) {
  const [f, setF] = useState({
    title: initial.title || "Builders Night",
    starts_at: toLocalInput(initial.starts_at),
    location: initial.location || "",
    description: initial.description || "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        try {
          await onSubmit({ ...f, starts_at: fromLocalInput(f.starts_at) });
        } catch (x) {
          setErr(x);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        <span>Name</span>
        <input value={f.title} onChange={set("title")} maxLength={80} required placeholder="Builders Night: Austin" />
      </label>
      <div className="form-row">
        <label>
          <span>Date and time</span>
          <input type="datetime-local" value={f.starts_at} onChange={set("starts_at")} />
        </label>
        <label>
          <span>Location</span>
          <input value={f.location} onChange={set("location")} maxLength={120} placeholder="Capital Factory, Austin" />
        </label>
      </div>
      <label>
        <span>
          Description <em>(optional)</em>
        </span>
        <textarea value={f.description} onChange={set("description")} maxLength={600} rows={3} placeholder="Pizza at 6, demos at 6:30. Bring a laptop and something you built." />
      </label>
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
