// closure days: add a range (one branch / all), warn about existing bookings, block booking, reopen.
// Run: node --experimental-sqlite tests/closures.mjs
import { makeDB } from "./shim.mjs";
import worker from "../src/worker.js";
const env = { DB: makeDB(), SETUP_TOKEN: "tok-123", SECRET: "test-secret-0123456789-abcdefghijklmnop", SEED_DEMO: "1", ASSETS: { fetch: async () => new Response("asset") } };
const O = "https://salon.test";
let cookie = "", pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : (fail++, console.log("FAIL:", m, x ?? "")); };
async function api(method, path, body, o = {}) {
  const h = { origin: O, "content-type": "application/json", "cf-connecting-ip": o.ip || "1.1.1.1" };
  if (!o.nocookie && cookie) h.cookie = cookie;
  const r = await worker.fetch(new Request(O + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  const sc = r.headers.get("set-cookie"); if (sc && /__Host-s=[^;]+/.test(sc)) cookie = sc.split(";")[0];
  let j = null; try { j = await r.json(); } catch {}
  return { s: r.status, j };
}
const login = async (u, p) => { cookie = ""; return api("POST", "/api/login", { username: u, password: p }); };
const plus = (n) => new Date(Date.now() + n * 864e5 + 2 * 36e5).toISOString().slice(0, 10);
const addD = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await login("admin", "Passw0rd!!x");
await api("POST", "/api/users", { username: "cash1", name: "Cashier", password: "longpassword1", role: "cashier", branch_id: 1, active: 1 });
const pub = (await api("GET", "/api/public", undefined, { nocookie: true })).j;
const B1 = pub.branches[0].id, B2 = pub.branches[1].id;
for (const b of [B1, B2]) await api("POST", "/api/staff", { name: "Staff" + b, branch_id: b });
const svc = pub.services.find((s) => s.cat === "hair");
const slots = async (b, d) => (await api("GET", `/api/slots?branch=${b}&service=${svc.id}&date=${d}`, undefined, { nocookie: true })).j;
const D = plus(4), D2 = addD(D, 1), D5 = plus(9);

// ---- access ----
let r = await api("GET", "/api/closures", undefined, { nocookie: true }); ok(r.s === 401, "list needs login", r.s);
r = await api("POST", "/api/closures", { branch_id: B1, from: D }, { nocookie: true }); ok(r.s === 401, "add needs login", r.s);
r = await api("DELETE", `/api/closures?branch_id=${B1}&from=${D}`, undefined, { nocookie: true }); ok(r.s === 401, "delete needs login", r.s);
await login("cash1", "longpassword1");
r = await api("GET", "/api/closures"); ok(r.s === 403, "cashier cannot list", r.s);
r = await api("POST", "/api/closures", { branch_id: B1, from: D }); ok(r.s === 403, "cashier cannot add", r.s);
r = await api("DELETE", `/api/closures?branch_id=${B1}&from=${D}`); ok(r.s === 403, "cashier cannot delete", r.s);
await login("admin", "Passw0rd!!x");

// ---- validation ----
const bad = [["no branch", {}], ["unknown branch", { branch_id: 9999 }], ["branch text", { branch_id: "abc" }],
  ["no date", { branch_id: B1 }], ["bad date", { branch_id: B1, from: "2026-13-40" }], ["past date", { branch_id: B1, from: plus(-3) }],
  ["to before from", { branch_id: B1, from: D2, to: D }], ["range too long", { branch_id: B1, from: D, to: addD(D, 200) }]];
for (const [n, b] of bad) { r = await api("POST", "/api/closures", b); ok(r.s === 400, "reject: " + n, r.s); }
r = await api("GET", "/api/closures"); ok(r.s === 200 && r.j.length === 0, "nothing saved by rejected calls", JSON.stringify(r.j));

// ---- before closing: bookable ----
ok((await slots(B1, D)).length > 0, "branch 1 has slots before closing");
const first = (await slots(B1, D)).find((x) => x.free);
r = await api("POST", "/api/book", { branch_id: B1, service_id: svc.id, date: D, time: first.t, name: "Client One", phone: "01012345601", consent: true, client_ref: "cl-1-aaaaaaaa" }, { nocookie: true, ip: "5.5.5.1" });
ok(r.s === 200, "booking taken before closing", JSON.stringify(r));

// ---- existing booking -> warning first, nothing written ----
r = await api("POST", "/api/closures", { branch_id: B1, from: D, to: D2, reason: "عيد" });
ok(r.s === 409 && r.j.error === "has_bookings" && r.j.count === 1 && r.j.bookings[0].name === "Client One", "warns about existing booking", JSON.stringify(r));
ok((await api("GET", "/api/closures")).j.length === 0, "warning wrote nothing");
r = await api("POST", "/api/closures", { branch_id: B1, from: D, to: D2, reason: "عيد", confirm: true });
ok(r.s === 200 && r.j.days === 2 && r.j.bookings === 1, "close anyway after warning", JSON.stringify(r));
r = await api("GET", "/api/closures"); ok(r.j.length === 2 && r.j.every((c) => c.branch_id === B1 && c.reason === "عيد"), "two days saved for branch 1", JSON.stringify(r.j));

// ---- effects ----
ok((await slots(B1, D)).length === 0 && (await slots(B1, D2)).length === 0, "closed days have no slots");
ok((await slots(B2, D)).length > 0, "other branch still open");
r = await api("POST", "/api/book", { branch_id: B1, service_id: svc.id, date: D2, time: "12:00", name: "Client Two", phone: "01012345602", consent: true, client_ref: "cl-2-aaaaaaaa" }, { nocookie: true, ip: "5.5.5.2" });
ok(r.s === 400, "online booking on a closed day refused", r.s);
r = await api("POST", "/api/bookings/manual", { branch_id: B1, service_id: svc.id, date: D2, time: "12:00", name: "Walk In", phone: "01012345603" });
ok(r.s === 400, "manual booking on a closed day refused", r.s);
const bk = (await api("GET", "/api/bookings?limit=50")).j.find((b) => b.name === "Client One");
ok(bk && bk.status !== "cancelled", "existing booking is NOT cancelled automatically", bk && bk.status);

// ---- all branches ----
r = await api("POST", "/api/closures", { branch_id: "all", from: D5, reason: "صيانة" });
ok(r.s === 200 && r.j.days === 1, "close all branches", JSON.stringify(r));
r = await api("GET", "/api/closures"); ok(r.j.filter((c) => c.date === D5).length === pub.branches.length, "one row per branch", JSON.stringify(r.j));
ok((await slots(B1, D5)).length === 0 && (await slots(B2, D5)).length === 0, "all branches closed that day");
r = await api("POST", "/api/closures", { branch_id: "all", from: D5, reason: "تجديد" });
ok(r.s === 200, "re-adding the same day is fine", r.s);
r = await api("GET", "/api/closures"); ok(r.j.filter((c) => c.date === D5).length === pub.branches.length && r.j.filter((c) => c.date === D5).every((c) => c.reason === "تجديد"), "same day updates the reason, no duplicates", JSON.stringify(r.j));

// ---- reopen ----
r = await api("DELETE", `/api/closures?branch_id=all&from=${D5}`); ok(r.s === 200, "reopen all", r.s);
ok((await slots(B1, D5)).length > 0 && (await slots(B2, D5)).length > 0, "slots are back after reopening");
r = await api("DELETE", `/api/closures?branch_id=${B1}&from=${D}&to=${D2}`); ok(r.s === 200, "reopen a range", r.s);
ok((await slots(B1, D)).length > 0, "range reopened");
r = await api("POST", "/api/bookings/manual", { branch_id: B1, service_id: svc.id, date: D2, time: "12:00", name: "Walk In", phone: "01012345603" });
ok(r.s === 200, "control: the same manual booking works once reopened", JSON.stringify(r));
r = await api("GET", "/api/closures"); ok(r.j.length === 0, "list empty after reopening", JSON.stringify(r.j));
r = await api("DELETE", `/api/closures?branch_id=zzz&from=${D}`); ok(r.s === 400, "delete bad branch", r.s);
r = await api("DELETE", `/api/closures?branch_id=${B1}`); ok(r.s === 400, "delete needs a date", r.s);

// ---- audit ----
const au = await env.DB.prepare("select action from audit where action like 'closure.%'").all();
ok(au.results.length >= 4, "closures are audited", JSON.stringify(au.results));

console.log(`\nPASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
