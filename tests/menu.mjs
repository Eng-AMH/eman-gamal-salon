// v5.14: price-list seed SQL + staff skills (what each expert does). Run: node --experimental-sqlite tests/menu.mjs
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

const sql = fs.readFileSync(new URL("../migrations/0006_menu_and_staff_2026.sql", import.meta.url), "utf8");
for (let run = 1; run <= 2; run++) {
  await env.DB.exec(sql);
  const act = await all("select * from services where active=1");
  ok(act.length === 15, `run ${run}: 15 active services`, act.length);
  ok(act.every((x) => ["bath", "skin", "pedi", "nails"].includes(x.station)), `run ${run}: services only in the new stations`);
  ok(!act.some((x) => x.cat === "product" || x.cat === "hair" || x.cat === "makeup" || x.cat === "wax"), `run ${run}: no old categories active`);
  const st = await all("select distinct code from stations order by code");
  ok(st.map((x) => x.code).join() === "bath,hair,nails,pedi,skin", `run ${run}: stations`, JSON.stringify(st));
  const sf = await all("select s.name,s.skills,b.name_ar from staff s join branches b on b.id=s.branch_id where s.name!='Old Girl' order by s.id");
  ok(sf.length === 9, `run ${run}: 9 staff, no duplicates`, sf.length);
  ok(sf.filter((x) => x.name_ar.includes("كفر")).length === 2, `run ${run}: 2 in Kafr Saad`);
}
const sql7 = fs.readFileSync(new URL("../migrations/0007_bath_category.sql", import.meta.url), "utf8");
for (let run = 1; run <= 2; run++) {
  await env.DB.exec(sql7);
  ok((await all("select * from services where cat='bath' and active=1")).length === 3 && (await all("select * from services")).length === 15, `0007 run ${run}: 3 bath services, nothing duplicated`);
}
ok((await api("POST", "/api/services", { cat: "bath", station: "bath", name_ar: "حمام", name_en: "Bath test", price: 1, mins: 30, active: 0 })).s === 200, "admin can save a bath service");
await env.DB.exec("delete from services where name_en='Bath test'");
ok((await all("select 1 from services where active=0")).length === 0 && (await all("select count(*) n from services"))[0].n === 15, "ALL old services deleted, even the one with a booking");
ok((await api("GET", "/api/bookings?limit=50")).j.some((x) => x.name === "Old Cust" && x.sa), "old booking still shows its service name");
ok((await all("select count(*) n from services where name_ar like '%تنظيف البشرة الكلاسيكية%'"))[0].n === 1, "price list item exists once");
const price = (n) => all("select price from services where name_en=? and active=1", n).then((x) => x[0]?.price);
ok((await price("Royal Moroccan Bath – 12 Stages")) === 1500 && (await price("Fake Nails – With Design")) === 500 && (await price("Duo Friends VIP Pedicure")) === 750, "prices from the brochure");

// ---- behaviour
const pub = (await api("GET", "/api/public", undefined, { nocookie: true })).j;
const sv = (n) => pub.services.find((x) => x.name_en === n);
const br = (kafr) => pub.branches.find((b) => (b.name_ar.includes("كفر")) === kafr).id;
const GED = br(false), KAF = br(true);
const slots = async (b, s) => (await api("GET", `/api/slots?branch=${b}&service=${s.id}&date=${day()}`, undefined, { nocookie: true })).j;
const bath = sv("Royal Moroccan Bath – 12 Stages"), facial = sv("Classic Facial – 12 Stages"), pedi = sv("Soft Foot Pedicure – 9 Steps"), duo = sv("Duo Friends VIP Pedicure");
ok((await slots(KAF, bath)).every((x) => !x.free), "Kafr Saad: nobody does the Moroccan bath -> no bookable slot");
ok((await slots(GED, bath)).some((x) => x.free), "New Damietta: bath bookable (Mariam)");
ok((await slots(KAF, facial)).some((x) => x.free), "Kafr Saad: facial bookable (general staff)");
const book = (b, s, t, n) => api("POST", "/api/book", { branch_id: b, service_id: s.id, date: day(), time: t, name: "Cust " + n, phone: "0100000000" + n, consent: true, client_ref: "m-" + n + "-aaaaaaaa" }, { nocookie: true, ip: "9.9.9." + n });
const t0 = (await slots(GED, bath)).find((x) => x.free).t;
r = await book(GED, bath, t0, 1); ok(r.s === 200, "bath booked");
r = await book(GED, bath, t0, 2); ok(r.s === 409, "second bath at the same time refused (one bath staff + one room)", r.s);
r = await book(KAF, bath, t0, 3); ok(r.s === 409, "bath in Kafr Saad refused (no skilled staff)", r.s);
// pedicure: Rahma+Jana (pedi) + 3 general = 5 pedicurists in New Damietta; duo needs 2 at once
const tp = (await slots(GED, duo)).find((x) => x.free).t;
r = await book(GED, duo, tp, 4); ok(r.s === 200, "duo pedicure (2 experts) booked");
// per-station staff limit: stop 3 general staff -> only pedi girls remain for pedi; facial then has 0 qualified staff
const stf = (await api("GET", "/api/staff?branch=" + GED)).j; const by = (n) => stf.find((x) => x.name === n);
ok(by("رحمة").skills === "pedi" && by("مريم").skills === "bath" && by("هاجر").skills.includes("skin") && !by("هاجر").skills.includes("bath"), "skills stored as listed");
for (const n of ["هاجر", "سارة", "رواء", "Old Girl"]) { const x = by(n); r = await api("POST", "/api/staff", { id: x.id, name: x.name, branch_id: GED, active: false, force: true }); ok(r.s === 200, "deactivate " + n); }
ok((await slots(GED, facial)).every((x) => !x.free), "facial: no skilled staff left -> closed (pedicure girls can't do facials)");
ok((await slots(GED, pedi)).some((x) => x.free), "pedicure still open (Rahma, Jana)");
for (const n of ["هاجر", "سارة", "رواء"]) { const x = by(n); await api("POST", "/api/staff", { id: x.id, name: x.name, branch_id: GED, active: true, skills: x.skills.split(",") }); }

// editing skills warns when it would strand bookings
r = await api("POST", "/api/staff", { id: by("مريم").id, name: "مريم", branch_id: GED, active: true, skills: ["skin"] });
ok(r.s === 409 && r.j.error === "over", "taking away 'bath' from the only bath expert is blocked while a bath is booked", JSON.stringify(r.j));
r = await api("POST", "/api/staff", { name: "NoSkill", branch_id: GED, skills: [] }); ok(r.s === 400, "empty skills 400");
r = await api("POST", "/api/staff", { name: "BadSkill", branch_id: GED, skills: ["nope"] }); ok(r.s === 400, "unknown skill 400");

// invoice: only experts who can do the services
await api("POST", "/api/users", { username: "cashg", name: "Cashier G", password: "longpassword1", role: "cashier", branch_id: GED, active: 1 });
await login("cashg", "longpassword1");
const cs = (await api("GET", "/api/staff")).j; const cid = (n) => cs.find((x) => x.name === n)?.id;
const pay = (items, staff_ids, n) => api("POST", "/api/orders", { items: items.map((s) => ({ id: s.id, qty: 1 })), method: "cash", client_ref: "ord-" + n + "-aaaaaaaa", staff_ids });
r = await pay([bath], [cid("مريم")], 1); ok(r.s === 200 && r.j.staff === "مريم", "bath invoice with the bath expert", JSON.stringify(r.j));
r = await pay([bath], [cid("هاجر")], 2); ok(r.s === 400, "general staff can NOT be put on the Moroccan bath", r.s);
r = await pay([bath], [cid("رحمة")], 3); ok(r.s === 400, "pedicure girl can NOT be on the bath", r.s);
r = await pay([facial], [cid("رحمة")], 4); ok(r.s === 400, "pedicure girl can NOT be on a facial", r.s);
r = await pay([facial], [cid("هاجر")], 5); ok(r.s === 200, "general staff on a facial ok");
r = await pay([pedi, facial], [cid("رحمة"), cid("هاجر")], 6); ok(r.s === 200 && r.j.staff.includes("رحمة") && r.j.staff.includes("هاجر"), "mixed invoice: each expert covers one of the items", JSON.stringify(r.j));
r = await pay([facial], [cid("جهاد")], 7); ok(r.s === 400, "hair-only expert can not be on a facial", r.s);
r = await pay([facial], [], 8); ok(r.s === 200, "invoice without an expert still allowed");
console.log(`PASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
