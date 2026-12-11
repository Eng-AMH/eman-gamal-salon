// v5.15: 0008 groups the 0006/0007 price list into 4 cards with stages. Run: node --experimental-sqlite tests/group.mjs
import fs from "node:fs";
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
const q = (s, ...a) => env.DB.prepare(s).bind(...a);
const all = async (s, ...a) => (await q(s, ...a).all()).results;

await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await login("admin", "Passw0rd!!x");
const oldSv = (await api("GET", "/api/public", undefined, { nocookie: true })).j.services.find((x) => x.cat === "skin");
// an old staff member + an old booking that points at an old service
await api("POST", "/api/staff", { name: "Old Girl", branch_id: 1 });
let r = await api("POST", "/api/book", { branch_id: 1, service_id: oldSv.id, date: day(), time: "12:00", name: "Old Cust", phone: "01011112222", consent: true, client_ref: "old-booking-aaaa" }, { nocookie: true });
ok(r.s === 200, "old booking made", JSON.stringify(r.j));
await login("admin", "Passw0rd!!x");

for (const f of ["0006_menu_and_staff_2026", "0007_bath_category"]) await env.DB.exec(fs.readFileSync(new URL(`../migrations/${f}.sql`, import.meta.url), "utf8"));
const sql8 = fs.readFileSync(new URL("../migrations/0008_group_menu.sql", import.meta.url), "utf8");
const pub = async () => (await api("GET", "/api/public", undefined, { nocookie: true })).j;
const before = Object.fromEntries((await all("select name_en,id,price,mins,station,staff_need from services where active=1")).map((x) => [x.name_en, x]));
for (let run = 1; run <= 2; run++) {
  await env.DB.exec(sql8);
  const p = await pub(), groups = p.services.filter((s) => s.group), kids = p.services.filter((s) => s.parent_id);
  ok(groups.length === 4, `run ${run}: 4 cards`, groups.length);
  ok(groups.map((g) => g.stages.length).sort().join() === "2,3,5,5".split(",").sort().join() || groups.map((g) => g.stages.length).sort().join() === [2, 3, 5, 5].join(), `run ${run}: stages 5/5/2/3`, groups.map((g) => g.stages.length));
  ok(kids.length === 15 && p.services.length === 19, `run ${run}: 15 stages + 4 cards, nothing duplicated`, p.services.length);
  ok(["facial", "handfoot", "nails", "bath"].every((c) => groups.some((g) => g.cat === c)), `run ${run}: cards sit in 4 sections`);
  ok(Object.entries(before).every(([en, b]) => { const k = kids.find((x) => x.id === b.id); return k && k.price === b.price && k.mins === b.mins && k.station === b.station && (k.staff_need || 1) === (b.staff_need || 1) && k.stage_en === en; }), `run ${run}: every item keeps id, price, duration, station, staff`);
  ok(p.categories.some((c) => c.key === "facial") && p.categories.some((c) => c.key === "handfoot"), `run ${run}: new sections public`);
}
// behaviour: a stage keeps working like the old flat service
const bath = (await pub()).services.find((s) => s.stage_en === "Royal Moroccan Bath – 12 Stages"), head = (await pub()).services.find((s) => s.group && s.cat === "bath");
const GED = (await pub()).branches.find((b) => !b.name_ar.includes("كفر")).id;
r = await api("GET", `/api/slots?branch=${GED}&service=${head.id}&date=${day()}`, undefined, { nocookie: true }); ok(r.s === 400, "card (heading) has no slots", r.s);
r = await api("GET", `/api/slots?branch=${GED}&service=${bath.id}&date=${day()}`, undefined, { nocookie: true }); ok(r.s === 200 && r.j.some((x) => x.free), "bath stage has slots", r.s);
const t0 = r.j.find((x) => x.free).t;
r = await api("POST", "/api/book", { branch_id: GED, service_id: bath.id, date: day(), time: t0, name: "Grp Cust", phone: "01099990000", consent: true, client_ref: "grp-bath-aaaaaaaa" }, { nocookie: true }); ok(r.s === 200, "bath stage booked", JSON.stringify(r.j));
const bk = (await api("GET", "/api/bookings?limit=50")).j.find((x) => x.name === "Grp Cust"); ok(bk && bk.price === 1500 && bk.end_min - bk.start_min === 90, "booking: stage price and duration", JSON.stringify(bk && [bk.price, bk.start_min, bk.end_min]));
ok((await api("GET", "/api/bookings?limit=50")).j.some((x) => x.name === "Old Cust" && x.sa), "old booking still readable");
// admin: edit a card, stages follow
const adm = (await api("GET", "/api/services")).j, hd = adm.find((x) => x.id === head.id);
ok(hd.stages.length === 3 && hd.stages[0].price > 0, "admin sees the stages of a card");
r = await api("POST", "/api/services", { id: head.id, cat: "bath", station: "bath", name_ar: "الحمامات", name_en: "Baths", price: 1500, mins: 90, img: "/img/svc-5.webp", active: 1, stages: hd.stages.map((s) => ({ id: s.id, name_ar: s.name_ar, name_en: s.name_en, price: s.price, mins: s.mins })) }); ok(r.s === 200, "admin saves the card with its stages", JSON.stringify(r.j));
const after = (await pub()).services.find((s) => s.id === bath.id); ok(after.price === 1500 && after.mins === 90 && after.name_ar.startsWith("الحمامات — "), "stage price/duration unchanged, name follows the card", JSON.stringify([after.price, after.mins, after.name_ar]));
console.log(`\nPASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
