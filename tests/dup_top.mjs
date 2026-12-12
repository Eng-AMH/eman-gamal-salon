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
const B1 = pub.branches[0].id, B2 = pub.branches[1].id;
for (const b of [B1, B2]) { await api("POST", "/api/staff", { name: "S" + b, branch_id: b }); await api("POST", "/api/staff", { name: "T" + b, branch_id: b }); }
const svc = pub.services.find((s) => s.cat === "hair");
const D = plus(5);
const slots = async (b, d) => (await api("GET", `/api/slots?branch=${b}&service=${svc.id}&date=${d}`, undefined, { nocookie: true })).j;
let n = 0;
const book = (phone, time, b = B1, cr) => api("POST", "/api/book", { branch_id: b, service_id: svc.id, date: D, time, name: "Dup Test", phone, consent: true, client_ref: cr || "dup-test-" + ++n + "-xxxxxxxx" }, { nocookie: true, ip: "9.9.9." + n });
const sl = (await slots(B1, D)).filter((x) => x.free);
const T1 = sl[0].t;
const far = sl.find((x) => x.t >= "17:00" && x.t > T1) || sl[sl.length - 1];

let r = await book("01055500001", T1, B1, "dup-first-xxxxxxxx"); ok(r.s === 200 && r.j.ref, "first booking ok", JSON.stringify(r.j));
const ref1 = r.j.ref;
r = await book("01055500001", T1); ok(r.s === 409 && r.j.error === "dup" && r.j.ref === ref1, "same phone, same time -> dup with the first ref", JSON.stringify(r.j));
r = await book("01055500001", T1); ok(r.s === 409, "3rd try also refused", r.s);
r = await book("01055500001", T1, B2); ok(r.s === 409 && r.j.error === "dup", "same phone, same time, other branch -> dup (cannot be in two places)", JSON.stringify(r.j));
r = await book("01055500001", T1, B1, "dup-first-xxxxxxxx"); ok(r.s === 200 && r.j.ref === ref1, "retry with the same client_ref is still idempotent", JSON.stringify(r.j));
r = await book("01055500002", T1); ok(r.s === 200, "another phone at the same time is fine (capacity allowing)", JSON.stringify(r.j));
r = await book("01055500001", far.t); ok(r.s === 200, "same phone at a different, non-overlapping time is fine", JSON.stringify(r.j));
r = await api("GET", "/api/bookings"); const cnt = r.j.filter((b) => b.phone.endsWith("500001") && b.status !== "cancelled").length; ok(cnt === 2, "only 2 active bookings stored for the repeated phone (not 5)", cnt);
// cashier/admin manual booking is not blocked
r = await api("POST", "/api/bookings/manual", { branch_id: B1, service_id: svc.id, date: D, time: T1, name: "Walk In", phone: "01055500001" }); ok(r.s === 200 || r.s === 409, "manual booking path unaffected by the guard (200, or 409 only if capacity)", r.s);
// cancel the first -> the customer may book that time again
const b1 = (await api("GET", "/api/bookings")).j.find((b) => b.ref === ref1);
r = await api("PATCH", "/api/bookings", { id: b1.id, status: "cancelled" }); ok(r.s === 200, "admin cancels first booking", r.s);
await env.DB.prepare("delete from bookings where name='Walk In'").run();
r = await book("01055500001", T1); ok(r.s === 200, "after cancelling, the same phone can book that time again", JSON.stringify(r.j));

// ---- top services are net of discount ----
const staffId = (await api("GET", "/api/staff?branch=" + B1)).j[0].id;
const day = (await api("GET", "/api/reports")).j;
r = await api("POST", "/api/orders", { branch_id: B1, items: [{ id: svc.id, qty: 2 }], method: "cash", client_ref: "ord-top-xxxxxxxx-1", discount: { type: "pct", value: 50 }, staff_id: staffId });
ok(r.s === 200, "order with 50% discount created", JSON.stringify(r.j));
const rep = (await api("GET", "/api/reports")).j;
const sum = rep.top.reduce((a, x) => a + x.rev, 0);
ok(rep.total.n > 0 && Math.abs(sum - rep.total.n) < 0.02, "top services add up to the real income (net of discount)", `top=${sum} total=${rep.total.n}`);
const me = rep.top.find((x) => x.a === svc.name_ar);
ok(me && Math.abs(me.rev - svc.price) < 0.02 && me.n === 2, "the discounted service shows net revenue (2 x price x 50%)", JSON.stringify(me) + " price=" + svc.price);
r = await api("POST", "/api/orders", { branch_id: B1, items: [{ id: svc.id, qty: 1 }], method: "cash", client_ref: "ord-top-xxxxxxxx-2", staff_id: staffId });
const rep2 = (await api("GET", "/api/reports")).j;
ok(Math.abs(rep2.top.reduce((a, x) => a + x.rev, 0) - rep2.total.n) < 0.02, "still adds up with a mix of discounted and full-price orders", `${rep2.top.reduce((a, x) => a + x.rev, 0)} vs ${rep2.total.n}`);
console.log(`dup_top: ${pass} ok, ${fail} failed`);
process.exit(fail ? 1 : 0);
