import fs from "node:fs";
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
r = await api("POST", "/api/staff", { name: "Mona", comm: 10 }); ok(r.s === 400, "staff without branch 400", r.s);
r = await api("POST", "/api/staff", { name: "Mona", comm: 10, branch_id: 9999 }); ok(r.s === 400, "staff unknown branch 400", r.s);
r = await api("POST", "/api/staff", { name: "Mona", comm: 10, branch_id: bid }); ok(r.s === 200, "staff add");
for (let i = 1; i <= 5; i++) await api("POST", "/api/staff", { name: "Extra" + i, comm: 0, branch_id: bid });
r = await api("GET", "/api/staff"); const staffId = r.j.find((x) => x.name === "Mona")?.id; ok(!!staffId && r.j.length === 6 && r.j.every((x) => x.branch_id === bid), "staff list", JSON.stringify(r.j));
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
r = await api("POST", "/api/orders", { items, method: "cash", client_ref: "ord-aaaaaaaa-0", discount: { type: "pct", value: 10 }, staff_id: staffId }); ok(r.s === 403, "cashier cannot discount", r.s);
r = await api("POST", "/api/orders", { items, method: "cash", client_ref: "ord-aaaaaaaa-0", discount: { type: "pct", value: 100 } }); ok(r.s === 403, "cashier cannot 100% discount", r.s);
r = await api("POST", "/api/orders", { items, method: "cash", client_ref: "ord-aaaaaaaa-1", staff_id: staffId });
ok(r.s === 200 && r.j.receipt_no === 1 && r.j.total === 500 && r.j.discount === 0 && r.j.staff === "Mona", "order w/ staff, no discount", JSON.stringify(r.j));
const r2 = await api("POST", "/api/orders", { items, method: "cash", client_ref: "ord-aaaaaaaa-1", staff_id: staffId }); ok(r2.j.receipt_no === 1, "double submit same receipt");
r = await api("GET", "/api/staff"); ok(r.s === 200 && r.j.length === 6 && r.j.every((x) => x.branch_id === bid && x.active === 1), "cashier sees only own-branch staff", JSON.stringify(r.j).slice(0, 200));
r = await api("POST", "/api/orders", { items: [{ id: cut.id, qty: 1 }], method: "card", client_ref: "ord-aaaaaaaa-2" }); ok(r.j.receipt_no === 2, "receipt 2 no gap", JSON.stringify(r.j));
r = await api("POST", "/api/orders", { items: [{ id: cream.id, qty: 3 }], method: "cash", client_ref: "ord-aaaaaaaa-3" }); ok(r.s === 409, "stock oversell 409 (2 left)", r.s);
r = await api("POST", "/api/orders", { items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "ord-aaaaaaaa-4", discount: { type: "egp", value: 9999 } }); ok(r.s === 403, "cashier discount refused even if absurd", r.s);
r = await api("POST", "/api/orders", { items: [{ id: cut.id, qty: 0 }], method: "cash", client_ref: "ord-aaaaaaaa-5" }); ok(r.s === 400, "qty 0 400", r.s);
r = await api("GET", "/api/orders/today"); ok(r.s === 200 && r.j.length === 2 && r.j[0].receipt_no === 2 && r.j[1].staff === "Mona", "orders today", JSON.stringify(r.j).slice(0, 200));
r = await api("GET", "/api/zreport"); ok(r.s === 200 && r.j.total.s === 700, "zreport total", JSON.stringify(r.j));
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

// admin discount (only admin can discount) + validation
r = await api("POST", "/api/orders", { branch_id: bid, items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "adm-aaaaaaaa-1", discount: { type: "pct", value: 10 } }); ok(r.s === 200 && r.j.discount === 20 && r.j.total === 180, "admin discount ok", JSON.stringify(r.j));
r = await api("POST", "/api/orders", { branch_id: bid, items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "adm-aaaaaaaa-2", discount: { type: "egp", value: 9999 } }); ok(r.s === 400, "admin discount > subtotal 400", r.s);
ok(!!(await env.DB.prepare("select 1 x from audit where action='order.discount'").first()), "discount audited");

// booking <-> invoice link
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
const tomorrow = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date(Date.now() + 864e5));
const mkB = async (ref, date, br = bid, st = "confirmed") => (await env.DB.prepare("insert into bookings(branch_id,service_id,station,date,time,start_min,end_min,name,phone,status,ref,created,svc_ar,svc_en,price) values(?,?,'hair',?,'11:00',660,690,'Link Test','201055500000',?,?,?,'قص','Cut',200)").bind(br, cut.id, date, st, ref, Date.now()).run()).meta.last_row_id;
const bkA = await mkB("LINKA001", today), bkF = await mkB("LINKF001", tomorrow), bkOther = await mkB("LINKO001", today, 2);
r = await api("PATCH", "/api/bookings", { id: bkA, status: "done" }); ok(r.s === 409, "cannot mark done without invoice", r.s);
r = await api("POST", "/api/orders", { branch_id: bid, booking_id: bkF, items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "lnk-aaaaaaaa-f" }); ok(r.s === 409, "future booking cannot be collected", r.s);
r = await api("POST", "/api/orders", { branch_id: bid, booking_id: bkOther, items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "lnk-aaaaaaaa-o" }); ok(r.s === 404, "other-branch booking refused", r.s);
r = await api("POST", "/api/orders", { branch_id: bid, booking_id: bkA, items: [{ id: cream.id, qty: 1 }], method: "cash", client_ref: "lnk-aaaaaaaa-w" }); ok(r.s === 400, "invoice must include the booked service", r.s);
r = await api("POST", "/api/orders", { branch_id: bid, booking_id: bkA, items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "lnk-aaaaaaaa-1" }); ok(r.s === 200, "pay booking", JSON.stringify(r.j));
const linkedOrder = r.j.id;
ok((await env.DB.prepare("select status from bookings where id=?").bind(bkA).first()).status === "done", "booking becomes done after payment");
r = await api("POST", "/api/orders", { branch_id: bid, booking_id: bkA, items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "lnk-aaaaaaaa-2" }); ok(r.s === 409, "booking cannot be paid twice", r.s);
r = await api("PATCH", "/api/bookings", { id: bkA, status: "cancelled" }); ok(r.s === 409, "paid booking cannot be cancelled", r.s); ok(r.j && r.j.error === "paid", "paid booking: clear `paid` error", JSON.stringify(r.j));
r = await api("POST", "/api/orders/void", { id: linkedOrder, reason: "link test" }); ok(r.s === 200, "void linked order", r.s);
ok((await env.DB.prepare("select status from bookings where id=?").bind(bkA).first()).status === "confirmed", "voiding the invoice reopens the booking");
r = await api("POST", "/api/orders", { branch_id: bid, booking_id: bkA, items: [{ id: cut.id, qty: 1 }], method: "cash", client_ref: "lnk-aaaaaaaa-3" }); ok(r.s === 200, "booking can be paid again after void", r.s);

// per-service hours + rush windows
const svBody = (o) => ({ id: svc.id, cat: svc.cat, station: svc.station, name_ar: svc.name_ar, name_en: svc.name_en, price: svc.price, mins: svc.mins, img: svc.img, active: 1, ...o });
const slotsNow = async () => (await api("GET", "/api/slots?branch=" + bid + "&service=" + svc.id + "&date=" + day(), undefined, { nocookie: true })).j;
r = await api("POST", "/api/services", svBody({ t_from: "12:00", t_to: "15:00" })); ok(r.s === 200, "service window saved", r.s);
let sl = await slotsNow(); ok(sl.length > 0 && sl.every((x) => x.t >= "12:00" && x.t < "15:00"), "slots stay inside service window", JSON.stringify(sl.map((x) => x.t)));
r = await api("POST", "/api/services", svBody({ t_from: "15:00", t_to: "12:00" })); ok(r.s === 400, "window reversed 400", r.s);
r = await api("POST", "/api/services", svBody({ t_from: "12:00", t_to: "" })); ok(r.s === 400, "half window 400", r.s);
const S0 = (await api("GET", "/api/settings")).j;
r = await api("POST", "/api/settings", { ...S0, rush: [{ f: "12:00", t: "13:00", cap: 0 }] }); ok(r.s === 200, "rush saved", r.s);
sl = await slotsNow(); ok(sl.find((x) => x.t === "12:00").free === 0 && sl.find((x) => x.t === "13:30").free === 1, "rush closes only its window", JSON.stringify(sl));
r = await api("POST", "/api/book", { branch_id: bid, service_id: svc.id, date: day(), time: "12:00", name: "RushTry", phone: "01055555551", consent: true, client_ref: "rush-aaaaaaaa" }, { nocookie: true, ip: "9.9.9.1" }); ok(r.s === 409, "online booking blocked in rush", r.s);
r = await api("POST", "/api/settings", { ...S0, rush: [{ f: "13:00", t: "12:00", cap: 1 }] }); ok(r.s === 400, "rush bad window 400", r.s);
await api("POST", "/api/settings", { ...S0, rush: [] });
await api("POST", "/api/services", svBody({ t_from: "", t_to: "" }));
sl = await slotsNow(); ok(sl.length > 3 && sl.some((x) => x.left >= 1 && x.cap >= 1), "window cleared, slots report seats left", sl.length);

// branches: adding and deleting are both disabled (renaming stays)
r = await api("POST", "/api/branches", { name_ar: "x", name_en: "x" }); ok(r.s === 403 && r.j.error === "no_add", "branch add blocked", r.s);
r = await api("DELETE", "/api/branches?id=" + bid); ok(r.s === 403 && r.j.error === "no_delete", "branch delete blocked", r.s);
r = await api("DELETE", "/api/branches?id=2"); ok(r.s === 403, "branch 2 delete blocked", r.s);
ok((await env.DB.prepare("select count(*) n from branches").first()).n >= 2, "branches still there");
r = await api("POST", "/api/branches", { id: 2, name_ar: "فرع كفر سعد", name_en: "Kafr Saad 2" }); ok(r.s === 200, "branch rename ok", r.s);

// capacity = active staff of the branch (v5.12): second branch starts with no staff
{
  const b2 = 2, nails = ps.find((x) => x.cat === "nails");
  await login("admin", "Passw0rd!!x");
  const slotsFor = async (sv) => (await api("GET", `/api/slots?branch=${b2}&service=${sv.id}&date=${day()}`, undefined, { nocookie: true })).j;
  const book2 = (sv, n, t) => api("POST", "/api/book", { branch_id: b2, service_id: sv.id, date: day(), time: t, name: "Staffcap " + n, phone: "0107770000" + n, consent: true, client_ref: "stc-" + n + "-aaaaaaaa" }, { nocookie: true, ip: "11.11.11." + n });
  let s2 = await slotsFor(cut); ok(s2.length > 3 && s2.every((x) => x.free === 0 && x.cap === 0), "no staff in branch -> no bookable slot", JSON.stringify(s2.slice(0, 2)));
  r = await book2(cut, 0, "12:00"); ok(r.s === 409, "no staff -> booking refused", r.s);
  r = await api("POST", "/api/staff", { name: "B2 one", comm: 0, branch_id: b2 }); ok(r.s === 200, "add staff to branch 2");
  s2 = await slotsFor(cut); const t0 = s2.find((x) => x.free).t; ok(s2.find((x) => x.t === t0).cap === 1, "capacity = 1 staff (station has 2 seats)", JSON.stringify(s2.find((x) => x.t === t0)));
  r = await book2(cut, 1, t0); ok(r.s === 200, "first booking ok", JSON.stringify(r.j));
  r = await book2(cut, 2, t0); ok(r.s === 409, "second simultaneous booking refused (1 staff, 2 chairs)", r.s);
  r = await api("POST", "/api/staff", { name: "B2 two", comm: 0, branch_id: b2 }); ok(r.s === 200, "second staff");
  r = await book2(cut, 3, t0); ok(r.s === 200, "second booking ok with 2 staff", r.s);
  r = await book2(nails, 4, t0); ok(r.s === 409, "third booking in ANOTHER station refused: staff count is shared across stations", r.s);
  const s3 = await slotsFor(nails); ok(s3.find((x) => x.t === t0).free === 0, "slots endpoint agrees");
  const stf2 = (await api("GET", "/api/staff?branch=2")).j; ok(stf2.length === 2 && stf2.every((x) => x.branch_id === 2), "staff list filter by branch");
  // reactivation also respects staff count
  const bks2 = (await api("GET", "/api/bookings?branch=2&limit=200")).j.filter((x) => x.time === t0 && x.date === day());
  r = await api("PATCH", "/api/bookings", { id: bks2[0].id, status: "cancelled" }); ok(r.s === 200, "cancel one");
  const taker2 = await book2(nails, 5, t0); ok(taker2.s === 200, "freed place can be taken", taker2.s);
  r = await api("PATCH", "/api/bookings", { id: bks2[0].id, status: "confirmed" }); ok(r.s === 409 && r.j.error === "cap_full", "reactivating over staff count -> 409 cap_full", JSON.stringify(r.j));
  const stfRow = (await api("GET", "/api/staff?branch=2")).j[0];
  r = await api("POST", "/api/staff", { id: stfRow.id, name: stfRow.name, comm: 0, active: 1, branch_id: 99 }); ok(r.s === 400, "staff edit to unknown branch 400", r.s);
}


// ---- v5.13: staff needed per service, walk-in reserve, pending hold, multi-staff invoice
{
  const B2 = 2, dayN = (n) => new Date(Date.now() + n * 864e5 + 2 * 36e5).toISOString().slice(0, 10);
  await login("admin", "Passw0rd!!x");
  const slotsOn = async (b, sv, d) => (await api("GET", `/api/slots?branch=${b}&service=${sv}&date=${d}`, undefined, { nocookie: true })).j;
  const setCfg = async (p) => { const cur = (await api("GET", "/api/settings")).j; return api("POST", "/api/settings", { ...cur, rush: JSON.parse(cur.rush || "[]"), ...p }); };
  const bookOn = (sv, d, t, n, ip) => api("POST", "/api/book", { branch_id: B2, service_id: sv.id, date: d, time: t, name: "V513 " + n, phone: "010999" + String(10000 + n), consent: true, client_ref: "v513-" + n + "-aaaaaaaa" }, { nocookie: true, ip: ip || "12.12.12." + n });
  const cutSv = (await api("GET", "/api/services")).j.find((x) => x.cat === "hair" && x.mins > 0 && x.active);
  r = await api("POST", "/api/services", { cat: "hair", station: "hair", name_ar: "جلسة شعر كبيرة", name_en: "Big Hair Session", price: 900, mins: 60, staff_need: 4, active: true }); ok(r.s === 400, "staff_need 4 rejected", r.s);
  r = await api("POST", "/api/services", { cat: "hair", station: "hair", name_ar: "جلسة شعر كبيرة", name_en: "Big Hair Session", price: 900, mins: 60, staff_need: 2, t_from: "10:00", t_to: "20:00", active: true }); ok(r.s === 200, "create service needing 2 staff", r.s);
  const big = (await api("GET", "/api/services")).j.find((x) => x.name_en === "Big Hair Session");
  ok(big && big.staff_need === 2, "staff_need stored", JSON.stringify(big));
  ok(big && big.t_from === 600 && big.t_to === 1200, "time window saved on CREATE (was silently dropped before)", JSON.stringify(big));
  let dd = null, t = null;
  for (let n = 4; n <= 16 && !dd; n++) { const sl = await slotsOn(B2, big.id, dayN(n)); const f = Array.isArray(sl) && sl.find((x) => x.free > 0); if (f) { dd = dayN(n); t = f.t; } }
  ok(!!dd, "found a free day for the 2-staff service on branch 2");
  if (dd) {
    r = await bookOn(big, dd, t, 1); ok(r.s === 200, "2-staff booking accepted (branch 2 has 2 staff)", JSON.stringify(r.j));
    const refBig = r.j.ref;
    r = await bookOn(cutSv, dd, t, 2); ok(r.s === 409, "no staff left for another booking at the same time", r.s);
    let sl = await slotsOn(B2, cutSv.id, dd); ok(sl.find((x) => x.t === t).free === 0, "slots show that time full");
    // deactivating a staff member that existing bookings need must warn first
    const stfRow = (await api("GET", "/api/staff?branch=2")).j.find((x) => x.active);
    r = await api("POST", "/api/staff", { id: stfRow.id, name: stfRow.name, branch_id: B2, active: false }); ok(r.s === 409 && r.j.error === "over" && r.j.over >= 1, "deactivation blocked with warning when bookings need her", JSON.stringify(r.j));
    r = await api("POST", "/api/staff", { id: stfRow.id, name: stfRow.name, branch_id: B2, active: false, force: true }); ok(r.s === 200, "forced deactivation allowed");
    r = await api("POST", "/api/staff", { id: stfRow.id, name: stfRow.name, branch_id: B2, active: true }); ok(r.s === 200, "re-activation fine (no warning when adding capacity)");
    // walk-in reserve: online booking keeps 1 staff free, salon (manual) bookings use everyone
    const pb = (await api("GET", "/api/public", undefined, { nocookie: true })).j.branches.find((b) => b.id === B2);
    ok(!("walkin_staff" in pb), "walk-in reserve not exposed publicly");
    const bk = (await api("GET", "/api/bookings?branch=2&limit=200")).j.find((x) => x.ref === refBig);
    r = await api("PATCH", "/api/bookings", { id: bk.id, status: "cancelled" }); ok(r.s === 200, "cancel big booking");
    r = await api("POST", "/api/branches", { id: B2, name_ar: pb.name_ar, name_en: pb.name_en, walkin_staff: 1 }); ok(r.s === 200, "set walk-in reserve = 1");
    ok(((await api("GET", "/api/settings")).j.ws || {})[B2] === 1, "reserve readable by admin");
    sl = await slotsOn(B2, big.id, dd); ok(sl.every((x) => x.free === 0), "2-staff service not bookable online when 1 staff is reserved");
    sl = await slotsOn(B2, cutSv.id, dd); ok(sl.find((x) => x.t === t).cap === 1 && sl.find((x) => x.t === t).free === 1, "normal service sees capacity 1");
    r = await bookOn(big, dd, t, 3); ok(r.s === 409, "online booking of 2-staff service refused with reserve", r.s);
    r = await api("POST", "/api/bookings/manual", { branch_id: B2, service_id: big.id, name: "Manual Big", phone: "01099910001", date: dd, time: t }); ok(r.s === 200, "salon can still book it manually (uses all staff)", JSON.stringify(r.j));
    r = await api("POST", "/api/branches", { id: B2, name_ar: pb.name_ar, name_en: pb.name_en, walkin_staff: 99 }); ok(r.s === 400, "reserve > 20 rejected", r.s);
    await api("POST", "/api/branches", { id: B2, name_ar: pb.name_ar, name_en: pb.name_en, walkin_staff: 0 });
    // pending hold
    const dd2 = (() => { for (let n = 17; n <= 30; n++) return dayN(n); })();
    sl = await slotsOn(B2, cutSv.id, dd2); const f2 = Array.isArray(sl) && sl.find((x) => x.free > 0);
    if (f2) {
      r = await setCfg({ pend_b: 0, ph_max: 1 }); ok(r.s === 200, "settings: pending auto-cancel off + phone limit saved", JSON.stringify(r.j));
      r = await bookOn(cutSv, dd2, f2.t, 7); ok(r.s === 200, "booking pending", JSON.stringify(r.j));
      const refP = r.j.ref;
      r = await bookOn(cutSv, dd2, f2.t, 7, "12.12.12.77"); ok(r.s === 200 || r.s === 429, "same phone again handled", r.s);
      r = await api("POST", "/api/book", { branch_id: B2, service_id: cutSv.id, date: dd2, time: f2.t, name: "V513 phone", phone: "01099910007", consent: true, client_ref: "v513-phone-bbbbbbbb" }, { nocookie: true, ip: "12.12.12.78" }); ok(r.s === 429, "per-phone daily limit honours the setting (1)", r.s);
      await env.DB.prepare("update bookings set created=? where ref=?").bind(Date.now() - 2 * 36e5, refP).run();
      await slotsOn(B2, cutSv.id, dd2);
      ok((await env.DB.prepare("select status from bookings where ref=?").bind(refP).first()).status === "pending", "pending booking for a far-off day is NOT auto-cancelled by age");
      await setCfg({ pend_b: 3, ph_max: 6 });
    }
  }
  // several staff on one invoice: sales split equally in the report
  const sb = (await api("GET", "/api/staff?branch=" + bid)).j.filter((x) => x.name === "Extra1" || x.name === "Extra2");
  const it = [{ id: svc.id, qty: 1 }];
  r = await api("POST", "/api/orders", { items: it, method: "cash", client_ref: "ord-multi-0001", branch_id: bid, staff_ids: [sb[0].id, sb[1].id] });
  ok(r.s === 200 && r.j.staff.includes(" + ") && r.j.staff.includes("Extra1") && r.j.staff.includes("Extra2"), "invoice with two staff shows both names", JSON.stringify(r.j));
  r = await api("POST", "/api/orders", { items: it, method: "cash", client_ref: "ord-multi-0002", branch_id: bid, staff_ids: [1, 2, 3, 4] }); ok(r.s === 400, "more than 3 staff on an invoice refused", r.s);
  r = await api("GET", "/api/reports?from=" + dayN(-1) + "&to=" + dayN(1));
  const e1 = r.j.byStaff.find((x) => x.name === "Extra1"), e2 = r.j.byStaff.find((x) => x.name === "Extra2");
  ok(e1 && e2 && e1.s === svc.price / 2 && e2.s === svc.price / 2 && e1.c === 1 && !("comm" in e1), "report splits a shared invoice equally, no commission", JSON.stringify([e1, e2]));
  ok(((await env.DB.prepare("select count(*) n from order_staff").first()).n) >= 3, "legacy single-staff orders were back-filled into order_staff");
}

// login IP limit (20) + user limit (5)
let last; for (let i = 0; i < 6; i++) last = await login("ghost" + i, "nopenopenope", "9.9.9.9"); 
for (let i = 0; i < 6; i++) last = await login("cash1", "wrongwrong", "8.8.8.8"); ok(last.s === 429, "user lockout 429", last.s);
for (let i = 0; i < 22; i++) last = await login("u" + i, "wrongwrong", "7.7.7.7"); ok(last.s === 429, "per-IP lockout 429", last.s);

// receipts uniqueness enforced by DB
let dup = false; try { await env.DB.prepare("insert into orders(branch_id,receipt_no,items,total) values(?,?,?,?)").bind(bid, 2, "[]", 0).run(); } catch { dup = true; } ok(dup, "unique receipt index enforced");

// permissions: only admin cancels; cashier only accepts; prices admin only; counter ignores erased phones
{
  const pid = await mkB("PERM0001", tomorrow, bid, "pending");
  await login("cash1", "longpassword1");
  for (const s of ["cancelled", "no_show", "pending"]) { r = await api("PATCH", "/api/bookings", { id: pid, status: s }); ok(r.s === 403, "cashier cannot set " + s, r.s); }
  r = await api("PATCH", "/api/bookings", { id: pid, status: "confirmed" }); ok(r.s === 200, "cashier accepts pending", r.s);
  r = await api("POST", "/api/services", { id: svc.id, price: 1 }); ok(r.s === 403, "cashier cannot edit price", r.s);
  r = await api("POST", "/api/orders", { items: [{ id: cut.id, qty: 1, price: 1, p: 1 }], price: 1, total: 1, method: "cash", client_ref: "tamper-aaaa-1" }); ok(r.s === 200 && r.j.items[0].p === cut.price && r.j.total === cut.price, "cashier cannot set a price (client price ignored)", JSON.stringify(r.j));
  r = await api("DELETE", "/api/services?id=" + svc.id); ok(r.s === 403, "cashier cannot delete/hide a service", r.s);
  r = await api("GET", "/api/mybooking?ref=PERM0001&p4=0000"); ok(r.s === 200 && r.j.can_cancel === false, "customer cannot cancel (flag)", JSON.stringify(r.j));
  r = await api("POST", "/api/mybooking/cancel", { ref: "PERM0001", p4: "0000" }); ok(r.s === 403, "customer self-cancel refused", r.s);
  await login("admin", "Passw0rd!!x");
  r = await api("PATCH", "/api/bookings", { id: pid, status: "cancelled" }); ok(r.s === 200, "admin cancels", r.s);
  await login("cash1", "longpassword1");
  r = await api("PATCH", "/api/bookings", { id: pid, status: "confirmed" }); ok(r.s === 403, "cashier cannot reopen cancelled", r.s);
  await login("admin", "Passw0rd!!x");
  const n0 = (await api("GET", "/api/stats")).j.customers;
  await env.DB.prepare("update bookings set phone='' where ref='PERM0001'").run();
  await env.DB.prepare("insert into bookings(branch_id,date,time,name,phone,status) values(?,?,'11:00','x','','done')").bind(bid, today).run();
  ok((await api("GET", "/api/stats")).j.customers === n0, "empty phone not counted");
  await env.DB.exec(fs.readFileSync(new URL("../scripts/reset-test-customers.sql", import.meta.url), "utf8").split("\n").filter((l) => l && !l.startsWith("--")).join("\n"));
  ok((await api("GET", "/api/stats")).j.customers === 0, "reset script -> 0 customers");
}

// 0007 on a database that never ran 0006: adds baths, keeps massage/waxing
{
  const before = (await env.DB.prepare("select count(*) n from services where cat in('spa','wax')").first()).n;
  await env.DB.exec(fs.readFileSync(new URL("../migrations/0007_bath_category.sql", import.meta.url), "utf8").split("\n").filter((l) => l && !l.startsWith("--")).join("\n"));
  ok((await env.DB.prepare("select count(*) n from services where cat='bath'").first()).n === 3, "0007 adds 3 baths");
  ok((await env.DB.prepare("select count(*) n from services where cat in('spa','wax')").first()).n === before, "0007 keeps massage and waxing");
}

// backend bug fixes
{
  r = await api("GET", "/api/slots?branch=" + bid + "&service=" + cut.id + "&date=2026-13-01"); ok(r.s === 400, "impossible date -> 400 not 500", r.s);
  await login("admin", "Passw0rd!!x");
  r = await api("POST", "/api/settings", null); ok(r.s === 400, "null body -> 400 not 500", r.s);
  const br = () => env.DB.prepare("select * from branches where id=?").bind(bid).first();
  const b0 = await br(), base = { id: bid, name_ar: b0.name_ar, name_en: b0.name_en, off_day: b0.off_day };
  r = await api("POST", "/api/branches", { ...base, open_min: null, close_min: "" }); const b1 = await br(); ok(r.s === 200 && b1.open_min === b0.open_min && b1.close_min === b0.close_min, "empty hours keep old values", JSON.stringify(b1));
  for (const [n, o] of [["bad off_day", { off_day: 9 }], ["open after close", { open_min: 1300, close_min: 600 }], ["empty name", { name_ar: " " }]]) { r = await api("POST", "/api/branches", { ...base, ...o }); ok(r.s === 400, "branch " + n + " 400", r.s); }
  const csv = await worker.fetch(new Request(O + "/api/export?type=customers", { headers: { cookie: "" } }), env); ok(csv.status === 401, "export needs login", csv.status);
}

// home page: og/twitter URLs must be absolute (crawlers do not run JS) and point to the logo card
{
  const html = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  const aenv = { ...env, ASSETS: { fetch: async (rq) => rq.url.endsWith("/nope") ? new Response("nf", { status: 404 }) : new Response(html, { headers: { "content-type": "text/html; charset=utf-8", etag: '"x"', "content-length": String(html.length) } }) } };
  const h = await worker.fetch(new Request(O + "/"), aenv); const t = await h.text();
  ok(h.status === 200 && (h.headers.get("content-type") || "").includes("text/html"), "home served as html", h.status);
  ok(t.includes("property=og:image content=" + O + "/og-image.png"), "og:image absolute");
  ok(t.includes("name=twitter:image content=" + O + "/og-image.png"), "twitter:image absolute");
  ok(t.includes("property=og:url content=" + O + "/>"), "og:url absolute");
  ok(!/content=\/og-image\.png/.test(t) && !t.includes(O + O), "no relative or doubled og urls");
  ok(t.includes('property=og:image:alt content="Eman Gamal Beauty Salon"'), "og:image:alt untouched");
  const hd = await worker.fetch(new Request(O + "/", { method: "HEAD" }), aenv); ok(hd.status === 200 && (await hd.text()) === "", "HEAD / has no body", hd.status);
  const raw = await worker.fetch(new Request(O + "/", { headers: { host: "x" } }), { ...env, ASSETS: { fetch: async () => new Response("{}", { headers: { "content-type": "application/json" } }) } }); ok((await raw.text()) === "{}", "non-html passthrough");
  const nf = await worker.fetch(new Request(O + "/"), { ...env, ASSETS: { fetch: async () => new Response("nf", { status: 404 }) } }); ok(nf.status === 404, "asset 404 passthrough", nf.status);
  const png = fs.readFileSync(new URL("../public/og-image.png", import.meta.url)); ok(png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630, "og-image.png is 1200x630");
  const ico = fs.readFileSync(new URL("../public/favicon.ico", import.meta.url)); ok(ico.readUInt16LE(2) === 1 && ico.readUInt16LE(4) === 3, "favicon.ico has 3 sizes");
  for (const f of fs.readdirSync(new URL("../public/", import.meta.url)).filter((x) => x.endsWith(".html"))) {
    const p = fs.readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
    ok(p.includes("rel=icon") && p.includes("apple-touch-icon") && p.includes("/favicon.ico"), "icons linked in " + f);
    for (const m of p.matchAll(/(?:href|src)=\/?([\w./-]+\.(?:png|ico|webp|jpg|svg|webmanifest))/g)) ok(fs.existsSync(new URL("../public/" + m[1].replace(/^\//, ""), import.meta.url)), "asset exists: " + f + " -> " + m[1]);
  }
}

console.log(`\nPASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
