# Biolane Docker V18 â€” local preparation only

This is **not** a VPS deployment recipe yet. The local Compose project is bound only to `127.0.0.1:3100`. No WordPress, database, public domain, HTTPS, or reverse proxy is configured by this package.

## Test on Windows with Docker Desktop

From the project root:

```powershell
docker version
docker compose -f compose.biolane.local.yaml config
docker compose -f compose.biolane.local.yaml up --build -d
docker compose -f compose.biolane.local.yaml ps
(Invoke-WebRequest http://localhost:3100/ -UseBasicParsing).StatusCode
```

Expected: HTTP 200 on the local homepage; `/test-wordpress` and a WordPress-only preview product should be 404 with `NODE_ENV=production`. Also check `http://localhost:3100/robots.txt` for `Disallow: /` before launch. The catalog may still show **provisional** content: do not publicly expose it yet.

Inspect logs: `docker compose -f compose.biolane.local.yaml logs --tail 80 nextjs`

Stop: `docker compose -f compose.biolane.local.yaml down`

## Before Coquette VPS deployment

- Ask the VPS admin about the reverse proxy (Traefik / Caddy / Nginx), Docker networks, memory/disk, existing occupied ports, firewall, deployment workflow, and backups.
- Use a **separate project and network**; do not bind to 0.0.0.0 or change Coquette services.
- Protect any review environment with real authentication or IP restrictions; `noindex` is not access control.
- Keep `BIOLANE_SEO_READY=false`, Resend disabled, and nonapproved demo products inaccessible.
- Configure WordPress independently later. `biolane-cms.local` on your Windows PC is not accessible from the VPS.
- Add HTTPS, domain DNS, health checks, and secret management with the admin. Recheck `npm audit` and build before launch.

References: https://nextjs.org/docs/app/api-reference/config/next-config-js/output and https://docs.docker.com/guides/nextjs/
