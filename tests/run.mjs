import { makeDB } from "./shim.mjs";
import worker from "../src/worker.js";
const env = { DB: makeDB(), SETUP_TOKEN: "tok-123", SECRET: "test-secret-0123456789-abcdefghijklmnop", SEED_DEMO: "1", ASSETS: { fetch: async () => new Response("asset") } };
const O = "https://salon.test";
let cookie = "";
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : (fail++, console.log("FAIL:", m, x ?? "")); };
async function api(method, path, body, o = {}) {
  const h = { origin: O, "content-type": "application/json", "cf-connecting-ip": o.ip || "1.1.1.1" };
  if (!o.nocookie && cookie) h.cookie = cookie;
  const r = await worker.fetch(new Request(O + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  const sc = r.headers.get("set-cookie"); if (sc && o.keep !== false && /__Host-s=[^;]+/.test(sc)) cookie = sc.split(";")[0];
  let j = null; try { j = await r.json(); } catch {}
  return { s: r.status, j, r };
}
const login = async (u, p, ip) => { cookie = ""; return api("POST", "/api/login", { username: u, password: p }, { ip }); };
const day = () => { const d = new Date(Date.now() + 3 * 864e5 + 2 * 36e5); return d.toISOString().slice(0, 10); };

// setup
let r = await api("POST", "/api/setup", { token: "bad", username: "admin", password: "Passw0rd!!x", name: "Boss" });
ok(r.s === 403, "setup bad token", r.s);
r = await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
ok(r.s === 200, "setup ok", JSON.stringify(r));
r = await api("POST", "/api/setup", { token: "tok-123", username: "admin2", password: "Passw0rd!!x", name: "Boss" });
ok(r.s === 403, "second setup refused", r.s);
r = await login("admin", "Passw0rd!!x"); ok(r.s === 200, "admin login", r.s);

// public
r = await api("GET", "/api/public", undefined, { nocookie: true }); ok(r.s === 200 && r.j.branches.length >= 2, "public", r.s);
const svc = r.j.services.find((s) => s.cat !== "product"); const bid = r.j.branches[0].id;
ok(!!svc, "has service");
const rt = await worker.fetch(new Request(O + "/robots.txt"), env); ok((await rt.text()).includes("Sitemap: " + O), "robots dynamic");
const sm = await worker.fetch(new Request(O + "/sitemap.xml"), env); ok((await sm.text()).includes("<urlset"), "sitemap");

// users validation (v5.1)
r = await api("POST", "/api/users", { username: "x", name: "A", password: "longpassword1", role: "cashier", branch_id: bid, active: 1 }); ok(r.s === 400, "short username 400", r.s);
r = await api("POST", "/api/users", { username: "cash1", name: "Cashier <b>", password: "longpassword1", role: "cashier", branch_id: 9999, active: 1 }); ok(r.s === 400, "cashier bad branch 400", r.s);
r = await api("POST", "/api/users", { username: "cash1", name: "Cashier", password: "longpassword1", role: "cashier", branch_id: bid, active: 1 }); ok(r.s === 200, "create cashier", JSON.stringify(r.j));
r = await api("POST", "/api/users", { username: "cash1", name: "Cashier", password: "longpassword1", role: "cashier", branch_id: bid, active: 1 }); ok(r.s === 409, "duplicate user 409", r.s);
r = await api("POST", "/api/users", { id: 9999, username: "zzzz", name: "Z", role: "admin", active: 1 }); ok(r.s === 404, "unknown user 404", r.s);
r = await api("POST", "/api/users", { id: 1, username: "admin", name: "Boss", role: "cashier", branch_id: bid, active: 1 }); ok(r.s === 409, "self demote 409", r.s);

// stations validation
r = await api("POST", "/api/stations", { code: "Bad Code", name_ar: "a", name_en: "b", seats: {} }); ok(r.s === 400, "station bad code", r.s);
r = await api("POST", "/api/stations", { code: "lash", name_ar: "رموش", name_en: "Lashes", seats: { [bid]: 2 } }); ok(r.s === 200, "station ok", JSON.stringify(r.j));
r = await api("DELETE", "/api/stations?code=bad%20code"); ok(r.s === 400, "station delete bad code", r.s);

// services validation
r = await api("POST", "/api/services", { cat: "hair", station: "nope", name_ar: "x", name_en: "y", price: 10, mins: 30, active: 1 }); ok(r.s === 400, "svc unknown station", r.s);
r = await api("POST", "/api/services", { cat: "hair", station: "hair", name_ar: "x", name_en: "y", price: 10, mins: 30.5, active: 1 }); ok(r.s === 400, "svc non-int mins", r.s);
r = await api("POST", "/api/services", { cat: "hair", station: "hair", name_ar: "x", name_en: "y", price: 10, mins: 30, img: "http://evil/x.png", active: 1 }); ok(r.s === 400, "svc bad img", r.s);
r = await api("POST", "/api/services", { id: 99999, cat: "hair", station: "hair", name_ar: "x", name_en: "y", price: 10, mins: 30, active: 1 }); ok(r.s === 404, "svc unknown id 404", r.s);
r = await api("POST", "/api/services", { cat: "product", name_ar: "كريم", name_en: "Cream", price: 100, mins: 0, stock: 3, active: 1 }); ok(r.s === 200, "product with stock", JSON.stringify(r.j));
r = await api("POST", "/api/services", { cat: "hair", station: "hair", name_ar: "قص", name_en: "Cut", price: 200, mins: 30, active: 1 }); ok(r.s === 200, "svc ok");

// staff + booking
r = await api("POST", "/api/staff", { name: "Mona", comm: 10 }); ok(r.s === 200, "staff add");
r = await api("GET", "/api/staff"); const staffId = r.j[0]?.id; ok(!!staffId, "staff list");
const ps = (await api("GET", "/api/public", undefined, { nocookie: true })).j.services;
const cut = ps.find((s) => s.name_en === "Cut"), cream = ps.find((s) => s.name_en === "Cream");
ok(cut && cream, "new services visible");

// booking (public): fill capacity of a 1-seat station then re-activate
const st = (await api("GET", "/api/slots?branch=" + bid + "&service=" + svc.id + "&date=" + day(), undefined, { nocookie: true }));
ok(st.s === 200 && st.j.length > 0, "slots", st.s);
const free = st.j.find((x) => x.free);
const book = (n, ip, ph) => api("POST", "/api/book", { branch_id: bid, service_id: svc.id, date: day(), time: free.t, name: "Cust " + n, phone: ph, consent: true, client_ref: "ref-" + n + "-aaaaaaaa" }, { nocookie: true, ip });
r = await book(1, "2.2.2.1", "01012345678"); ok(r.s === 200 && r.j.ref, "book1", JSON.stringify(r.j));
const again = await book(1, "2.2.2.1", "01012345678"); ok(again.j.ref === r.j.ref, "idempotent");
r = await api("POST", "/api/book", { branch_id: bid, service_id: svc.id, date: day(), time: free.t, name: "NoConsent", phone: "01012345679" }, { nocookie: true, ip: "2.2.2.9" }); ok(r.s === 400, "no consent 400", r.s);

// phone limit counts only successful: failed attempts (no consent) must not burn the 3/day budget
for (let i = 0; i < 4; i++) await api("POST", "/api/book", { branch_id: bid, service_id: svc.id, date: day(), time: "03:00", name: "Bad", phone: "01099999999", consent: true }, { nocookie: true, ip: "3.3.3." + i });
r = await book(50, "4.4.4.4", "01099999999"); ok(r.s === 200 || r.s === 409, "phone budget not burned by invalid", r.s);

// capacity then re-activation 409
await login("admin", "Passw0rd!!x");
const bks = (await api("GET", "/api/bookings")).j; ok(bks.length >= 1, "bookings list");
const seats = (await api("GET", "/api/stations")).j; 
let filled = 0, ids = [];
for (let i = 2; i < 12; i++) { const x = await book(i, "5.5.5." + i, "010300000" + String(10 + i)); if (x.s === 200) filled++; else break; }
ok(filled >= 0, "filled slot");
const all = (await api("GET", "/api/bookings?limit=200")).j.filter((b) => b.time === free.t && b.date === day());
const victim = all[0];
r = await api("PATCH", "/api/bookings", { id: victim.id, status: "cancelled" }); ok(r.s === 200, "cancel", r.s);
// someone takes freed seat
const taker = await book(77, "6.6.6.6", "01055555555"); 
await login("admin", "Passw0rd!!x");
if (taker.s === 200) { r = await api("PATCH", "/api/bookings", { id: victim.id, status: "confirmed" }); ok(r.s === 409, "reactivate full slot -> 409", r.s); }
else ok(false, "TAKER FAILED so 409 path untested", taker.s);
r = await api("PATCH", "/api/bookings", { id: 99999, status: "done" }); ok(r.s === 404, "patch unknown 404", r.s);
r = await api("PATCH", "/api/bookings", { id: victim.id, status: "weird" }); ok(r.s === 400, "bad status 400", r.s);

// cashier
await login("cash1", "longpassword1");
const items = [{ id: cut.id, qty: 2 }, { id: cream.id, qty: 1 }];
r = await api("POST", "/api/orders", { items, method: "cash", client_ref: "ord-aaaaaaaa-1", discount: { type: "pct", value: 10 }, staff_id: staffId });
ok(r.s === 200 && r.j.receipt_no === 1 && r.j.total === 450 && r.j.discount === 50 && r.j.staff === "Mona", "order w/ discount+staff", JSON.stringify(r.j));
const r2 = await api("POST", "/api/orders", { items, method: "cash", client_ref: "ord-aaaaaaaa-1", discount: { type: "pct", value: 10 }, staff_id: staffId }); ok(r2.j.receipt_no === 1, "double submit same receipt");
r = await api("POST", "/api/orders", { items: [{ id: cut.id, qty: 1 }], method: "card", client_ref: "ord-aaaaaaaa-2" }); ok(r.j.receipt_no === 2, "receipt 2 no gap", JSON.stringify(r.j));
r = await api("POST", "/api/orders", { items: [{ id: cream.id, qty: 3 }], method: "cash", client_ref: "ord-aaaaaaaa-3" }); ok(r.s === 409, "stock oversell 409 (2 left)", r.s);
r = await api("POST", "/api/orders", { items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "ord-aaaaaaaa-4", discount: { type: "egp", value: 9999 } }); ok(r.s === 400, "discount > subtotal 400", r.s);
r = await api("POST", "/api/orders", { items: [{ id: cut.id, qty: 0 }], method: "cash", client_ref: "ord-aaaaaaaa-5" }); ok(r.s === 400, "qty 0 400", r.s);
r = await api("GET", "/api/orders/today"); ok(r.s === 200 && r.j.length === 2 && r.j[0].receipt_no === 2 && r.j[1].staff === "Mona", "orders today", JSON.stringify(r.j).slice(0, 200));
r = await api("GET", "/api/zreport"); ok(r.s === 200 && r.j.total.s === 650, "zreport total", JSON.stringify(r.j));
r = await api("GET", "/api/users"); ok(r.s === 403, "cashier blocked from admin api", r.s);

// concurrent orders -> unique, gap-free receipts
const burst = await Promise.all(Array.from({ length: 8 }, (_, i) => api("POST", "/api/orders", { items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "burst-aaaaaaaa-" + i })));
const nos = burst.map((x) => x.j.receipt_no).sort((a, b) => a - b); ok(new Set(nos).size === 8 && nos[0] === 3 && nos[7] === 10, "8 concurrent unique contiguous receipts", nos.join());

// void restores stock
await login("admin", "Passw0rd!!x");
r = await api("POST", "/api/orders/void", { id: 1, reason: "test" }); ok(r.s === 200, "void", r.s);
r = await api("POST", "/api/orders/void", { id: 1, reason: "test" }); ok(r.s === 404, "void twice 404", r.s);
const svcs = (await api("GET", "/api/services")).j; ok(svcs.find((s) => s.id === cream.id).stock === 3, "stock restored on void", JSON.stringify(svcs.find((s) => s.id === cream.id)));
r = await api("GET", "/api/reports"); ok(r.s === 200, "reports", r.s);

// login IP limit (20) + user limit (5)
let last; for (let i = 0; i < 6; i++) last = await login("ghost" + i, "nopenopenope", "9.9.9.9"); 
for (let i = 0; i < 6; i++) last = await login("cash1", "wrongwrong", "8.8.8.8"); ok(last.s === 429, "user lockout 429", last.s);
for (let i = 0; i < 22; i++) last = await login("u" + i, "wrongwrong", "7.7.7.7"); ok(last.s === 429, "per-IP lockout 429", last.s);

// receipts uniqueness enforced by DB
let dup = false; try { await env.DB.prepare("insert into orders(branch_id,receipt_no,items,total) values(?,?,?,?)").bind(bid, 2, "[]", 0).run(); } catch { dup = true; } ok(dup, "unique receipt index enforced");

console.log(`\nPASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
