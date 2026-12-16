const E = new TextEncoder();
const SH = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "cache-control": "no-store",
};
const J = (d, s = 200, h = {}) =>
  new Response(JSON.stringify(d), {
    status: s,
    headers: { "content-type": "application/json", ...SH, ...h },
  });
const eq = (a, b) => {
  a = String(a);
  b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++)
    d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
};
const CODES = {
  400: "bad",
  401: "auth",
  403: "forbidden",
  404: "nf",
  409: "conflict",
  429: "rate",
};
const u64 = (s) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
const sig = async (k, m) => {
  const key = await crypto.subtle.importKey(
    "raw",
    E.encode(k),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return u64(
    String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, E.encode(m)))),
  );
};
const pbk = async (p, s) => {
  const key = await crypto.subtle.importKey("raw", E.encode(p), "PBKDF2", false, ["deriveBits"]);
  return u64(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.deriveBits(
          { name: "PBKDF2", hash: "SHA-256", salt: E.encode(s), iterations: 1e5 },
          key,
          256,
        ),
      ),
    ),
  );
};
const ST = [
  ["hair", "الشعر والاستشوار", "Hair & Dryer", 4, 2],
  ["nails", "الأظافر", "Nails", 3, 2],
  ["makeup", "المكياج", "Makeup", 2, 1],
  ["skin", "البشرة", "Skin", 2, 1],
  ["wax", "إزالة الشعر", "Waxing", 2, 1],
  ["spa", "المساج", "Massage", 2, 1],
  ["bath", "الحمامات المغربية والتركية", "Moroccan & Turkish Baths", 1, 1],
];
const SV = [
  ["skin", "عناية بالبشرة", "Skin Care", 400, 60, "skin"],
  ["hair", "خدمات الشعر", "Hair Services", 350, 60, "hair"],
  ["makeup", "مكياج احترافي", "Professional Makeup", 600, 90, "makeup"],
  ["nails", "خدمات الأظافر", "Nail Services", 250, 60, "nails"],
  ["skin", "علاجات متقدمة", "Advanced Treatments", 700, 75, "adv"],
  ["hair", "صبغات الشعر", "Hair Coloring", 550, 120, "color"],
  ["spa", "مساج واسترخاء", "Massage & Relax", 500, 60, "spa"],
  ["wax", "إزالة الشعر", "Hair Removal", 200, 45, "wax"],
];
// key, Arabic name, English name, icon (a symbol of /icons.svg), default station, sort
const BUILTIN_CATS = [
  ["nails", "الأظافر", "Nails", "hand", "nails", 10],
  ["makeup", "المكياج", "Makeup", "palette", "makeup", 20],
  ["hair", "العناية بالشعر", "Hair Care", "scissors", "hair", 30],
  ["skin", "العناية بالبشرة", "Skin Care", "smile", "skin", 40],
  ["wax", "إزالة الشعر", "Waxing", "wind", "wax", 50],
  ["spa", "مساج", "Spa", "flower-2", "spa", 60],
  ["bath", "الحمامات المغربية والتركية", "Moroccan & Turkish Baths", "sparkles", "bath", 70],
  ["product", "المنتجات", "Products", "shopping-bag", null, 900],
];
const CAT_ICONS = ["hand", "palette", "scissors", "smile", "wind", "flower-2", "sparkles", "armchair", "gem", "heart", "star", "award", "store", "layout-grid", "shopping-bag"];
const SCHEMA = [
  "create table cfg(k text primary key,v text)",
  "create table branches(id integer primary key autoincrement,name_ar text,name_en text)",
  "create table stations(id integer primary key autoincrement,branch_id int,code text,name_ar text,name_en text,seats int default 1,unique(branch_id,code))",
  "create table services(id integer primary key autoincrement,cat text,station text,name_ar text,name_en text,price real,mins int,img text,active int default 1)",
  "create table users(id integer primary key autoincrement,username text unique,hash text,salt text,name text,role text,branch_id int,active int default 1)",
  "create table bookings(id integer primary key autoincrement,branch_id int,service_id int,date text,time text,name text,phone text,status text default 'pending',created int)",
  "create table orders(id integer primary key autoincrement,branch_id int,user_id int,items text,total real,method text,created int)",
  "create table shifts(id integer primary key autoincrement,user_id int,branch_id int,in_at int,out_at int)",
  "create table images(id integer primary key autoincrement,mime text,data text)",
  "create index ib on bookings(branch_id,date)",
  "insert into branches(name_ar,name_en) values('دمياط الجديدة','New Damietta'),('كفر سعد','Kafr Saad')",
  ...ST.flatMap(([c, a, e, x, y]) => [
    `insert into stations(branch_id,code,name_ar,name_en,seats) values(1,'${c}','${a}','${e}',${x})`,
    `insert into stations(branch_id,code,name_ar,name_en,seats) values(2,'${c}','${a}','${e}',${y})`,
  ]),
  ...SV.map(
    ([c, a, e, p, m, i]) =>
      `insert into services(cat,station,name_ar,name_en,price,mins,img) values('${c}','${c}','${a}','${e}',${p},${m},'/img/${i}.jpg')`,
  ),
  "insert into services(cat,name_ar,name_en,price,mins) values('product','شامبو مغذي','Nourishing Shampoo',180,0),('product','كريم ترطيب','Moisturizer',250,0)",
];
let ready, SK, HOME = null;
const boot = (env) =>
  ready ||
  (ready = (async () => {
    if (!(await env.DB.prepare("select 1 from sqlite_master where name='cfg'").first()))
      await env.DB.batch(
        SCHEMA.filter((s) => env.SEED_DEMO === "1" || !/^insert into services/.test(s)).map((s) =>
          env.DB.prepare(s),
        ),
      );
    const MIG = [
      "alter table shifts add column last_seen int",
      "create table if not exists counters(k text primary key,n int)",
      "create table if not exists audit(id integer primary key autoincrement,at int,user_id int,action text,entity text,entity_id text,detail text)",
      "alter table orders add column client_ref text",
      "alter table orders add column receipt_no int",
      "alter table orders add column status text default 'paid'",
      "alter table orders add column void_reason text",
      "alter table orders add column void_by int",
      "alter table orders add column void_at int",
      "alter table orders add column day text",
      "create unique index if not exists ux_ord_cref on orders(client_ref)",
      "create index if not exists ix_ord_day on orders(branch_id,day)",
      "create table if not exists rl2(k text,w int,n int,primary key(k,w))",
      "create table if not exists closures(branch_id int,date text,reason text,primary key(branch_id,date))",
      "alter table branches add column open_min int",
      "alter table branches add column close_min int",
      "alter table branches add column off_day int",
      "alter table branches add column map_url text",
      "alter table bookings add column note text",
      "alter table bookings add column station text",
      "alter table bookings add column start_min int",
      "alter table bookings add column end_min int",
      "alter table bookings add column ref text",
      "alter table bookings add column client_ref text",
      "alter table bookings add column svc_ar text",
      "alter table bookings add column svc_en text",
      "alter table bookings add column price real",
      "alter table bookings add column status_by int",
      "alter table bookings add column status_at int",
      "create unique index if not exists ux_bk_ref on bookings(ref)",
      "create unique index if not exists ux_bk_cref on bookings(client_ref)",
      "create index if not exists ix_bk_slot on bookings(branch_id,date,station,start_min)",
      "create table if not exists rl(k text primary key,n int,exp int)",
      "alter table users add column sv int default 0",
      "create index if not exists ix_bk_bs on bookings(branch_id,status)",
      "create index if not exists ix_bk_sc on bookings(status,created)",
      "create index if not exists ix_bk_ph on bookings(phone)",
      "create index if not exists ix_bk_day on bookings(date)",
      "create index if not exists ix_ord_c on orders(created)",
      "alter table branches add column phone text",
      "alter table branches add column address text",
      "create table if not exists cust(phone text primary key,note text,blocked int default 0,upd int)",
      "create unique index if not exists ux_ord_rcpt on orders(branch_id,receipt_no)",
      "create table if not exists staff(id integer primary key autoincrement,name text,comm real default 0,active int default 1)",
      "create table if not exists expenses(id integer primary key autoincrement,day text,branch_id int,amount real,note text,by int,created int)",
      "create index if not exists ix_exp_day on expenses(day)",
      "alter table orders add column discount real default 0",
      "alter table orders add column staff_id int",
      "alter table staff add column branch_id int",
      "alter table orders add column booking_id int",
      "create unique index if not exists ux_ord_bk on orders(booking_id) where booking_id is not null and status='paid'",
      "alter table services add column stock int",
      "alter table services add column t_from int",
      "alter table services add column t_to int",
      "alter table services add column staff_need int default 1",
      "alter table bookings add column staff_need int default 1",
      "alter table branches add column walkin_staff int default 0",
      "create table if not exists order_staff(order_id int not null,staff_id int not null,primary key(order_id,staff_id))",
      "create index if not exists ix_os_staff on order_staff(staff_id)",
      "insert or ignore into order_staff(order_id,staff_id) select id,staff_id from orders where staff_id is not null",
      "alter table staff add column skills text",
      "update staff set skills=(select group_concat(code) from(select distinct code from stations where code!='bath')) where skills is null",
      // v5.15: editable categories + services with stages (a stage = a child service row)
      "create table if not exists categories(key text primary key,name_ar text,name_en text,icon text,station text,sort int default 0,active int default 1)",
      "alter table services add column parent_id int",
      "alter table services add column disc_pct int",
      "alter table services add column disc_until int",
      "alter table services add column stage_ar text",
      "alter table services add column stage_en text",
      "create index if not exists ix_sv_parent on services(parent_id)",
      ...BUILTIN_CATS.map(
        ([k, a, e, i, st, so]) =>
          `insert or ignore into categories(key,name_ar,name_en,icon,station,sort) values('${k}','${a}','${e}','${i}',${st ? "'" + st + "'" : "null"},${so})`,
      ),
    ];
    // the migrations below are idempotent but cost ~100 sequential D1 round trips: run them only when the list changed
    let hh = 5381;
    for (const ch of MIG.join(";") + "|v2") hh = ((hh * 33) ^ ch.charCodeAt(0)) >>> 0;
    const SCH_H = String(hh),
      sv0 = await env.DB.prepare("select v from cfg where k='schema_v'").first().catch(() => null);
    if (!(sv0 && sv0.v == SCH_H)) {
    for (const s of MIG)
      try {
        await env.DB.prepare(s).run();
      } catch (e) {
        if (!/duplicate column|already exists/i.test(String(e && e.message)))
          console.error("migrate-fail", s.slice(0, 80), e && e.message);
      }
    await env.DB.prepare(
      "update bookings set start_min=cast(substr(time,1,2) as int)*60+cast(substr(time,4,2) as int),station=(select coalesce(station,cat) from services where id=bookings.service_id),svc_ar=(select name_ar from services where id=bookings.service_id),svc_en=(select name_en from services where id=bookings.service_id),price=(select price from services where id=bookings.service_id) where start_min is null",
    ).run();
    await env.DB.prepare(
      "update bookings set end_min=start_min+coalesce((select nullif(mins,0) from services where id=bookings.service_id),30) where end_min is null and start_min is not null",
    ).run();
    await env.DB.prepare("insert or replace into cfg(k,v) values('schema_v',?)").bind(SCH_H).run();
    }
    SK = env.SECRET;
    if (!SK && env.ALLOW_DEV_SECRET !== "1") throw new Error("SECRET not set");
    if (!SK) {
      let r = await env.DB.prepare("select v from cfg where k='secret'").first();
      if (!r) {
        await env.DB.prepare("insert or ignore into cfg values('secret',?)")
          .bind(crypto.randomUUID() + crypto.randomUUID())
          .run();
        r = await env.DB.prepare("select v from cfg where k='secret'").first();
      }
      SK = r.v;
    }
  })().catch((e) => {
    ready = null;
    throw e;
  }));
const TZ = "Africa/Cairo";
const cairo = (d = new Date()) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, min: (+p.hour % 24) * 60 + +p.minute };
};
// pending-booking expiry: a pending booking is cancelled once the appointment is closer than `hrs` hours
// (0 = never), but never sooner than PEND_GRACE after it was made, so the cashier always gets time to confirm it.
const PEND_GRACE = 36e5;
const pendExpire = (db, hrs, now = Date.now()) => {
  if (!(hrs > 0)) return null;
  const lim = cairo(new Date(now + hrs * 36e5));
  return db
    .prepare(
      "update bookings set status='cancelled',status_by=null,status_at=? where status='pending' and created<=? and (date<? or (date=? and start_min<=?))",
    )
    .bind(now, now - PEND_GRACE, lim.date, lim.date, lim.min)
    .run();
};
const isDate = (s) =>
  typeof s == "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  !Number.isNaN(Date.parse(s + "T00:00:00Z")) &&
  new Date(s + "T00:00:00Z").toISOString().slice(0, 10) == s;
const AR = "٠١٢٣٤٥٦٧٨٩",
  FA = "۰۱۲۳۴۵۶۷۸۹";
const digits = (s) =>
  String(s ?? "").replace(/[٠-٩۰-۹]/g, (c) => {
    const i = AR.indexOf(c);
    return i >= 0 ? i : FA.indexOf(c);
  });
const normPhone = (s) => {
  let d = digits(s)
    .replace(/[^\d+]/g, "")
    .replace(/^\+/, "")
    .replace(/^00/, "");
  if (/^0?1[0125]\d{8}$/.test(d)) d = "20" + d.replace(/^0/, "");
  return /^201[0125]\d{8}$/.test(d) || (/^\d{8,15}$/.test(d) && !/^0/.test(d)) ? d : null;
};
const cleanName = (s) =>
  String(s ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
// v5.35: percentage discount with an end time. The price is always computed on the server, at the moment of the request.
const discOn = (x, now = Date.now()) => +x.disc_pct > 0 && +x.disc_pct <= 90 && (!x.disc_until || +x.disc_until > now);
const effP = (x, now = Date.now()) => (discOn(x, now) ? Math.round(+x.price * (100 - +x.disc_pct)) / 100 : +x.price);
const withDisc = (x, now = Date.now()) =>
  discOn(x, now) ? { ...x, was: x.price, price: effP(x, now) } : { ...x, disc_pct: null, disc_until: null };
const MAXDAYS = 60,
  LEAD = 60,
  B32 = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
const mkref = () =>
  [...crypto.getRandomValues(new Uint8Array(7))].map((b) => B32[b % B32.length]).join("");
const addDays = (d, n) =>
  new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const hhmm = (m) => String((m / 60) | 0).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
// max-concurrency check mirrors the atomic INSERT in POST /api/book (INSERT stays authoritative)
const rushList = (pl) => {
  try {
    const a = JSON.parse((pl && pl.rush) || "[]");
    return Array.isArray(a) ? a : [];
  } catch (e) {
    return [];
  }
};
const effCap = (cap, rush, s, e) => {
  let c = cap;
  for (const r of rush) if (s < r.t && r.f < e) c = Math.min(c, r.cap);
  return c;
};
const leftAt = (bs, s, e, cap) => {
  if (cap <= 0) return 0;
  const pts = [s, ...bs.filter((b) => b.start_min > s && b.start_min < e).map((b) => b.start_min)];
  return Math.max(0, cap - Math.max(...pts.map((p) => bs.filter((b) => b.start_min <= p && p < b.end_min).length)));
};
const fits = (bs, s, e, cap) => {
  if (cap <= 0) return false;
  const pts = [s, ...bs.filter((b) => b.start_min > s && b.start_min < e).map((b) => b.start_min)];
  return pts.every((p) => bs.filter((b) => b.start_min <= p && p < b.end_min).length < cap);
};
// staff load: every booking needs `need` staff at once (a big hair session may need 2-3 people)
const peakLoad = (bs, s, e) => {
  const pts = [s, ...bs.filter((b) => b.start_min > s && b.start_min < e).map((b) => b.start_min)];
  return Math.max(...pts.map((p) => bs.filter((b) => b.start_min <= p && p < b.end_min).reduce((a, b) => a + (+b.need || 1), 0)));
};
const staffLeft = (bs, s, e, nst, need) =>
  nst <= 0 || need > nst ? 0 : Math.max(0, Math.floor((nst - peakLoad(bs, s, e)) / need));
// what a staff member can do = a comma list of station codes in staff.skills ("bath" = Moroccan bath, kept apart from the general ones)
const skl = (v) => String(v || "").split(",").filter(Boolean);
const staffEff = (br, n) => Math.max(0, n - (+br.walkin_staff || 0));
const dayOK = (br, date, min, today, closed, pl) => {
  if (date < today || date > addDays(today, (pl || { maxdays: MAXDAYS }).maxdays)) return false;
  if (closed) return false;
  if (br.off_day != null && new Date(date + "T00:00:00Z").getUTCDay() == br.off_day) return false;
  return true;
};
const slotOK = (br, mins, date, sm, today, nowMin, pl, sv) => {
  const LEAD = (pl || { lead: 60 }).lead;
  const o = br.open_min ?? 600,
    c = br.close_min ?? 1320;
  if (sm % 30 || sm < o || sm + mins > c) return false;
  if (sv && sv.t_from != null && sv.t_to != null && (sm < sv.t_from || sm + mins > sv.t_to)) return false;
  if (date == today && sm < nowMin + LEAD) return false;
  return true;
};
const dg0 = (v) =>
  String(v ?? "")
    .replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c))
    .replace(/[۰-۹]/g, (c) => "۰۱۲۳۴۵۶۷۸۹".indexOf(c))
    .replace(/\D/g, "");
const mm = (t) => {
  const [h, m] = t.split(":");
  return +h * 60 + +m;
};
export default {
  async scheduled(ev, env, ctx) {
    const n = Date.now();
    ctx.waitUntil(
      (async () => {
        await env.DB.prepare(
          "update shifts set out_at=coalesce(last_seen,in_at) where out_at is null and coalesce(last_seen,in_at)<?",
        )
          .bind(n - 14 * 36e5)
          .run();
        await env.DB.prepare("delete from rl where exp<?").bind(n).run();
        await env.DB.prepare(
          "delete from rl2 where (k like 'book:ip:%' and w<?) or (k like 'book:ph:%' and w<?)",
        )
          .bind(Math.floor(n / 6e5) - 200, Math.floor(n / 864e5) - 3)
          .run();
        const pb = await env.DB.prepare("select v from cfg where k='s.pend_b'").first();
        await pendExpire(env.DB, pb ? +pb.v : 3, n);
        const rt = await env.DB.prepare("select v from cfg where k='s.retain'").first(),
          rm = rt ? +rt.v : 0;
        if (rm > 0) {
          await env.DB.prepare(
            "update bookings set name='—',phone='',note=null where phone!='' and date<? and status in('done','cancelled','no_show')",
          )
            .bind(addDays(cairo().date, -30 * rm))
            .run();
          await env.DB.prepare(
            "delete from cust where phone not in(select phone from bookings)",
          ).run();
        }
      })(),
    );
  },
  async fetch(r, env) {
    const u = new URL(r.url),
      p = u.pathname;
    if (p == "/robots.txt")
      return new Response(
        "User-agent: *\nDisallow: /admin\nDisallow: /cashier\nDisallow: /api/\nDisallow: /b\nSitemap: " +
          u.origin +
          "/sitemap.xml\n",
        {
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        },
      );
    if (p == "/sitemap.xml")
      return new Response(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          ["/", "/privacy", "/terms"]
            .map((x) => "<url><loc>" + u.origin + x + "</loc></url>")
            .join("") +
          "</urlset>",
        {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        },
      );
    if (p == "/" && (r.method == "GET" || r.method == "HEAD")) {
      // Home page: make og:url / og:image / twitter:image absolute (crawlers need full URLs and
      // do not run JavaScript). The source HTML keeps relative paths, so it still works without this.
      if (HOME && HOME.o == u.origin && HOME.a === env.ASSETS && Date.now() - HOME.t < 3e4 && r.method == "GET")
        return new Response(HOME.html, { status: 200, headers: HOME.h });
      const rh = new Headers(r.headers);
      rh.delete("if-none-match");
      rh.delete("if-modified-since");
      const a = await env.ASSETS.fetch(new Request(r, { headers: rh }));
      if (!a.ok || !(a.headers.get("content-type") || "").includes("text/html")) return a;
      // the menu data rides inside the page itself, so it shows at once with no extra request
      let pd = "";
      try {
        await boot(env);
        const pu = new URL(u.origin + "/api/public"),
          pr = await api(new Request(pu), env, pu, "/api/public");
        if (pr.ok) pd = (await pr.text()).replace(/</g, "\\u003c");
      } catch (e) {}
      const html = (await a.text()).replace(
        /(<meta (?:property=og:(?:image|url)|name=twitter:image) content=)(\/[^\s>]*)/g,
        (_, k, v) => k + u.origin + v,
      );
      const h = new Headers(a.headers);
      h.delete("content-length");
      h.delete("content-encoding");
      if (pd) {
        h.delete("etag");
        h.set("cache-control", "no-cache");
      }
      const html2 = pd ? html.replace(/(<body[^>]*>)/, (m0) => m0 + '<script type="application/json" id="pd">' + pd + "</script>") : html;
      if (pd && a.status == 200 && r.method == "GET") HOME = { o: u.origin, a: env.ASSETS, t: Date.now(), html: html2, h: [...h] };
      return new Response(r.method == "HEAD" ? null : html2, { status: a.status, headers: h });
    }
    if (!p.startsWith("/api/")) return env.ASSETS.fetch(r);
    try {
      await boot(env);
      if (r.method != "GET") HOME = null;
      return await api(r, env, u, p);
    } catch (e) {
      const c = +e.message;
      if (CODES[c]) return J({ error: CODES[c] }, c);
      const id = crypto.randomUUID().slice(0, 8);
      console.error(id, e);
      return J({ error: "server", id }, 500);
    }
  },
};
async function api(r, env, u, p) {
  const m = r.method,
    k = m + " " + p,
    q = (s, ...a) => env.DB.prepare(s).bind(...a);
  const all = async (s, ...a) => (await q(s, ...a).all()).results,
    one = (s, ...a) => q(s, ...a).first();
  const B = m == "GET" ? {} : (await r.json().catch(() => null)) || {};
  let me = null;
  const ck = Object.fromEntries(
    (r.headers.get("cookie") || "").split(/;\s*/).map((x) => {
      const i = x.indexOf("=");
      return [x.slice(0, i), x.slice(i + 1)];
    }),
  );
  if (
    m != "GET" &&
    (r.headers.get("sec-fetch-site") || "same-origin") != "same-origin" &&
    !(r.headers.get("sec-fetch-site") == "none")
  )
    throw new Error("403");
  if (m != "GET" && !(r.headers.get("content-type") || "").includes("application/json"))
    throw new Error("400");
  if (ck["__Host-s"]) {
    try {
      const [a, s] = ck["__Host-s"].split(".");
      if (s && eq(s, await sig(SK, a))) {
        const x = JSON.parse(atob(a.replace(/-/g, "+").replace(/_/g, "/")));
        if (x.exp > Date.now()) {
          const d = await one("select id,role,branch_id,active,sv from users where id=?", x.id);
          if (d && d.active == 1 && (d.sv || 0) == (x.sv || 0))
            me = { ...x, role: d.role, branch: d.branch_id };
        }
      }
    } catch (e) {}
  }
  const need = (...ro) => {
    if (!me || (ro.length && !ro.includes(me.role))) throw new Error(me ? "403" : "401");
  };
  const rlw = async (key, ms, lim) => {
    const w = Math.floor(Date.now() / ms),
      x = await one(
        "insert into rl2(k,w,n) values(?,?,1) on conflict(k,w) do update set n=n+1 returning n",
        key,
        w,
      );
    if (x.n > lim) throw new Error("429");
  };
  const aud = (a, e, id, d) =>
    q(
      "insert into audit(at,user_id,action,entity,entity_id,detail) values(?,?,?,?,?,?)",
      Date.now(),
      me ? me.id : null,
      a,
      e,
      String(id ?? ""),
      JSON.stringify(d || {}).slice(0, 500),
    )
      .run()
      .catch(() => {});
  const RSEL =
    "select o.*,b.name_ar bn_a,b.name_en bn_e,u.name cashier,coalesce((select group_concat(s2.name,' + ') from order_staff os join staff s2 on s2.id=os.staff_id where os.order_id=o.id),sf.name) staff from orders o left join branches b on b.id=o.branch_id left join users u on u.id=o.user_id left join staff sf on sf.id=o.staff_id";
  const rfmt = (o) => ({
    id: o.id,
    receipt_no: o.receipt_no,
    items: JSON.parse(o.items),
    total: o.total,
    discount: o.discount || 0,
    staff: o.staff || null,
    method: o.method,
    created: o.created,
    status: o.status || "paid",
    branch_ar: o.bn_a,
    branch_en: o.bn_e,
    cashier: o.cashier,
  });
  const rcp = async (id) => rfmt(await one(RSEL + " where o.id=?", id));
  const CAP_ST = `NOT EXISTS(WITH cur AS(SELECT branch_id bi,date dt,station st,start_min s,end_min e FROM bookings WHERE id=?4),pts(p) AS(SELECT s FROM cur UNION SELECT x.start_min FROM bookings x,cur WHERE x.branch_id=cur.bi AND x.date=cur.dt AND x.station=cur.st AND x.id!=?4 AND x.status NOT IN('cancelled','no_show') AND x.start_min>cur.s AND x.start_min<cur.e)
SELECT 1 FROM pts,cur WHERE(SELECT COUNT(*) FROM bookings b WHERE b.branch_id=cur.bi AND b.date=cur.dt AND b.station=cur.st AND b.id!=?4 AND b.status NOT IN('cancelled','no_show') AND b.start_min<=pts.p AND pts.p<b.end_min)>=COALESCE((SELECT seats FROM stations WHERE branch_id=cur.bi AND code=cur.st),0))`;
  const CAP_STAFF = `NOT EXISTS(WITH cur AS(SELECT branch_id bi,date dt,start_min s,end_min e,COALESCE(staff_need,1) n FROM bookings WHERE id=?4),pts(p) AS(SELECT s FROM cur UNION SELECT x.start_min FROM bookings x,cur WHERE x.branch_id=cur.bi AND x.date=cur.dt AND x.id!=?4 AND x.status NOT IN('cancelled','no_show') AND x.start_min>cur.s AND x.start_min<cur.e)
SELECT 1 FROM pts,cur WHERE(SELECT COALESCE(SUM(COALESCE(b.staff_need,1)),0) FROM bookings b WHERE b.branch_id=cur.bi AND b.date=cur.dt AND b.id!=?4 AND b.status NOT IN('cancelled','no_show') AND b.start_min<=pts.p AND pts.p<b.end_min)+cur.n>(SELECT COUNT(*) FROM staff WHERE branch_id=cur.bi AND active=1))`;
  const CAP_SK = `NOT EXISTS(WITH cur AS(SELECT branch_id bi,date dt,station st,start_min s,end_min e,COALESCE(staff_need,1) n FROM bookings WHERE id=?4),pts(p) AS(SELECT s FROM cur UNION SELECT x.start_min FROM bookings x,cur WHERE x.branch_id=cur.bi AND x.date=cur.dt AND x.station=cur.st AND x.id!=?4 AND x.status NOT IN('cancelled','no_show') AND x.start_min>cur.s AND x.start_min<cur.e)
SELECT 1 FROM pts,cur WHERE(SELECT COALESCE(SUM(COALESCE(b.staff_need,1)),0) FROM bookings b WHERE b.branch_id=cur.bi AND b.date=cur.dt AND b.station=cur.st AND b.id!=?4 AND b.status NOT IN('cancelled','no_show') AND b.start_min<=pts.p AND pts.p<b.end_min)+cur.n>(SELECT COUNT(*) FROM staff WHERE branch_id=cur.bi AND active=1 AND instr(','||COALESCE(skills,'')||',',','||cur.st||',')>0))`;
  const CAP = `(${CAP_ST} AND ${CAP_STAFF} AND ${CAP_SK})`;
  const POLD = { lead: 60, maxdays: 60, cancel_h: 4, auto: 0, retain: 0, pend_b: 3, ph_max: 6, rush: "[]" },
    NUMK = ["lead", "maxdays", "cancel_h", "auto", "retain", "pend_b", "ph_max"];
  const gp = async () => {
    const o = { ...POLD, wa: "", insta: "", fb: "", terms_ar: "", terms_en: "" };
    for (const x of await all("select k,v from cfg where k like 's.%'")) {
      const k = x.k.slice(2);
      o[k] = NUMK.includes(k) ? +x.v : x.v;
    }
    return o;
  };
  // a pending booking is cancelled by the system when its appointment is within `pend_b` hours (0 = never)
  const expirePending = (pl) => Promise.resolve(pendExpire(env.DB, pl.pend_b)).catch(() => {});
  // future days where bookings would need more staff than the given active staff can cover.
  // `stf` = the staff list that WOULD remain ([{skills}]): checks the total and every station separately.
  const overload = async (branch, stf) => {
    const bs = await all(
      "select date,start_min,end_min,station,coalesce(staff_need,1) need from bookings where branch_id=? and date>=? and status in('pending','confirmed')",
      branch,
      cairo().date,
    );
    const by = {};
    for (const b of bs) (by[b.date] = by[b.date] || []).push(b);
    const qn = (c) => stf.filter((x) => skl(x.skills).includes(c)).length,
      sum = (a) => a.reduce((n, b) => n + (+b.need || 1), 0);
    return Object.keys(by)
      .filter((d) =>
        by[d].some((b) => {
          const at = by[d].filter((x) => x.start_min <= b.start_min && b.start_min < x.end_min);
          return sum(at) > stf.length || sum(at.filter((x) => x.station == b.station)) > qn(b.station);
        }),
      )
      .sort();
  };
  const insBook = (bid, sid, code, date, time, sm, em, name, ph, ref, sv, cr, st, note, need = 1, rsv = 0, dup = null) =>
    q(
      `INSERT INTO bookings(branch_id,service_id,station,date,time,start_min,end_min,name,phone,status,ref,created,svc_ar,svc_en,price,client_ref,note,staff_need)
SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?16,?10,?11,?12,?13,?14,?15,?17,?18
WHERE COALESCE((SELECT seats FROM stations WHERE branch_id=?1 AND code=?3),0)>0
AND(?20 IS NULL OR NOT EXISTS(SELECT 1 FROM bookings d WHERE d.phone=?20 AND d.date=?4 AND d.status IN('pending','confirmed') AND d.start_min<?7 AND d.end_min>?6))
AND NOT EXISTS(WITH pts(p) AS(SELECT ?6 UNION SELECT start_min FROM bookings WHERE branch_id=?1 AND date=?4 AND station=?3 AND status NOT IN('cancelled','no_show') AND start_min>?6 AND start_min<?7)
SELECT 1 FROM pts WHERE(SELECT COUNT(*) FROM bookings b WHERE b.branch_id=?1 AND b.date=?4 AND b.station=?3 AND b.status NOT IN('cancelled','no_show') AND b.start_min<=pts.p AND pts.p<b.end_min)>=(SELECT seats FROM stations WHERE branch_id=?1 AND code=?3))
AND NOT EXISTS(WITH pts(p) AS(SELECT ?6 UNION SELECT start_min FROM bookings WHERE branch_id=?1 AND date=?4 AND status NOT IN('cancelled','no_show') AND start_min>?6 AND start_min<?7)
SELECT 1 FROM pts WHERE(SELECT COALESCE(SUM(COALESCE(b.staff_need,1)),0) FROM bookings b WHERE b.branch_id=?1 AND b.date=?4 AND b.status NOT IN('cancelled','no_show') AND b.start_min<=pts.p AND pts.p<b.end_min)+?18>MAX(0,(SELECT COUNT(*) FROM staff WHERE branch_id=?1 AND active=1)-?19))
AND NOT EXISTS(WITH pts(p) AS(SELECT ?6 UNION SELECT start_min FROM bookings WHERE branch_id=?1 AND date=?4 AND station=?3 AND status NOT IN('cancelled','no_show') AND start_min>?6 AND start_min<?7)
SELECT 1 FROM pts WHERE(SELECT COALESCE(SUM(COALESCE(b.staff_need,1)),0) FROM bookings b WHERE b.branch_id=?1 AND b.date=?4 AND b.station=?3 AND b.status NOT IN('cancelled','no_show') AND b.start_min<=pts.p AND pts.p<b.end_min)+?18>MAX(0,MIN((SELECT COUNT(*) FROM staff WHERE branch_id=?1 AND active=1 AND instr(','||COALESCE(skills,'')||',',','||?3||',')>0),(SELECT COUNT(*) FROM staff WHERE branch_id=?1 AND active=1)-?19)))`,
      bid,
      sid,
      code,
      date,
      time,
      sm,
      em,
      name,
      ph,
      ref,
      Date.now(),
      sv.name_ar,
      sv.name_en,
      effP(sv),
      cr,
      st,
      note,
      need,
      rsv,
      dup,
    ).run();
  const nU = async () => (await one("select count(*) n from users")).n;
  const sc = me && me.role == "admin" ? 0 : (me && me.branch) || -1;
  const cbr = async () => {
    if (me.role != "admin") {
      if (!me.branch) throw new Error("400");
      return +me.branch;
    }
    const b = +(B.branch_id || u.searchParams.get("branch"));
    if (!Number.isInteger(b) || b < 1 || !(await one("select id from branches where id=?", b)))
      throw new Error("400");
    return b;
  };
  // A stage is a child service row (parent_id). A service with active stages is a "group": it is only a menu header and cannot be booked or sold itself.
  const SV_OK = "active=1 and cat!='product' and (parent_id is null or parent_id in (select id from services where active=1))";
  const decSv = (rows, admin) => {
    if (!admin) rows = rows.map((x) => withDisc(x));
    const live = new Set(rows.filter((x) => !x.parent_id && x.active == 1).map((x) => x.id)),
      kids = new Map();
    for (const x of rows)
      if (x.parent_id && (admin || (live.has(x.parent_id) && x.active == 1))) {
        if (!kids.has(x.parent_id)) kids.set(x.parent_id, []);
        kids.get(x.parent_id).push(x);
      }
    return rows
      .filter((x) => admin || !x.parent_id || live.has(x.parent_id))
      .map((x) => {
        if (x.parent_id) return x;
        const ks = (kids.get(x.id) || []).filter((c) => c.active == 1);
        if (!ks.length) return x;
        return {
          ...x,
          group: 1,
          stages: ks.map((c) => ({
            id: c.id,
            name_ar: c.stage_ar || c.name_ar,
            name_en: c.stage_en || c.stage_ar || c.name_en || c.name_ar,
            price: c.price,
            mins: c.mins,
            img: c.img,
            was: c.was,
            disc_pct: c.disc_pct,
            disc_until: c.disc_until,
          })),
        };
      });
  };
  if (k == "GET /api/terms") {
    const pl = await gp();
    return J({ ar: pl.terms_ar || "", en: pl.terms_en || "" }, 200, { "cache-control": "public, max-age=60" });
  }
  if (k == "GET /api/public") {
    const [pls, brs, svr, cts] = await Promise.all([
      gp(),
      all("select * from branches"),
      all("select * from services where active=1"),
      all("select key,name_ar,name_en,icon,sort from categories where active=1 order by sort,key"),
    ]);
    return J(
      {
        branches: brs.map(({ walkin_staff, ...b }) => b),
        services: decSv(svr),
        now: Date.now(),
        categories: cts,
        settings: {
          wa: pls.wa,
          insta: pls.insta,
          fb: pls.fb,
          lead: pls.lead,
          maxdays: pls.maxdays,
          cancel_h: pls.cancel_h,
          ts: env.TURNSTILE_SITEKEY || "",
        },
      },
      200,
      { "cache-control": "public, max-age=60" },
    );
  }
  if (k == "GET /api/pending") {
    need();
    if (me.sid)
      await q(
        "update shifts set last_seen=? where id=? and coalesce(last_seen,0)<?",
        Date.now(),
        me.sid,
        Date.now() - 3e5,
      ).run();
    const f = sc ? " and branch_id=" + +sc : "";
    return J({
      pending: (await one("select count(*) n from bookings where status='pending'" + f)).n,
      last: (await one("select coalesce(max(id),0) n from bookings where 1=1" + f)).n,
    });
  }
  if (k == "GET /api/me") {
    if (!me) return J({ me: null });
    return J({ me: await one("select id,name,role,branch_id from users where id=?", me.id) });
  }
  if (k == "POST /api/setup") {
    if (!env.SETUP_TOKEN) throw new Error("404");
    if (!eq(B.token || "", env.SETUP_TOKEN)) throw new Error("403");
    const un = String(B.username || "")
        .trim()
        .toLowerCase(),
      pw = String(B.password || "");
    if (!/^[\w.-]{3,40}$/.test(un) || pw.length < 10 || pw.toLowerCase() == un)
      throw new Error("400");
    const s = crypto.randomUUID();
    const x = await q(
      "insert into users(username,hash,salt,name,role) select ?,?,?,?,'admin' where not exists(select 1 from users)",
      un,
      await pbk(pw, s),
      s,
      String(B.name || un).slice(0, 80),
    ).run();
    if (x.meta.changes != 1) throw new Error("403");
    return J({ ok: 1 });
  }
  if (k == "POST /api/login") {
    const un = String(B.username || "")
        .trim()
        .toLowerCase(),
      x = await one("select * from users where username=? and active=1", un);
    const ip = r.headers.get("cf-connecting-ip") || "x",
      lk = "l:" + un.slice(0, 40) + ":" + ip,
      ik = "li:" + ip,
      rl = await one("select n,exp from rl where k=?", lk),
      ri = await one("select n,exp from rl where k=?", ik);
    if (rl && rl.exp > Date.now() && rl.n >= 5) throw new Error("429");
    if (ri && ri.exp > Date.now() && ri.n >= 20) throw new Error("429");
    const hh = await pbk(String(B.password || "").slice(0, 200), x ? x.salt : "0000-dummy-salt");
    if (!x || !eq(hh, x.hash)) {
      await aud("login.fail", "user", un, { ip });
      for (const key of [lk, ik])
        await q(
          "insert into rl(k,n,exp) values(?,1,?) on conflict(k) do update set n=case when exp<? then 1 else n+1 end,exp=?",
          key,
          Date.now() + 9e5,
          Date.now(),
          Date.now() + 9e5,
        ).run();
      return J({ error: "bad" }, 401);
    }
    await q("delete from rl where k=?", lk).run();
    await q(
      "update shifts set out_at=coalesce(last_seen,in_at) where user_id=? and out_at is null",
      x.id,
    ).run();
    let sid = 0;
    if (x.role != "admin")
      sid = (
        await q(
          "insert into shifts(user_id,branch_id,in_at) values(?,?,?)",
          x.id,
          x.branch_id,
          Date.now(),
        ).run()
      ).meta.last_row_id;
    const a = u64(
      JSON.stringify({
        id: x.id,
        role: x.role,
        branch: x.branch_id,
        sid,
        sv: x.sv || 0,
        exp: Date.now() + 432e5,
      }),
    );
    return J({ ok: 1 }, 200, {
      "set-cookie": `__Host-s=${a}.${await sig(SK, a)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`,
    });
  }
  if (k == "POST /api/me/password") {
    need();
    const x = await one("select * from users where id=?", me.id),
      np = String(B.new || "");
    if (
      np.length < 10 ||
      np.toLowerCase() == x.username ||
      !eq(await pbk(String(B.old || ""), x.salt), x.hash)
    )
      throw new Error("400");
    const s = crypto.randomUUID();
    await q(
      "update users set hash=?,salt=?,sv=coalesce(sv,0)+1 where id=?",
      await pbk(np, s),
      s,
      me.id,
    ).run();
    return J({ ok: 1 }, 200, {
      "set-cookie": "__Host-s=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0",
    });
  }
  if (k == "POST /api/logout") {
    if (me) await q("update users set sv=coalesce(sv,0)+1 where id=?", me.id).run();
    if (me && me.sid) await q("update shifts set out_at=? where id=?", Date.now(), me.sid).run();
    return J({ ok: 1 }, 200, {
      "set-cookie": "__Host-s=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0",
    });
  }
  if (k == "POST /api/book") {
    if (B.hp) throw new Error("400");
    // field-specific 400s: same {error:"bad"} body plus `field`, so the booking form can say WHAT to fix instead of a generic message
    if (B.consent !== true) return J({ error: "bad", field: "consent" }, 400);
    if (!normPhone(B.phone)) return J({ error: "bad", field: "phone" }, 400);
    {
      const n0 = cleanName(B.name);
      if (n0.length < 2 || n0.length > 60) return J({ error: "bad", field: "name" }, 400);
    }
    if (env.TURNSTILE_SECRET) {
      const tk = String(B.ts || "");
      if (!tk || tk.length > 2048) throw new Error("400");
      const tv = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET,
          response: tk,
          remoteip: r.headers.get("cf-connecting-ip") || "",
        }),
      })
        .then((x) => x.json())
        .catch(() => null);
      if (!tv || !tv.success) throw new Error("403");
    }
    const ph = normPhone(B.phone),
      name = cleanName(B.name),
      bid = +B.branch_id,
      // one booking request can hold several services (max 4): they run one after another, each is its own booking row
      ids = (Array.isArray(B.service_ids) && B.service_ids.length ? B.service_ids : [B.service_id]).map(Number),
      sid = ids[0],
      date = B.date,
      time = B.time,
      cr =
        typeof B.client_ref == "string" && /^[\w-]{8,64}$/.test(B.client_ref) ? B.client_ref : null;
    if (!(
      Number.isInteger(bid) &&
      bid > 0 &&
      ids.length <= 4 &&
      new Set(ids).size == ids.length &&
      ids.every((n) => Number.isInteger(n) && n > 0) &&
      isDate(date) &&
      typeof time == "string" &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
      ph &&
      name.length >= 2 &&
      name.length <= 60
    ))
      throw new Error("400");
    if (cr) {
      const d = await all("select ref from bookings where client_ref=? or client_ref like ? order by id", cr, cr + "-%");
      if (d.length) return J({ ok: 1, ref: d[0].ref, refs: d.map((x) => x.ref) });
    }
    const bl = await one("select blocked from cust where phone=?", ph);
    if (bl && bl.blocked) return J({ error: "full" }, 409);
    const ip = r.headers.get("cf-connecting-ip") || "x";
    await rlw("book:ip:" + ip, 6e5, 20);
    const pl = await gp();
    await expirePending(pl);
    const pw = Math.floor(Date.now() / 864e5),
      pk = await one("select n from rl2 where k=? and w=?", "book:ph:" + ph, pw);
    if (pk && pk.n + ids.length > pl.ph_max) throw new Error("429");
    const svs = [];
    for (const id of ids) {
      const s1 = await one(`select * from services where id=? and ${SV_OK}`, id);
      if (!s1 || (await one("select 1 x from services where parent_id=? and active=1", s1.id)))
        return J({ error: "bad", field: "service" }, 400);
      svs.push(s1);
    }
    const br = await one("select * from branches where id=?", bid),
      cz = cairo(),
      cl = await one("select 1 x from closures where branch_id=? and date=?", bid, date);
    if (!br) throw new Error("400");
    if (!dayOK(br, date, mm(time), cz.date, cl, pl)) return J({ error: "bad", field: "slot" }, 400);
    const rs = rushList(pl),
      plan = [];
    let t0 = mm(time);
    for (const sv of svs) {
      const mins = sv.mins || 30,
        sm = Math.ceil(t0 / 30) * 30,
        em = sm + mins,
        code = sv.station || sv.cat;
      if (!slotOK(br, mins, date, sm, cz.date, cz.min, pl, sv)) return J({ error: "bad", field: "slot" }, 400);
      if (rs.length) {
        const st0 = await one("select seats from stations where branch_id=? and code=?", bid, code),
          bs0 = await all(
            "select start_min,end_min from bookings where branch_id=? and date=? and station=? and status not in('cancelled','no_show')",
            bid,
            date,
            code,
          );
        if (!fits(bs0, sm, em, effCap(st0 ? st0.seats : 0, rs, sm, em))) return J({ error: "full" }, 409);
      }
      plan.push({ sv, code, sm, em });
      t0 = em;
    }
    const refs = [],
      undo = async () => {
        for (const x of refs) await q("delete from bookings where ref=?", x).run();
      };
    for (const [i, p] of plan.entries()) {
      const ref = mkref();
      let x;
      try {
        x = await insBook(
          bid,
          p.sv.id,
          p.code,
          date,
          hhmm(p.sm),
          p.sm,
          p.em,
          name,
          ph,
          ref,
          p.sv,
          cr ? (i ? (cr.length <= 60 ? cr + "-" + (i + 1) : null) : cr) : null,
          pl.auto ? "confirmed" : "pending",
          null,
          p.sv.staff_need || 1,
          +br.walkin_staff || 0,
          ph,
        );
      } catch (e) {
        await undo();
        const d = cr && (await all("select ref from bookings where client_ref=? or client_ref like ? order by id", cr, cr + "-%"));
        if (d && d.length) return J({ ok: 1, ref: d[0].ref, refs: d.map((y) => y.ref) });
        throw e;
      }
      if (x.meta.changes != 1) {
        await undo();
        // refused: was it because this same phone already holds a pending/confirmed booking that overlaps this time?
        const dp = await one(
          "select ref from bookings where phone=? and date=? and status in('pending','confirmed') and start_min<? and end_min>? limit 1",
          ph,
          date,
          p.em,
          p.sm,
        );
        return J(dp ? { error: "dup", ref: dp.ref } : { error: "full" }, 409);
      }
      refs.push(ref);
    }
    for (let i = 0; i < refs.length; i++) await rlw("book:ph:" + ph, 864e5, pl.ph_max).catch(() => {});
    return J({ ok: 1, ref: refs[0], refs });
  }
  if (k == "GET /api/slots") {
    const g = u.searchParams,
      bid = +g.get("branch"),
      sid = +g.get("service"),
      date = g.get("date");
    const sidl = String(g.get("service") || "").split(",");
    if (sidl.length > 1) {
      // several services in a row: a start time is free only if EVERY service is free at its own turn (each starts on the next 30-min mark after the previous one ends)
      const ids = sidl.map(Number);
      if (ids.length > 4 || new Set(ids).size != ids.length || !(bid > 0 && isDate(date)) || !ids.every((n) => Number.isInteger(n) && n > 0)) throw new Error("400");
      const br = await one("select * from branches where id=?", bid),
        svs = [];
      if (!br) throw new Error("400");
      for (const id of ids) {
        const s1 = await one(`select * from services where id=? and ${SV_OK}`, id);
        if (!s1 || (await one("select 1 x from services where parent_id=? and active=1", s1.id))) throw new Error("400");
        svs.push(s1);
      }
      const pl = await gp();
      await expirePending(pl);
      const cz = cairo(),
        cl = await one("select 1 x from closures where branch_id=? and date=?", bid, date),
        rs = rushList(pl),
        all0 = await all(
          "select station,start_min,end_min,coalesce(staff_need,1) need from bookings where branch_id=? and date=? and status not in('cancelled','no_show')",
          bid,
          date,
        ),
        stfAll = await all("select skills from staff where branch_id=? and active=1", bid),
        nst = staffEff(br, stfAll.length),
        cx = [];
      for (const s1 of svs) {
        const code = s1.station || s1.cat,
          st = await one("select seats from stations where branch_id=? and code=?", bid, code),
          nq = Math.min(nst, stfAll.filter((x) => skl(x.skills).includes(code)).length);
        cx.push({ sv: s1, mins: s1.mins || 30, cap: st ? st.seats : 0, bs: all0.filter((b) => b.station == code), nq, need: s1.staff_need || 1 });
      }
      const o = [];
      if (dayOK(br, date, 0, cz.date, cl, pl))
        for (let m = br.open_min ?? 600; m < (br.close_min ?? 1320); m += 30) {
          let t = m,
            ok = true,
            left = Infinity,
            capm = Infinity;
          for (const c of cx) {
            const s0 = Math.ceil(t / 30) * 30,
              e0 = s0 + c.mins;
            if (!slotOK(br, c.mins, date, s0, cz.date, cz.min, pl, c.sv)) {
              ok = false;
              break;
            }
            const ec = effCap(c.cap, rs, s0, e0);
            capm = Math.min(capm, ec, Math.floor(nst / c.need), Math.floor(c.nq / c.need));
            left = Math.min(left, leftAt(c.bs, s0, e0, ec), staffLeft(all0, s0, e0, nst, c.need), staffLeft(c.bs, s0, e0, c.nq, c.need));
            t = e0;
          }
          if (ok) o.push({ t: hhmm(m), free: left > 0 ? 1 : 0, left, cap: capm });
        }
      if (g.get("why") != "1") return J(o, 200, { "cache-control": "no-store" });
      let why = null;
      if (!o.length || o.every((x) => !x.free)) {
        if (date < cz.date) why = "past";
        else if (date > addDays(cz.date, pl.maxdays)) why = "far";
        else if (cl) why = "closed";
        else if (br.off_day != null && new Date(date + "T00:00:00Z").getUTCDay() == br.off_day) why = "off";
        else if (o.length) why = "full";
        else why = date == cz.date ? "late" : "none";
      }
      // "full" is wrong when nobody/no seat in this branch can ever do the service: say so and name it
    const miss = cx.filter((c) => c.cap < 1 || c.nq < c.need).map((c) => c.sv);
      if (why == "full" && miss.length) why = "nostaff";
      return J({ slots: o, why, svc: why == "nostaff" ? miss.map((v) => ({ name_ar: v.name_ar, name_en: v.name_en })) : undefined }, 200, { "cache-control": "no-store" });
    }
    if (!(bid > 0 && sid > 0 && isDate(date))) throw new Error("400");
    const sv = await one(`select * from services where id=? and ${SV_OK}`, sid),
      br = await one("select * from branches where id=?", bid);
    if (!sv || !br || (await one("select 1 x from services where parent_id=? and active=1", sv.id))) throw new Error("400");
    await expirePending(await gp());
    const code = sv.station || sv.cat,
      mins = sv.mins || 30,
      cz = cairo(),
      cl = await one("select 1 x from closures where branch_id=? and date=?", bid, date);
    const st = await one("select seats from stations where branch_id=? and code=?", bid, code),
      cap = st ? st.seats : 0;
    const bs = await all(
        "select start_min,end_min,coalesce(staff_need,1) need from bookings where branch_id=? and date=? and station=? and status not in('cancelled','no_show')",
        bid,
        date,
        code,
      ),
      o = [];
    const bsA = await all(
        "select start_min,end_min,coalesce(staff_need,1) need from bookings where branch_id=? and date=? and status not in('cancelled','no_show')",
        bid,
        date,
      ),
      stfAll = await all("select skills from staff where branch_id=? and active=1", bid),
      nst = staffEff(br, stfAll.length),
      // only the staff who can do THIS kind of service count for it (nobody can do the Moroccan bath unless she has that skill)
      nq = Math.min(nst, stfAll.filter((x) => skl(x.skills).includes(code)).length),
      need = sv.staff_need || 1;
    const pl = await gp(),
      rs = rushList(pl);
    if (dayOK(br, date, 0, cz.date, cl, pl))
      for (let m = br.open_min ?? 600; m + mins <= (br.close_min ?? 1320); m += 30)
        if (slotOK(br, mins, date, m, cz.date, cz.min, pl, sv)) {
          const ec = Math.min(effCap(cap, rs, m, m + mins), Math.floor(nst / need), Math.floor(nq / need)),
            left = Math.min(
              leftAt(bs, m, m + mins, effCap(cap, rs, m, m + mins)),
              staffLeft(bsA, m, m + mins, nst, need),
              staffLeft(bs, m, m + mins, nq, need),
            );
          o.push({ t: hhmm(m), free: left > 0 ? 1 : 0, left, cap: ec });
        }
    // `why=1` -> { slots, why }: tells the client WHY the list is empty (closed day, weekly day off, past, too far, too late today, all full)
    if (g.get("why") != "1") return J(o, 200, { "cache-control": "no-store" });
    let why = null;
    if (!o.length || o.every((x) => !x.free)) {
      if (date < cz.date) why = "past";
      else if (date > addDays(cz.date, pl.maxdays)) why = "far";
      else if (cl) why = "closed";
      else if (br.off_day != null && new Date(date + "T00:00:00Z").getUTCDay() == br.off_day) why = "off";
      else if (o.length) why = "full";
      else why = date == cz.date ? "late" : "none";
    }
    // "full" is wrong when nobody/no seat in this branch can ever do the service: say so and name it
    const miss = cap < 1 || nq < need ? [sv] : [];
      if (why == "full" && miss.length) why = "nostaff";
      return J({ slots: o, why, svc: why == "nostaff" ? miss.map((v) => ({ name_ar: v.name_ar, name_en: v.name_en })) : undefined }, 200, { "cache-control": "no-store" });
  }
  if (k == "GET /api/stations") {
    need("admin");
    return J(await all("select * from stations order by code,branch_id"));
  }
  if (k == "POST /api/stations") {
    need("admin");
    const code = B.code == null || B.code === "" ? "s" + Date.now().toString(36) : String(B.code),
      na = cleanName(B.name_ar),
      ne = cleanName(B.name_en);
    if (
      !/^[a-z0-9_]{1,30}$/.test(code) ||
      !na ||
      !ne ||
      na.length > 60 ||
      ne.length > 60 ||
      typeof B.seats != "object" ||
      !B.seats
    )
      throw new Error("400");
    await env.DB.batch(
      (await all("select id from branches")).map((b) =>
        q(
          "insert into stations(branch_id,code,name_ar,name_en,seats) values(?,?,?,?,?) on conflict(branch_id,code) do update set name_ar=excluded.name_ar,name_en=excluded.name_en,seats=excluded.seats",
          b.id,
          code,
          na,
          ne,
          Math.min(50, Math.max(0, Math.floor(+B.seats[b.id]) || 0)),
        ),
      ),
    );
    return J({ ok: 1 });
  }
  if (k == "DELETE /api/stations") {
    need("admin");
    if (!/^[a-z0-9_]{1,30}$/.test(u.searchParams.get("code") || "")) throw new Error("400");
    if (
      (
        await one(
          "select count(*) n from services where station=? and active=1",
          u.searchParams.get("code"),
        )
      ).n
    )
      throw new Error("409");
    await q("delete from stations where code=?", u.searchParams.get("code")).run();
    return J({ ok: 1 });
  }
  if (k == "GET /api/bookings") {
    need();
    const g = u.searchParams,
      w = [],
      a = [];
    if (sc) {
      w.push("b.branch_id=?");
      a.push(+sc);
    } else if (+g.get("branch") > 0) {
      w.push("b.branch_id=?");
      a.push(+g.get("branch"));
    }
    if (["pending", "confirmed", "done", "cancelled", "no_show"].includes(g.get("status"))) {
      w.push("b.status=?");
      a.push(g.get("status"));
    }
    if (isDate(g.get("from"))) {
      w.push("b.date>=?");
      a.push(g.get("from"));
    }
    if (isDate(g.get("to"))) {
      w.push("b.date<=?");
      a.push(g.get("to"));
    }
    const qs = String(g.get("q") || "")
      .trim()
      .slice(0, 40);
    if (qs) {
      w.push("(b.name like ? or b.phone like ? or b.ref like ?)");
      const l = "%" + qs.replace(/[%_]/g, "") + "%";
      a.push(l, l, l);
    }
    // cashier list: skip=cancelled hides cancelled ones; order=appt sorts by appointment (date, time) instead of newest-created
    if (g.get("skip") == "cancelled") w.push("b.status!='cancelled'");
    const appt = g.get("order") == "appt";
    if (!appt && +g.get("before") > 0) {
      w.push("b.id<?");
      a.push(+g.get("before"));
    }
    const lim = Math.min(200, Math.max(1, +g.get("limit") || 200));
    return J(
      await all(
        "select b.*,coalesce(s.name_ar,b.svc_ar) sa,coalesce(s.name_en,b.svc_en) se from bookings b left join services s on s.id=b.service_id" +
          (w.length ? " where " + w.join(" and ") : "") +
          (appt ? " order by b.date,b.time,b.id limit " : " order by b.id desc limit ") +
          lim,
        ...a,
      ),
    );
  }
  if (k == "PATCH /api/bookings") {
    need();
    if (
      !["pending", "confirmed", "done", "cancelled", "no_show"].includes(B.status) ||
      !Number.isInteger(+B.id)
    )
      throw new Error("400");
    // cashier may only accept (pending -> confirmed); cancel / no_show / reopen are admin only
    if (me.role != "admin") {
      if (B.status != "confirmed") throw new Error("403");
      const cur = await one("select status from bookings where id=? and branch_id=?", +B.id, sc);
      if (cur && !["pending", "confirmed"].includes(cur.status)) throw new Error("403");
    }
    if (await one("select 1 x from bookings where id=? and (?=0 or branch_id=?)", +B.id, sc || 0, sc || 0)) {
      const paid = await one("select 1 x from orders where booking_id=? and status='paid'", +B.id);
      if (paid && B.status != "done") return J({ error: "paid" }, 409);
      if (!paid && B.status == "done") throw new Error("409");
    }
    const x = await q(
      `update bookings set status=?1,status_by=?2,status_at=?3 where id=?4 and (?5=0 or (branch_id=?5 and status in('pending','confirmed'))) and (status not in('cancelled','no_show') or ?1 in('cancelled','no_show') or ${CAP})`,
      B.status,
      me.id,
      Date.now(),
      +B.id,
      sc || 0,
    ).run();
    if (!x.meta.changes) {
      if (
        await one(
          "select 1 x from bookings where id=? and (?=0 or branch_id=?)",
          +B.id,
          sc || 0,
          sc || 0,
        )
      )
        return J({ error: "cap_full" }, 409);
      throw new Error("404");
    }
    await aud("booking.status", "booking", B.id, { status: B.status });
    return J({ ok: 1 });
  }
  if (k == "POST /api/orders") {
    need("cashier", "admin");
    const br = await cbr();
    const cr =
      typeof B.client_ref == "string" && /^[\w-]{8,64}$/.test(B.client_ref) ? B.client_ref : null;
    if (cr) {
      const d = await one("select id,branch_id from orders where client_ref=?", cr);
      if (d && d.branch_id != br) throw new Error("409");
      if (d) return J({ ok: 1, ...(await rcp(d.id)) });
    }
    if (
      !Array.isArray(B.items) ||
      !B.items.length ||
      B.items.length > 40 ||
      !["cash", "card"].includes(B.method)
    )
      throw new Error("400");
    const qm = new Map();
    for (const i of B.items) {
      const id = +i.id,
        n = +i.qty;
      if (!Number.isInteger(id) || id < 1 || !Number.isInteger(n) || n < 1 || n > 99)
        throw new Error("400");
      qm.set(id, Math.min(99, (qm.get(id) || 0) + n));
    }
    const ids = [...qm.keys()],
      rows = await all(
        `select id,price,disc_pct,disc_until,name_ar,name_en,station,cat from services where ${SV_OK.replace("cat!='product' and ", "")} and id in (${ids.map(() => "?").join()})`,
        ...ids,
      );
    if (rows.length != ids.length) throw new Error("400");
    if (await one(`select 1 x from services where active=1 and parent_id in (${ids.map(() => "?").join()})`, ...ids)) throw new Error("400");
    let tot = 0;
    const it = rows.map((x) => {
      const n = qm.get(x.id);
      if (!(x.price >= 0)) throw new Error("400");
      const pe = effP(x);
      tot += Math.round(n * pe * 100) / 100;
      return { id: x.id, n, p: pe, a: x.name_ar, e: x.name_en };
    });
    let dsc = 0;
    if (B.discount && +B.discount.value > 0) {
      if (me.role != "admin") throw new Error("403");
      const dv = +B.discount.value;
      if (B.discount.type == "pct") {
        if (dv > 100) throw new Error("400");
        dsc = Math.round(tot * dv) / 100;
      } else if (B.discount.type == "egp") {
        if (dv > tot) throw new Error("400");
        dsc = Math.round(dv * 100) / 100;
      } else throw new Error("400");
    }
    tot = Math.round((tot - dsc) * 100) / 100;
    const sids = [...new Set((Array.isArray(B.staff_ids) ? B.staff_ids : B.staff_id ? [B.staff_id] : []).map(Number))];
    if (sids.length > 3) throw new Error("400");
    for (const sid0 of sids)
      if (
        !Number.isInteger(sid0) ||
        !(await one("select id from staff where id=? and active=1 and branch_id=?", sid0, br))
      )
        throw new Error("400");
    // only an expert who can do at least one of the services on the invoice may be put on it
    const svSt = [...new Set(rows.filter((x) => x.cat != "product").map((x) => x.station || x.cat))];
    if (svSt.length)
      for (const sid0 of sids) {
        const sk0 = skl((await one("select skills from staff where id=?", sid0)).skills);
        if (!svSt.some((c) => sk0.includes(c))) throw new Error("400");
      }
    const stf = sids[0] || null;
    let bkid = null;
    if (B.booking_id) {
      bkid = +B.booking_id;
      if (!Number.isInteger(bkid) || bkid < 1) throw new Error("400");
      const bk = await one(
        "select id,service_id,status,date from bookings where id=? and branch_id=?",
        bkid,
        br,
      );
      if (!bk) throw new Error("404");
      if (!["pending", "confirmed"].includes(bk.status) || bk.date > cairo().date)
        throw new Error("409");
      if (await one("select 1 x from orders where booking_id=? and status='paid'", bkid))
        throw new Error("409");
      if (!qm.has(bk.service_id)) throw new Error("400");
    }
    const stk = [];
    for (const x of it) {
      const r = await q(
        "update services set stock=stock-? where id=? and stock is not null and stock>=?",
        x.n,
        x.id,
        x.n,
      ).run();
      if (r.meta.changes) stk.push(x);
      else {
        const c = await one("select stock from services where id=?", x.id);
        if (c && c.stock != null) {
          for (const y of stk)
            await q("update services set stock=stock+? where id=?", y.n, y.id).run();
          throw new Error("409");
        }
      }
    }
    const ins = q(
      "insert into orders(client_ref,branch_id,user_id,items,total,method,created,day,receipt_no,status,discount,staff_id,booking_id) values(?,?,?,?,?,?,?,?,(select coalesce(max(receipt_no),0)+1 from orders where branch_id=?),'paid',?,?,?) on conflict(client_ref) do nothing",
      cr,
      br,
      me.id,
      JSON.stringify(it),
      tot,
      B.method,
      Date.now(),
      cairo().date,
      br,
      dsc,
      stf,
      bkid,
    );
    let x;
    try {
      const st = [ins];
      if (bkid)
        st.push(
          q(
            "update bookings set status='done',status_by=?,status_at=? where id=? and status in('pending','confirmed') and exists(select 1 from orders where booking_id=? and status='paid')",
            me.id,
            Date.now(),
            bkid,
            bkid,
          ),
        );
      x = (await env.DB.batch(st))[0];
    } catch (e) {
      for (const y of stk)
        await q("update services set stock=stock+? where id=?", y.n, y.id).run();
      throw /UNIQUE/i.test(String((e && e.message) || "")) ? new Error("409") : e;
    }
    if (x.meta.changes != 1)
      for (const y of stk) await q("update services set stock=stock+? where id=?", y.n, y.id).run();
    if (x.meta.changes == 1)
      for (const sid0 of sids)
        await q("insert or ignore into order_staff(order_id,staff_id) values(?,?)", x.meta.last_row_id, sid0)
          .run()
          .catch(() => {});
    const o =
      x.meta.changes == 1
        ? { id: x.meta.last_row_id }
        : await one("select id from orders where client_ref=?", cr);
    if (x.meta.changes == 1 && dsc > 0) await aud("order.discount", "order", o.id, { discount: dsc });
    return J({ ok: 1, ...(await rcp(o.id)) });
  }
  if (k == "GET /api/orders/today") {
    need("cashier", "admin");
    const br = await cbr();
    return J(
      (
        await all(
          RSEL + " where o.branch_id=? and o.day=? order by o.id desc limit 50",
          br,
          cairo().date,
        )
      ).map(rfmt),
    );
  }
  if (k == "GET /api/orders/receipt") {
    need("cashier", "admin");
    const br = await cbr();
    const o = await one(
      "select id from orders where id=? and branch_id=?",
      +u.searchParams.get("id"),
      br,
    );
    if (!o) throw new Error("404");
    return J(await rcp(o.id));
  }
  if (k == "POST /api/orders/void") {
    need("admin");
    const rs = String(B.reason || "")
      .trim()
      .slice(0, 200);
    if (rs.length < 3 || !Number.isInteger(+B.id)) throw new Error("400");
    const x = await q(
      "update orders set status='void',void_reason=?,void_by=?,void_at=? where id=? and coalesce(status,'paid')='paid'",
      rs,
      me.id,
      Date.now(),
      +B.id,
    ).run();
    if (!x.meta.changes) throw new Error("404");
    const vo = await one("select items,booking_id from orders where id=?", +B.id);
    if (vo.booking_id)
      await q(
        "update bookings set status='confirmed',status_by=?,status_at=? where id=? and status='done'",
        me.id,
        Date.now(),
        vo.booking_id,
      ).run();
    for (const i of JSON.parse(vo.items))
      await q(
        "update services set stock=stock+? where id=? and stock is not null",
        i.n,
        i.id,
      ).run();
    await aud("order.void", "order", B.id, { reason: rs });
    return J({ ok: 1 });
  }
  if (k == "GET /api/zreport") {
    need("cashier", "admin");
    const br = await cbr(),
      dy =
        me.role == "admin" && isDate(u.searchParams.get("date"))
          ? u.searchParams.get("date")
          : cairo().date,
      w = "branch_id=? and day=?";
    const pm = await all(
        "select coalesce(method,'cash') m,count(*) c,coalesce(sum(total),0) s from orders where " +
          w +
          " and coalesce(status,'paid')='paid' group by method",
        br,
        dy,
      ),
      g = (m) => {
        const x = pm.find((r) => r.m == m);
        return x ? { c: x.c, s: x.s } : { c: 0, s: 0 };
      };
    const vd = await one(
        "select count(*) c,coalesce(sum(total),0) s from orders where " + w + " and status='void'",
        br,
        dy,
      ),
      rg = await one("select min(receipt_no) a,max(receipt_no) b from orders where " + w, br, dy),
      br0 = await one("select name_ar,name_en from branches where id=?", br);
    const cs = await all(
      "select u.name,count(*) c,coalesce(sum(o.total),0) s from orders o left join users u on u.id=o.user_id where o.branch_id=? and o.day=? and coalesce(o.status,'paid')='paid' group by o.user_id order by s desc",
      br,
      dy,
    );
    await aud("zreport.view", "branch", br, { day: dy });
    return J({
      day: dy,
      branch_id: br,
      branch_ar: br0 && br0.name_ar,
      branch_en: br0 && br0.name_en,
      cash: g("cash"),
      card: g("card"),
      total: {
        c: g("cash").c + g("card").c,
        s: Math.round((g("cash").s + g("card").s) * 100) / 100,
      },
      void: vd,
      first: rg.a,
      last: rg.b,
      byCashier: cs,
      printed: Date.now(),
      by: (await one("select name from users where id=?", me.id)).name,
    });
  }
  if (k == "GET /api/customers") {
    need("admin");
    const qs = String(u.searchParams.get("q") || "")
        .trim()
        .slice(0, 40)
        .replace(/[%_]/g, ""),
      l = "%" + qs + "%";
    return J(
      await all(
        "select b.phone,max(b.name) name,count(*) n,max(b.date) last,sum(b.status='no_show') ns,sum(b.status='cancelled') cx,c.note,coalesce(c.blocked,0) blocked from bookings b left join cust c on c.phone=b.phone where b.phone!=''" +
          (qs ? " and (b.name like ? or b.phone like ?)" : "") +
          " group by b.phone order by max(b.id) desc limit 200",
        ...(qs ? [l, l] : []),
      ),
    );
  }
  if (k == "POST /api/customers/meta") {
    need("admin");
    const ph = String(B.phone || "");
    if (!/^\d{8,15}$/.test(ph)) throw new Error("400");
    const note = String(B.note || "")
        .trim()
        .slice(0, 300),
      bk = B.blocked ? 1 : 0;
    await q(
      "insert into cust(phone,note,blocked,upd) values(?,?,?,?) on conflict(phone) do update set note=excluded.note,blocked=excluded.blocked,upd=excluded.upd",
      ph,
      note,
      bk,
      Date.now(),
    ).run();
    await aud("customer.meta", "customer", ph.slice(-4), { blocked: bk });
    return J({ ok: 1 });
  }
  if (k == "GET /api/customers/export") {
    need("admin");
    const ph = String(u.searchParams.get("phone") || "");
    if (!/^\d{8,15}$/.test(ph)) throw new Error("400");
    const rows = await all(
        "select ref,date,time,coalesce(svc_en,svc_ar) service,name,phone,status,price,note from bookings where phone=? order by id desc limit 5000",
        ph,
      ),
      h = ["ref", "date", "time", "service", "name", "phone", "status", "price", "note"],
      cell = (v) => {
        v = String(v ?? "");
        if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
        return '"' + v.replace(/"/g, '""') + '"';
      };
    await aud("customer.export", "customer", ph.slice(-4), { n: rows.length });
    return new Response(
      "\ufeff" + [h.join(","), ...rows.map((r) => h.map((c) => cell(r[c])).join(","))].join("\r\n"),
      {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": 'attachment; filename="customer.csv"',
          ...SH,
        },
      },
    );
  }
  if (k == "POST /api/customers/erase") {
    need("admin");
    const ph = String(B.phone || "");
    if (!/^\d{8,15}$/.test(ph) || B.confirm !== true) throw new Error("400");
    const x = await q("update bookings set name='—',phone='',note=null where phone=?", ph).run();
    await q("delete from cust where phone=?", ph).run();
    await aud("customer.erase", "customer", ph.slice(-4), { n: x.meta.changes });
    return J({ ok: 1, n: x.meta.changes });
  }
  if (k == "GET /api/staff") {
    need("cashier", "admin");
    const bf = me.role == "admin" ? +u.searchParams.get("branch") || 0 : +me.branch || -1;
    return J(
      await all(
        "select id,name,active,branch_id,skills from staff where 1=1" +
          (me.role == "admin" ? "" : " and active=1") +
          (bf ? " and branch_id=?" : "") +
          " order by active desc,name",
        ...(bf ? [bf] : []),
      ),
    );
  }
  if (k == "POST /api/staff") {
    need("admin");
    const nmx = cleanName(B.name),
      sbi = +B.branch_id;
    if (
      nmx.length < 2 ||
      nmx.length > 40 ||
      !Number.isInteger(sbi) ||
      sbi < 1 ||
      !(await one("select id from branches where id=?", sbi))
    )
      throw new Error("400");
    // what she does: a list of station codes. Missing = "general services" (every station except the Moroccan bath).
    const codes = (await all("select distinct code from stations")).map((x) => x.code);
    const sk = [
      ...new Set(Array.isArray(B.skills) ? B.skills.map(String) : codes.filter((c) => c != "bath")),
    ];
    if (!sk.length || sk.length > 40 || sk.some((c) => !codes.includes(c))) throw new Error("400");
    const skv = sk.join(",");
    if (B.id) {
      const old = await one("select branch_id,active,skills from staff where id=?", +B.id);
      const same = skl(old && old.skills).sort().join() == [...sk].sort().join();
      if (old && old.active && old.branch_id && !B.force && (!B.active || sbi != old.branch_id || !same)) {
        // would the remaining staff still cover the bookings already taken? (per station; both branches if she moves)
        for (const bx of new Set([old.branch_id, sbi])) {
          const rest = await all(
            "select skills from staff where branch_id=? and active=1 and id!=?",
            bx,
            +B.id,
          );
          if (B.active && bx == sbi) rest.push({ skills: skv });
          const od = await overload(bx, rest);
          if (od.length) return J({ error: "over", over: od.length, first: od[0] }, 409);
        }
      }
      const x = await q(
        "update staff set name=?,active=?,branch_id=?,skills=? where id=?",
        nmx,
        B.active ? 1 : 0,
        sbi,
        skv,
        +B.id,
      ).run();
      if (!x.meta.changes) throw new Error("404");
    } else await q("insert into staff(name,active,branch_id,skills) values(?,1,?,?)", nmx, sbi, skv).run();
    await aud("staff.save", "staff", B.id || "new", { branch: sbi, skills: skv });
    return J({ ok: 1 });
  }
  if (k == "GET /api/expenses") {
    need("admin");
    const g = u.searchParams,
      fr = isDate(g.get("from")) ? g.get("from") : "0000-01-01",
      to = isDate(g.get("to")) ? g.get("to") : "9999-12-31";
    return J(
      await all(
        "select * from expenses where day>=? and day<=? order by id desc limit 200",
        fr,
        to,
      ),
    );
  }
  if (k == "POST /api/expenses") {
    need("admin");
    const am = Math.round(+B.amount * 100) / 100,
      nt = String(B.note || "")
        .replace(/[<>]/g, "")
        .trim()
        .slice(0, 100),
      dy = isDate(B.day) ? B.day : cairo().date,
      bid = +B.branch_id || null;
    if (
      !(am > 0 && am <= 1e6) ||
      nt.length < 2 ||
      (bid && !(await one("select id from branches where id=?", bid)))
    )
      throw new Error("400");
    await q(
      "insert into expenses(day,branch_id,amount,note,by,created) values(?,?,?,?,?,?)",
      dy,
      bid,
      am,
      nt,
      me.id,
      Date.now(),
    ).run();
    await aud("expense.add", "expense", "new", { am });
    return J({ ok: 1 });
  }
  if (k == "DELETE /api/expenses") {
    need("admin");
    const x = await q("delete from expenses where id=?", +u.searchParams.get("id")).run();
    if (!x.meta.changes) throw new Error("404");
    await aud("expense.delete", "expense", u.searchParams.get("id"), {});
    return J({ ok: 1 });
  }
  if (k == "GET /api/settings") {
    need("admin");
    return J({
      ...(await gp()),
      ws: Object.fromEntries((await all("select id,walkin_staff w from branches")).map((x) => [x.id, x.w || 0])),
    });
  }
  if (k == "POST /api/settings") {
    need("admin");
    const n = (v, a, b) => {
        v = +v;
        if (!Number.isInteger(v) || v < a || v > b) throw new Error("400");
        return v;
      },
      u2 = (v) => {
        v = String(v || "").trim();
        if (v && !/^https:\/\/\S{3,200}$/.test(v)) throw new Error("400");
        return v;
      };
    const o = {
      lead: n(B.lead, 0, 1440),
      maxdays: n(B.maxdays, 1, 365),
      cancel_h: n(B.cancel_h, 0, 168),
      auto: n(B.auto ? 1 : 0, 0, 1),
      retain: n(B.retain || 0, 0, 120),
      pend_b: n(B.pend_b ?? 3, 0, 72),
      ph_max: n(B.ph_max ?? 6, 1, 30),
      insta: u2(B.insta),
      fb: u2(B.fb),
      wa: B.wa
        ? normPhone(B.wa) ||
          (() => {
            throw new Error("400");
          })()
        : "",
    };
    // booking terms page text, written by the admin (plain text, shown by /terms through GET /api/terms)
    for (const tk of ["terms_ar", "terms_en"])
      if (B[tk] !== undefined) {
        const tv = String(B[tk]).replace(/\r/g, "").trim();
        if (tv.length > 6000) throw new Error("400");
        o[tk] = tv;
      }
    if (B.rush !== undefined) {
      if (!Array.isArray(B.rush) || B.rush.length > 6) throw new Error("400");
      const hm = (v) => (/^([01]\d|2[0-3]):(00|30)$/.test(String(v)) ? mm(String(v)) : NaN);
      o.rush = JSON.stringify(
        B.rush.map((r) => {
          const f = hm(r && r.f),
            t = hm(r && r.t),
            cap = Number.isInteger(+(r && r.cap)) ? +r.cap : NaN;
          if (Number.isNaN(f) || Number.isNaN(t) || f >= t || !(cap >= 0 && cap <= 50)) throw new Error("400");
          return { f, t, cap };
        }),
      );
    }
    for (const [k2, v] of Object.entries(o))
      await q(
        "insert into cfg(k,v) values(?,?) on conflict(k) do update set v=excluded.v",
        "s." + k2,
        String(v),
      ).run();
    const { terms_ar: ta, terms_en: te, ...oa } = o;
    await aud("settings.save", "cfg", "s", { ...oa, ...(ta !== undefined || te !== undefined ? { terms: "changed" } : {}) });
    return J({ ok: 1 });
  }
  if (k == "POST /api/bookings/manual") {
    need("cashier", "admin");
    const br0 = await cbr(),
      ph = normPhone(B.phone),
      name = cleanName(B.name),
      sid = +B.service_id,
      date = B.date,
      time = B.time,
      note =
        String(B.note || "")
          .trim()
          .slice(0, 200) || null;
    if (!(
      Number.isInteger(sid) &&
      sid > 0 &&
      isDate(date) &&
      typeof time == "string" &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
      ph &&
      name.length >= 2 &&
      name.length <= 60
    ))
      throw new Error("400");
    const sv = await one(`select * from services where id=? and ${SV_OK}`, sid),
      br = await one("select * from branches where id=?", br0);
    if (!sv || !br || (await one("select 1 x from services where parent_id=? and active=1", sv.id))) throw new Error("400");
    const code = sv.station || sv.cat,
      mins = sv.mins || 30,
      sm = mm(time),
      em = sm + mins,
      cz = cairo(),
      cl = await one("select 1 x from closures where branch_id=? and date=?", br0, date),
      pl = { ...(await gp()), lead: 0 };
    if (!dayOK(br, date, sm, cz.date, cl, pl) || !slotOK(br, mins, date, sm, cz.date, cz.min, pl, sv))
      throw new Error("400");
    const ref = mkref(),
      x = await insBook(
        br0,
        sid,
        code,
        date,
        time,
        sm,
        em,
        name,
        ph,
        ref,
        sv,
        null,
        "confirmed",
        note,
        sv.staff_need || 1,
        0,
      );
    if (x.meta.changes != 1) return J({ error: "full" }, 409);
    await aud("booking.manual", "booking", ref, { date, time });
    return J({ ok: 1, ref });
  }
  if (k == "GET /api/mybooking" || k == "POST /api/mybooking/cancel") {
    const g = u.searchParams,
      ref = String((m == "GET" ? g.get("ref") : B.ref) || "")
        .toUpperCase()
        .slice(0, 12),
      p4 = dg0(m == "GET" ? g.get("p4") : B.p4).slice(-4);
    await rlw("mb:" + (r.headers.get("cf-connecting-ip") || "x"), 6e5, 30);
    const b =
      /^[A-Z0-9]{5,12}$/.test(ref) && /^\d{4}$/.test(p4)
        ? await one(
            "select b.*,br.name_ar bn_a,br.name_en bn_e,br.phone bphone from bookings b left join branches br on br.id=b.branch_id where b.ref=?",
            ref,
          )
        : null;
    if (!b || !eq(String(b.phone || "").slice(-4), p4)) throw new Error("404");
    if (m == "POST") throw new Error("403"); // cancelling is admin only (PATCH /api/bookings)
    const pl = await gp();
    return J({
      ref: b.ref,
      date: b.date,
      time: b.time,
      status: b.status,
      svc_ar: b.svc_ar,
      svc_en: b.svc_en,
      branch_ar: b.bn_a,
      branch_en: b.bn_e,
      bphone: b.bphone,
      can_cancel: false,
      auto_cancel: b.status == "cancelled" && b.status_by == null ? 1 : 0,
      cancel_h: pl.cancel_h,
    });
  }
  if (k == "GET /api/services") {
    need("admin");
    return J(decSv(await all("select * from services"), true));
  }
  if (k == "GET /api/categories") {
    need("admin");
    return J(await all("select * from categories order by sort,key"));
  }
  if (k == "POST /api/categories") {
    need("admin");
    const key = String(B.key || "").trim(),
      na = cleanName(B.name_ar),
      ne = cleanName(B.name_en) || na,
      icon = String(B.icon || "sparkles"),
      so = B.sort == null || B.sort === "" ? 100 : +B.sort,
      built = BUILTIN_CATS.find((x) => x[0] == key),
      isP = key == "product";
    let stn = isP ? null : String(B.station || (built && built[4]) || "");
    if (
      !(
        /^[a-z][a-z0-9_]{1,23}$/.test(key) &&
        na &&
        na.length <= 60 &&
        ne.length <= 60 &&
        CAT_ICONS.includes(icon) &&
        Number.isInteger(so) &&
        so >= 0 &&
        so <= 1000
      )
    )
      throw new Error("400");
    if (!isP && !(stn && (await one("select 1 x from stations where code=?", stn)))) throw new Error("400");
    const ex = await one("select 1 x from categories where key=?", key);
    if (ex)
      await q(
        "update categories set name_ar=?,name_en=?,icon=?,station=?,sort=?,active=? where key=?",
        na,
        ne,
        icon,
        stn,
        so,
        B.active == null || B.active ? 1 : 0,
        key,
      ).run();
    else
      await q(
        "insert into categories(key,name_ar,name_en,icon,station,sort,active) values(?,?,?,?,?,?,?)",
        key,
        na,
        ne,
        icon,
        stn,
        so,
        B.active == null || B.active ? 1 : 0,
      ).run();
    await aud("category.save", "category", key, { active: B.active == null || B.active ? 1 : 0 });
    return J({ ok: 1 });
  }
  if (k == "DELETE /api/categories") {
    need("admin");
    const key = String(u.searchParams.get("key") || "");
    if (!/^[a-z][a-z0-9_]{1,23}$/.test(key) || BUILTIN_CATS.some((x) => x[0] == key)) throw new Error("400");
    if (!(await one("select 1 x from categories where key=?", key))) throw new Error("404");
    if ((await one("select count(*) n from services where cat=?", key)).n) throw new Error("409");
    await q("delete from categories where key=?", key).run();
    await aud("category.delete", "category", key, {});
    return J({ ok: 1 });
  }
  // v5.35: one item (a stage row) edited or created on its own, with its own image, price and discount ticket.
  if (k == "POST /api/items") {
    need("admin");
    const id = B.id ? +B.id : 0,
      sa = cleanName(B.name_ar),
      se = cleanName(B.name_en),
      pr = +B.price,
      mi = B.mins === "" || B.mins == null ? null : +B.mins,
      im = B.img == null || B.img === "" ? null : String(B.img),
      dp = B.disc_pct === "" || B.disc_pct == null ? 0 : +B.disc_pct,
      du = B.disc_until === "" || B.disc_until == null || !dp ? null : +B.disc_until;
    if (
      !(
        sa &&
        sa.length <= 80 &&
        se.length <= 80 &&
        Number.isFinite(pr) &&
        pr >= 0 &&
        pr <= 1e6 &&
        (mi == null || (Number.isInteger(mi) && mi >= 0 && mi <= 600)) &&
        Number.isInteger(dp) &&
        dp >= 0 &&
        dp <= 90 &&
        (du == null || (Number.isFinite(du) && du > 0)) &&
        (!B.id || (Number.isInteger(id) && id > 0))
      )
    )
      throw new Error("400");
    const row = id ? await one("select * from services where id=?", id) : null;
    if (id && (!row || !row.parent_id)) throw new Error("404");
    const par = await one("select * from services where id=? and parent_id is null and cat!='product'", id ? row.parent_id : +B.parent_id);
    if (!par) throw new Error("400");
    if (
      im !== null &&
      !(
        /^\/img\/[\w.-]+\.(?:jpe?g|png|webp)$/.test(im) ||
        (/^[0-9]{1,9}$/.test(im) && (await one("select 1 x from images where id=?", +im)))
      )
    )
      throw new Error("400");
    const nA = (par.name_ar + " — " + sa).slice(0, 170),
      nE = ((par.name_en || par.name_ar) + " — " + (se || sa)).slice(0, 170),
      mins = mi == null ? par.mins : mi,
      pic = im || par.img;
    let rid = id;
    if (id)
      await q(
        "update services set name_ar=?,name_en=?,stage_ar=?,stage_en=?,price=?,mins=?,img=?,active=?,disc_pct=?,disc_until=? where id=? and parent_id=?",
        nA, nE, sa, se || null, pr, mins, pic, B.active === 0 || B.active === false ? 0 : 1, dp || null, dp ? du : null, id, par.id,
      ).run();
    else
      rid = (
        await q(
          "insert into services(cat,station,name_ar,name_en,stage_ar,stage_en,price,mins,img,t_from,t_to,staff_need,active,parent_id,disc_pct,disc_until) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
          par.cat, par.station, nA, nE, sa, se || null, pr, mins, pic, par.t_from, par.t_to, par.staff_need || 1,
          B.active === 0 || B.active === false ? 0 : 1, par.id, dp || null, dp ? du : null,
        ).run()
      ).meta.last_row_id;
    await aud("item.save", "service", rid, { price: pr, disc: dp || undefined });
    return J({ id: rid });
  }
  if (k == "POST /api/services") {
    need("admin");
    const na = cleanName(B.name_ar),
      ne = cleanName(B.name_en),
      pr = +B.price,
      mi = +B.mins,
      id = B.id ? +B.id : 0,
      cr = typeof B.cat == "string" ? await one("select * from categories where key=?", B.cat) : null,
      stn = B.cat == "product" ? null : B.station ? String(B.station) : cr && cr.station ? cr.station : null,
      im = B.img == null || B.img === "" ? null : String(B.img);
    if (
      !(
        cr &&
        pr >= 0 &&
        pr <= 1e6 &&
        Number.isFinite(pr) &&
        Number.isInteger(mi) &&
        mi >= 0 &&
        mi <= 600 &&
        na &&
        ne &&
        na.length <= 80 &&
        ne.length <= 80 &&
        (!B.id || (Number.isInteger(id) && id > 0))
      )
    )
      throw new Error("400");
    if (stn && !(await one("select 1 x from stations where code=?", stn))) throw new Error("400");
    const sneed = B.staff_need == null || B.staff_need === "" ? 1 : +B.staff_need;
    if (!(Number.isInteger(sneed) && sneed >= 1 && sneed <= 3)) throw new Error("400");
    const tw = (v) => (v === "" || v == null ? null : /^([01]\d|2[0-3]):(00|30)$/.test(String(v)) ? mm(String(v)) : NaN),
      tf = tw(B.t_from),
      tt = tw(B.t_to);
    if (Number.isNaN(tf) || Number.isNaN(tt) || (tf == null) != (tt == null) || (tf != null && tf >= tt))
      throw new Error("400");
    if (
      im !== null &&
      !(
        /^\/img\/[\w.-]+\.(?:jpe?g|png|webp)$/.test(im) ||
        (/^\d{1,9}$/.test(im) && (await one("select 1 x from images where id=?", +im)))
      )
    )
      throw new Error("400");
    let dp = null,
      du = null;
    if (B.disc_pct !== undefined) {
      dp = B.disc_pct === "" || B.disc_pct == null ? 0 : +B.disc_pct;
      du = B.disc_until === "" || B.disc_until == null || !dp ? null : +B.disc_until;
      if (!(Number.isInteger(dp) && dp >= 0 && dp <= 90) || (du != null && !(Number.isFinite(du) && du > 0))) throw new Error("400");
    }
    const exs = id ? await one("select parent_id,img from services where id=?", id) : null;
    if (id && !exs) throw new Error("404");
    if (exs && exs.parent_id) throw new Error("400"); // a stage is edited through its parent service
    // stages: [{id?,name_ar,name_en?,price,mins?}] (max 12). Not allowed on products.
    let stg = null;
    if (B.stages !== undefined) {
      if (!Array.isArray(B.stages) || B.stages.length > 12 || (B.cat == "product" && B.stages.length)) throw new Error("400");
      const seen = new Set();
      stg = B.stages.map((x) => {
        const sa = cleanName(x && x.name_ar),
          se = cleanName(x && x.name_en),
          sp = +(x && x.price),
          sm = x && x.mins != null && x.mins !== "" ? +x.mins : null,
          sid = x && x.id ? +x.id : 0,
          si = x && x.img != null && x.img !== "" ? String(x.img) : null;
        if (
          (si && !/^([0-9]{1,9}|\/img\/[\w.-]+\.(?:jpe?g|png|webp))$/.test(si)) ||
          !(sa && sa.length <= 80 && se.length <= 80 && Number.isFinite(sp) && sp >= 0 && sp <= 1e6) ||
          (sm != null && !(Number.isInteger(sm) && sm >= 0 && sm <= 600)) ||
          (sid && !(Number.isInteger(sid) && sid > 0 && !seen.has(sid)))
        )
          throw new Error("400");
        if (sid) seen.add(sid);
        return { sid, sa, se, sp, sm, si };
      });
      if (stg.length && id) {
        // every submitted stage id must belong to this service
        const own = new Set((await all("select id from services where parent_id=?", id)).map((x) => x.id));
        if (stg.some((x) => x.sid && !own.has(x.sid))) throw new Error("400");
      }
    }
    if (stg)
      for (const x of stg)
        if (
          x.si &&
          !(/^\/img\/[\w.-]+\.(?:jpe?g|png|webp)$/.test(x.si) || (await one("select 1 x from images where id=?", +x.si)))
        )
          throw new Error("400");
    const v = [B.cat, stn, na, ne, pr, mi, im, B.active ? 1 : 0],
      tfv = B.cat == "product" ? null : tf,
      ttv = B.cat == "product" ? null : tt,
      stock =
        B.cat == "product" && B.stock !== "" && B.stock != null
          ? Math.max(0, Math.min(1e6, Math.floor(+B.stock) || 0))
          : null;
    const pid = id
      ? (await q(
          "update services set cat=?,station=?,name_ar=?,name_en=?,price=?,mins=?,img=?,active=?,stock=?,t_from=?,t_to=?,staff_need=? where id=?",
          ...v,
          stock,
          tfv,
          ttv,
          B.cat == "product" ? 1 : sneed,
          id,
        ).run(),
        id)
      : (
          await q(
            "insert into services(cat,station,name_ar,name_en,price,mins,img,active,stock,t_from,t_to,staff_need) values(?,?,?,?,?,?,?,?,?,?,?,?)",
            ...v,
            stock,
            tfv,
            ttv,
            B.cat == "product" ? 1 : sneed,
          ).run()
        ).meta.last_row_id;
    // stages = child service rows. They copy category/station/image/hours/staff from the parent; name = "parent — stage".
    const kids = await all("select id from services where parent_id=?", pid),
      ksync = (sa, se, sp, sm, si) => [
        B.cat,
        stn,
        (na + " — " + sa).slice(0, 170),
        ((ne || na) + " — " + (se || sa)).slice(0, 170),
        sa,
        se || null,
        sp,
        sm == null ? mi : sm,
        si || im,
        tfv,
        ttv,
        sneed,
      ];
    if (stg) {
      const keep = new Set();
      for (const x of stg) {
        const a = ksync(x.sa, x.se, x.sp, x.sm, x.si);
        if (x.sid) {
          keep.add(x.sid);
          await q(
            "update services set cat=?,station=?,name_ar=?,name_en=?,stage_ar=?,stage_en=?,price=?,mins=?,img=?,t_from=?,t_to=?,staff_need=?,active=1 where id=? and parent_id=?",
            ...a,
            x.sid,
            pid,
          ).run();
        } else
          keep.add(
            (
              await q(
                "insert into services(cat,station,name_ar,name_en,stage_ar,stage_en,price,mins,img,t_from,t_to,staff_need,active,parent_id) values(?,?,?,?,?,?,?,?,?,?,?,?,1,?)",
                ...a,
                pid,
              ).run()
            ).meta.last_row_id,
          );
      }
      for (const kd of kids) if (!keep.has(kd.id)) await q("update services set active=0 where id=?", kd.id).run();
    } else if (kids.length) {
      // parent edited without touching its stages: keep the copied fields and names in step
      for (const kd of kids) {
        const c = await one("select stage_ar,stage_en,price,mins,img from services where id=?", kd.id);
        await q(
          "update services set cat=?,station=?,name_ar=?,name_en=?,img=?,t_from=?,t_to=?,staff_need=? where id=?",
          B.cat,
          stn,
          (na + " — " + c.stage_ar).slice(0, 170),
          ((ne || na) + " — " + (c.stage_en || c.stage_ar)).slice(0, 170),
          c.img == null || (exs && String(c.img) == String(exs.img)) ? im : c.img,
          tfv,
          ttv,
          sneed,
          kd.id,
        ).run();
      }
    }
    if (B.disc_pct !== undefined) await q("update services set disc_pct=?,disc_until=? where id=?", dp || null, dp ? du : null, pid).run();
    await aud("service.save", "service", id || "new", { price: pr, active: B.active ? 1 : 0, stages: stg ? stg.length : undefined });
    return J({ ok: 1, id: pid });
  }
  if (k == "DELETE /api/services") {
    need("admin");
    await q("update services set active=0 where id=?", +u.searchParams.get("id")).run();
    return J({ ok: 1 });
  }
  if (k == "POST /api/branches") {
    need("admin");
    if (B.map_url != null && B.map_url !== "" && !/^https:\/\/\S{3,300}$/.test(B.map_url))
      throw new Error("400");
    const wsv = B.walkin_staff == null || B.walkin_staff === "" ? null : +B.walkin_staff;
    if (wsv != null && !(Number.isInteger(wsv) && wsv >= 0 && wsv <= 20)) throw new Error("400");
    const num = (v, min, max) => {
      if (v == null || v === "") return null;
      const n = +v;
      if (!Number.isInteger(n) || n < min || n > max) throw new Error("400");
      return n;
    };
    const bar = cleanName(B.name_ar),
      ben = cleanName(B.name_en);
    if (!bar || !ben || bar.length > 80 || ben.length > 80) throw new Error("400");
    const v = [bar, ben, B.phone || "", B.address || ""];
    const hv = [num(B.open_min, 0, 1440), num(B.close_min, 0, 1440), num(B.off_day, 0, 6)];
    if (B.id) {
      const cur = await one("select open_min,close_min from branches where id=?", B.id);
      if (cur && (hv[0] ?? cur.open_min ?? 600) >= (hv[1] ?? cur.close_min ?? 1320)) throw new Error("400");
    }
    if (B.id) {
      await q(
        "update branches set name_ar=?,name_en=?,phone=?,address=?,open_min=coalesce(?,open_min),close_min=coalesce(?,close_min),off_day=?,map_url=coalesce(?,map_url),walkin_staff=coalesce(?,walkin_staff) where id=?",
        ...v,
        ...hv,
        B.map_url == null ? null : B.map_url,
        wsv,
        B.id,
      ).run();
    } else {
      return J({ error: "no_add" }, 403);
    }
    return J({ ok: 1 });
  }
  if (k == "DELETE /api/branches") {
    need("admin");
    return J({ error: "no_delete" }, 403);
  }
  // ---- closure days (holidays / Eid / maintenance): the booking engine already reads `closures`, these routes manage it ----
  // branch_id = a branch id, or "all" (expanded to one row per branch, so the booking checks stay a simple lookup)
  const clTarget = async (v) => {
    const brs = (await all("select id from branches")).map((b) => b.id);
    if (v === "all") return brs;
    const n = +v;
    if (!Number.isInteger(n) || !brs.includes(n)) throw new Error("400");
    return [n];
  };
  const clRange = (from, to, lo, max = 120) => {
    to = to == null || to === "" ? from : to;
    if (!isDate(from) || !isDate(to) || to < from || from < lo) throw new Error("400");
    const days = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      days.push(d);
      if (days.length > max) throw new Error("400"); // adding: at most ~4 months in one go
    }
    return { from, to, days };
  };
  if (k == "GET /api/closures") {
    need("admin");
    return J(
      await all(
        "select branch_id,date,reason from closures where date>=? order by date,branch_id",
        cairo().date,
      ),
    );
  }
  if (k == "POST /api/closures") {
    need("admin");
    const ids = await clTarget(B.branch_id),
      { from, to, days } = clRange(B.from ?? B.date, B.to, cairo().date),
      reason = cleanName(B.reason).slice(0, 100);
    // bookings already taken on those days are NOT touched: the admin must see them and decide (cancel / call the client)
    const marks = ids.map(() => "?").join(","),
      hit = await all(
        `select id,branch_id,date,time,name,phone,svc_ar,status from bookings where status in('pending','confirmed') and date between ? and ? and branch_id in(${marks}) order by date,time,id`,
        from,
        to,
        ...ids,
      );
    if (hit.length && B.confirm !== true)
      return J({ error: "has_bookings", count: hit.length, bookings: hit.slice(0, 50) }, 409);
    await env.DB.batch(
      ids.flatMap((b) =>
        days.map((d) =>
          q(
            "insert into closures(branch_id,date,reason) values(?,?,?) on conflict(branch_id,date) do update set reason=excluded.reason",
            b,
            d,
            reason,
          ),
        ),
      ),
    );
    aud("closure.add", "closures", ids.join(","), { from, to, reason, bookings: hit.length });
    return J({ ok: 1, days: days.length, bookings: hit.length });
  }
  if (k == "DELETE /api/closures") {
    need("admin");
    const g = u.searchParams,
      ids = await clTarget(g.get("branch_id")),
      { from, to } = clRange(g.get("from"), g.get("to"), "0000-01-01", 3700),
      marks = ids.map(() => "?").join(",");
    await q(`delete from closures where branch_id in(${marks}) and date between ? and ?`, ...ids, from, to).run();
    aud("closure.del", "closures", ids.join(","), { from, to });
    return J({ ok: 1 });
  }
  if (k == "GET /api/users") {
    need("admin");
    return J({
      users: await all("select id,username,name,role,branch_id,active from users"),
      shifts: await all(
        "select s.*,u.name from shifts s join users u on u.id=s.user_id order by s.in_at desc limit 40",
      ),
    });
  }
  if (k == "POST /api/users") {
    need("admin");
    const un = String(B.username || "")
        .trim()
        .toLowerCase(),
      nm = cleanName(B.name),
      role = B.role == "admin" ? "admin" : "cashier",
      bi = B.branch_id === "" || B.branch_id == null ? null : +B.branch_id,
      id = B.id ? +B.id : 0;
    if (
      !/^[\w.-]{3,40}$/.test(un) ||
      !nm ||
      nm.length > 80 ||
      (B.id && !(Number.isInteger(id) && id > 0))
    )
      throw new Error("400");
    if (
      role == "cashier" &&
      !(Number.isInteger(bi) && bi > 0 && (await one("select 1 x from branches where id=?", bi)))
    )
      throw new Error("400");
    if (
      (B.password && String(B.password).length < 10) ||
      (!id && !B.password) ||
      (B.password && String(B.password).toLowerCase() == un)
    )
      throw new Error("400");
    const a = [un, nm, role, role == "admin" ? null : bi, B.active ? 1 : 0];
    try {
      if (id) {
        if (id == me.id && (!B.active || role != "admin")) throw new Error("409");
        if (!(await one("select 1 x from users where id=?", id))) throw new Error("404");
        await q(
          "update users set sv=coalesce(sv,0)+1,username=?,name=?,role=?,branch_id=?,active=? where id=?",
          ...a,
          id,
        ).run();
        if (B.password) {
          const s = crypto.randomUUID();
          await q(
            "update users set hash=?,salt=? where id=?",
            await pbk(String(B.password), s),
            s,
            id,
          ).run();
        }
      } else {
        const s = crypto.randomUUID();
        await q(
          "insert into users(username,name,role,branch_id,active,hash,salt) values(?,?,?,?,?,?,?)",
          ...a,
          await pbk(String(B.password), s),
          s,
        ).run();
      }
    } catch (e) {
      if (/UNIQUE/i.test(String(e && e.message))) throw new Error("409");
      throw e;
    }
    await aud("user.save", "user", id || "new", { username: un, role, active: B.active ? 1 : 0 });
    return J({ ok: 1 });
  }
  if (k == "DELETE /api/users") {
    need("admin");
    const id = +u.searchParams.get("id");
    if (!Number.isInteger(id) || id <= 0) throw new Error("400");
    const t0 = await one("select id,username,role from users where id=?", id);
    if (!t0) throw new Error("404");
    // never delete yourself, and never someone who already has sales (use "inactive" for those so receipts keep the cashier name)
    if (id == me.id) throw new Error("409");
    if ((await one("select count(*) n from orders where user_id=?", id)).n > 0) throw new Error("409");
    await q("delete from shifts where user_id=?", id).run();
    await q("delete from users where id=?", id).run();
    await aud("user.del", "user", id, { username: t0.username, role: t0.role });
    return J({ ok: 1 });
  }
  if (k == "GET /api/stats") {
    need("admin");
    return J({
      customers: (await one("select count(distinct phone) n from bookings where phone!=''")).n,
      month: (
        await one(
          "select count(*) n from bookings where date>=? and date<=? and status in('confirmed','done')",
          cairo().date.slice(0, 8) + "01",
          cairo().date.slice(0, 8) + "31",
        )
      ).n,
      pending: (await one("select count(*) n from bookings where status='pending'")).n,
      revenue: (
        await one(
          "select coalesce(sum(total),0) n from orders where coalesce(status,'paid')='paid'",
        )
      ).n,
      byBranch: await all(
        "select branch_id,sum(total) s,count(*) c from orders where coalesce(status,'paid')='paid' group by branch_id",
      ),
      days: await all(
        "select date d,count(*) s from bookings where date>=? and date<=? and status!='cancelled' group by date order by date",
        addDays(cairo().date, -(Math.min(90, +u.searchParams.get("r") || 7) - 1)),
        addDays(cairo().date, 7),
      ),
    });
  }
  if (k == "GET /api/reports") {
    need("admin");
    const g = u.searchParams,
      t = cairo().date,
      to = isDate(g.get("to")) ? g.get("to") : t,
      fr = isDate(g.get("from")) ? g.get("from") : addDays(to, -29),
      pd = "coalesce(status,'paid')='paid' and day>=? and day<=?";
    const top = {};
    // revenue per service is NET of the invoice discount: each line gets its share of the order total
    // (so the services add up to the real income and never exceed it)
    for (const o of await all("select items,total from orders where " + pd + " limit 5000", fr, to)) {
      const its = JSON.parse(o.items),
        gross = its.reduce((a, i) => a + i.n * i.p, 0),
        f = gross > 0 && o.total != null ? o.total / gross : 1;
      for (const i of its) {
        const k2 = i.a + "|" + i.e;
        top[k2] = top[k2] || { a: i.a, e: i.e, n: 0, rev: 0 };
        top[k2].n += i.n;
        top[k2].rev += i.n * i.p * f;
      }
    }
    const bs = await all(
        "select status,count(*) n from bookings where date>=? and date<=? group by status",
        fr,
        to,
      ),
      done = bs.filter((x) => ["done", "no_show"].includes(x.status)).reduce((a, x) => a + x.n, 0),
      ns = (bs.find((x) => x.status == "no_show") || { n: 0 }).n;
    return J({
      from: fr,
      to,
      total: await one(
        "select coalesce(sum(total),0) n,count(*) c from orders where " + pd,
        fr,
        to,
      ),
      byDay: await all(
        "select day d,sum(total) s,count(*) c from orders where " +
          pd +
          " group by day order by day",
        fr,
        to,
      ),
      byBranch: await all(
        "select branch_id,sum(total) s,count(*) c from orders where " + pd + " group by branch_id",
        fr,
        to,
      ),
      byMethod: await all(
        "select method,sum(total) s,count(*) c from orders where " + pd + " group by method",
        fr,
        to,
      ),
      byCashier: await all(
        "select user_id,sum(total) s,count(*) c from orders where " + pd + " group by user_id",
        fr,
        to,
      ),
      voided: (
        await one("select count(*) n from orders where status='void' and day>=? and day<=?", fr, to)
      ).n,
      discounts: (await one("select coalesce(sum(discount),0) n from orders where " + pd, fr, to))
        .n,
      expenses: await one(
        "select coalesce(sum(amount),0) n,count(*) c from expenses where day>=? and day<=?",
        fr,
        to,
      ),
      byStaff: await all(
        "select s.id,s.name,round(coalesce(sum(o.total*1.0/k.n),0),2) s,count(o.id) c from orders o join order_staff os on os.order_id=o.id join staff s on s.id=os.staff_id join (select order_id oid,count(*) n from order_staff group by order_id) k on k.oid=o.id where " +
          pd
            .replace(/status/, "o.status")
            .replace("day>=?", "o.day>=?")
            .replace("day<=?", "o.day<=?") +
          " group by s.id order by 3 desc",
        fr,
        to,
      ),
      top: Object.values(top)
        .map((x) => ({ ...x, rev: Math.round(x.rev * 100) / 100 }))
        .sort((x, y) => y.rev - x.rev)
        .slice(0, 10),
      bookings: bs,
      noShowRate: done ? ns / done : 0,
    });
  }
  if (k == "GET /api/export") {
    need("admin");
    const g = u.searchParams,
      ty = g.get("type"),
      fr = isDate(g.get("from")) ? g.get("from") : "0000-01-01",
      to = isDate(g.get("to")) ? g.get("to") : "9999-12-31";
    let h, rows;
    if (ty == "bookings") {
      h = [
        "ref",
        "date",
        "time",
        "branch_id",
        "service",
        "name",
        "phone",
        "status",
        "price",
        "created",
      ];
      rows = (
        await all(
          "select ref,date,time,branch_id,coalesce(svc_en,svc_ar) service,name,phone,status,price,created from bookings where date>=? and date<=? order by id desc limit 20000",
          fr,
          to,
        )
      ).map((r) => ({ ...r, created: new Date(r.created).toISOString() }));
    } else if (ty == "orders") {
      h = ["receipt_no", "day", "branch_id", "method", "total", "status", "void_reason"];
      rows = await all(
        "select receipt_no,day,branch_id,method,total,coalesce(status,'paid') status,void_reason from orders where coalesce(day,'0')>=? and coalesce(day,'0')<=? order by id desc limit 20000",
        fr,
        to,
      );
    } else if (ty == "customers") {
      h = ["phone", "name", "bookings", "last_date"];
      rows = await all(
        "select phone,max(name) name,count(*) bookings,max(date) last_date from bookings where phone!='' group by phone order by last_date desc limit 20000",
      );
    } else throw new Error("400");
    const cell = (v) => {
      v = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
      return '"' + v.replace(/"/g, '""') + '"';
    };
    await aud("export", ty, "", { fr, to });
    return new Response(
      "\ufeff" + [h.join(","), ...rows.map((r) => h.map((c) => cell(r[c])).join(","))].join("\r\n"),
      {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": `attachment; filename="${ty}.csv"`,
          ...SH,
        },
      },
    );
  }
  if (k == "GET /api/orders") {
    need("admin");
    const bf = +u.searchParams.get("before") || 0,
      lim = Math.min(100, Math.max(1, +u.searchParams.get("limit") || 50));
    return J(
      await all(
        "select * from orders" + (bf > 0 ? " where id<?" : "") + " order by id desc limit " + lim,
        ...(bf > 0 ? [bf] : []),
      ),
    );
  }
  if (k == "POST /api/img") {
    need("admin");
    const d = String(B.data || "").replace(/^data:[^,]*,/, "");
    if (d.length > 420000 || !/^[A-Za-z0-9+/=]+$/.test(d)) throw new Error("400");
    const h = atob(d.slice(0, 16)),
      b = [...h].map((c) => c.charCodeAt(0));
    const mime =
      b[0] == 0xff && b[1] == 0xd8
        ? "image/jpeg"
        : b[0] == 0x89 && h.slice(1, 4) == "PNG"
          ? "image/png"
          : h.slice(0, 4) == "RIFF" && atob(d.slice(0, 16)).slice(8, 12) == "WEBP"
            ? "image/webp"
            : null;
    if (!mime) throw new Error("400");
    return J({
      id: (await q("insert into images(mime,data) values(?,?)", mime, d).run()).meta.last_row_id,
    });
  }
  if (m == "GET" && p.startsWith("/api/img/")) {
    const x = await one("select * from images where id=?", p.slice(9));
    if (!x) return J({}, 404);
    return new Response(
      Uint8Array.from(atob(x.data), (c) => c.charCodeAt(0)),
      {
        headers: {
          "content-type": ["image/jpeg", "image/png", "image/webp"].includes(x.mime)
            ? x.mime
            : "application/octet-stream",
          "x-content-type-options": "nosniff",
          "content-disposition": "inline",
          "cache-control": "public,max-age=31536000,immutable",
        },
      },
    );
  }
  return J({ error: "nf" }, 404);
}
