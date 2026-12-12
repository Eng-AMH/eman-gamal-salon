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
await api("POST", "/api/setup", { token: "tok-123", username: "admin", password: "Passw0rd!!x", name: "Boss" });
await login("admin", "Passw0rd!!x");
await api("POST", "/api/users", { username: "cash1", name: "Cashier", password: "longpassword1", role: "cashier", branch_id: 1, active: 1 });
const setCfg = async (p) => { const cur = (await api("GET", "/api/settings")).j; return api("POST", "/api/settings", { ...cur, rush: JSON.parse(cur.rush || "[]"), ...p }); };
const pubTerms = async () => (await api("GET", "/api/terms", undefined, { nocookie: true }));

// ---- terms written by the admin ----
let r = await pubTerms(); ok(r.s === 200 && r.j.ar === "" && r.j.en === "", "terms are public and empty at first", JSON.stringify(r));
const AR = "الإلغاء قبل الميعاد بـ 24 ساعة.\n\nالتأخير أكتر من 15 دقيقة بيلغي الحجز.", EN = "Cancel 24h before.";
await login("cash1", "longpassword1");
r = await setCfg({ terms_ar: AR }); ok(r.s === 403, "cashier cannot change the terms", r.s);
await login("admin", "Passw0rd!!x");
r = await setCfg({ terms_ar: AR, terms_en: EN }); ok(r.s === 200, "admin saves terms", JSON.stringify(r.j));
r = await pubTerms(); ok(r.j.ar === AR && r.j.en === EN, "public page data returns the admin text", JSON.stringify(r.j));
r = await api("GET", "/api/settings"); ok(r.j.terms_ar === AR, "admin settings return the terms for editing");
r = await setCfg({ lead: 30 }); r = await pubTerms(); ok(r.j.ar === AR, "saving other settings keeps the terms");
r = await api("POST", "/api/settings", { ...(await api("GET", "/api/settings")).j, rush: [], terms_ar: "x".repeat(6001) }); ok(r.s === 400, "terms over 6000 chars rejected", r.s);
r = await setCfg({ terms_ar: "<script>alert(1)</script>\r\nخط" }); r = await pubTerms(); ok(r.j.ar.includes("<script>") && !r.j.ar.includes("\r"), "stored as plain text (CR removed); the page prints it with textContent");
const a = await env.DB.prepare("select detail from audit where action='settings.save' order by id desc limit 1").first();
ok(a && !a.detail.includes("script") && a.detail.includes("terms"), "audit log notes 'terms changed' without storing the whole text", a && a.detail.slice(0, 80));
r = await setCfg({ terms_ar: "", terms_en: "" }); r = await pubTerms(); ok(r.j.ar === "" && r.j.en === "", "admin can clear the terms (generic text then shows)");

const th = fs.readFileSync("public/terms.html", "utf8"), tj = fs.readFileSync("public/terms.js", "utf8");
ok(!th.includes("تحدّدها المالكة") && !th.includes("مسودة"), "terms page no longer shows the owner placeholder / draft notice");
ok(th.includes("/terms.js") && th.includes("id=tx"), "terms page loads the admin text");
ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(tj), "terms.js never injects HTML");

// ---- late-cancel warning for the admin ----
const adm = fs.readFileSync("public/admin.js", "utf8");
const line = adm.split("\n").find((l) => l.startsWith("const soonH=")); ok(!!line, "soonH helper exists");
const soonH = new Function(line + ";return soonH")();
const at = (h) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(Date.now() + h * 36e5)).map((x) => [x.type, x.value])); return { date: `${p.year}-${p.month}-${p.day}`, time: `${String(+p.hour % 24).padStart(2, "0")}:${p.minute}` }; };
ok(Math.abs(soonH(at(2), 4) - 2) < 0.1, "booking in 2h with a 4h window -> warns (~2h)", soonH(at(2), 4));
ok(soonH(at(10), 4) === null, "booking in 10h -> no warning");
ok(soonH(at(-1), 4) === null, "booking already started -> no warning");
ok(soonH(at(2), 0) === null, "window 0 = warnings off");
ok(soonH(at(2), NaN) === null, "setting not loaded -> no warning");
ok(adm.includes("t('cancelSoon')") && adm.includes("['pending','confirmed'].includes(bk&&bk.status)"), "warning only when cancelling a live (pending/confirmed) booking");
const c = fs.readFileSync("public/content.js", "utf8");
for (const k of ["cancelH", "cancelHint", "cancelSoon", "termsH", "termsAr", "termsEn", "termsHint"]) ok(new RegExp("^" + k + ":.+\\|.+$", "m").test(c), "text " + k);
console.log(`terms_warn: ${pass} ok, ${fail} failed`);
process.exit(fail ? 1 : 0);
