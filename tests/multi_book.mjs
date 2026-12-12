// several services in one booking request: run one after another, atomic, idempotent.
// Run: node --experimental-sqlite tests/multi_book.mjs
import { makeDB } from "./shim.mjs";
import worker from "../src/worker.js";
const env = { DB: makeDB(), SETUP_TOKEN: "tok-123", SECRET: "test-secret-0123456789-abcdefghijklmnop", SEED_DEMO: "1", ASSETS: { fetch: async () => new Response("asset") } };
const O = "https://salon.test";
let cookie = "", pass = 0, fail = 0, ipn = 10;
const ok = (c, m, x) => { c ? pass++ : (fail++, console.log("FAIL:", m, x ?? "")); };
async function api(method, path, body, ip) {
  const h = { origin: O, "content-type": "application/json", "cf-connecting-ip": ip || "9.9.9." + ipn };
  if (cookie) h.cookie = cookie;
  const r = await worker.fetch(new Request(O + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  const sc = r.headers.get("set-cookie"); if (sc && /__Host-s=[^;]+/.test(sc)) cookie = sc.split(";")[0];
  let j = null; try { j = await r.json(); } catch {}
  return { s: r.status, j };
}
const addDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await api("POST", "/api/login", { username: "admin", password: "Passw0rd!!x" });
const pub0 = (await api("GET", "/api/public")).j;
for (const c of ["skin","hair","makeup","nails","spa","wax"]) await api("POST", "/api/stations", { code: c, name_ar: c, name_en: c, seats: Object.fromEntries(pub0.branches.map((b) => [b.id, 2])) });
for (let i = 0; i < 4; i++) await api("POST", "/api/staff", { name: "S" + i, comm: 0, branch_id: pub0.branches[0].id });
const pub = (await api("GET", "/api/public")).j;
const leaf = pub.services.filter((s) => s.cat != "product" && !s.group && !(s.stages && s.stages.length));
// two services from different stations
const byStation = {}; for (const s of leaf) (byStation[s.station || s.cat] ||= []).push(s);
const codes = Object.keys(byStation);
console.log("stations", codes.join(","), "services", leaf.length);
const A = byStation[codes[0]][0], B = byStation[codes[1]][0];
const bid = pub.branches[0].id;
let day = null;
for (let d = 3; d < 14 && !day; d++) { const r = await api("GET", `/api/slots?branch=${bid}&service=${A.id},${B.id}&date=${addDays(d)}`); if (r.s == 200 && Array.isArray(r.j) && r.j.some((x) => x.free)) day = addDays(d); }
ok(!!day, "a day with chained slots exists");
const sl = (await api("GET", `/api/slots?branch=${bid}&service=${A.id},${B.id}&date=${day}`)).j;
const t = sl.find((x) => x.free).t;
ok(sl.length > 0 && sl.every((x) => /^\d\d:\d\d$/.test(x.t)), "chain slots shape");
const single = (await api("GET", `/api/slots?branch=${bid}&service=${A.id}&date=${day}`)).j;
ok(sl.length <= single.length, "chain never has more start times than a single service", [sl.length, single.length]);
const bad = await api("GET", `/api/slots?branch=${bid}&service=${A.id},${A.id}&date=${day}`);
ok(bad.s == 400, "duplicate ids refused", bad.s);
const cref = "cref-aaaa-bbbb-cccc-0001";
const b = await api("POST", "/api/book", { branch_id: bid, service_ids: [A.id, B.id], date: day, time: t, name: "Test Multi", phone: "01012345678", client_ref: cref, consent: true });
ok(b.s == 200 && b.j.refs && b.j.refs.length == 2 && b.j.ref == b.j.refs[0], "2 bookings created", JSON.stringify(b));
const all = (await env.DB.prepare("select service_id,date,time,start_min,end_min,ref,client_ref from bookings where date=? order by start_min").bind(day).all()).results;
ok(all.length == 2, "two rows", all.length);
ok(all[0].service_id == A.id && all[1].service_id == B.id, "order kept");
ok(all[1].start_min >= all[0].end_min && all[1].start_min % 30 == 0, "second starts after first ends, on the 30-min grid", JSON.stringify(all));
const again = await api("POST", "/api/book", { branch_id: bid, service_ids: [A.id, B.id], date: day, time: t, name: "Test Multi", phone: "01012345678", client_ref: cref, consent: true });
ok(again.s == 200 && again.j.refs.length == 2 && again.j.refs[0] == b.j.refs[0], "retry with same client_ref returns the same refs", JSON.stringify(again));
const cnt = (await env.DB.prepare("select count(*) n from bookings").all()).results[0].n;
ok(cnt == 2, "retry created nothing new", cnt);
// same phone, overlapping -> dup, and nothing partial is left behind
const dup = await api("POST", "/api/book", { branch_id: bid, service_ids: [A.id, B.id], date: day, time: t, name: "Test Multi", phone: "01012345678", client_ref: "cref-aaaa-bbbb-cccc-0002", consent: true });
ok(dup.s == 409, "overlap by same phone refused", dup.s + JSON.stringify(dup.j));
ok((await env.DB.prepare("select count(*) n from bookings").all()).results[0].n == 2, "refused request left no partial rows");
// single service still works the old way
const t2 = single.find((x) => x.free && x.t != t) || single.find((x) => x.free);
const one = await api("POST", "/api/book", { branch_id: bid, service_id: A.id, date: day, time: t2.t, name: "Solo", phone: "01099998888", client_ref: "cref-aaaa-bbbb-cccc-0003", consent: true });
ok(one.s == 200 && one.j.ref && one.j.refs.length == 1, "single booking still fine", JSON.stringify(one));
const five = await api("POST", "/api/book", { branch_id: bid, service_ids: [1, 2, 3, 4, 5], date: day, time: t, name: "X Y", phone: "01055554444", consent: true });
ok(five.s == 400, "more than 4 refused", five.s);
console.log(`multi_book: ${pass} ok, ${fail} failed`);
process.exit(fail ? 1 : 0);
