Owner steps, in order (details in README.md):
1. npm install
2. npx wrangler login
3. npx wrangler secret put SECRET        (long random; required)
4. npx wrangler secret put SETUP_TOKEN   (until the first admin exists)
5. npx wrangler deploy
6. Open /admin#setup, create the admin; then: npx wrangler secret delete SETUP_TOKEN
7. Settings tab: policy, WhatsApp, socials, branch phone/map/hours/day off. Add real services. Check Stations.
8. Schedule backups: ./scripts/backup.sh <db-name> (name from: npx wrangler d1 list)
9. Salon already running (v5.14 data)? After step 5 open the site once, then run migrations/0006 (only if not done), 0007 and 0008 as described in README.md (0008 groups the menu into cards with stages).
Optional: Cloudflare Access on /admin*, custom domain, Turnstile (TURNSTILE_SECRET secret + TURNSTILE_SITEKEY var).

Notes
- Migrations are additive and run automatically on the first request after each deploy (also in migrations/0002_indexes.sql for `wrangler d1 migrations apply`).
- Daily cron 02:15 UTC (wrangler.toml): closes stale shifts, cleans rate-limit rows, applies data retention if set. Confirm crons are allowed on your plan.
- Do NOT share this zip: Khallab font is licensed for the salon's site only.
- Never put SECRET/SETUP_TOKEN in files; use `wrangler secret`. For local dev use a .dev.vars file (git-ignored) with SECRET=... and ALLOW_DEV_SECRET only if you know why.
