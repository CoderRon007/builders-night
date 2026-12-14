// End-to-end API check against a running server: BASE=http://localhost:3000 ADMIN_PASSWORD=... node scripts/api-test.js
const BASE = process.env.BASE || "http://localhost:3000";
const PW = process.env.ADMIN_PASSWORD || "buildersnight";
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"} ${msg}`); if (!cond) fails++; };
async function call(path, { method = "GET", body, device = "device-host-0001", token } = {}) {
  const headers = { "X-Device-Id": device };
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body && JSON.stringify(body) });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

const bad = await call("/api/login", { method: "POST", body: { password: "nope" } });
ok(bad.status === 401, "wrong password rejected");
const { data: { token } } = await call("/api/login", { method: "POST", body: { password: PW } });
ok(Boolean(token), "admin login");
ok((await call("/api/events", { method: "POST", body: { title: "x" } })).status === 401, "create needs admin");

const created = await call("/api/events", { method: "POST", token, body: { title: "Test Night", starts_at: new Date(Date.now() + 864e5).toISOString(), location: "Austin", prize: "Mechanical keyboard" } });
const code = created.data.event?.code;
ok(/^[A-Z0-9]{6}$/.test(code || ""), `event created ${code}`);
const list = await call("/api/events");
ok(list.data.events.some((e) => e.code === code) && !("id" in list.data.events[0]), "portal lists it without ids");
ok(list.data.events.find((e) => e.code === code)?.prize === "Mechanical keyboard", "portal shows grand prize");
const edited = await call(`/api/event?code=${code}`, { method: "PATCH", token, body: { prize: "  Keyboard + swag  " } });
ok(edited.data.event?.prize === "Keyboard + swag", "grand prize editable");

const checkin = (device, name) => call(`/api/checkin?code=${code}`, { method: "POST", device, body: { name, email: `${name.toLowerCase()}@example.com`, opt_in: name === "Ada" } });
ok((await call(`/api/signup?code=${code}`, { method: "POST", device: "device-nocheck-0001", body: { name: "X", project: "Y" } })).status === 403, "signup needs check-in");
ok((await call(`/api/checkin?code=${code}`, { method: "POST", device: "device-bad-0001", body: { name: "Bad", email: "nope" } })).status === 400, "bad email rejected");
for (const n of ["Ada", "Linus", "Grace", "Ken"]) await checkin(`device-${n.toLowerCase()}-0001`, n);
for (const i of [1, 2, 3, 4]) await checkin(`device-voter-000${i}`, `Voter${i}`);
const people = ["Ada", "Linus", "Grace", "Ken"];
const ids = {};
for (const [i, n] of people.entries()) {
  const r = await call(`/api/signup?code=${code}`, { method: "POST", device: `device-${n.toLowerCase()}-0001`, body: { name: n, project: `${n}'s project`, link: "@" + n.toLowerCase() } });
  ids[n] = r.data.id;
  ok(r.status === 200, `signup ${n}`);
}
const dup = await call(`/api/signup?code=${code}`, { method: "POST", device: "device-ada-0001", body: { name: "Ada", project: "again" } });
ok(dup.status === 400, "duplicate signup blocked");
let st = (await call(`/api/event?code=${code}`, { device: "device-ada-0001" })).data;
ok(st.queue.map((s) => s.name).join() === "Ada,Linus,Grace,Ken", "queue order");
ok(st.mySignup?.name === "Ada" && st.queue[0].link === "https://github.com/ada", "mySignup + github link normalised");
ok(st.queue[0].votes === undefined && st.event.id === undefined, "no tallies/ids for attendees");

const host = (body) => call(`/api/host?code=${code}`, { method: "POST", token, body });
ok((await call(`/api/host?code=${code}`, { method: "POST", body: { action: "next" } })).status === 401, "host actions need admin");
st = (await host({ action: "move", id: ids.Ken, dir: "up" })).data;
ok(st.queue.map((s) => s.name).join() === "Ada,Linus,Ken,Grace", "move up");
st = (await host({ action: "top", id: ids.Grace })).data;
ok(st.queue.map((s) => s.name).join() === "Grace,Ada,Linus,Ken", "make up next");
st = (await host({ action: "next" })).data;
ok(st.current?.name === "Grace" && st.event.status === "live", "next -> Grace on stage, night live");
st = (await host({ action: "replace", id: ids.Linus, name: "Margaret", project: "Apollo" })).data;
ok(st.queue.map((s) => s.name).join() === "Ada,Margaret,Ken" && st.removed.some((s) => s.name === "Linus"), "replace keeps slot");
st = (await host({ action: "next" })).data;
ok(st.current?.name === "Ada" && st.done.map((s) => s.name).join() === "Grace", "next -> Ada, Grace done");
st = (await host({ action: "add", name: "Walk-in", project: "Live coding", top: true })).data;
ok(st.queue[0].name === "Walk-in", "add to top");
st = (await host({ action: "next" })).data;
st = (await host({ action: "finish" })).data;
ok(!st.current && st.done.length === 3, "finish -> intermission");

const vote = (device, speakerId) => call(`/api/vote?code=${code}`, { method: "POST", device, body: { speakerId } });
ok((await vote("device-voter-0001", ids.Grace)).status === 400, "vote blocked while closed");
await call(`/api/event?code=${code}`, { method: "PATCH", token, body: { voting_open: true } });
ok((await vote("device-voter-0001", ids.Grace)).status === 200, "vote cast");
ok((await vote("device-voter-0002", ids.Grace)).status === 200, "vote cast 2");
ok((await vote("device-voter-0003", ids.Ada)).status === 200, "vote cast 3");
ok((await vote("device-voter-0003", ids.Grace)).status === 200, "vote changed");
ok((await vote("device-ada-0001", ids.Ada)).status === 400, "self vote blocked");
ok((await vote("device-voter-0004", ids.Ken)).status === 400, "can't vote for someone who hasn't demoed");
ok((await vote("device-voter-0009", ids.Grace)).status === 403, "vote needs check-in");
st = (await call(`/api/event?code=${code}`, { device: "device-voter-0003" })).data;
ok(st.myVote === ids.Grace && st.totalVotes === 3 && st.leaderboard === null, "tally hidden before reveal");
await call(`/api/event?code=${code}`, { method: "PATCH", token, body: { winner_revealed: true } });
st = (await call(`/api/event?code=${code}`)).data;
ok(st.leaderboard?.[0]?.name === "Grace" && st.leaderboard[0].votes === 3 && !st.event.voting_open, "winner revealed, voting closed");

const rep = (await call(`/api/attendees?code=${code}`, { token })).data;
const ada = rep.rows?.find((r) => r.name === "Ada");
ok(rep.rows?.length === 10 && ada?.attendance === "In the room" && ada?.email === "ada@example.com" && ada.opt_in && ada.demoed && !ada.voted, "attendee report (8 check-ins + 2 walk-ins)");
ok(rep.rows.find((r) => r.name === "Voter3")?.voted_for === "Grace", "report shows who voted for whom");
ok((await call(`/api/attendees?code=${code}`)).status === 401, "report needs admin");
ok(Boolean((await call(`/api/event?code=${code}&host=1`, { token })).data.attendeeCount === 8), "host sees attendee count");
st = (await call(`/api/event?code=${code}`, { method: "PATCH", token, body: { status: "ended" } })).data;
ok(st.event.status === "ended" && !st.event.signups_open, "end night closes signups");
ok((await call(`/api/signup?code=${code}`, { method: "POST", device: "device-late-0001", body: { name: "Late", project: "x" } })).status === 400, "no signups after end");
ok((await call(`/api/event?code=ZZZZZZ`)).status === 404, "unknown code 404");
const hy = (await call("/api/events", { method: "POST", token, body: { title: "Hybrid Night", format: "hybrid" } })).data.event;
ok(hy?.format === "hybrid", "hybrid night created");
ok((await call(`/api/checkin?code=${hy.code}`, { method: "POST", device: "device-hy-0001", body: { name: "Remote", email: "r@example.com" } })).status === 400, "hybrid check-in needs in-room/online");
ok((await call(`/api/checkin?code=${hy.code}`, { method: "POST", device: "device-hy-0001", body: { name: "Remote", email: "r@example.com", attendance: "online" } })).status === 200, "hybrid online check-in");
const hst = (await call(`/api/event?code=${hy.code}&host=1`, { token })).data;
ok(hst.onlineCount === 1 && hst.inRoomCount === 0, "online/in-room counts");
ok((await call(`/api/attendees?code=${hy.code}`, { token })).data.rows[0].attendance === "Online", "CSV shows Online");
ok((await call(`/api/events`, { method: "POST", token, body: { title: "x", format: "space" } })).status === 400, "bad format rejected");
await call(`/api/event?code=${hy.code}`, { method: "DELETE", token });
if (!process.env.KEEP) ok((await call(`/api/event?code=${code}`, { method: "DELETE", token })).status === 200, "delete night");
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
