# Unified CI/CD & Path-Routed Homelab System Design (`DockerAZ` + `dashboard-oktaa`)

**Date:** 2026-12-29  
**Status:** Draft for Approval  
**Scope:** Integration architecture between `dashboard-oktaa` (Vercel Control Plane) and `DockerAZ` (Homelab Execution Engine)

---

## 1. Intent & Why

Currently, managing personal projects and self-hosted Homelab services requires switching between multiple tools and subdomains:
- `dashboard-oktaa` manages portfolio, links, and `web.oktaa.my.id/<slug>` static/Vercel path routes.
- `DockerAZ` runs on a low-spec Homelab (`192.168.123.6`, behind Cloudflare Tunnel, no public IP) with its own embedded Svelte UI (`dockeraz.oktaa.my.id`).
- Every deployed Homelab service currently requires manually adding a separate subdomain and port mapping in Cloudflare Tunnel (18+ subdomains).

**Goal:** Unify CI/CD and service management into **`dashboard-oktaa`** (Astryx UI on Vercel Edge) while keeping **`DockerAZ`** as a lightweight, headless Go execution engine on the Homelab, and routing deployed apps cleanly under **`app.oktaa.my.id/<slug>`** with zero per-app Cloudflare Tunnel configuration.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
1. **Single Control Plane (`dashboard-oktaa`):** Manage DockerAZ services, trigger deploys/restarts/stops/rollbacks, view deployment logs, and manage env vars & domains inside `dashboard-oktaa` using Astryx Design.
2. **Low-Spec Homelab Efficiency:** Offload all dashboard UI rendering and static assets to Vercel Edge (`dashboard-oktaa`), and run DockerAZ in lightweight API-only/headless mode (~20–40 MB RAM) with optional **GHCR/Docker Hub prebuilt image pull** so the Homelab CPU does not freeze during builds.
3. **Centralized App Path Routing (`app.oktaa.my.id/<slug>`):** Use **1 Cloudflare Tunnel entry** (`app.oktaa.my.id` → Traefik v3 on `192.168.123.6:80`) so every newly deployed service is automatically reachable at `https://app.oktaa.my.id/<slug>` without adding new Cloudflare Tunnel entries.
4. **Zero-Secret Client Exposure:** Keep `DOCKERAZ_API_URL` and `DOCKERAZ_API_TOKEN` strictly server-side inside Next.js Route Handlers (`/api/dockeraz/...`).

### Non-Goals
- Rewriting DockerAZ from Go to Node.js/TypeScript (Go single binary is strictly lighter for low-spec Homelab hardware).
- Replacing existing `web.oktaa.my.id/<slug>` Worker routing for Vercel/external projects (both `web.oktaa.my.id/<slug>` for external/Vercel apps and `app.oktaa.my.id/<slug>` for Homelab DockerAZ apps coexist cleanly).
- Forcing existing root-domain Homelab tools (e.g., `n8n.oktaa.my.id`, `adguard.oktaa.my.id`) off their dedicated subdomains when they require `/`.

### Anti-Goals
- Serving heavy frontend bundles from the low-spec Homelab over Cloudflare Tunnel.
- Exposing DockerAZ admin tokens or raw SQLite/Docker socket access directly to browser client JS.
- Running `AutoMigrate` or breaking existing DockerAZ SQLite schema (`:3012` production parity).

---

## 3. Constraints

- **Homelab Hardware:** Very low CPU/RAM (`192.168.123.6`); no public IP; reachable only via **Cloudflare Tunnel** (`dockeraz.oktaa.my.id`) and **Tailscale**.
- **Dashboard Stack:** Next.js 16 App Router, TypeScript strict mode, Zod validation, Astryx Design (`@astryxdesign/core`), Bun package manager.
- **Engine Stack:** Go (`DockerAZ` v1.0.4+), SQLite (schema-compatible), Docker Engine socket, Traefik v3, Cloudflare REST API v4, PASETO v4 local tokens.

---

## 4. Approaches Considered

| Approach | How Routing Works | Pros | Cons / Tradeoffs |
|---|---|---|---|
| **1. `app.oktaa.my.id` → 1 Tunnel to Traefik v3 + API Proxy in `dashboard-oktaa` (Chosen)** | 1 Cloudflare Tunnel entry (`app.oktaa.my.id` → `192.168.123.6:80` Traefik). DockerAZ writes `PathPrefix(/<slug>)` (+ optional `StripPrefix`) Traefik labels per service. | **0 Cloudflare changes** per deploy; 1 hop (Tunnel → Traefik → Container); full WebSocket/streaming support; keeps Go footprint tiny. | Requires Traefik v3 listening on `:80` in Homelab. |
| **2. Cloudflare Worker `app.oktaa.my.id/*` → Proxy to per-port Tunnel subdomains** | Worker reads routes and proxies `app.oktaa.my.id/<slug>` to separate Tunnel subdomains. | Reuses `web.oktaa.my.id` Worker pattern. | Still requires creating a new Cloudflare Tunnel subdomain/port for every Homelab service + adds double-hop latency. |
| **3. Keep Unified UI inside DockerAZ (Svelte on Homelab)** | All UI stays in Go embedded Svelte binary on Homelab. | No Next.js proxy needed. | Fails goal #1 (single dashboard in `dashboard-oktaa`) and keeps serving UI assets from slow Homelab. |

**Decision:** **Approach 1** is selected.

---

## 5. System Architecture

```text
User Browser
   ├─► https://oktaa.my.id/deployments (Vercel Edge — Astryx UI)
   │      └─► Next.js Route Handlers (/api/dockeraz/*)
   │             └─► (HTTPS + Server-Side PASETO Token)
   │                    └─► https://dockeraz.oktaa.my.id/api/* (Cloudflare Tunnel -> 192.168.123.6:3012)
   │
   └─► https://app.oktaa.my.id/<slug> (Public App Traffic)
          └─► 1 Cloudflare Tunnel Entry -> http://192.168.123.6:80 (Traefik v3)
                 └─► PathPrefix(/<slug>) [+ StripPrefix] -> Docker Container
```

### Component 1: `dashboard-oktaa` Control Plane
- **New Navigation Section / Page:** `/deployments` (or `/services` under System/Infrastructure in `SideNav`).
- **Server-Side Proxy (`/api/dockeraz/[...path]/route.ts`):**
  - Verifies Firebase admin session (`token` cookie + authorized admin email check) before forwarding.
  - Injects `Authorization: Bearer <DOCKERAZ_API_TOKEN>` from server env (`DOCKERAZ_API_URL`, `DOCKERAZ_API_TOKEN`).
  - Returns redacted service data, deployment history, and streamed/polled logs.
- **UI Capabilities (Astryx Components):**
  - Service list table (name, status badge, deploy mode `GHCR Image` vs `Git Build`, public URL `app.oktaa.my.id/<slug>`, quick actions: Deploy, Stop, Restart, Logs).
  - Create/Edit Service drawer/form (slug, source repo or prebuilt image URL, port, `stripPrefix` toggle, CPU/memory limits, env vars).
  - Deployment Logs & Rollback view.

### Component 2: `DockerAZ` Headless Engine Optimization
- **Headless Mode (`-headless` flag / config):** Skips serving the embedded Svelte SPA on non-API routes when managed by `dashboard-oktaa` (optional fallback retained for emergency local recovery).
- **Prebuilt Image Support (Low-Spec Protection):** Services can specify a registry image (e.g., `ghcr.io/oktaamyid/<app>:latest`) pulled via `docker pull` + container recreate, avoiding heavy `docker build` CPU spikes on the Homelab.
- **Build Resource Guard:** When local build is used, apply configurable `--cpus` and `--memory` limits so existing Homelab containers remain responsive.

### Component 3: `app.oktaa.my.id/<slug>` Routing via Traefik v3
- **Cloudflare Tunnel:** Add a single public hostname `app.oktaa.my.id` → `http://192.168.123.6:80`.
- **Traefik Dynamic Labels (generated by `internal/docker/manifest.go`):**
  - Rule: ``Host(`app.oktaa.my.id`) && PathPrefix(`/<slug>`)``
  - Optional `StripPrefix` middleware (`/<slug>`) enabled by default for standard containers (Laravel, APIs, static sites) and disabled for apps configured with `basePath: "/<slug>"`.
  - Optional custom subdomain override preserved for root-only apps (e.g., `n8n.oktaa.my.id`).

---

## 6. Phased Delivery & Next Steps

1. **Phase A — `dashboard-oktaa` Server Proxy & `/deployments` Read/Lifecycle UI:** Connect `dashboard-oktaa` to `dockeraz.oktaa.my.id` API (list services, deploy/stop/restart, view logs).
2. **Phase B — `DockerAZ` Headless Flag, Prebuilt Image Deploy, & `app.oktaa.my.id/<slug>` Traefik Labels:** Add `-headless`, GHCR image deploy mode, resource limits, and automatic `PathPrefix(/<slug>)` + `StripPrefix` label generation.
3. **Phase C — Interactive WebSocket Console & Rollback UI:** Stream live build logs and container terminal inside `dashboard-oktaa`.

**Next Step (upon approval):** Invoke `superpowers:writing-plans` to produce the step-by-step implementation plan for Phase A and Phase B.
