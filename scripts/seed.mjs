// Seeds a demo night on a running dev server: BASE=http://localhost:3002 node scripts/seed.mjs
const BASE = process.env.BASE || "http://localhost:3000";
const PW = process.env.ADMIN_PASSWORD || "buildersnight";
const call = async (path, { method = "GET", body, device = "seed-device-0000", token } = {}) => {
  const headers = { "X-Device-Id": device, "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body && JSON.stringify(body) });
  return r.json();
};
const { token } = await call("/api/login", { method: "POST", body: { password: PW } });
const at = (days, h) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, 30, 0, 0); return d.toISOString(); };
const { event } = await call("/api/events", { method: "POST", token, body: { title: "Builders Night: Austin", starts_at: at(0, 18), location: "Capital Factory, Austin", description: "Pizza at 6, demos at 6:30. Bring a laptop and something you built." } });
await call("/api/events", { method: "POST", token, body: { title: "Builders Night: SF", format: "hybrid", starts_at: at(9, 18), location: "Coder HQ, San Francisco" } });
await call("/api/events", { method: "POST", token, body: { title: "Builders Night: Online", format: "virtual", starts_at: at(23, 19), location: "Online (screen share)" } });
const people = [
  ["Maya Chen", "Homelab GPU cluster that runs my coding agents", "Three used 3090s, Proxmox, and a lot of zip ties.", "@mayachen"],
  ["Dev Patel", "A CLI that turns Slack threads into PRs", "", "@devp"],
  ["Sam Rivera", "Raspberry Pi plant monitor with a Discord bot", "It yells at me when the basil is thirsty.", ""],
  ["Jordan Lee", "Self-hosted dev environments for my robotics club", "", "github.com/jlee"],
  ["Priya Nair", "Vector search over my notes, 100% local", "", ""],
];
const ids = [];
for (const [i, [name, project, blurb, link]] of people.entries()) {
  await call(`/api/checkin?code=${event.code}`, { method: "POST", device: `seed-person-${i}-000`, body: { name, email: `${name.split(" ")[0].toLowerCase()}@example.com` } });
  const r = await call(`/api/signup?code=${event.code}`, { method: "POST", device: `seed-person-${i}-000`, body: { name, project, blurb, link } });
  ids.push(r.id);
}
await call(`/api/host?code=${event.code}`, { method: "POST", token, body: { action: "next" } });
await call(`/api/host?code=${event.code}`, { method: "POST", token, body: { action: "next" } });
console.log(event.code);
