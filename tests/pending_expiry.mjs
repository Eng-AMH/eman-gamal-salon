// pending bookings: cancelled only when the appointment is close (setting pend_b hours), never sooner than 1h after booking.
// Run: node --experimental-sqlite tests/pending_expiry.mjs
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
const setCfg = async (p) => { const cur = (await api("GET", "/api/settings")).j; return api("POST", "/api/settings", { ...cur, rush: JSON.parse(cur.rush || "[]"), ...p }); };
const cron = async () => { const ps = []; await worker.scheduled({}, env, { waitUntil: (p) => ps.push(p) }); await Promise.all(ps); };
const cairoAt = (offH) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(Date.now() + offH * 36e5)).map((x) => [x.type, x.value]));
  const min = (+p.hour % 24) * 60 + +p.minute;
  return { date: `${p.year}-${p.month}-${p.day}`, min, time: String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0") };
};
await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await api("POST", "/api/login", { username: "admin", password: "Passw0rd!!x" });
const ins = env.DB.prepare("insert into bookings(branch_id,service_id,date,time,name,phone,status,created,ref,svc_ar,svc_en,price,station,start_min,end_min) values(1,1,?,?,?,?,?,?,?,'خ','S',100,'hair',?,?)");
let n = 0;
const add = (name, apptH, createdAgoH, st = "pending") => { n++; const a = cairoAt(apptH); return ins.bind(a.date, a.time, name, "2010000" + (1000 + n), st, Date.now() - createdAgoH * 36e5, "P" + (100000 + n), a.min, a.min + 30).run(); };
const st = async (name) => (await env.DB.prepare("select status,status_by from bookings where name=?").bind(name).first());

// settings: default 3, range 0..72, old pend_h gone
let r = await api("GET", "/api/settings"); ok(r.j.pend_b === 3 && !("pend_h" in r.j), "default is 3h before the appointment", JSON.stringify(r.j));
r = await setCfg({ pend_b: 73 }); ok(r.s === 400, "pend_b above 72 rejected", r.s);

await add("Close-Old", 2, 5);       // appointment in 2h, booked 5h ago      -> cancel
await add("Close-Fresh", 2, 0.17);  // appointment in 2h, booked 10 min ago -> keep (grace)
await add("Far-Today", 5, 24);      // appointment in 5h, booked yesterday  -> keep
await add("Tomorrow-Old", 30, 72);  // appointment tomorrow, booked 3d ago  -> keep (old rule would cancel)
await add("Past-Pending", -1, 24);  // appointment already passed           -> cancel
await add("Close-Confirmed", 1, 24, "confirmed"); // confirmed never touched
await add("Close-Done", 1, 24, "done");
await cron();
ok((await st("Close-Old")).status === "cancelled", "pending booking close to its appointment is cancelled");
ok((await st("Close-Old")).status_by === null, "marked as system-cancelled (no user)");
ok((await st("Close-Fresh")).status === "pending", "booked <1h ago: kept so the cashier can confirm");
ok((await st("Far-Today")).status === "pending", "appointment still >3h away: kept");
ok((await st("Tomorrow-Old")).status === "pending", "old booking for tomorrow is NOT cancelled any more (the bug)");
ok((await st("Past-Pending")).status === "cancelled", "appointment time passed and never confirmed: cancelled");
ok((await st("Close-Confirmed")).status === "confirmed", "confirmed bookings untouched");
ok((await st("Close-Done")).status === "done", "done bookings untouched");

// the window follows the setting
r = await setCfg({ pend_b: 6 }); ok(r.s === 200, "setting 6 saved", r.s);
await cron(); ok((await st("Far-Today")).status === "cancelled", "setting 6h: booking 5h away now cancelled");
ok((await st("Tomorrow-Old")).status === "pending", "setting 6h: tomorrow still safe");

// 0 = never
await add("Zero-Test", 0.5, 24);
r = await setCfg({ pend_b: 0 }); ok(r.s === 200, "setting 0 saved", r.s);
await cron(); ok((await st("Zero-Test")).status === "pending", "pend_b=0 turns the auto-cancel off");

// it also runs on the booking/slots path, not only cron
await setCfg({ pend_b: 3 });
await add("Slots-Trigger", 1, 9);
await api("GET", `/api/slots?branch=1&service=1&date=${cairoAt(48).date}`);
ok((await st("Slots-Trigger")).status === "cancelled", "also applied when slots are requested");

// cancelled-by-system booking can be reopened by admin only if the slot is free (existing behaviour) - status endpoint still works
console.log(`pending_expiry: ${pass} ok, ${fail} failed`);
process.exit(fail ? 1 : 0);
