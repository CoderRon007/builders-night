import { useState } from "react";
import { ErrorBox } from "./Layout.jsx";
import { toLocalInput, fromLocalInput } from "../lib/format.js";

export default function EventForm({ initial = {}, submitLabel = "Create night", onSubmit, onCancel }) {
  const [f, setF] = useState({
    title: initial.title || "Builders Night",
    format: initial.format || "in_person",
    starts_at: toLocalInput(initial.starts_at),
    location: initial.location || "",
    description: initial.description || "",
    prize: initial.prize || "",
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
      <div className="field">
        <span className="field-label">Format</span>
        <div className="seg" role="radiogroup" aria-label="Format">
          {[["in_person", "In person"], ["virtual", "Virtual"], ["hybrid", "Hybrid"]].map(([v, label]) => (
            <button type="button" key={v} role="radio" aria-checked={f.format === v} className={f.format === v ? "on" : ""} onClick={() => setF({ ...f, format: v })}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="form-row">
        <label>
          <span>Date and time</span>
          <input type="datetime-local" value={f.starts_at} onChange={set("starts_at")} />
        </label>
        <label>
          <span>Location</span>
          <input value={f.location} onChange={set("location")} maxLength={120} placeholder={f.format === "virtual" ? "Online (screen share)" : "Capital Factory, Austin"} />
        </label>
      </div>
      <label>
        <span>
          Grand prize <em>(optional, shown to everyone)</em>
        </span>
        <input value={f.prize} onChange={set("prize")} maxLength={120} placeholder="Mechanical keyboard + Coder swag pack" />
      </label>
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
