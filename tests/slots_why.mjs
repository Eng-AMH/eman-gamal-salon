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

await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await login("admin", "Passw0rd!!x");
const pub = (await api("GET", "/api/public", undefined, { nocookie: true })).j;
const B1 = pub.branches[0].id;
await api("POST", "/api/staff", { name: "Staff1", branch_id: B1 });
const svc = pub.services.find((s) => s.cat === "hair");
const why = async (d, extra = "") => (await api("GET", `/api/slots?branch=${B1}&service=${svc.id}&date=${d}&why=1${extra}`, undefined, { nocookie: true })).j;
const sets = (await api("GET", "/api/settings")).j, MAXD = +sets.maxdays;
const dow = (d) => new Date(d + "T00:00:00Z").getUTCDay();

// old call keeps returning a plain array (nothing else breaks)
let r = await api("GET", `/api/slots?branch=${B1}&service=${svc.id}&date=${plus(3)}`, undefined, { nocookie: true });
ok(Array.isArray(r.j), "without why=1 the answer is still a plain array");

// normal day: slots, no reason
let w = await why(plus(3)); ok(w.slots.length > 0 && w.why === null, "open day: slots and why=null", JSON.stringify(w).slice(0, 120));
// past / too far
w = await why(plus(-2)); ok(w.slots.length === 0 && w.why === "past", "past day -> past", JSON.stringify(w));
w = await why(plus(MAXD + 5)); ok(w.slots.length === 0 && w.why === "far", "beyond booking window -> far", JSON.stringify(w));
// closure
const C = plus(5);
r = await api("POST", "/api/closures", { branch_id: B1, from: C, reason: "internal note" }); ok(r.s === 200, "closure added", r.s);
w = await why(C); ok(w.slots.length === 0 && w.why === "closed", "closed day -> closed", JSON.stringify(w));
ok(!JSON.stringify(w).includes("internal"), "closure reason is not leaked to the public");
// weekly day off
const OFFD = plus(6);
r = await api("POST", "/api/branches", { id: B1, name_ar: "ف", name_en: "B", off_day: dow(OFFD) }); ok(r.s === 200, "weekly off set", JSON.stringify(r.j));
w = await why(OFFD); ok(w.slots.length === 0 && w.why === "off", "weekly day off -> off", JSON.stringify(w));
await api("POST", "/api/branches", { id: B1, name_ar: "ف", name_en: "B", off_day: "" });
// today after closing time -> late
await env.DB.prepare("update branches set open_min=0,close_min=30,off_day=null where id=?").bind(B1).run();
w = await why(plus(0)); ok(w.slots.length === 0 && ["late", "past"].includes(w.why) , "today with no time left -> late", JSON.stringify(w));
await env.DB.prepare("update branches set open_min=null,close_min=null where id=?").bind(B1).run();
// all full
await env.DB.prepare("update stations set seats=0 where branch_id=?").bind(B1).run();
w = await why(plus(3)); ok(w.slots.length > 0 && w.slots.every((x) => !x.free) && w.why === "full", "every slot full -> full", JSON.stringify(w).slice(0, 140));

// every reason has a text in both languages
const c = fs.readFileSync("public/content.js", "utf8");
for (const k of ["Past", "Far", "Closed", "Off", "Late", "None", "Full", "Err"]) ok(new RegExp("^why" + k + ":.+\\|.+$", "m").test(c), "text why" + k);
console.log(`slots_why: ${pass} ok, ${fail} failed`);
process.exit(fail ? 1 : 0);
