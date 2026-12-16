# v5.35 (admin: image per stage + image upload fix)
- Image upload hung on "uploading": `shrink()` (app.js) loaded the picture from a `blob:` URL that the CSP blocked and had no error path. It now reads the file with FileReader, rejects on failure, and shrinks until it fits the 420 KB limit. `img-src` also allows `blob:`. `up()` in admin.js has timeouts and always re-enables Save.
- Each stage (e.g. a pedicure under "Pedicure & Manicure") can now have its own image: a small "Image" button on the stage row. A stage with no image of its own still inherits the parent's. Server validates the id (must exist in `images` or be a `/img/` path). Tests added in tests/stages.mjs.
- app.js / admin.js are loaded with `?v=533` and served `Cache-Control: no-cache`; service worker cache bumped to shell-v5-32.

# v5.25 (fix: admin panels shrank to a small circle)
- The v5.23 CSS for the separate-times booking used the class name `.pn`, which the admin already uses for its panels (tables, charts, lists). The admin panels became 1.7 rem orange circles with scrollbars. Renamed the booking one to `.spn` (`app.css`, `home.js`). Checked the other new class names (`.pc .pcs .pch .pcb .mdb`): no clash.

# v5.24 (speed: server only, nothing removed, intro untouched)
- **Cold start**: the ~100 migration statements ran one by one on every cold Worker start (about 100 D1 round trips). They now run only when the list changes (hash saved in `cfg.schema_v`); a cold start does 2 checks instead. Measured: 6 queries for a cold request instead of ~100.
- **`GET /api/public`**: its 4 independent queries now run together.
- **Home page `/`**: the finished HTML (with the menu inside) is kept in memory for 30 s per Worker instance, so most visits skip the database. Any write through the API clears it in that instance; other instances refresh within 30 s.
- Files: `src/worker.js` only. No database change. `npm test` all pass.

# v5.23 (separate day/time per service + booking summary overflow fix)
- **Fixed: the booking summary card (right/left panel) let long service names and prices stick out of the card.** `.sumside .ln` now wraps the name and keeps the price on one line (`app.css`).
- **New: "each service on its own time".** In step 2, when 2+ services are chosen, a switch appears: "All in one visit" (as before, back to back) or "Each service on its own time". In the second mode every service has its own card with its own day strip and times (one can be today, another tomorrow). The side summary, review step, success screen, WhatsApp text and the calendar file (.ics, one event per service) all show each service's own day and time.
- Checks before sending: every service needs a day and time; two services on the same day cannot overlap.
- Sending: one `POST /api/book` per service, each with its own `client_ref`, so a retry never double-books. If one service is refused (slot taken), the ones already booked stay booked and are locked, and the customer only re-picks the refused one. **No server/API/database change.**
- Files: `home.js`, `content.js`, `app.css`, `sw.js` (cache shell-v5-30). New browser test `tests/ui/split.py`.

# v5.22 (clear reason when a service has no staff or seat in a branch)
- The booking page said "All times on this day are full" when a branch had no skilled staff or no seat for a service. `GET /api/slots?why=1` now returns `why: "nostaff"` with the service names, and the page shows them. Files: `src/worker.js`, `public/home.js`, `public/content.js`. No database change. `tests/slots_why.mjs` updated to match.

# v5.21 (About, branches and footer redesign)
- About: larger headline, booking button and branches link, mask reveal on scroll.
- Branches: one editorial column per branch with live status and a 24-hour bar showing opening hours and the current time.
- Footer: booking call, section links, large wordmark that reveals letter by letter.
- Files: `finale.css`, `finale.js` (new), `home.js` (branch template), `index.html`, `content.js` (`finT`). No server, API or database change.

# v5.20 (multi-service booking: order list with times, re-order, Confirm + Change time)
- **Every service now shows its own time.** When a booking has 2+ services, the day/time step shows an "Order of services" list under the times (after a start time is chosen), the review step lists each service as `start -> end`, and the success screen lists each service with its time.
- **Customers can re-order the services with up/down arrows** (step 1, step 2 and the review step). With a start time already chosen, the new order is only accepted if the salon is free at that time in that order: the page asks `GET /api/slots` with the new order and checks that the chosen time is still free; otherwise nothing changes and a message explains why (`ordBusy`). `POST /api/book` already ran the services in the order of `service_ids` and re-checks everything, so **no server/API/database change**.
- **Review step has two buttons: "Confirm booking" and "Change booking time"** (the second goes back to the day/time step and keeps the chosen services and order). The duplicate confirm button in the bottom bar is hidden on this step.
- Files: `home.js` (`chainRows`, `mvBtns`, `ordHtml`, `H.svMv`, `H.chTime`), `content.js` (`ordTtl`, `ordHint`, `ordBusy`, `moveUp`, `moveDown`, `changeTime`), `app.css`. Service-worker cache bumped (shell-v5-29).
- Test: new browser check `tests/ui/reorder.py` (16 checks). `ui2.py` and `multi_book.mjs` still pass.

# v5.19 (full UX redesign: public site, booking flow, my booking, cashier, admin)
- **Fixed: the admin panel did not load at all.** `app.js` (v5.18) and `admin.js` both declared `const hm`, which is a SyntaxError in the shared script scope. One shared, null-safe `hm` now lives in `app.js`.
- **Fixed: "why are there no times" showed raw codes** (`whypast`, `whyfull`...) instead of the sentence. New helper `whyT()` in `app.js`, used by the booking flow and the manual-booking modal.
- **Design system**: `theme.css` has the tokens (work surfaces are light and calm, the public site stays dark and photographic, flat brass/oxblood buttons, no gradients or glows, three radii). `app.css` rewritten (structure only). All class names and `data-click` handler names that existed are kept.
- **Public site**: "open now" line in the hero (Cairo time, from branch hours and weekly day off), primary "Book now" button that opens the booking (it used to only scroll), sticky category tabs with an always-visible search, price + duration cards, stage list as a clear "choose a session" control (the old button silently booked the first stage), empty-search state, branch cards with open/closed badge, directions/WhatsApp/call, mobile booking bar.
- **Booking flow: 5 steps -> 4** (service + branch, date + time, details, review). Branch as radio cards, services as tappable rows with price and duration (max 4), 14-day strip with the weekly day off greyed out plus a date field for later dates, times grouped morning / afternoon / evening in 12-hour format, inline phone and name check, review with "edit" per section, live summary panel on desktop and a sticky total + action bar on phone. "Book now" no longer pre-selects a random service. Success screen: copy reference, WhatsApp confirm, **add to calendar (.ics)**, manage booking.
- **My booking (`/b`)**: ticket with a status timeline (received / confirmed / done, or cancelled).
- **Cashier**: fits the screen (no scrolling page), search + category chips, price on every tile, quantity badge, large cart with big total, cash/card toggle, discount only for admin as before, pay button disabled on an empty cart, secondary actions under it. On phones the cart is a bottom sheet with a summary bar. Bookings list is cards instead of a table.
- **Admin**: light back-office theme with the brand-coloured side bar, dashboard with a "needs attention" line, KPI cards, a clean revenue chart, tables become labelled cards on phones, sticky tab strip on phones.
- Tests: `ui2.py`, `ui3.py`, `ui5.py`, `ui6.py` updated for the new wizard and booking cards. All six UI files and `npm test` pass. Service-worker cache bumped (shell-v5-28).

# v5.18 (cashier: "WhatsApp to confirm" button on new bookings)
- **Pending bookings now have a green "WhatsApp to confirm" button at the cashier.** In the bell list (Today & upcoming) every *pending* booking shows the button under its status box, and the row is tinted so it stands out. It opens `wa.me/<client phone>` with a ready message that **asks** the client to confirm (it does not say "confirmed"): name, service, date/time, booking reference, "reply Confirm". Arabic or English follows the cashier screen language. Confirmed / other rows have no button.
- **New-booking strip.** When a pending booking arrives while the cashier screen is open (the same poll that already beeps and shows the "New booking" toast), a strip appears under the header with the client, service, time and the same WhatsApp button, plus a close (x). Up to 3 are shown, then "+N more" opens the list. Bookings that already existed when the screen was opened, bookings the cashier/admin typed in (they are created confirmed), and bookings that were confirmed are not shown in the strip. Admin switching branch resets it.
- **Nobody is confirmed automatically.** Sending the message changes nothing: the cashier (or admin) still sets the booking to "Confirmed" with the status box in the list, as before (`PATCH /api/bookings`, unchanged). Unconfirmed bookings are still cancelled by the system `pend_b` hours before the appointment.
- Files: `app.js` (`waMsg` kind `q`), `cashier.js`, `cashier.html` (`#nb`), `content.js` (`waAsk`, `nbNew`, `nbMore`), `app.css` (`.btn.wa`, `.nb`, `tr.pd`; the gold button gradient now skips `.wa`), `theme.css` (`--wa`, `--wa2`). No server/API/database change. Service-worker cache bumped (shell-v5-26).
- **Cleanup (project is ~0.7 MB lighter).** Removed files nothing referenced (checked against all code, CSS, HTML, manifests, migrations and tests): `img/abanner.webp`, `img/hero-wide.webp`, `img/hero-wide-1200.webp` (old hero/about banners, replaced in v5.15), `img/logo-full.webp` (the brown lockup `logo-full-brown.webp` is the one used), `img/svc-2/3/4/6/9/10.webp` (only svc-1/5/8/11 are used by migration 0008), and `sp.js` (splash script: no page has the splash element or loads the script). The 5 photos used only by the demo seed (`hair`, `makeup`, `adv`, `color`, `wax`.jpg, loaded only when `SEED_DEMO=1` in tests) moved from `public/` to `tests/ui/demo-img/` (the test server serves them), so they are no longer deployed. Kept on purpose: `hero-wide.jpg` (used by the search-engine data in `home.js`), `skin/nails/spa.jpg` (used by migration 0006), fonts, icons, `brand/`, `tests/`, `migrations/`. Before deploying onto an existing database, check no row points at a removed photo: `SELECT id,name_ar,img FROM services WHERE img LIKE '/img/%';` (only svc-1, svc-5, svc-8, svc-11, skin/nails/spa.jpg should appear).
- Test: new browser check `tests/ui/ui6.py` (25 checks: button only on pending, link target/number/message, colour, confirm by hand, strip appears for a new booking only, dismiss, reload, English message, no CSP violations). Start a fresh `node --experimental-sqlite tests/ui/server.mjs` first.

# v5.17 (fix list, steps 1-12: closure days, cashier bookings list, pending-booking expiry, branch hours text, empty time list message, duplicate bookings, top-services revenue, dashboard count, manual booking window, cancel wording, late-cancel warning, editable terms page)
- **Closure days can now be managed.** The booking engine already refused closed days but nothing could write them. New admin-only API `GET/POST/DELETE /api/closures` (see API.md) and a new panel in Admin > Settings: pick a branch or **all branches**, a date or a **from-to range** (e.g. Eid), an optional reason. Clients cannot book those days online, the cashier/admin manual booking is refused too, and the time list for them is empty.
- **Existing bookings are not touched.** If pending/confirmed bookings fall inside the range the admin first sees the list (name, phone, time) and chooses "Close anyway"; the bookings stay as they are and must be cancelled or phoned by hand from the Bookings tab.
- Reopening a range is one button per row in the same panel. Adds/removals are written to the audit log (`closure.add`, `closure.del`).
- Tests: new `tests/closures.mjs` (40 checks: access, validation, warning, effect on slots/online/manual booking, all branches, reopen, audit); `npm test` runs it. Service-worker cache bumped (shell-v5-17).
- **Step 2 - cashier bookings list is now "today and upcoming".** Before, the list loaded with no date filter, newest-created first, last 200 only (cancelled and past included), so a booking made weeks ago for today could fall out of the list and the cashier could not find "collect booking". Now: only today and later, sorted by appointment date/time (today first), cancelled hidden. Buttons "Today & upcoming" / "Today only", a date picker (not before today) and a name/phone/ref search. If 200 are shown a hint says to pick a day or search. The bell badge counts pending bookings from today on.
- Admin using the cashier screen: the list follows the branch selector (it used to mix all branches).
- API: `GET /bookings` takes `skip=cancelled` and `order=appt` (see API.md). The admin Bookings tab is unchanged. Tests: new `tests/cashier_list.mjs` (18 checks, including the 210-newer-bookings case); service-worker cache bumped (shell-v5-18).
- **Step 3 - pending bookings are no longer cancelled 24h after booking.** The old rule (`pend_h`, 24h from the time of booking) silently removed bookings days before the appointment. Now a pending booking is **never auto-confirmed** (only the cashier/admin confirms) and is cancelled by the system only when its appointment is within `pend_b` hours (admin setting "Cancel unconfirmed bookings N hours before the appointment", default 3, 0 = never) - and never sooner than 1 hour after it was made, so the cashier always has time to confirm. A pending booking whose time has already passed is also cancelled. The old `pend_h` setting is dropped. `GET /mybooking` returns `auto_cancel:1` and the customer's "My booking" page explains that the booking was cancelled because it was not confirmed. Tests: new `tests/pending_expiry.mjs` (16 checks) and the old pending test in `tests/run.mjs` updated; service-worker cache bumped (shell-v5-19).
- **Step 4 - branch card shows the real opening hours.** The public branch cards always said "Daily 10 AM - 10 PM" (`hoursV`) even when the admin changed the branch hours or weekly day off, while the booking engine used the real ones. The card now builds the text from the branch's `open_min` / `close_min` / `off_day` (e.g. "9:30 AM - 11 PM, closed on Friday"; closing at 24:00 reads "midnight"), in Arabic and English. The search-engine data (JSON-LD) also falls back to 10:00-22:00 when a branch has no custom hours instead of leaving them out. Closure days (holidays) are not shown on the card. Tests: new `tests/branch_hours.mjs` (13 checks); service-worker cache bumped (shell-v5-20).
- **Step 5 - an empty time list now says why.** When a day had no times (holiday, weekly day off, past, too far ahead, booking cut-off passed today, all full) the time step was just blank. `GET /api/slots` takes `why=1` and then answers `{slots, why}` with `why` = `past | far | closed | off | late | none | full` (or `null` when there are times); without `why=1` it still returns a plain array. The customer wizard shows a clear sentence for each reason, in Arabic and English, and the cashier/admin manual-booking time box shows the same sentence. The closure "reason" the admin types is never sent to customers. Tests: new `tests/slots_why.mjs` (19 checks); service-worker cache bumped (shell-v5-21).
- **Step 6 - the same phone could book the same time again and again.** The only limit was 6 bookings per phone per day, so one number could hold the same slot 3+ times (fake bookings blocking real clients). Now the public booking is refused with `409 {error:"dup", ref}` when that phone already has a pending/confirmed booking overlapping the requested time (any branch, since one person can't be in two places). The check is part of the insert itself (atomic, not a separate read), a retry with the same `client_ref` still returns the same booking, a cancelled booking frees the time, and cashier/admin manual booking is unchanged. The customer sees a clear message with the existing reference. A different phone, or the same phone at a non-overlapping time, is not affected. **This does not replace Turnstile** (it stops one number repeating, not someone using many numbers): enabling Turnstile is still in OWNER_TODO.md.
- **Step 7 - "Top services" report is net of discounts.** It used price x quantity before the invoice discount, so the list could add up to more than the real income. Each invoice line now takes its share of the invoice total (discount spread in proportion), so the services add up to the income and never exceed it. Tests: new `tests/dup_top.mjs` (15 checks); service-worker cache bumped (shell-v5-22).
- **Step 8 - dashboard "bookings this month".** It counted every non-cancelled booking, so no-shows and still-pending ones inflated it. It now counts only confirmed + done bookings (label: "Bookings this month (confirmed & done)").
- **Step 9 - manual (salon) booking ignores the service's time window.** The online booking respected the service's from/to hours but `POST /api/bookings/manual` did not (the cashier's time list did, the server did not). The server now refuses a time outside the window (400), same as online.
- **Step 10 - cancel confirmation wording.** The dialog said "this can't be undone" although the admin can reopen a cancelled / no-show booking when the time is still free. Booking cancel / no-show now says "You can reopen it from the booking status if the time is still free." Real deletes (services, expenses, customers...) keep the original warning. Tests: new `tests/misc_fixes.mjs` (8 checks); service-worker cache bumped (shell-v5-23).
- **Step 11 - "Cancellation window (hours)" now has a job: a warning for the admin.** Customers can no longer cancel, so the setting did nothing. It is now "Late-cancel warning (hours before the appointment)" (default 4, 0 = off): when the admin cancels a pending/confirmed booking whose time is closer than that, the confirmation dialog adds "this booking is in less than N hours, better call the client first". It only warns; the admin can still cancel. Uses Cairo time, not the browser's.
- **Step 12 - the Terms page is written by the admin.** The page showed "[to be defined by the owner]" and a "draft" notice to customers. Admin > Settings has a new "Booking terms" box (Arabic, plus optional English, up to 6000 characters each; blank line = new paragraph). New public `GET /api/terms`; `/terms` shows the admin text (printed as plain text, never as HTML) and, while nothing is written, a short neutral text with no placeholder. Only the admin can change it (cashier gets 403) and the audit log records "terms changed" without storing the text. Tests: new `tests/terms_warn.mjs` (27 checks); service-worker cache bumped (shell-v5-24).

# v5.16 (permissions: cashier read-only on prices/discounts/cancel; clear cancel button for admin)
- **Server rules were already enforced and are now covered by tests**: a cashier cannot discount (403), cannot change or hide a service/price (403) and cannot send any price/total in an order (the invoice always uses the database price); only the admin cancels / marks no-show / reopens a booking.
- **Admin > Bookings**: a red "Cancel booking" button under the status of every pending/confirmed booking (with a confirmation dialog). The status drop-down still works for no-show / reopen.
- **Paid booking**: cancelling a booking that was already collected now says why ("void the invoice in Sessions first") instead of a generic conflict. API: `PATCH /api/bookings` -> 409 `{error:"paid"}`.
- **Cashier screen**: the bookings list no longer offers Cancelled / No-show / reopen to a cashier (they only bounced with 403). A cashier can only confirm a pending booking; other statuses are shown read-only. Admin using the cashier screen keeps the full list and the discount fields.
- Service-worker cache bumped (shell-v5-16). Tests: `tests/run.mjs` 223 checks (+3).

# v5.15 (new site design + editable categories + services with stages; merges the front-end and back-end teams' work)
- **New design** (from the front team's preview): `public/theme.css` holds ALL colours, images, sizes and spacing (edit only this file to restyle); `public/app.css` is layout only. Every page loads `fonts.css` > `theme.css` > `app.css`. New hero (`img/hero-front.webp`, 946 px wide: use a 1600 px+ photo for a sharper hero) and "about" photo.
- **`public/content.js`** (new, loaded before `app.js` on every page): all translatable texts, logos, section order/visibility, features, reviews. Replaces the text block that used to live inside `app.js`. The preview's on-page edit mode (saved in the browser only) is NOT included: content is edited in `content.js`, prices/services/categories in Admin.
- **Categories are now data** (table `categories`: key, name_ar, name_en, icon, station, sort, active). The 8 built-ins (nails, makeup, hair, skin, wax, spa, bath, product) are seeded at boot; Admin > Services has a new "Categories" panel to add/rename/hide custom ones (a custom one must use an existing station so booking capacity works). Built-ins can be renamed but not deleted; a category with services cannot be deleted (409). The hard-coded category list in `POST /services` is gone. The public site shows a pill only for categories that have services.
- **Services with stages**: a stage is a normal service row with `parent_id` (+ `stage_ar/stage_en` short label), so bookings, capacity, invoices, reports and the cashier work unchanged. A service with active stages is a "group": only a heading (cannot be booked or sold: 400), the client picks a stage. `POST /services` takes `stages:[{id?,name_ar,name_en?,price,mins?}]` (max 12; omitted = unchanged, `[]` = remove all). Stages copy category, station, image, hours and staff need from the card; empty `mins` = the card's duration. Removing a stage hides it (history stays). `GET /public` and `GET /services` return `group:1` + `stages[]` on cards; children also appear flat with `parent_id`.
- **`migrations/0008_group_menu.sql`** (run once, after 0006 + 0007): turns the 15 price-list items into 4 cards with stages (facials, pedicure/manicure, fake nails, baths). Items keep id, price, duration, station and staff; history is untouched. Optional: without it the menu stays flat and everything still works.
- Customer page `/b`: the cancel button is gone for customers (backend rule from the back-end team); it now says to call the branch and shows the branch phone.
- Fresh installs also get the `bath` station (existing ones got it from 0007).
- Service-worker cache bumped (shell-v5-15).
- Tests: `npm test` = run (220) + menu (45) + stages (48) + group (21). Browser tests `tests/ui/ui*.py` (start `node --experimental-sqlite tests/ui/server.mjs` fresh for each file); new `ui5.py` covers category + stages + booking + cashier end to end. `ui3.py` fixed (it predated the "tick at least one skill" rule).

# v5.14 (each expert has "what she does"; new price-list menu)
- Staff now have **skills** = the sections she works in (`staff.skills`, a list of station codes). Admin > الخبيرات: tick what she does when you add/edit her, with one-tap presets "خدمات" (everything except the Moroccan bath), select all, clear. The list shows what each one does and, per branch, how many experts cover each section.
- Moroccan bath is its own section (`bath`): only experts who have it ticked can do it or be booked for it. "خدمات" experts never get it.
- Invoice (cashier): the expert drop-downs only list experts who can do at least one service in the cart; the server refuses (400) an expert who can't do any of them. Mixed carts: each expert only has to cover one item.
- Booking capacity is now also checked PER SECTION (needed staff <= experts who have that section), on top of the existing total-staff check: slots, online booking, manual booking, re-activation. A branch with nobody who does the bath shows no bath slots.
- Deactivating, moving or removing a skill from an expert warns (409 `over`) when the remaining experts could not cover bookings already taken, per section.
- `POST /api/staff` without `skills` = "general services" (all sections except bath) so older clients keep working; an empty list or an unknown section code = 400. Existing staff are back-filled the same way at boot.
- New menu: `migrations/0006_menu_and_staff_2026.sql` replaces the old services with the brochure price list (3 baths, 5 facials, 5 pedicure/manicure items incl. VIP combo + duo, 2 fake-nails items), sets the sections (bath, skin, pedi, nails, hair) with chairs per branch, and adds the staff from the notebook with their skills. Old services that old bookings point to are hidden, not deleted. Safe to run twice.
- Tests: 201 + 41 (tests/menu.mjs runs the SQL and checks slots, booking, skills and invoices). Service-worker cache bumped (shell-v5-14).

# v5.13 (capacity, walk-ins, pending holds, multi-staff invoices)
- Staff commission removed completely (form field, API, report column, translations). The old `comm` column stays, unused.
- Services have "staff needed" (1-3). A booking uses that many staff at once; slots, online booking, manual booking and re-activation all count it. A big hair session (colour + blow-dry) can now take 2-3 staff.
- Per-branch "staff kept for walk-ins": online booking never takes the last N staff; salon (manual) bookings can use everyone. Hidden from the public API.
- Pending online bookings expire after `pend_h` hours (default 24, 0 = never) so fake or forgotten bookings cannot block the calendar; cron is now hourly and every booking/slots call also clears stale ones.
- Booking limits: 20/10min per IP (was 5, which hurt shared mobile IPs), per-phone daily limit is a setting (default 6, was 3).
- Invoices accept up to 3 staff; the report splits the sale equally. Old single-staff invoices are back-filled into `order_staff`.
- Deactivating or moving a staff member warns first when future bookings would be left short of staff (override with confirm).
- Re-activating a cancelled booking over capacity returns a clear `cap_full` message.
- FIX: creating a NEW service silently dropped its time window (t_from/t_to) because the INSERT bound too few values.
- Tests: 201 checks. migrations/0005 added. Service-worker cache bumped.

# v5.12 (owner rules)
- Staff commission removed completely (staff form field, API field, Reports "commission due" column, translations). Staff are still chosen at the cashier and Reports still shows sales per staff. The old `comm` DB column is left in place, unused (no migration needed).
- Booking capacity = number of ACTIVE staff in the branch (الخبيرات tab, each staff member now belongs to a branch). Online, manual and re-activated bookings can never exceed it, on top of the per-station chairs. A branch with 0 active staff has no bookable slots (fail-closed): add the staff first.
- Discounts are admin-only (server returns 403 to a cashier; the discount fields are hidden at the cashier). Every discount is written to the audit log (order.discount).
- Booking <-> invoice link: the cashier collects a booking from its list ("تحصيل الحجز"); the invoice stores booking_id, the booking becomes `done` in the same transaction, a booking can be paid once (unique index), only today/past pending/confirmed bookings, the invoice must contain the booked service. `done` can no longer be set by hand; a paid booking cannot be cancelled/changed until the admin voids the invoice (void reopens it as `confirmed`).
- Branches cannot be deleted any more (button removed, DELETE /api/branches answers 403 no_delete). Renaming stays.
- Staff chosen at the cashier must belong to the order's branch; GET /api/staff is filtered per branch for a cashier.
- Stock is restored if the order insert fails for any reason (was only restored for a duplicate client_ref).
- Tests: 172 API checks (was 138) + browser run of the new flows. migrations/0004 added.

# v5 (partial: Batch A, server side)
F-002 setup needs SETUP_TOKEN (404 if unset), atomic first-admin insert, password >=10
F-004 role/branch read from DB per request, users.sv revocation, __Host-s cookie, constant-time compare, SECRET fail-closed, last-admin self-lockout blocked
F-020 status whitelist incl. no_show, 404 on no match
F-021 date/time/phone/name validation on /api/book
F-035 uniform errors (401/403/404/409/429), no internal message leaks
F-040 public/_headers + API security headers
F-041 image magic-byte check, size cap, no SVG, nosniff
F-042 uniform-time login, normalized username
F-043 same-origin + JSON content-type check on writes
F-050 indexes + users.sv (auto at boot; also migrations/0002_indexes.sql)
F-003 GET /api/pending (light endpoint), /api/public cached 60s
app.js: esc() and safeImg() helpers added
F-001 UI: esc() on all DB/user fields in admin/cashier/index, nm() escaped, images via safeImg + quoted src
F-002 UI: public /admin links removed; setup form only at /admin#setup and sends token
F-003 UI: poll() (45-60s, stops when tab hidden, backoff, reload on 401); admin skips refresh while a field is focused
Batch A leftovers: login lockout (5 fails/15min per user+IP), POST /api/me/password (revokes sessions), admin/cashier poll via light GET /api/pending
F-021 validation: normPhone (Arabic digits), cleanName, Cairo-time dates, 60-day horizon, 60-min same-day lead, 30-min grid, ends before closing, active non-product service, honeypot hp
F-022 atomic INSERT with max-concurrency capacity check; fail-closed if station missing; new booking columns + backfill at boot; /api/slots uses same rule; service delete is soft; new branch copies stations
F-023 rate limit (5 bookings/10min/IP, 3/day/phone -> 429). Turnstile NOT implemented
F-024 per-branch open_min/close_min/off_day + closures table (API only, no admin UI)
F-025 wizard: starts at step 1, disabled button while sending, client_ref idempotency, reference number shown, date change resets time, Cairo min/max date, Arabic digits, distinct error messages
F-030 orders: validated qty 1..99 integer, active+existing services only (else 400), method cash|card, <=40 lines; client_ref idempotency (unique index); per-branch sequential receipt_no (counters); server-built receipt used for printing; GET /api/orders/today + reprint from cashier; 80mm print CSS; POST /api/orders/void (admin, reason required), stats exclude void
F-045 audit table: booking status, service save, user save, order void, failed login. Service save validated (price/mins/names)
F-060 fake reviews removed; section and nav link hidden while RV is empty
F-061 demo services/products not seeded on fresh DB unless SEED_DEMO=1
F-031/F-032: GET /api/reports (period: revenue by day/branch/method/cashier, top services, bookings by status, no-show rate, voids); GET /api/export CSV (bookings/orders/customers, formula-injection safe, admin only); GET /api/bookings filters (status, from, to, q, before, limit<=200); admin Reports tab
F-033: shifts last_seen heartbeat via /api/pending; login closes stale open shifts; daily cron closes shifts idle >14h and cleans rate-limit rows
F-034 (partial): delete confirmations, no_show in status selects, Observability enabled
F-047: privacy.html + terms.html (DRAFTS, need owner/legal review), consent checkbox in booking step 4, server rejects booking without consent:true
F-063 (partial): t() falls back to Arabic, nm() falls back to the other language, localStorage.L validated. Duplicate translation keys NOT changed (intended values need owner decision)
F-080 (partial): meta description + OG tags, static Arabic hero text, noindex meta on admin/cashier, robots.txt, custom 404 page. NOT done: JSON-LD, sitemap.xml, canonical, manifest/icons (need real domain/data)
F-081 (partial): removed unused hero.jpg and lucide-static dependency
F-082 (partial): skip link, aria-live on booking errors, modal role=dialog + Esc + focus + safe backdrop click, footer year dynamic

# v5 (partial 2: rest of Batch C)
F-030(7): GET /api/zreport (Z-report): cash/card counts+totals, voided, first/last receipt, per-cashier; cashier = own branch today, admin = any branch/date; printable 80mm from /cashier; audit zreport.view
F-030(9): admin can open /cashier and picks the branch (server requires valid branch_id for admin on orders/today/receipt/zreport; cashiers are always forced to their own branch); admin sidebar link to cashier
F-030: receipt footer "not a tax invoice" note (no tax-compliance claim)
F-030/F-034: admin Sessions tab: receipt no., status, void button with mandatory reason (modal), paging (keyset, 50/page); GET /api/orders keyset (?before, limit<=100)
F-031: dashboard "sessions this month" = appointments in the current Cairo month excluding cancelled; chart = appointments per day (last N days + next 7), not created-date in UTC
F-031/F-032: GET /api/customers (SQL aggregate by phone, search q, no-show count); admin Customers tab no longer derived from last 200 bookings; Bookings tab: status/date/search filters + load more
F-034: toasts (success/error) + act() wrapper: every admin/cashier action shows result, disables the button while sending, handles 401/403/400/409/429/network; global unhandledrejection toast
F-034: service form: save disabled while image uploads, image preview + remove, number min/max/step, element lookups scoped to the modal (no window-id collisions); category whitelist on server (categories remain fixed in code: nails, makeup, hair, skin, wax, spa, product)
F-034: removed dead UI: notification bell, fake Support card, hard-coded "Hello Admin" (now user name), "reports" quick button now opens Reports, Sessions column header fixed
F-082 (partial): cashier product tiles are real <button>s, aria-labels on icon buttons, alt on images

# v5 (partial 3: Batch D rest)
F-062: Settings tab: booking policy (min notice, max days ahead, cancellation window, auto-confirm), general WhatsApp number, Instagram/Facebook links (https only) stored in cfg (s.*); per-branch map link, opening/closing time, weekly day off (UI for the existing API). Policy is enforced by /api/book, /api/slots and the wizard date limit. Auto-confirm creates bookings as confirmed.
F-070: after booking: reference number + "Confirm on WhatsApp" button (wa.me to the branch phone, prefilled text) + link to /b; new public page /b (noindex): lookup by reference + last 4 phone digits, self-cancel inside the cancellation window (GET /api/mybooking, POST /api/mybooking/cancel, rate limited, 404 on mismatch); admin bookings tab: confirmation and reminder wa.me links with ready text (AR/EN) + "Tomorrow's bookings" filter
F-072: manual booking (walk-in/phone) from admin and cashier via POST /api/bookings/manual: same atomic capacity insert, status confirmed, optional note, ignores the minimum-notice rule, still honours opening hours/day off/closures/30-min grid; cashier is forced to own branch; audit booking.manual
F-077: new pending bookings trigger a short beep (after first click on the page), toast and "(n)" in the tab title on admin and cashier
F-082 (partial): login is a real <form> (Enter works, autocomplete username/current-password, aria-labels, role=alert); wizard labels linked with for/id; aria-pressed on time slots and category filters; aria-current=step; manual-booking labels linked. Admin form labels already wrap their inputs (implicitly associated). Contrast: measured the declared palette (body/muted/gold/error text on dark and light surfaces all >= 4.5:1); only the success toast needed a darker green (fixed). Not every ad-hoc inline color was measured.
Tests: wrangler dev --local API tests (orders, void, Z-report, settings, policy, manual booking, self-cancel) and a headless-Chromium run of setup, login, all admin tabs, settings save, manual booking, public booking wizard, /b manage+cancel, cashier as admin, Z-report: 0 JS errors.

# v5 (partial 4: Batch D rest)
F-081: banners/hero/logos converted to WebP (hero 239KB -> 64KB desktop, 34KB mobile; abanner 175 -> 74KB; cbanner 80 -> 26KB; logos 111/118 -> 49/54KB), width/height on logos, logo2 lazy+async, preload of the right hero by screen width, originals removed (hero-wide.jpg kept for the OG image because social crawlers are unreliable with WebP).
F-078: PWA: manifest.webmanifest (site) + cashier.webmanifest (scope /cashier), icons 192/512/maskable, apple-touch-icon, favicon-32, sw.js (shell cache for /cashier; /api/* is never cached or intercepted), registered from the cashier only; _headers: sw.js no-cache.
F-071: admin 'Day schedule' tab: pick branch + date, grid of stations x hours with booking chips (cancelled/no-show hidden), print (A4-friendly).
F-073: customers: note + 'block online booking' per phone (table cust, public /api/book answers 409 like a full slot), POST /api/customers/meta; customers list is hardened (ignores erased rows).
F-047: GET /api/customers/export?phone= (CSV of one customer's bookings), POST /api/customers/erase (needs confirm:true; clears name/phone/note on her bookings, keeps financial rows), setting retain (0-120 months, default 0 = off) + daily cron erasure of finished bookings older than that; all audited (no phone numbers in audit, last 4 digits only).
Tests: worker run in Node with a node:sqlite D1 shim (wrangler was unavailable offline): setup/login/book/customer meta/block/export/erase/settings bounds/retention cron/auth = 20/20 pass; headless Chromium: index (WebP hero loads), admin day tab, customers note+block, settings retain, cashier service worker registers: 0 console errors, 0 failed requests. Not tested: wrangler dev itself, Lighthouse, real printing, iOS install.
Not done (Batch E / needs decisions): F-074 staff + commissions, F-076 discounts/stock/expenses, 14 duplicate translation keys, JSON-LD/sitemap/canonical, backup script, final README/DEPLOY_STEPS, package-lock, FONT-LICENSES move, strict CSP.

# v5 FINAL (Batch E)
Logo: new brand logo (Asset_1.png) -> gold EG monogram for dark UI (admin/cashier/wizard), brown-on-cream favicon/app icons, full lockup kept as logo-full.webp; PWA background color updated.
F-046: scripts/backup.sh + backup.bat (wrangler d1 export), restore steps in README (+ Time Travel pointer; check retention for your plan).
F-048: FONT-LICENSES.txt moved from public/fonts to docs/ (no longer published). Khallab file must stay public (browser needs it); do not share the zip.
F-079: README rewritten (deploy, secrets, domain, backup/restore, Access, owner guide), DEPLOY_STEPS.md, OWNER_TODO.md, .gitignore.
F-040: added object-src 'none' to CSP.
Tests (Node + node:sqlite D1 shim, wrangler unavailable offline): 32 acceptance checks pass: setup token/403/second setup refused, 20 concurrent bookings on the last seat -> 1 ok + 19x409, double-confirm = 1 booking, rejects bad time/03:00/past date/no consent/bad branch/bad service/oversize/non-JSON/cross-site, Arabic digits normalised, '<>' stripped from names, qty 0/1.5/9999 and unknown service -> 400, double pay = 1 order (receipt #1), void lowers Z-report revenue, CSV export, 6th failed login -> 429, cashier cannot call admin API and is locked to own branch. Plus customer tests (20/20) and headless Chromium run (0 console errors, 0 failed requests).
NOT done / decisions: strict CSP (no 'unsafe-inline'): ~95 inline handlers + inline scripts would all need rewriting to event delegation; judged too risky for an optional step, output is escaped (esc/safeImg) and CSP still blocks external scripts/frames. F-074 staff/commissions, F-076 discounts/stock/expenses. 14 duplicate translation keys. JSON-LD/sitemap/canonical (need domain + real data). package-lock.json (needs network: run `npm install` once and commit it). Not run: wrangler dev, Lighthouse, real printer, iOS install, Turnstile (not implemented).

# v5 FINAL (completion pass)
F-063: 14 duplicate translation keys removed (the later line, which was the one actually rendered, was kept -> no visual change).
F-043/F-044 SEO: /robots.txt + /sitemap.xml served by the worker from the request origin (run_worker_first), canonical link and BeautySalon JSON-LD built client-side from real branch data (nothing invented).
F-040 Turnstile: optional, server-verified on POST /api/book when TURNSTILE_SECRET is set; widget loads only when TURNSTILE_SITEKEY is set; CSP allows challenges.cloudflare.com.
F-074: staff table + admin tab (name, commission %, active), staff chosen per sale at the cashier, receipt shows her name, Reports shows sales and commission due per staff.
F-076: cashier discounts (EGP/%) validated server-side (<= subtotal, <= 100%), stored on the order, printed on receipt, reported; expenses (add/list/delete, audited) with net income in Reports; product stock (atomic decrement, 409 when insufficient, restored on void and on failed insert).
Cashier: removed stray duplicated code inside the <script src> tag.
Tests: customers 20/20, acceptance 32/32, new features 28/28 (discounts incl. bounds, staff, stock oversell/void/5-concurrent, expenses, reports, robots/sitemap, auth), Turnstile 5/5 with a mocked siteverify; headless Chromium: admin day/customers/settings/staff/reports + cashier discount/staff/receipt + service worker + JSON-LD/canonical: 0 console errors, 0 failed requests.
NOT done (deliberate): strict CSP without 'unsafe-inline' (about 95 inline handlers in hand-written templates; rewriting them blind is a high regression risk for an optional hardening; current CSP still blocks foreign scripts/frames/objects and all dynamic text is escaped). package-lock.json (needs network: run `npm install` once and commit it). Coupons/packages/loyalty and per-booking staff assignment (not in the original scope; staff is per cashier sale). Not run: wrangler dev, Lighthouse, real printer, iOS install, the real Turnstile widget (needs your keys and a public domain).


# v5.2 (merge: pro v5 + backend v5.1)
Base = pro v5 (staff, discounts, expenses, stock, SEO, Turnstile) + all backend v5.1 fixes by Hagar. Nothing from either side was dropped.
- Bookings PATCH: re-activating a cancelled/no_show booking is capacity-checked (409 if the slot is now full); records status_by/status_at.
- Orders: receipt_no is allocated inside the INSERT (max+1 per branch) + unique index (branch_id,receipt_no) -> no gaps, no duplicates under concurrency. Replaces the counters-table allocation. Stock is still decremented atomically and restored on a duplicate submit or on void.
- /api/orders/today: one query (was 1+50); receipts keep discount and staff name.
- Boot migrations: real failures are logged as `migrate-fail` (duplicate column / already exists are ignored).
- Validation: users (username pattern, name, cashier needs an existing branch, duplicate -> 409, unknown id -> 404, password != username), services (station must exist, image must be /img/*.jpg|png|webp or an uploaded id, integer minutes, unknown id -> 404; products never carry a station), stations (code pattern, names, seats 0..50). Audit rows are written after validation succeeds.
- Rate limits: login is also limited per IP (20 fails/15 min); the per-phone daily booking limit counts only successful bookings (invalid attempts no longer burn a customer's quota).
- Migrations: 0001_init (now includes staff, expenses, discount, staff_id, stock), 0002_indexes (idempotent), 0003_receipt_unique.
- wrangler.toml: comment corrected (SECRET and SETUP_TOKEN are required secrets, the worker does not generate SECRET).
- API.md added and extended with staff, expenses, discount, stock, robots/sitemap, Turnstile.
Tests: 54 integration checks on the merged worker (Node + node:sqlite D1 shim): setup/login, user/station/service validation, booking idempotency, capacity 409 on re-activation, discount + staff on receipts, stock oversell 409 and restore on void, 8 concurrent orders -> contiguous unique receipts, per-user and per-IP login lockout, cashier locked out of admin API, unique receipt index. Frontend scripts pass a syntax check. NOT run: wrangler dev, a real browser, Lighthouse, real printer.


# v5.3 (strict script CSP)
- CSP: `script-src 'self' https://challenges.cloudflare.com` (no 'unsafe-inline'). Inline scripts and every inline event attribute are gone, so injected markup cannot execute script even if an escape was ever missed.
- 4 inline <script> blocks moved to external files: /home.js (index), /admin.js, /cashier.js, /mybooking.js (b.html). Loaded right after /app.js at the same position as before, so execution order is unchanged.
- ~95 inline handlers (onclick/onchange/oninput/onkeydown) replaced by event delegation: markup carries data-click / data-change / data-input / data-keydown = handler name and data-a = JSON arguments (built with esc(JSON.stringify(...)), so values are attribute-escaped). A single dispatcher in app.js walks up from the event target like normal bubbling and runs H[name].call(element, event, args). Handler bodies are the original code unchanged (this/event still work); each is listed in the `H` table at the end of its page script. Dynamic add()/ed() helpers in admin now take a handler name + args instead of a code string.
- sw.js: cache name bumped (shell-v5-2) and /cashier.js added to the offline shell (the cashier page now needs it).
- Kept on purpose: `style-src 'unsafe-inline'` (about 40 style="" attributes and dynamic styles). It does not allow script execution; removing it is a separate, lower-value change.
- Tests: tests/ui (Chromium via Playwright, real CSP header, worker as API): setup/login, every admin tab, service/staff/user modals, settings save, language toggles on all 4 pages, public booking wizard end-to-end (booking stored), cashier add/+/-/remove/pay (exactly 1 order), receipt modal backdrop click, today list, /b; negative control proves an injected inline <script> and an injected onclick are blocked; 0 CSP violations and 0 console errors. API suite (npm test) unchanged: 54/54.
- Logo: replaced with new Eman Gamal EG monogram (gold on dark UI), refreshed app icons/favicon, added img/logo-full(.brown).webp; SW cache v5-3.
- Header/footer/admin/cashier brand text replaced by logo wordmark image (img/wordmark.webp); SW cache v5-4.
- favicon-32.png now transparent.
- PWA: animated splash (sp.js + #sp), install banner Android/iOS (pwa.js), manifest id/bg updated, SW registered on public site; SW cache v5-6.
- Admin: styled confirm dialog for all deletes/cancel/no-show/erase; add-branch removed (API 403); delete-branch button + DELETE /api/branches (guards: last branch, upcoming bookings, active staff); admin bypasses 60s /api/public cache. SW v5-7.
- UI polish: branded login (logo, labels, show/hide password, shake on error), hero CTA + better crop, footer link colors, about heading hierarchy, 44px tap targets, scrollable category pills on mobile, skeleton shimmer + load-error retry, branded 404, /b header fix, card hover. SW v5-8.
- Venue palette (terracotta/burgundy/amber) + photo/arch backgrounds per section; per-service hours (services.t_from/t_to, admin modal); rush hours (settings.rush, caps online bookings per service, 0 = closed); booking times show locked grey slots + seats-left; migration adds 2 columns automatically. SW v5-9.


# v5.11 (logo / favicon / share image pass)
- Source of truth: the supplied logo (brand/Asset_1.png, brown #673D25). Checked every derived file against it: logo-full(.brown), logo, logo2 and wordmark are exact crops/recolours (0 alpha difference), so they were left as they were.
- Favicon: new favicon.ico (16/32/48) + favicon-16.png + favicon-32.png: brown EG monogram on a cream rounded tile (readable on light and dark browser tabs; the old one was a transparent gold 32 px that disappeared on light tabs). /favicon.ico used to 404.
- Icons: apple-touch-icon, icon-192, icon-512 and the maskable icon rebuilt as brown-on-cream (as documented in OWNER_TODO; the files had drifted to gold-on-dark). Maskable keeps the monogram inside the 80% safe zone.
- All 7 pages (index, b, admin, cashier, 404, privacy, terms) now carry the same icon block (+ ?v=6 so browsers drop the old cached icon) and theme-color; privacy/terms had no icon links at all.
- Share image: new og-image.png 1200x630 (the real stacked logo, centred so square WhatsApp crops keep it whole). og:image was a relative path to the hero photo; now og:image (+type/width/height/alt), og:url, og:site_name, og:locale and twitter:image/alt are complete. The worker serves "/" (run_worker_first) and turns og:image/og:url/twitter:image into absolute URLs from the request origin; relative paths stay in the source as a safe fallback.
- JSON-LD: BeautySalon now has `logo` (icon-512.png).
- Header and footer show the EG monogram next to the wordmark (monogram always on the left, also in Arabic/RTL); sizes tuned for desktop and mobile.
- sw.js cache bumped to shell-v5-10 (icon-192 changed).
- brand/Asset_1.png + scripts/build-brand-assets.py added so the icons/OG image can be rebuilt from the logo.
- Tests: npm test 138 checks pass (new: absolute og urls, HEAD, non-HTML/404 passthrough, og-image 1200x630, favicon.ico 3 sizes, every page links icons and every referenced asset file exists). Headless Chromium: home (splash, header, footer), /b, admin and cashier (login + logged in): 0 console errors. NOT run: wrangler dev, real social-network scrape.
