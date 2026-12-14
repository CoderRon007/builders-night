export function fmtDate(iso, opts = {}) {
  if (!iso) return "Date TBA";
  const d = new Date(iso);
  return d.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", ...opts });
}

export function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(v) {
  return v ? new Date(v).toISOString() : null;
}

export const STATUS_LABEL = { upcoming: "Upcoming", live: "Live", ended: "Ended" };

export function joinUrl(code) {
  return `${window.location.origin}/e/${code}`;
}

export function prettyLink(url) {
  try {
    const u = new URL(url);
    return (u.host.replace(/^www\./, "") + u.pathname).replace(/\/$/, "");
  } catch {
    return url;
  }
}
export const FORMAT_LABEL = { in_person: "In person", virtual: "Virtual", hybrid: "Hybrid" };
