// Local dev/preview server: runs the /api functions (same handlers Vercel uses) + Vite.
import express from "express";
import path from "node:path";
import fs from "node:fs";

const PORT = Number(process.env.PORT || 3000);
const prod = process.env.NODE_ENV === "production";
const app = express();
app.use(express.json({ limit: "20kb" }));

for (const name of ["login", "events", "event", "signup", "vote", "host", "checkin", "attendees"]) {
  const mod = await import(`./api/${name}.js`);
  app.all(`/api/${name}`, (req, res) => mod.default(req, res));
}

if (prod) {
  const dist = path.resolve("dist");
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({ server: { middlewareMode: true, allowedHosts: true, hmr: false }, appType: "spa" });
  app.use(vite.middlewares);
}

app.listen(PORT, "0.0.0.0", () => {
  const db = process.env.DATABASE_URL || process.env.POSTGRES_URL ? "Postgres" : "local file store (.data/dev.json)";
  console.log(`Builders Night on http://localhost:${PORT} (${prod ? "production build" : "dev"}, ${db})`);
  if (!process.env.ADMIN_PASSWORD) console.log("Admin password (dev default): buildersnight");
});
