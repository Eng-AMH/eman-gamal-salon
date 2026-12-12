// cashier bookings list: today + upcoming, by appointment time, cancelled hidden, not pushed out by newer bookings.
// Run: node --experimental-sqlite tests/cashier_list.mjs
import { makeDB } from "./shim.mjs";
import worker from "../src/worker.js";
const env = { DB: makeDB(), SETUP_TOKEN: "tok-123", SECRET: "test-secret-0123456789-abcdefghijklmnop", SEED_DEMO: "1", ASSETS: { fetch: async () => new Response("asset") } };
const O = "https://salon.test";
let cookie = "", pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : (fail++, console.log("FAIL:", m, x ?? "")); };
async function api(method, path, body) {
  const h = { origin: O, "content-type": "application/json", "cf-connecting-ip": "1.1.1.1" };
  if (cookie) h.cookie = cookie;
  const r = await worker.fetch(new Request(O + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  const sc = r.headers.get("set-cookie"); if (sc && /__Host-s=[^;]+/.test(sc)) cookie = sc.split(";")[0];
  let j = null; try { j = await r.json(); } catch {}
  return { s: r.status, j };
}
const login = (u, p) => { cookie = ""; return api("POST", "/api/login", { username: u, password: p }); };
const cairo = (n = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date(Date.now() + n * 864e5));
const TODAY = cairo(0);

await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await login("admin", "Passw0rd!!x");
await api("POST", "/api/users", { username: "cash1", name: "Cashier", password: "longpassword1", role: "cashier", branch_id: 1, active: 1 });
const ins = env.DB.prepare("insert into bookings(branch_id,service_id,date,time,name,phone,status,created,ref,svc_ar,svc_en,price,station,start_min,end_min) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
let n = 0;
const add = (o) => { n++; return ins.bind(o.b ?? 1, 1, o.date, o.time ?? "12:00", o.name, "2010000" + String(1000 + n), o.st ?? "confirmed", o.created ?? Date.now() + n, "R" + String(100000 + n), "خدمة", "Svc", 100, "hair", 720, 750).run(); };

// the booking that matters: made long ago, for tomorrow
await add({ name: "Early Bird", date: cairo(1), time: "09:30", created: Date.now() - 14 * 864e5 });
await add({ name: "Past Done", date: cairo(-2), st: "done" });
await add({ name: "Today Late", date: TODAY, time: "18:00" });
await add({ name: "Today Early", date: TODAY, time: "10:00", st: "pending" });
await add({ name: "Today Cancelled", date: TODAY, st: "cancelled" });
await add({ name: "Other Branch", b: 2, date: TODAY, time: "11:00" });
// 210 NEWER bookings far in the future: with the old "newest 200 by creation" list they pushed the early bird out
for (let i = 0; i < 210; i++) await add({ name: "Far " + i, date: cairo(20 + (i % 20)), time: "13:00" });

const q = (extra = "") => `/api/bookings?order=appt&skip=cancelled&from=${TODAY}${extra}`;

// ---- the old call (what the cashier used to do) really loses it ----
let r = await api("GET", "/api/bookings");
ok(r.j.length === 200 && !r.j.some((b) => b.name === "Early Bird"), "old unfiltered list drops the old booking (the bug)", r.j.length);

// ---- cashier list ----
await login("cash1", "longpassword1");
r = await api("GET", q());
ok(r.s === 200, "cashier list ok", r.s);
const names = r.j.map((b) => b.name);
ok(names[0] === "Today Early" && names[1] === "Today Late" && names[2] === "Early Bird", "today first, by time, then the next days", names.slice(0, 4).join());
ok(!names.includes("Past Done"), "past bookings are not listed");
ok(!names.includes("Today Cancelled"), "cancelled bookings are not listed");
ok(!names.includes("Other Branch"), "cashier only sees own branch");
ok(r.j.length <= 200, "capped at 200", r.j.length);
ok(r.j.every((b, i, a) => !i || (a[i - 1].date + a[i - 1].time) <= (b.date + b.time)), "sorted by appointment date+time");
r = await api("GET", q(`&to=${TODAY}`)); ok(r.j.length === 2 && r.j.every((b) => b.date === TODAY), "today only", r.j.map((b) => b.name).join());
r = await api("GET", `/api/bookings?order=appt&skip=cancelled&from=${cairo(1)}&to=${cairo(1)}`); ok(r.j.length === 1 && r.j[0].name === "Early Bird", "one chosen day (from=to)", JSON.stringify(r.j.map((b) => b.name)));
r = await api("GET", q("&q=Early")); ok(r.j.length === 2 && r.j.some((b) => b.name === "Today Early") && r.j.some((b) => b.name === "Early Bird"), "search by name inside today+upcoming", r.j.map((b) => b.name).join());
r = await api("GET", q("&to=" + TODAY + "&q=Zzz")); ok(r.j.length === 0, "search with no match is empty");
r = await api("GET", q("&branch=2")); ok(r.j.every((b) => b.branch_id === 1), "cashier cannot pick another branch", r.j.map((b) => b.branch_id).join());

// ---- admin on the cashier screen: picks the branch ----
await login("admin", "Passw0rd!!x");
r = await api("GET", q("&branch=2")); ok(r.j.length === 1 && r.j[0].name === "Other Branch", "admin can view branch 2", JSON.stringify(r.j.map((b) => b.name)));
r = await api("GET", q("&branch=1&to=" + TODAY)); ok(r.j.length === 2, "admin branch 1 today", r.j.length);
// admin's own bookings tab is unchanged: newest first, can still page and see cancelled
r = await api("GET", "/api/bookings?limit=5"); ok(r.j.length === 5 && r.j[0].id > r.j[1].id, "admin default order unchanged (newest first)");
r = await api("GET", `/api/bookings?status=cancelled`); ok(r.j.some((b) => b.name === "Today Cancelled"), "admin can still list cancelled");
const last = r.j[r.j.length - 1].id; r = await api("GET", `/api/bookings?before=${last}&limit=3`); ok(r.j.every((b) => b.id < last), "paging with before still works");

console.log(`\nPASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
