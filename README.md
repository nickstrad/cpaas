# Plane Atlas — Control Plane as a Service (UI Prototype)

An interactive, browser-driven UX prototype built with **Vite + React + TypeScript + Tailwind CSS + shadcn/ui + Recharts** to explore the operator experience, CRUD workflows, observability surfaces, and failure modes of **Plane Atlas** (a multi-tenant Control Plane as a Service and reusable Go library) informed by **Tod Golding's *Building Multi-Tenant SaaS Architectures***.

All state persists locally in `localStorage` with a one-click **Reset** button—no backend required.

## Live Prototype (GitHub Pages)

Once GitHub Pages is set to **GitHub Actions** in repository settings (`Settings → Pages → Build and deployment → Source: GitHub Actions`), pushes to `main` automatically deploy to:

`https://nickstrad.github.io/cpaas/`

## What's Inside (10 Views + Per-Page Architecture Rationales)

Every page includes both an inline expandable **Design Note** and a **"Why this view?"** slide-over drawer explaining *why* the view/form is suggested, what it gives the **platform/Go library**, what it gives the **multi-SaaS operator**, and which **Tod Golding** & **Plane Atlas** invariants it maps to.

1. **Situational Overview (`#/overview`)** — Multi-SaaS fleet view (Acme Sandboxes + VaultStore Object Storage + onboarding new SaaS apps), Control Plane vs. Application Plane split banner, and the 6 *Decision-before-scaling* metrics.
2. **Control Planes & Registry (`#/planes`)** — Provision planes with globally unique IDs, Pool/Bridge/Silo isolation tiers, Hosted vs. Embedded Go modes, bootstrap configs, and one-click S3 snapshot compaction.
3. **Tenants & Quotas (`#/tenants`)** — Tenant onboarding, tiering, vCPU/storage/resource quota editors, IdP group claim bindings, and live same-name namespace isolation (`North/build-7` vs. `South/build-7`).
4. **Resources & Schemas (`#/resources`)** — Full tenant-scoped resource CRUD with idempotent `requestID`, incarnation UUIDs, desired vs. observed generations, interactive `Get(scope, key, minRevision)` read-consistency inspector, and vetted schema registration.
5. **Operations & Manifest Chain (`#/operations`)** — 3-stage durability pipeline (`Accepted 202 → Committed S3 CAS HEAD → Applied`), interactive `HEAD → manifest → snapshot + deltas` explorer, and idempotent retry vs. `409 Conflict` payload-mutation testers.
6. **Controllers & Fencing (`#/controllers`)** — External customer-side controllers (KVM pool, Raspberry Pi 5 cluster, S3 bucket policy agent), secret manager references (`sm://...`), fencing epochs, and manual `Observe()` reconciliation.
7. **Observability & Scaling (`#/observability`)** — Per-SaaS latency & throughput charts, Direct CAS vs. Batched Publication comparison, interactive batch-window tuner, tenant-aware metering, and bounded-queue customer telemetry exporters.
8. **Identity & Revocation (`#/identity`)** — OIDC/SAML/IAM provider CRUD, verified claim-to-tenant mappings, cross-tenant resource ID probe simulator, and fail-closed revocation freshness tester.
9. **Chaos & Acceptance Lab (`#/lab`)** — Runnable browser harness for the 5 mandatory first-build failure tests (Isolation, Replay Safety, 2-Writer Quota Race, Cache Wipe & Polling Recovery, and S3 Backpressure / 503 Admission Guard) plus the Two-Platform Abstraction Purity matrix.
10. **UX & Architecture Blueprint (`#/guide`)** — Consolidated page-by-page rationale, Phone/iPad/MacBook form-factor strategy, and implied Go library interface contracts.

## Local Development

```bash
npm install
npm run dev
npm run build
```
