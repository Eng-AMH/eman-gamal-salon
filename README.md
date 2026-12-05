# Eman Gamal Salon - Cloudflare Workers + D1 (free plan)
Needs Node.js (https://nodejs.org). Windows: double-click `deploy.bat`. Mac/Linux: `./deploy.sh`.
It logs you in to Cloudflare, creates the D1 database, and deploys. Nothing else to configure:
tables, branches, stations, sample services and the session secret are created automatically on first visit.

After deploy open `<your-url>/admin` and create the first admin account right away.
Pages: `/` booking site, `/cashier`, `/admin`.

If your wrangler is older than 4.45: `npx wrangler d1 create salon`, then add `database_id = "..."` under `[[d1_databases]]`.
