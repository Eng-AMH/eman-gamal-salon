// public branch card: hours text is built from the branch's real hours and weekly day off (not a fixed sentence).
// Run: node --experimental-sqlite tests/branch_hours.mjs
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : (fail++, console.log("FAIL:", m, x ?? "")); };
const home = fs.readFileSync("public/home.js", "utf8"), content = fs.readFileSync("public/content.js", "utf8");
const line = home.split("\n").find((l) => l.startsWith("const fh=")); ok(!!line, "hours helper exists in home.js");
ok(!/hoursV/.test(home + content), "the fixed 'hoursV' sentence is gone");
const D = { ar: {}, en: {} };
for (const k of ["hoursFmt", "hoursOffFmt", "hAm", "hPm", "hMid", "sun", "mon", "tue", "wed", "thu", "fri", "sat"]) {
  const m = content.match(new RegExp("^" + k + ":(.*)\\|(.*)$", "m")); ok(!!m, "string " + k); if (m) { D.ar[k] = m[1]; D.en[k] = m[2]; }
}
const run = (L, b) => { const t = (k) => D[L][k]; return new Function("t", line + ";return brHrs")(t)(b); };
ok(run("ar", {}) === "يومياً من 10 صباحاً حتى 10 مساءً", "defaults 10-22 daily (ar)", run("ar", {}));
ok(run("en", {}) === "Daily 10 AM - 10 PM", "defaults (en)");
ok(run("ar", { open_min: 570, close_min: 1380, off_day: 0 }) === "من 9:30 صباحاً حتى 11 مساءً، إجازة يوم الأحد", "custom hours + Sunday off (ar)", run("ar", { open_min: 570, close_min: 1380, off_day: 0 }));
ok(run("en", { open_min: 570, close_min: 1380, off_day: 5 }) === "9:30 AM - 11 PM, closed on Friday", "custom hours + Friday off (en)");
ok(run("ar", { open_min: 540, close_min: 1440, off_day: null }) === "يومياً من 9 صباحاً حتى منتصف الليل", "closing at midnight", run("ar", { open_min: 540, close_min: 1440, off_day: null }));
ok(run("ar", { off_day: "3" }).endsWith("الأربعاء"), "off_day as string works");
console.log(`branch_hours: ${pass} ok, ${fail} failed`);
process.exit(fail ? 1 : 0);
