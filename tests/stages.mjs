// v5.15: custom categories + services with stages (a stage = a child service row). Run: node --experimental-sqlite tests/stages.mjs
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
const day = () => new Date(Date.now() + 3 * 864e5 + 2 * 36e5).toISOString().slice(0, 10);
const pub = async () => (await api("GET", "/api/public", undefined, { nocookie: true })).j;

await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await login("admin", "Passw0rd!!x");
await api("POST", "/api/staff", { name: "Mona", branch_id: 1 });
await api("POST", "/api/users", { username: "cash1", name: "Cashier", password: "longpassword1", role: "cashier", branch_id: 1, active: 1 });

// ---- categories ----
let r = await api("GET", "/api/public", undefined, { nocookie: true });
const keys = r.j.categories.map((c) => c.key);
ok(["nails", "makeup", "hair", "skin", "wax", "spa", "bath", "product"].every((k) => keys.includes(k)), "built-in categories seeded", keys.join());
ok(r.j.categories.find((c) => c.key === "skin").name_ar === "العناية بالبشرة", "built-in skin name unchanged");
r = await api("GET", "/api/categories", undefined, { nocookie: true }); ok(r.s === 401 || r.s === 403, "categories list needs login", r.s);
r = await api("POST", "/api/categories", { key: "facial", name_ar: "فيشال", name_en: "Facial", icon: "sparkles", station: "skin" }, { nocookie: true }); ok(r.s === 401 || r.s === 403, "category save needs login", r.s);
r = await api("POST", "/api/categories", { key: "Bad Key", name_ar: "x", icon: "sparkles", station: "skin" }); ok(r.s === 400, "bad key", r.s);
r = await api("POST", "/api/categories", { key: "facial", name_ar: "x", icon: "../evil", station: "skin" }); ok(r.s === 400, "bad icon", r.s);
r = await api("POST", "/api/categories", { key: "facial", name_ar: "x", icon: "sparkles", station: "nope" }); ok(r.s === 400, "unknown station", r.s);
r = await api("POST", "/api/categories", { key: "facial", name_ar: "x", icon: "sparkles" }); ok(r.s === 400, "station required", r.s);
r = await api("POST", "/api/categories", { key: "facial", name_ar: "جلسات العناية بالبشرة والفيشال", name_en: "Facials", icon: "sparkles", station: "skin", sort: 45 }); ok(r.s === 200, "create custom category", JSON.stringify(r.j));
r = await api("POST", "/api/categories", { key: "facial", name_ar: "جلسات الفيشال", name_en: "Facials", icon: "gem", station: "skin", sort: 45 }); ok(r.s === 200, "update custom category", JSON.stringify(r.j));
let p = await pub(); ok(p.categories.find((c) => c.key === "facial")?.icon === "gem", "custom category public");
r = await api("POST", "/api/categories", { key: "facial", name_ar: "x", icon: "gem", station: "skin", active: 0 }); p = await pub(); ok(!p.categories.some((c) => c.key === "facial"), "inactive category hidden publicly");
await api("POST", "/api/categories", { key: "facial", name_ar: "الفيشال", name_en: "Facials", icon: "gem", station: "skin", sort: 45, active: 1 });
r = await api("DELETE", "/api/categories?key=skin"); ok(r.s === 400, "built-in cannot be deleted", r.s);
r = await api("DELETE", "/api/categories?key=zzz"); ok(r.s === 404, "delete unknown", r.s);
await api("POST", "/api/categories", { key: "tmpcat", name_ar: "مؤقت", icon: "star", station: "hair" });
r = await api("DELETE", "/api/categories?key=tmpcat"); ok(r.s === 200, "empty custom category deleted", r.s);

// ---- services in a custom category ----
r = await api("POST", "/api/services", { cat: "ghost", name_ar: "x", name_en: "y", price: 10, mins: 30, active: 1 }); ok(r.s === 400, "service in unknown category", r.s);
r = await api("POST", "/api/services", { cat: "facial", name_ar: "تنظيف عميق", name_en: "Deep clean", price: 500, mins: 60, active: 1 }); ok(r.s === 200 && r.j.id > 0, "service in custom category (station from category)", JSON.stringify(r.j));
const facialId = r.j.id;
r = await api("DELETE", "/api/categories?key=facial"); ok(r.s === 409, "category with services cannot be deleted", r.s);
let adm = (await api("GET", "/api/services")).j; ok(adm.find((x) => x.id === facialId).station === "skin", "station inherited from category");

// ---- stages ----
const base = { cat: "facial", name_ar: "جلسة البشرة", name_en: "Skin session", price: 500, mins: 60, active: 1 };
r = await api("POST", "/api/services", { ...base, stages: "x" }); ok(r.s === 400, "stages must be an array", r.s);
r = await api("POST", "/api/services", { ...base, stages: [{ name_ar: "", price: 10 }] }); ok(r.s === 400, "stage needs a name", r.s);
r = await api("POST", "/api/services", { ...base, stages: [{ name_ar: "a", price: -5 }] }); ok(r.s === 400, "stage price >= 0", r.s);
r = await api("POST", "/api/services", { ...base, stages: [{ name_ar: "a", price: 5, mins: 30.5 }] }); ok(r.s === 400, "stage mins integer", r.s);
r = await api("POST", "/api/services", { ...base, stages: Array.from({ length: 13 }, (_, i) => ({ name_ar: "s" + i, price: 1 })) }); ok(r.s === 400, "max 12 stages", r.s);
r = await api("POST", "/api/services", { cat: "product", name_ar: "كريم", name_en: "Cream", price: 10, mins: 0, active: 1, stages: [{ name_ar: "a", price: 1 }] }); ok(r.s === 400, "products have no stages", r.s);
r = await api("POST", "/api/services", { ...base, stages: [{ name_ar: "متقدمة", price: 800, mins: 45 }, { name_ar: "فاخرة", name_en: "Luxury", price: 1000 }] });
ok(r.s === 200 && r.j.id > 0, "service with stages", JSON.stringify(r.j));
const gid = r.j.id;
p = await pub();
const g = p.services.find((x) => x.id === gid);
ok(g && g.group === 1 && g.stages.length === 2, "group exposes stages", JSON.stringify(g));
ok(g.stages[0].name_ar === "متقدمة" && g.stages[0].price === 800 && g.stages[0].mins === 45, "stage fields");
ok(g.stages[1].mins === 60, "stage mins inherit parent", g.stages[1].mins);
const sA = g.stages[0].id, sB = g.stages[1].id;
const kid = p.services.find((x) => x.id === sA);
ok(kid && kid.parent_id === gid && kid.cat === "facial" && kid.station === "skin" && kid.name_ar === "جلسة البشرة — متقدمة", "child row copies parent", JSON.stringify(kid));

// the header itself cannot be booked or sold; the stages can
const d = day();
r = await api("GET", `/api/slots?branch=1&service=${gid}&date=${d}`, undefined, { nocookie: true }); ok(r.s === 400, "slots refuse a group", r.s);
r = await api("POST", "/api/book", { branch_id: 1, service_id: gid, date: d, time: "12:00", name: "Test Cust", phone: "01011112222", consent: true, client_ref: "grp-booking-aaaa" }, { nocookie: true }); ok(r.s === 400, "book refuses a group", r.s);
r = await api("GET", `/api/slots?branch=1&service=${sA}&date=${d}`, undefined, { nocookie: true }); ok(r.s === 200 && r.j.length > 0, "slots work for a stage", r.s);
const slot = r.j.find((x) => x.free > 0);
r = await api("POST", "/api/book", { branch_id: 1, service_id: sA, date: d, time: slot.t, name: "Test Cust", phone: "01011112222", consent: true, client_ref: "stg-booking-aaaa" }, { nocookie: true }); ok(r.s === 200 && r.j.ref, "book a stage", JSON.stringify(r.j));
await login("admin", "Passw0rd!!x");
const bks = (await api("GET", "/api/bookings")).j; const bk = bks.find((x) => x.ref === r.j.ref);
ok(bk && bk.price === 800 && /متقدمة/.test(bk.svc_ar || bk.sa || ""), "booking stores the stage price and name", JSON.stringify(bk));

// cashier sells a stage at the stage price; the header is refused
await login("cash1", "longpassword1");
r = await api("POST", "/api/orders", { items: [{ id: gid, qty: 1 }], method: "cash", client_ref: "ord-grp-aaaaaa" }); ok(r.s === 400, "order refuses a group", r.s);
r = await api("POST", "/api/orders", { items: [{ id: sB, qty: 2 }], method: "cash", client_ref: "ord-stg-aaaaaa" }); ok(r.s === 200 && r.j.total === 2000, "order uses the stage price", JSON.stringify(r.j));

// edit: keep ids, change a price, drop one, add one
await login("admin", "Passw0rd!!x");
r = await api("POST", "/api/services", { ...base, id: gid, name_ar: "جلسة البشرة الجديدة", stages: [{ id: sA, name_ar: "متقدمة", price: 850 }, { name_ar: "إكسوجينيو", price: 500, mins: 30 }] }); ok(r.s === 200, "edit stages", JSON.stringify(r.j));
p = await pub(); const g2 = p.services.find((x) => x.id === gid);
ok(g2.stages.length === 2 && g2.stages[0].id === sA && g2.stages[0].price === 850, "kept id + new price", JSON.stringify(g2.stages));
ok(!p.services.some((x) => x.id === sB), "dropped stage disappears from public");
ok(p.services.find((x) => x.id === sA).name_ar === "جلسة البشرة الجديدة — متقدمة", "child name follows parent rename");
r = await api("POST", "/api/services", { ...base, id: gid, stages: [{ id: 999999, name_ar: "x", price: 1 }] }); ok(r.s === 400, "foreign stage id refused", r.s);
r = await api("POST", "/api/services", { ...base, id: sA, name_ar: "x", stages: [] }); ok(r.s === 400, "a stage cannot be edited directly", r.s);
// parent edited without sending stages keeps them
r = await api("POST", "/api/services", { ...base, id: gid, price: 600 }); p = await pub(); ok(r.s === 200 && p.services.find((x) => x.id === gid).stages.length === 2, "stages kept when not sent");
// remove all stages -> service becomes bookable again
r = await api("POST", "/api/services", { ...base, id: gid, stages: [] }); p = await pub(); const g3 = p.services.find((x) => x.id === gid);
ok(r.s === 200 && !g3.group && !g3.stages, "no stages = normal service again", JSON.stringify(g3));
r = await api("GET", `/api/slots?branch=1&service=${gid}&date=${d}`, undefined, { nocookie: true }); ok(r.s === 200, "bookable again", r.s);
// deactivating the parent hides its stages
r = await api("POST", "/api/services", { ...base, id: gid, stages: [{ name_ar: "واحدة", price: 100 }] }); p = await pub(); const kid2 = p.services.find((x) => x.parent_id === gid);
await api("DELETE", "/api/services?id=" + gid); p = await pub(); ok(!p.services.some((x) => x.id === gid || x.parent_id === gid), "inactive parent hides its stages");
r = await api("GET", `/api/slots?branch=1&service=${kid2.id}&date=${d}`, undefined, { nocookie: true }); ok(r.s === 400, "stage of an inactive parent is not bookable", r.s);

console.log(`\nPASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
