# API.md — Eman Gamal Salon (v5.2 = pro v5 + backend v5.1)

Source of truth: `src/worker.js`. Written from the code; **not yet verified on staging**. Base path `/api`, JSON in/out.

## Conventions
- Writes (POST/PATCH/DELETE): header `content-type: application/json`, same-origin only (else 400 / 403).
- Auth: cookie `__Host-s` (HttpOnly, Secure, SameSite=Strict, 12h), set by `POST /login`. Roles: `admin`, `cashier` (cashier is locked to its own `branch_id`). `GET /api/me` → `{me:null}` when logged out.
- Errors: `{"error":"<code>"}` with status: 400 `bad`, 401 `auth`, 403 `forbidden`, 404 `nf`, 409 `conflict` (or `full` for a taken slot), 429 `rate`, 500 `server` (+ `id` to find it in logs).
- Money: EGP numbers. Dates `YYYY-MM-DD` (Cairo time), times `HH:MM` on a 30-min grid. Phones are normalised to `20XXXXXXXXXX` (Arabic digits accepted).
- `GET` responses are `no-store` except `/public` (public, 60s).

## Public (no login)
| Method | Path | Body / query | Success | Errors |
|---|---|---|---|---|
| GET | /public | – | `{branches[],services[] (active; a card with active stages has `group:1` and `stages:[{id,name_ar,name_en,price,mins}]`, each stage also appears as its own row with `parent_id`),categories[] (active: key,name_ar,name_en,icon,sort),settings:{wa,insta,fb,lead,maxdays,cancel_h}}` | – |
| GET | /terms | - | `{ar,en}` the booking terms text written by the admin (public, cached 60s; empty = the Terms page shows a short generic text) | - |
| GET | /slots | `?branch&service&date[&why=1]` | `[{t:"12:00",free:1\|0}]`; with `why=1`: `{slots:[...],why:null\|past\|far\|closed\|off\|late\|none\|full}` (why explains an empty/full day) | 400 |
| POST | /book | `{branch_id,service_id,date,time,name,phone,consent:true,client_ref?,hp?}` | `{ok:1,ref}` (same `client_ref` → same `ref`) | 400 `{error:"bad",field}` where `field` ∈ `consent`\|`phone`\|`name`\|`service`\|`slot` (the time is no longer bookable: past, too soon, closed day, outside hours) - omitted for any other invalid input / honeypot; 409 `full` (slot taken or number blocked); 409 `{error:"dup",ref}` (the same phone already has a pending/confirmed booking overlapping that time, on any branch - the cashier/admin manual booking is not affected); 429 (20/10min per IP, per-phone daily limit (setting `ph_max`, default 6) successful bookings/day per phone) |
| GET | /mybooking | `?ref&p4` (last 4 phone digits) | `{ref,date,time,status,svc_ar,svc_en,branch_ar,branch_en,bphone,can_cancel,cancel_h}` | 404 on any mismatch; 429 |
| POST | /mybooking/cancel | `{ref,p4}` | – | **disabled: 403** (only admin cancels); 404 on wrong ref/p4. `GET /mybooking` always returns `can_cancel:false` |
| GET | /img/:id | – | image bytes (jpeg/png/webp) | 404 |

## Session
| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | /setup | `{token,username,password(>=10),name}` | `{ok:1}` (first admin only) | 404 if SETUP_TOKEN unset; 403 bad token or admin exists; 400 |
| POST | /login | `{username,password}` | `{ok:1}` + cookie | 401 `bad`; 429 after 5 fails/15min per user+IP **or 20 fails/15min per IP** |
| POST | /logout | – | `{ok:1}` (invalidates all sessions of that user) | – |
| GET | /me | – | `{me:{id,name,role,branch_id}\|null}` | – |
| POST | /me/password | `{old,new(>=10)}` | `{ok:1}` + cookie cleared (log in again) | 400 |
| GET | /pending | – | `{pending,last}` (heartbeat for shifts) | 401 |

**Categories (`cat`):** nails, makeup, hair, skin, wax, spa (massage), **bath (Moroccan bath, new)**, product. Added by `migrations/0007_bath_category.sql` (no data deleted).\n\n## Bookings (admin; cashier = own branch only)
**Permissions:** cancel / no_show / reopen are admin only (Admin > Bookings has a Cancel button per booking). Changing a paid booking returns 409 `{error:"paid"}` (void the invoice first). A cashier may only send `status:"confirmed"` for a pending (or already confirmed) booking of its branch, anything else = 403. Service prices (`POST/DELETE /services`) are admin only.
| Method | Path | Body / query | Success | Errors |
|---|---|---|---|---|
| GET | /bookings | `?status&from&to&q&before&limit(<=200)&branch(admin)&skip=cancelled&order=appt` | `[booking+sa,se]` newest first by default. `skip=cancelled` hides cancelled ones; `order=appt` sorts by appointment (date, time) ascending and ignores `before`. The cashier screen uses `from=<today>&order=appt&skip=cancelled` (+ `to` for one day, `q` for search). A cashier always gets only their own branch. | 401 |
| PATCH | /bookings | `{id,status}` status ∈ pending\|confirmed\|done\|cancelled\|no_show. **`done` only exists through paying the booking (409 otherwise); a paid booking cannot be changed (409) until the invoice is voided** | `{ok:1}` | 404 not found / other branch; **409 if moving a cancelled/no_show booking back to an active status would exceed the station's seats** |
| POST | /bookings/manual | `{branch_id(admin),service_id,date,time,name,phone,note?}` | `{ok:1,ref}` (status confirmed) | 400 (incl. a time outside the service window, closed day, past time); 409 `full` |

## Orders / cashier (cashier, admin). Admin must pass `branch_id` (body) or `?branch=`
| Method | Path | Body / query | Success | Errors |
|---|---|---|---|---|
| POST | /orders | `{items:[{id,qty 1..99}] (<=40),method:"cash"\|"card",client_ref?}` | `{ok:1,id,receipt_no,items:[{id,n,p,a,e}],total,method,created,status,branch_ar,branch_en,cashier}` | 400 (unknown/inactive service, bad qty). Same `client_ref` returns the same receipt. **`receipt_no` = max+1 per branch, allocated inside the INSERT: no gaps, no duplicates.** |
| GET | /orders/today | – | `[receipt]` (last 50 of today, Cairo) | 400 |
| GET | /orders/receipt | `?id` | receipt | 404 |
| GET | /zreport | `?date(admin)` | `{day,branch_*,cash:{c,s},card:{c,s},total,void,first,last,byCashier[],printed,by}` | 400 |
| GET | /orders | admin `?before&limit(<=100)` | `[order]` | 403 |
| POST | /orders/void | admin `{id,reason(>=3)}` | `{ok:1}` | 400; 404 not found / already void |

## Admin only
| Method | Path | Body | Notes / errors |
|---|---|---|---|
| GET/POST | /settings | `{lead 0-1440,maxdays 1-365,cancel_h 0-168 (admin-only warning when cancelling a booking closer than this many hours; customers cannot cancel),auto 0\|1,retain 0-120,pend_b 0-72 (a pending booking is auto-cancelled when its appointment is closer than this many hours, default 3, 0 = never; never within 1 hour of being made),ph_max 1-30 (bookings per phone per day, default 6),terms_ar/terms_en (booking terms text, plain text, max 6000 chars each; omit to keep),insta,fb (https only),wa}`; GET also returns `ws:{branchId:walkin_staff}` | 400 on out-of-range |
| GET | /services | – | all rows |
| POST | /services | `{id?,cat,station,name_ar,name_en,price 0..1e6,mins int 0..600,staff_need 1..3 (staff working on one session at once, default 1),img,active,stages?}` | `cat` = a key of `/categories` (400 if unknown). `station` must exist; if omitted the category's station is used (ignored for product); `img` = `/img/<file>.jpg\|png\|webp` or an uploaded image id; 400 otherwise; 404 unknown `id`. **Stages (v5.15):** `stages:[{id?,name_ar,name_en?,price 0..1e6,mins? int 0..600}]`, max 12, not for products. Omitted = stages untouched, `[]` = remove all, a stage without `id` is created, one with `id` is updated (must belong to this service, else 400), one left out is hidden. A stage cannot be edited directly (400). A service with active stages cannot be booked/sold itself (400 on `/slots`, `/book`, manual booking, `/orders`); its stages can. Response `{ok:1,id}` |
| DELETE | /services?id | – | soft delete (`active=0`); the stages of a hidden card are hidden too |
| GET | /categories | – | admin: all rows `{key,name_ar,name_en,icon,station,sort,active}` |
| POST | /categories | admin `{key ^[a-z][a-z0-9_]{1,23}$,name_ar(<=60),name_en?,icon (one of hand,palette,scissors,smile,wind,flower-2,sparkles,armchair,gem,heart,star,award,store,layout-grid,shopping-bag),station (existing code; not needed for `product`),sort 0..1000,active}` | creates or updates by `key`; 400 invalid/unknown station |
| DELETE | /categories?key | – | 400 for the 8 built-ins, 404 unknown, 409 while services use it |
| GET/POST/DELETE | /stations | POST `{code?,name_ar,name_en,seats:{<branch_id>:n}}` | **New:** `code` ^[a-z0-9_]{1,30}$, names required (<=60), seats 0..50 per branch; DELETE `?code` → 409 if an active service uses it |
| POST | /branches | `{id,name_ar,name_en,phone,address,open_min,close_min,off_day,map_url(https),walkin_staff 0..20 (staff kept free for walk-ins; only online booking respects it)}` | rename/edit only: adding → 403 `no_add`; names required (<=80), open_min/close_min 0..1440 with open < close, off_day 0..6; empty hours keep the old value; 400 otherwise |
| DELETE | /branches | – | disabled: always 403 `no_delete` |
| GET | /closures | admin | `[{branch_id,date,reason}]` from today on | 401/403 |
| POST | /closures | admin `{branch_id: <id>\|"all", from (or date), to?, reason?(<=100), confirm?}` | `{ok,days,bookings}`. One row per branch per day ("all" = every branch). `from` must be today or later, `to>=from`, max 120 days per call; re-adding a day updates its reason. If pending/confirmed bookings exist in the range and `confirm` is not `true` → **409** `{error:"has_bookings",count,bookings[<=50]}` and nothing is written. Existing bookings are never cancelled by this call. Online and manual booking and `/slots` refuse a closed day. Audited (`closure.add`). | 400 bad branch/date/range |
| DELETE | /closures?branch_id=<id\|all>&from=&to? | admin | reopens the days (`closure.del` in the audit log) | 400 |
| GET | /users | – | `{users[],shifts[]}` |
| POST | /users | `{id?,username(^[\w.-]{3,40}$),name,password(>=10, required on create),role,branch_id,active}` | **New:** cashier needs an existing `branch_id`; admin gets `branch_id=null`; duplicate username → **409** (was 500); unknown `id` → 404; cannot deactivate/demote yourself (409); saving bumps `sv` = that user is logged out |
| GET | /stats | `?r=7..90` | dashboard numbers |
| GET | /reports | `?from&to` | revenue by day/branch/method/cashier, top services, bookings by status, no-show rate |
| GET | /export | `?type=bookings\|orders\|customers&from&to` | CSV (formula-injection safe) |
| GET | /customers | `?q` | aggregate by phone (max 200) |
| POST | /customers/meta | `{phone,note,blocked}` | blocked numbers get 409 `full` on /book |
| GET | /customers/export | `?phone` | CSV for one customer |
| POST | /customers/erase | `{phone,confirm:true}` | **destructive**: clears name/phone/note on that customer's bookings |
| POST | /img | `{data: base64 (<=420k chars)}` | `{id}`; jpeg/png/webp by magic bytes |

## Added in pro v5 (kept in v5.2)
| Method | Path | Body / query | Notes |
|---|---|---|---|
| GET | /staff | `?branch` (admin); rows include `skills` (comma list of station codes) | cashier: active staff of own branch only; admin: all (or one branch) |
| POST | /staff | admin `{id?,name(2..40),branch_id,active,skills[] (station codes she works in; missing = every station except `bath`; empty/unknown = 400)}` | `branch_id` required; 404 unknown id. **Active staff of a branch = max simultaneous bookings in that branch** (all stations together) |
| GET/POST/DELETE | /expenses | POST admin `{amount 0..1e6,note(>=2),day?,branch_id?}`; DELETE `?id` | audited |
| POST | /orders | extra fields: `discount:{type:"pct"\|"egp",value}` (**admin only, 403 for a cashier**; pct<=100, egp<=subtotal else 400), `staff_ids` (array, up to 3 active staff of that branch else 400; `staff_id` still accepted for one), `booking_id` (pending/confirmed booking of that branch, date<=today, not already paid, items must contain its service; booking becomes `done` atomically; else 404/409/400) | stock-tracked products: 409 if insufficient, restored on void |
| POST | /services | extra field `stock` (products only; empty = untracked) | |
| GET | /reports | extra: `discounts`, `expenses`, `byStaff` (sales per staff; an invoice shared by N staff is split 1/N each) | |
| GET | /robots.txt, /sitemap.xml | – | generated from the request origin |
| POST | /book | optional `ts` (Turnstile token) | required only when `TURNSTILE_SECRET` is set |

## Migrations plan
- `0001_init.sql` base schema, `0002_indexes.sql` indexes: idempotent, no data loss, safe on a fresh DB or one already created by the worker. `0003_receipt_unique.sql` unique receipt per branch: **run the duplicate check in the file first** (the worker also creates it at boot and logs `migrate-fail` if it cannot).
- The worker still applies additive changes at boot; only real failures are logged (`migrate-fail`), not swallowed.
- **Data-losing (needs Head approval before enabling for a client):** `POST /customers/erase`, and the daily cron when `retain > 0` (erases names/phones of finished bookings older than N months). Financial rows are kept.

## v5.13 notes
- Capacity: a booking needs `staff_need` staff at once. Online booking sees `active staff - branch.walkin_staff`; manual bookings and re-activation use all active staff. `PATCH /bookings` re-activation over capacity -> 409 `cap_full`.
- `POST /staff` that would leave future pending/confirmed bookings short of staff (deactivating or moving a branch) -> 409 `{error:"over",over:<days>,first:<date>}`; resend with `force:true` to confirm.
- Pending bookings are never auto-confirmed. A pending booking is cancelled by the system once its appointment is within `pend_b` hours (or already passed) and it was made over 1 hour ago (checked on every booking/slots call and by the hourly cron). `GET /api/mybooking` returns `auto_cancel:1` for these so the customer page can explain.

- Skills (v5.14): capacity is checked per station too: `staff_need` of the bookings in a station at one time <= active staff of the branch whose `skills` contain that station. `POST /orders` refuses (400) a `staff_ids` entry whose skills match none of the invoice's services.
