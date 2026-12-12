# Eman Gamal Beauty Salon (v5.16) - Cloudflare Workers + D1

Booking site (`/`), booking lookup/cancel (`/b`), cashier (`/cashier`, installable), admin (`/admin`).
Vanilla JS, no framework. Runs on the Cloudflare free plan (Workers + D1).

## Deploy (owner)
1. Install Node.js (https://nodejs.org).
2. `npm install`
3. `npx wrangler login`
4. `npx wrangler secret put SECRET` - a long random string (the app refuses to run without it). Keep it; changing it logs everyone out.
5. `npx wrangler secret put SETUP_TOKEN` - any long random string, used once to create the first admin.
6. `npx wrangler deploy` (creates the D1 database on first deploy; tables are created/updated automatically on the first request).
7. Open `https://<your-url>/admin#setup`, enter the setup token, create the admin (password >= 10 characters).
8. Delete the token: `npx wrangler secret delete SETUP_TOKEN`.
9. In /admin > Settings fill the booking policy, WhatsApp and social links, and each branch's phone, map link, hours and day off. Add your real services, and check Stations (chairs per branch).

Windows: `deploy.bat`. Mac/Linux: `./deploy.sh` (login + deploy only; secrets are step 4-5).

## Custom domain
Cloudflare dashboard > Workers & Pages > your worker > Settings > Domains & Routes > Add custom domain. Then add the domain to `OWNER_TODO.md` items (sitemap/canonical/JSON-LD).

## Day-to-day
- Cashiers: `/cashier`. Chrome/Edge > Install gives an app icon (only the screen is cached, orders need internet).
- Z-report (end of day): cashier screen > "Z" button. It is a printout of the system's records, not a cash count and not a tax report.
- Customers: Customers tab has note, block online booking, export one customer's data (CSV), erase one customer's name/phone.
- Data retention: Settings > retention months (0 = off).
- Reports/exports: Reports tab (CSV for bookings, orders, customers), discounts, expenses (add them there) and net income, staff sales.
- Staff: 'الخبيرات' tab. Each staff member belongs to a branch and the number of ACTIVE staff is the maximum number of bookings at the same time in that branch. Each expert has a list of what she does (tick it when you add her): she only appears at the cashier for those services, and only counts toward online booking for those sections. 'خدمات' = everything except the Moroccan bath. Pick her at the cashier when selling. Discounts are admin-only (log in to /cashier as admin). Booking payment: cashier > bell icon > "تحصيل الحجز"; product stock is set in the service form and in the service form.

## Loading the price list and staff (v5.14, once)
After deploying: open the site once, then run `migrations/0006_menu_and_staff_2026.sql` (D1 console in the Cloudflare dashboard, or `npx wrangler d1 execute eman-gamal-salon-db --remote --file migrations/0006_menu_and_staff_2026.sql`). It replaces the old services with the brochure menu, sets the sections and chairs, and adds the staff with what each one does. Then check Admin > Stations (chairs) and Admin > الخبيرات.

## Look & content files (v5.15)
- `public/theme.css`: colours, photos (`--img-hero`, `--img-about`...), sizes, spacing. The only file to touch to restyle.
- `public/content.js`: texts (Arabic|English), logos, order/visibility of sections, features, reviews. Real reviews only.
- Services, prices, stages and categories: Admin > Services (and its Categories panel). Photos of services: upload in the service form.

## Grouping the menu into cards with stages (v5.15, once, optional)
After deploying: open the site once, then run `migrations/0008_group_menu.sql` (same way as 0006: D1 console or `npx wrangler d1 execute eman-gamal-salon-db --remote --file migrations/0008_group_menu.sql`). Needs 0006 and 0007 done first. Back up before.

## Backup and restore
- Export: `./scripts/backup.sh <database-name>` (find the name with `npx wrangler d1 list`). Windows: `scripts\backup.bat <name>`. Do it weekly at least. Service images are stored inside the database, so the file grows with the number of photos. Keep the file private: it has phone numbers and password hashes.
- Restore into a NEW database: `npx wrangler d1 create salon-restore`, then `npx wrangler d1 execute salon-restore --remote --file backups/<file>.sql`, then point the `[[d1_databases]]` entry in `wrangler.toml` to it (`database_name`, `database_id`) and deploy.
- D1 also has Time Travel (point-in-time restore); check the retention period for your plan in the Cloudflare docs: `npx wrangler d1 time-travel info <name>`.

## Optional hardening
- Cloudflare Access in front of `/admin*` and `/api/users`, `/api/settings`, `/api/export` (Zero Trust, free for small teams).
- Turnstile for public booking is supported but off by default: `npx wrangler secret put TURNSTILE_SECRET` + var `TURNSTILE_SITEKEY`. Without it the booking form still has a honeypot plus per-IP and per-phone rate limits.

## Notes
- The Khallab font is licensed for this site only. Never share this project/zip. Licenses: `docs/FONT-LICENSES.txt` (the font file itself must stay in `public/fonts/` to be served).
- Privacy page is a draft: have it reviewed by a lawyer. The terms text is written in Admin > Settings > Booking terms.
- Files: `CHANGELOG.md` (what changed), `DEPLOY_STEPS.md`, `OWNER_TODO.md` (data you still need to provide).
- Brand: the source logo is `brand/Asset_1.png` (not published). `python3 scripts/build-brand-assets.py` regenerates the favicon, app icons and `og-image.png` from it. The home page (`/`) is served through the worker so that `og:image`/`og:url` become absolute URLs.

## Tests
`npm test` runs 172 API integration checks against the worker using a Node `node:sqlite` stand-in for D1 (Node 22+). It does not replace a staging run with `wrangler dev`.

`tests/ui` holds the browser checks (needs `pip install playwright` + Chromium): start `node --experimental-sqlite tests/ui/server.mjs`, then run `python3 tests/ui/ui.py` and `python3 tests/ui/ui2.py` (restart the server between runs: each starts from an empty database).

## Security note: CSP
The site sends `script-src 'self'` (plus Cloudflare Turnstile): no inline scripts or inline event handlers. New buttons must use `data-click="name"` (+ `data-a` JSON args) and a handler in the page's `H` table, never `onclick=`. Styles still allow inline `style=`.
