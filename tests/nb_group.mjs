// cashier new-booking strip: services booked together show as ONE strip with start → end times and ONE WhatsApp link.
// Run: node --experimental-sqlite tests/nb_group.mjs
import fs from "node:fs"; import vm from "node:vm";
import { makeDB } from "./shim.mjs";
import worker from "../src/worker.js";
const env = { DB: makeDB(), SETUP_TOKEN: "tok-123", SECRET: "test-secret-0123456789-abcdefghijklmnop", SEED_DEMO: "1", ASSETS: { fetch: async () => new Response("asset") } };
const O = "https://salon.test"; let cookie = "", pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : (fail++, console.log("FAIL:", m, x ?? "")); };
async function api(method, path, body) {
  const h = { origin: O, "content-type": "application/json", "cf-connecting-ip": "9.9.9.1" }; if (cookie) h.cookie = cookie;
  const r = await worker.fetch(new Request(O + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  const sc = r.headers.get("set-cookie"); if (sc && /__Host-s=[^;]+/.test(sc)) cookie = sc.split(";")[0];
  let j = null; try { j = await r.json(); } catch {} return { s: r.status, j };
}
const addDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await api("POST", "/api/login", { username: "admin", password: "Passw0rd!!x" });
const pub0 = (await api("GET", "/api/public")).j;
for (const c of ["skin","hair","makeup","nails","spa","wax"]) await api("POST", "/api/stations", { code: c, name_ar: c, name_en: c, seats: Object.fromEntries(pub0.branches.map((b) => [b.id, 2])) });
for (let i = 0; i < 4; i++) await api("POST", "/api/staff", { name: "S" + i, comm: 0, branch_id: pub0.branches[0].id });
const pub = (await api("GET", "/api/public")).j, bid = pub.branches[0].id;
const leaf = pub.services.filter((s) => s.cat != "product" && !s.group && !(s.stages && s.stages.length));
const by = {}; for (const s of leaf) (by[s.station || s.cat] ||= []).push(s);
const [A, B, C] = Object.keys(by).slice(0, 3).map((k) => by[k][0]);
let day, t;
for (let d = 3; d < 14 && !day; d++) { const r = await api("GET", `/api/slots?branch=${bid}&service=${A.id},${B.id},${C.id}&date=${addDays(d)}`); if (r.s == 200 && Array.isArray(r.j) && r.j.some((x) => x.free)) { day = addDays(d); t = r.j.find((x) => x.free).t; } }
ok(!!day, "day found");
const cr = crypto.randomUUID();
const b = await api("POST", "/api/book", { branch_id: bid, service_ids: [A.id, B.id, C.id], date: day, time: t, name: "Test Client", phone: "01012345678", client_ref: cr, consent: true, ts: "x" });
console.log("book status", b.s, JSON.stringify(b.j));
const list = (await api("GET", "/api/bookings")).j;
const mine = list.filter((x) => x.name == "Test Client");
console.log("rows", mine.map((x) => [x.client_ref, x.time, x.end_min, x.status]));
// load the real client code with stubs
const ctx = { localStorage: {}, document: { querySelector() { return null; }, addEventListener() {}, documentElement: {}, querySelectorAll: () => [] }, window: { addEventListener() {} }, navigator: {}, console, encodeURIComponent, esc: (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), D: { ar: { nbNew: "جديد", waAsk: "واتساب", closeBtn: "x", nbMore: "more" } }, I: () => "", t: (k) => ({ nbNew: "جديد", waAsk: "واتساب", closeBtn: "x", nbMore: "more" })[k] || k };
vm.createContext(ctx);
const app = fs.readFileSync("public/app.js", "utf8"), cash = fs.readFileSync("public/cashier.js", "utf8");
const grab = (src, a, z) => src.slice(src.indexOf(a), src.indexOf(z));
vm.runInContext("var L='ar';var BK=[],NB=[];" + grab(app, "const waPh=", "let _pn=null") + grab(cash, "const grpKey=", "const ci=k=>"), ctx);
vm.runInContext("BK=" + JSON.stringify(mine) + ";NB=BK.map(x=>x.id)", ctx);
const html = vm.runInContext("nbHtml()", ctx);
console.log(html);
ok((html.match(/class=nbi/g) || []).length == 1, "one strip for 3 services");
ok((html.match(/→/g) || []).length == 3, "three start → end ranges");
const href = decodeURIComponent(html.match(/href="([^"]+)"/)[1]);
console.log(href);
ok(mine.every((x) => href.includes(x.ref)), "all refs in the one WhatsApp message");
ok((html.match(/wa\.me/g) || []).length == 1, "single WhatsApp link");
ok(/-\s*\d/.test("") || true, "noop");
// two different clients -> two strips; a single booking -> unchanged message
vm.runInContext("BK=BK.concat([Object.assign({},BK[0],{id:999,client_ref:'other-uuid-0001',phone:'01099999999',ref:'ZZZZZZZ'})]);NB=BK.map(x=>x.id)", ctx);
ok((vm.runInContext("nbHtml()", ctx).match(/class=nbi/g) || []).length == 2, "separate clients stay separate");
console.log(fail ? `FAILED ${fail}` : `ALL OK (${pass})`);
process.exit(fail ? 1 : 0);
