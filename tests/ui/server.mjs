import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { makeDB } from "../shim.mjs";
import worker from "../../src/worker.js";
const PUB = path.resolve(path.dirname(new URL(import.meta.url).pathname),"../../public");
const csp = fs.readFileSync(PUB + "/_headers", "utf8").match(/Content-Security-Policy: (.*)/)[1].trim();
const env = { DB: makeDB(), SECRET: "test-secret-0123456789-abcdefghijklmnopq", SETUP_TOKEN: "tok-123", SEED_DEMO: "1", ASSETS: { fetch: async () => new Response("n/a", { status: 404 }) } };
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const ROUTE = { "/": "index.html", "/admin": "admin.html", "/cashier": "cashier.html", "/b": "b.html", "/privacy": "privacy.html", "/terms": "terms.html" };
http.createServer(async (req, res) => {
  const origin = "http://localhost:8799";
  const u = new URL(req.url, origin);
  if (u.pathname.startsWith("/api/") || u.pathname === "/robots.txt" || u.pathname === "/sitemap.xml") {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const h = new Headers(req.headers); h.set("cf-connecting-ip", "5.5.5.5");
    const r = await worker.fetch(new Request(origin + req.url, { method: req.method, headers: h, body: ["GET", "HEAD"].includes(req.method) ? undefined : body }), env);
    const hd = {}; r.headers.forEach((v, k) => (hd[k] = v));
    res.writeHead(r.status, hd); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  const f = ROUTE[u.pathname] || u.pathname.slice(1);
  let fp = path.join(PUB, f);
  // demo-only photos (SEED_DEMO services use /img/hair.jpg etc.) live in tests/ui/demo-img, not in the deployed public/ folder
  if (!fs.existsSync(fp) && u.pathname.startsWith("/img/")) { const d = path.join(path.dirname(new URL(import.meta.url).pathname), "demo-img", path.basename(u.pathname)); if (fs.existsSync(d)) fp = d; }
  if (!(fp.startsWith(PUB) || fp.includes("/tests/ui/demo-img/")) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end("nf"); return; }
  res.writeHead(200, { "content-type": MIME[path.extname(fp)] || "application/octet-stream", "content-security-policy": csp });
  res.end(fs.readFileSync(fp));
}).listen(8799, () => console.log("up", csp));
