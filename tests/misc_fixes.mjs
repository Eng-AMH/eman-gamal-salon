// closure days: add a range (one branch / all), warn about existing bookings, block booking, reopen.
import fs from "node:fs";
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
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await login("admin", "Passw0rd!!x");
const pub = (await api("GET", "/api/public", undefined, { nocookie: true })).j;
const B1 = pub.branches[0].id;
await api("POST", "/api/staff", { name: "S1", branch_id: B1 }); await api("POST", "/api/staff", { name: "S2", branch_id: B1 });
const svc = pub.services.find((s) => s.cat === "hair");

// ---- dashboard "bookings this month": confirmed + done only ----
const m0 = (await api("GET", "/api/stats")).j.month;
const ins = env.DB.prepare("insert into bookings(branch_id,service_id,date,time,name,phone,status,created,ref,svc_ar,svc_en,price,station,start_min,end_min) values(?,?,?,?,?,?,?,?,?,'خ','S',100,'hair',720,750)");
let n = 0;
for (const st of ["pending", "confirmed", "done", "no_show", "cancelled", "pending"]) { n++; await ins.bind(B1, svc.id, today, "12:00", "M" + n, "2019990" + (1000 + n), st, Date.now(), "M" + (100000 + n)).run(); }
const m1 = (await api("GET", "/api/stats")).j.month;
ok(m1 - m0 === 2, "month count adds only confirmed+done (not pending / no-show / cancelled)", `before=${m0} after=${m1}`);

// ---- manual booking respects the service's allowed time window (t_from / t_to) ----
await env.DB.prepare("update services set t_from=720,t_to=840 where id=?").bind(svc.id).run(); // 12:00-14:00 only
const D = plus(4);
const man = (t) => api("POST", "/api/bookings/manual", { branch_id: B1, service_id: svc.id, date: D, time: t, name: "Walk In", phone: "01077700001" });
let r = await man("10:00"); ok(r.s === 400, "manual booking before the service window is refused", r.s);
r = await man("16:00"); ok(r.s === 400, "manual booking after the service window is refused", r.s);
r = await man("12:30"); ok(r.s === 200, "manual booking inside the window is accepted", r.s + " " + JSON.stringify(r.j));
await env.DB.prepare("update services set t_from=null,t_to=null where id=?").bind(svc.id).run();

// ---- wording ----
const c = fs.readFileSync("public/content.js", "utf8"), app = fs.readFileSync("public/app.js", "utf8"), adm = fs.readFileSync("public/admin.js", "utf8");
ok(/^reopenNote:.+\|.+$/m.test(c), "reopen note text exists (ar|en)");
ok(app.includes("t(o.note||'askUndo')"), "ask() can show a custom note and falls back to the generic one");
ok(adm.includes("note:'reopenNote'"), "booking cancel dialog uses the reopen note, not 'cannot be undone'");
ok(/^askUndo:/m.test(c), "generic 'cannot be undone' still there for real deletes");
console.log(`misc_fixes: ${pass} ok, ${fail} failed`);
process.exit(fail ? 1 : 0);
