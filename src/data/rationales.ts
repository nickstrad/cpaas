import type { NavPageId } from '@/types/atlas'

export interface PageRationale {
  pageId: NavPageId
  title: string
  subtitle: string
  whyThisView: string
  platformValue: string[]
  userValue: string[]
  goldingPatterns: string[]
  goInterfaces: string[]
  formAndUxDecisions: Array<{ element: string; why: string }>
}

export const PAGE_RATIONALES: Record<NavPageId, PageRationale> = {
  overview: {
    pageId: 'overview',
    title: 'Situational Overview & Fleet Command',
    subtitle: 'Multi-SaaS situational awareness separating Control Plane management health from Application Plane workload continuity.',
    whyThisView:
      'When an operator owns multiple SaaS products on Plane Atlas (such as Acme Sandboxes and VaultStore), the first question during an incident—especially on a phone or iPad—is: "Are customer workloads still running, or is only the control plane degraded?" This view surfaces the Control Plane vs. Application Plane split immediately alongside the exact "Decision before scaling" metrics from the Plane Atlas spec.',
    platformValue: [
      'Validates that the hosted registry can aggregate health across heterogeneous SaaS apps without domain-specific coupling.',
      'Keeps the six "Decision before scaling" measurements (oldest pending, commit latency, apply latency, cache lag, CAS conflicts, PUTs/cmd) front and center so scaling choices remain evidence-driven.',
      'Exposes backpressure and admission-control status before Redpanda retention or S3 availability turns into silent data loss.',
    ],
    userValue: [
      'One-glance multi-SaaS situational awareness across phone, iPad, and MacBook without digging into individual clusters.',
      'Immediate reassurance about workload blast radius: builds and bucket PUT/GET traffic stay green even if a control plane writer pauses.',
      'Fast scope switching from Fleet-wide view down to a specific SaaS app and plane (e.g., Acme / prod).',
    ],
    goldingPatterns: [
      'Control Plane vs. Application Plane separation (Tod Golding Ch. 3)',
      'Cross-tenant operational cockpit & noisy-neighbor triage (Ch. 11)',
      'Tenant-aware health vs. infrastructure health distinction',
    ],
    goInterfaces: [
      'Registry.ListPlanes(orgID) → []PlaneSummary',
      'Plane.Health() → {AdmissionOpen, HeadRev, CacheRev, OldestPendingMs}',
      'Telemetry.SnapshotMetrics(planeID) → ScalingMetrics',
    ],
    formAndUxDecisions: [
      {
        element: 'Global SaaS & Plane Scope Switcher (Top Bar)',
        why: 'Lets a single operator manage multiple SaaS apps and jump between Fleet view and a single plane without losing their active navigation tab.',
      },
      {
        element: 'Control Plane vs. Application Plane Status Banner',
        why: 'Reinforces the core AWS SaaS architecture invariant: existing Firecracker sandboxes or S3 traffic keep running during a management outage.',
      },
      {
        element: 'Create SaaS App Modal right from Fleet Command',
        why: 'Lets you model onboarding a third SaaS product (e.g. a Managed Postgres or Edge Queue SaaS) to verify the UX stays domain-agnostic.',
      },
    ],
  },

  flows: {
    pageId: 'flows',
    title: 'User Flows, Boundary Diagram & Screen Map',
    subtitle: 'Visual guide showing strictly what Plane Atlas owns (Control Plane only) and how each user persona navigates these screens.',
    whyThisView:
      'Control-plane platforms have many moving parts—registry, tenants, schemas, commit chains, external controllers, and telemetry. Without a visual mental model, it is easy to lose track of why a screen exists or confuse external customer controllers with Plane Atlas running customer workloads. This view anchors the entire prototype with an explicit CPaaS boundary diagram and clickable role-based journey diagrams.',
    platformValue: [
      'Draws an unmistakable architectural line: Plane Atlas is strictly a Control Plane as a Service—it never hosts or executes customer workloads.',
      'Validates end-to-end user journeys across screens before writing backend APIs so no orphaned or redundant views sneak into the product.',
      'Separates the four distinct consumers of the platform (SaaS Founder, End-Tenant API Caller, On-Call SRE, and Go Core Implementer) so API and UI boundaries stay crisp.',
    ],
    userValue: [
      'Eliminates "where do I click next?" friction by showing the exact sequence of screens for onboarding, day-to-day ops, incident triage, and backend verification.',
      'Every diagram node is clickable, turning the documentation into a live launchpad into the prototype.',
      'Makes the prototype easy to walk through with teammates or design partners on a phone, iPad, or MacBook.',
    ],
    goldingPatterns: [
      'Strict Control Plane vs. Application Plane responsibility boundary (Tod Golding Ch. 3)',
      'Role-based SaaS Control Plane journeys (Provider Admin vs. Tenant User vs. SRE)',
      'Multi-product onboarding workflow',
    ],
    goInterfaces: [
      'Control Plane API (Hosted/Embedded): Submit / Get / Operation',
      'External Controller Handshake (Customer-Hosted): PullIntent / SubmitObservation',
      'Zero Data-Plane Coupling: Workloads never proxy through Plane Atlas',
    ],
    formAndUxDecisions: [
      {
        element: 'Explicit CPaaS Boundary Diagram at Top',
        why: 'Answers immediately why external controllers appear in the console: Plane Atlas tracks their scoped pull/observe handshake, never runs their workloads.',
      },
      {
        element: 'Persona Switcher Tabs with Clickable Step Nodes',
        why: 'Lets each stakeholder trace only the screens relevant to their job and jump straight into any live screen from the diagram.',
      },
      {
        element: 'Lifecycle Screen Map (Setup → Operate → Debug & Verify)',
        why: 'Groups all screens by operational cadence so first-time users know where to start.',
      },
    ],
  },

  planes: {
    pageId: 'planes',
    title: 'Control Planes & Hosted Registry',
    subtitle: 'Provisioning, isolation boundaries, deployment modes, HEAD pointers, and snapshot compaction.',
    whyThisView:
      'Plane Atlas exists both as an embeddable Go library and as a hosted Control Plane as a Service. Operators need a concrete registry screen to provision planes with globally unique IDs, choose between shared logical isolation and dedicated workers/stores, inspect bootstrap recovery configs, and manage S3 manifest chain compaction.',
    platformValue: [
      'Defines the exact metadata the Hosted Registry must persist in its own independently bootable bootstrap config before any customer plane starts.',
      'Makes the commercial boundary tangible: what embedded Go users self-host vs. what hosted customers pay for (recovery, upgrades, compaction, dedicated failure boundaries).',
      'Surfaces per-plane Redpanda partition checkpoints and low watermarks so shared partitions never advance past unfinished records.',
    ],
    userValue: [
      'Clean CRUD to spin up prod/staging planes per SaaS app and upgrade a high-value plane from shared logical isolation to dedicated worker/store boundaries.',
      'One-click snapshot compaction when a plane’s delta chain grows long, while visually confirming active-reader object preservation.',
      'Quick toggle for admission control or maintenance pauses from tablet or desktop.',
    ],
    goldingPatterns: [
      'Pool, Bridge, and Silo deployment/isolation tiers (Tod Golding Ch. 5–6)',
      'Control plane onboarding & tenant/plane provisioning registry',
      'Blast-radius isolation via dedicated compute/storage boundaries',
    ],
    goInterfaces: [
      'StateStore.PublishHead(planeID, expectedETag, manifest) → (newETag, error)',
      'StateStore.CompactSnapshot(planeID, upToRev) → SnapshotRef',
      'CommandLog.LowWatermark(partition) → Offset',
    ],
    formAndUxDecisions: [
      {
        element: 'Globally Unique Plane ID (pln_<slug>_<env>_<rand>)',
        why: 'Prevents cache key, receipt, or S3 prefix collisions across customers and regions even when two companies both name their plane "prod".',
      },
      {
        element: 'Deployment Mode selector (Hosted Shared / Dedicated / Embedded Go)',
        why: 'Clarifies which planes are managed by the hosted registry vs. registered for observability while running embedded in a customer binary.',
      },
      {
        element: 'Bootstrap Config Reference field',
        why: 'Reminds operators and builders that the registry and storage-plane control store must boot independently of the workload storage they manage.',
      },
    ],
  },

  tenants: {
    pageId: 'tenants',
    title: 'Tenants, Tiers & Quota Budgets',
    subtitle: 'Multi-tenant onboarding, tier-based isolation, quota reservation pressure, and tenant-scoped metering.',
    whyThisView:
      'In Tod Golding’s SaaS architecture, tenant onboarding, tiering, and throttling are primary control plane responsibilities. In Plane Atlas, every resource, receipt, cache key, and controller credential is tenant-scoped. This view makes tenant boundaries and quota utilization concrete so operators can onboard tenants, adjust limits, and spot quota races before customers file tickets.',
    platformValue: [
      'Clarifies the exact tenant context (`planeID + tenantID`) injected into every `Submit`, `Get`, and `Operation` call.',
      'Demonstrates why quotas must be enforced inside the deterministic `Reduce` loop at commit time rather than optimistically at the API edge.',
      'Connects tier definitions (Free/Pool, Growth/Bridge, Enterprise/Silo) to metering and noisy-neighbor throttling controls.',
    ],
    userValue: [
      'Full tenant lifecycle CRUD (onboard, edit quotas, suspend/resume, remove) with immediate visual feedback on vCPU, storage, and resource count budgets.',
      'Highlights identical resource names across tenants (e.g., North and South both owning `Sandbox / build-7`) to build confidence in tenant isolation.',
      'Responsive card layout on phones so an on-call engineer can bump an enterprise tenant’s vCPU quota in 10 seconds.',
    ],
    goldingPatterns: [
      'Tenant Onboarding & Lifecycle Management (Tod Golding Ch. 4)',
      'Tiering, Throttling & Noisy Neighbor Prevention (Ch. 9)',
      'Tenant-scoped Metering & Billing Attribution (Ch. 12)',
    ],
    goInterfaces: [
      'Scope{OrgID, PlaneID, TenantID, Subject, Claims}',
      'Reduce(state, command) → (nextState, QuotaApproved | QuotaRejected)',
      'Metering.RecordUsage(scope, resourceKind, units, window)',
    ],
    formAndUxDecisions: [
      {
        element: 'Explicit Tenant Quota Editor (vCPU / Storage GB / Max Resources / RPM)',
        why: 'Maps directly to the deterministic quota checks run by the bounded batch writer during `Reduce`.',
      },
      {
        element: 'IdP Group Claim binding field in Onboarding Form',
        why: 'Enforces Plane Atlas’s rule that tenant membership is derived from verified identity claims, never trusted from a raw resource ID.',
      },
      {
        element: 'Same-Name Collision Callout (North vs. South build-7)',
        why: 'Visually proves the core multi-tenant invariant that resource names are unique only within `(planeID, tenantID, kind)`.',
      },
    ],
  },

  resources: {
    pageId: 'resources',
    title: 'Scoped Resources, Incarnations & Schema Registry',
    subtitle: 'CRUD over domain-agnostic resources, generation reconciliation, incarnation UUIDs, and minRevision read checks.',
    whyThisView:
      'Plane Atlas separates core control-plane durability from domain-specific resource semantics. This view combines two critical surfaces: (1) a live CRUD inventory of scoped resources showing desired vs. observed generations and incarnation UUIDs, and (2) the vetted Schema & Policy Registry that lets a platform add a second SaaS resource (e.g. Bucket alongside Sandbox) with zero changes to the core publisher.',
    platformValue: [
      'Tests the domain-agnostic abstraction directly: Firecracker Sandboxes and Storage Buckets share the exact same table, generation model, and submission pipeline.',
      'Makes `incarnationId` visible so engineers never forget why a delayed `Delete` from an old VM cannot destroy a newly created replacement with the same name.',
      'Includes an interactive `Get(scope, key, minRevision)` inspector demonstrating read-your-writes consistency against the in-memory manifest cache.',
    ],
    userValue: [
      'Full CRUD with realistic idempotency: every Create/Update/Delete generates a scoped `requestID` and walks visibly through Accepted → Committed → Applied.',
      'Immediate visibility into stuck reconciliation (`desiredGen > observedGen`) and whether a failed launch is still holding its quota reservation.',
      'Self-service vetted schema registration to prototype new SaaS resource types without touching backend code.',
    ],
    goldingPatterns: [
      'Control Plane Resource Modeling & Extensibility',
      'Tenant-scoped Resource Isolation & Provisioning State Machine',
      'Multi-product SaaS Control Plane reuse',
    ],
    goInterfaces: [
      'Submit(scope, requestID, command) → operationID',
      'Get(scope, resourceKey, minRevision) → (resource, revision)',
      'ResourceExtension: Reduce(state, cmd) / Ensure(scope, key, spec, gen) / Delete(scope, key, gen)',
    ],
    formAndUxDecisions: [
      {
        element: 'Scoped Request ID (Idempotency Key) input in Create/Update forms',
        why: 'Teaches API callers and UI builders that retries MUST reuse the same scoped request ID + payload, and reusing an ID with a different payload must fail.',
      },
      {
        element: 'Desired Gen vs. Observed Gen badge pair + Incarnation UUID',
        why: 'Separates "the control plane committed your intent" from "the customer controller actually converged the target infrastructure".',
      },
      {
        element: 'Interactive minRevision Read Consistency Inspector',
        why: 'Lets operators test how the read path behaves when asking for `r42` while the in-memory view is still at `r41` (wait/refresh vs. pending).',
      },
    ],
  },

  operations: {
    pageId: 'operations',
    title: 'Operations Ledger & Manifest Commit Chain',
    subtitle: 'Tracing Accepted (Redpanda 202) → Committed (S3 Conditional HEAD) → Applied (Controller Observation).',
    whyThisView:
      'In a distributed control plane, callers ask three distinct questions: "Did you receive my request?", "Did I win the quota race?", and "Is my sandbox actually ready?" Collapsing those into one status hides failure modes. This view visualizes the 3-stage durability pipeline, lets you inspect the S3 HEAD → Manifest → Snapshot + Delta chain, and lets you test idempotent retries and payload mismatch rejections live.',
    platformValue: [
      'Makes the exact storage architecture inspectable: `planes/prod/HEAD → manifest/r42-uuid → snapshot/r40 + delta/r41 + delta/r42`.',
      'Separates final committed decisions (Approved / Rejected) from asynchronous execution state (Provisioning / Ready / Blocked).',
      'Demonstrates deduplication window semantics: identical retry returns the original receipt; mutated payload with same `requestID` is rejected.',
    ],
    userValue: [
      'Crystal-clear audit trail for debugging "why was my sandbox rejected?" or "why did my request time out after HEAD publish?"',
      'Interactive "Retry Same Payload" vs. "Retry Mutated Payload" buttons make idempotency behavior self-explanatory.',
      'Clickable manifest nodes show ETag CAS transitions and consumed Redpanda offsets for incident postmortems.',
    ],
    goldingPatterns: [
      'Asynchronous tenant provisioning & durable command orchestration',
      'Auditability & tenant-scoped operational receipts',
      'Idempotent SaaS control plane APIs',
    ],
    goInterfaces: [
      'Operation(scope, operationID) → (decision, revision, observedGeneration)',
      'CommandLog.Append(planePartition, record) → (offset, replicatedAck)',
      'StateStore.PutImmutable(key, blob) & ConditionalPutHead(prevETag, manifestRef)',
    ],
    formAndUxDecisions: [
      {
        element: '3-Stage Visual Pipeline Tracker (Accepted → Committed → Applied)',
        why: 'Maps 1-to-1 to the three answers in the Plane Atlas spec so support engineers and customers never confuse a 202 ack with a ready VM.',
      },
      {
        element: 'Interactive Manifest Chain Explorer',
        why: 'Visualizes how cold rebuilds and disposable caches reconstruct the entire plane state strictly from immutable S3 objects.',
      },
      {
        element: 'Idempotent Retry & Payload Conflict Simulator buttons',
        why: 'Validates receipt lookup after post-publish timeouts and enforces strict rejection of mismatched requestID reuse.',
      },
    ],
  },

  controllers: {
    pageId: 'controllers',
    title: 'External Controller Handshake & Fencing',
    subtitle: 'Customer-hosted controllers (outside Plane Atlas) pulling committed intent with narrowly scoped credentials and fencing epochs.',
    whyThisView:
      'Plane Atlas explicitly avoids running arbitrary customer Go plugins inside shared hosted workers. Instead, customers run lightweight controllers near their infrastructure (a Raspberry Pi cluster, KVM hosts, or storage edge nodes) using narrowly scoped credentials. This view manages those external controllers, their credential secret references, hardware compatibility checks, and fencing epochs before replacing unreachable workloads.',
    platformValue: [
      'Enforces the clean trust boundary: shared workers run only deterministic vetted schemas, while external effects happen exclusively inside customer controllers.',
      'Models fencing tokens/epochs so a controller never replaces an unreachable Firecracker VM until the old owner is proven unable to perform exclusive work.',
      'Provides manual observation callbacks (`Observe` / `Ensure`) in the prototype so you can step through reconciliation without a live cluster.',
    ],
    userValue: [
      'Register, rotate scoped credentials, drain, or fence customer-side controllers per SaaS app and plane.',
      'Quickly spot when a Raspberry Pi management controller or KVM worker falls behind `HEAD` revision or loses heartbeat.',
      'Clear visibility into which controller owns which resource kinds and whether KVM/image compatibility checks passed.',
    ],
    goldingPatterns: [
      'Application Plane / Data Plane isolation & customer-side execution (Tod Golding Ch. 3)',
      'Least-privilege scoped workload credentials',
      'Distributed reconciliation & split-brain safety',
    ],
    goInterfaces: [
      'Controller.PullIntent(scope, sinceRevision) → []DesiredResource',
      'Controller.Observe(scope, key) → ActualState',
      'Controller.SubmitObservation(scope, key, incarnationID, observedGen, status)',
    ],
    formAndUxDecisions: [
      {
        element: 'Secret Manager Reference (sm://...) instead of raw API key display',
        why: 'Follows Plane Atlas security hygiene: credentials stay in a secret manager and the control plane only stores references.',
      },
      {
        element: 'Fencing Epoch counter & Fence Controller action',
        why: 'Surfaces the Firecracker sandbox requirement to establish old-owner exclusivity loss before scheduling a replacement.',
      },
      {
        element: 'Simulate Controller Reconcile action',
        why: 'Lets you manually advance `provisioning` resources from `Committed` to `Applied` (`observedGen == desiredGen`) to test the UX loop.',
      },
    ],
  },

  observability: {
    pageId: 'observability',
    title: 'Per-SaaS Observability, Scaling & Telemetry Exporters',
    subtitle: 'Decision-before-scaling benchmarks, tenant-aware metering, and non-blocking customer telemetry exporters.',
    whyThisView:
      'Tod Golding emphasizes that SaaS observability must be tenant-aware—aggregate infrastructure metrics hide a single noisy tenant. Meanwhile, Plane Atlas requires measuring specific commit/apply metrics before prematurely sharding a plane, AND routing redacted telemetry to customer endpoints via bounded queues that never stall commits or drop required audit records.',
    platformValue: [
      'Directly visualizes the "Decision before scaling" experiment: Direct Conditional-Write baseline vs. Batched Publication (PUTs/cmd vs. batch wait latency).',
      'Models bounded exporter queues so teams remember that an unreachable Datadog/OTLP endpoint must shed non-audit telemetry gracefully rather than stalling the writer.',
      'Attributes API traffic, quota rejections, and usage costs per tenant and per SaaS app.',
    ],
    userValue: [
      'Compare observability per SaaS app (Acme Sandboxes vs. VaultStore) or drill into a specific plane’s commit/apply latency and cache lag.',
      'Full CRUD to attach, configure redaction fields on, or pause customer telemetry exporters.',
      'Interactive batch-window tuning preview showing how low-volume planes benefit from shorter windows or immediate flush.',
    ],
    goldingPatterns: [
      'Tenant-Aware Observability, Metrics & Logging (Tod Golding Ch. 11)',
      'Tenant Cost & Usage Attribution (Ch. 12)',
      'Data-driven sharding and scaling decisions',
    ],
    goInterfaces: [
      'Telemetry.Export(scope, redactedEvent) → non-blocking bounded enqueue',
      'AuditSink.AppendRequired(scope, receipt) → durable guarantee',
      'Metrics.ComparePublishMode(directCAS vs batchedWindow)',
    ],
    formAndUxDecisions: [
      {
        element: 'Direct CAS vs. Batched Publication Comparison Chart',
        why: 'Operationalizes the spec’s advice to measure real latency and S3 PUT amplification before splitting a plane into shards.',
      },
      {
        element: 'Exporter Bounded Queue Fill Meter + "Audit Required" Flag',
        why: 'Demonstrates backpressure isolation: non-audit metrics may drop when full, while commits never stall and required audit sinks stay protected.',
      },
      {
        element: 'Redaction Field Pills (e.g. token, secret, ip_raw)',
        why: 'Makes PII/secret redaction an explicit, auditable configuration on every customer telemetry destination.',
      },
    ],
  },

  identity: {
    pageId: 'identity',
    title: 'Identity Federation, Scoped Access & Revocation',
    subtitle: 'OIDC/SAML claim verification, tenant membership derivation, and fail-closed revocation freshness checks.',
    whyThisView:
      'In a multi-tenant control plane, security failures happen when authorization relies on trusting a resource ID or serving a stale cached permission after revocation. This view lets operators connect IdPs per SaaS app, map issuer/audience/subject claims to tenant scopes, and interactively test both cross-tenant denial and fail-closed revocation freshness.',
    platformValue: [
      'Validates the `Identity` provider interface: verifying issuer, audience, and subject, then deriving tenant membership server-side.',
      'Makes the fail-closed revocation rule unmistakable: when freshness cannot be established for a revocation-sensitive action, Plane Atlas denies rather than serving stale cache.',
      'Keeps client secrets out of plane state by storing only secret manager references.',
    ],
    userValue: [
      'CRUD for OIDC/SAML/IAM providers and tenant claim-to-role mappings per SaaS app.',
      'Built-in Access & Revocation Simulator so operators can test "What happens if Tenant South requests North’s `build-7`?" or "What if cache freshness expires?"',
      'Clear audit of credential references and revocation TTL windows.',
    ],
    goldingPatterns: [
      'SaaS Identity & Tenant Context Injection (Tod Golding Ch. 7)',
      'Tenant Isolation Enforcement at every layer (Ch. 8)',
      'Zero-trust cross-tenant authorization',
    ],
    goInterfaces: [
      'Identity.Verify(token) → VerifiedClaims{Issuer, Audience, Subject, Groups}',
      'Policy.Authorize(claims, scope, action, requireFreshness) → Allow | DenyFailClosed',
      'SecretStore.Resolve(ref) → EphemeralCredential',
    ],
    formAndUxDecisions: [
      {
        element: 'Cross-Tenant Resource Probe Simulator',
        why: 'Lets you verify live that knowing another tenant’s exact resource ID (`North / Sandbox / build-7`) yields zero access.',
      },
      {
        element: 'Revocation Freshness Toggle (Fresh vs. Unverifiable Cache)',
        why: 'Demonstrates Plane Atlas’s strict fail-closed guarantee on revocation-sensitive actions (like rotating keys or deleting a tenant).',
      },
      {
        element: 'Claim-to-Tenant Role Mapping CRUD',
        why: 'Shows how customer IdP groups cleanly map into Plane Atlas tenant scopes without hardcoding customer auth logic into the core.',
      },
    ],
  },

  lab: {
    pageId: 'lab',
    title: 'Chaos & First-Build Acceptance Lab',
    subtitle: 'Interactive browser harness for the 5 Plane Atlas failure tests and the two-platform abstraction check.',
    whyThisView:
      'The Plane Atlas spec wisely says: build one plane, two tenants, one log partition, a conditional-write store, and a disposable cache—and prove five failure invariants plus a two-platform acceptance test before scaling. This interactive Lab turns those exact engineering acceptance tests into runnable UI simulations that mutate the live prototype state and emit step-by-step protocol traces.',
    platformValue: [
      'Directly models the 5 mandatory correctness tests: Isolation, Replay Safety, Quota Safety (CAS race), Cache Loss & Polling Recovery, and Storage Backpressure / Log Gap.',
      'Provides a live "Abstraction Purity Check" verifying Firecracker Sandbox and Object Storage Bucket share 100% of core publisher/log/cache invariants with zero domain `switch` statements.',
      'Serves as a living executable spec that engineers can hand to backend implementers when building the Go library.',
    ],
    userValue: [
      'Builds deep intuition for how the control plane behaves under real failures—not just happy-path screenshots.',
      'Lets stakeholders trigger a quota race or object-store outage and watch the rest of the UI (Overview, Operations, Resources) react in real time!',
      'One-click "Reset Prototype State" restores clean seed data anytime.',
    ],
    goldingPatterns: [
      'Automated Tenant Isolation Verification (Tod Golding Ch. 8)',
      'Control Plane Resilience & Graceful Degradation',
      'Chaos testing noisy-neighbor & partial-outage scenarios',
    ],
    goInterfaces: [
      'TestIsolation(northScope, southScope, sameKey, sameReqID)',
      'TestQuotaRace(writerA, writerB, lastTwoVCPUs) → 1 Approved, 1 Rejected',
      'TestCacheLossAndPollingRecovery(plane, minRevision)',
      'TestBackpressureAndLogGap(storeDown, boundedQueue)',
    ],
    formAndUxDecisions: [
      {
        element: 'Live State-Mutating Failure Simulators',
        why: 'Instead of static text, running a test actually writes operations, triggers CAS conflicts, or pauses S3 admission across the whole app.',
      },
      {
        element: 'Protocol Step Trace Viewer',
        why: 'Shows the exact sequence of Redpanda append, S3 conditional PUT ETag check, reload, and receipt publication.',
      },
      {
        element: 'Two-Platform Abstraction Purity Matrix',
        why: 'Reinforces the core design rule: if you need a `switch (Sandbox vs Bucket)` inside the publisher, a domain rule leaked into the core.',
      },
    ],
  },

  guide: {
    pageId: 'guide',
    title: 'UX & Platform Architecture Blueprint',
    subtitle: 'Page-by-page design rationale, Go library contract map, and Tod Golding SaaS control plane alignment.',
    whyThisView:
      'You asked for a written explanation per page of why each view, form, and interaction is suggested and what it gives both the platform and the user. While every page carries its own inline "Why this view?" drawer, this Blueprint aggregates the entire platform UX thesis in one readable, searchable engineering memo with direct links into each interactive view.',
    platformValue: [
      'Acts as a living PRD / RFC bridging UX exploration to the future Go library and hosted backend implementation.',
      'Maps every UI form field back to a concrete Go interface signature so backend engineers know exactly what contracts the UI demands.',
      'Documents what belongs in the reusable core library vs. the hosted CPaaS registry vs. customer-owned controllers.',
    ],
    userValue: [
      'Easy to read on an iPad or MacBook when reviewing the prototype with co-founders, platform engineers, or design partners.',
      'Provides a structured checklist of UX & architectural questions to validate before writing production backend code.',
      'Jump straight from any rationale section to the live interactive view to test the workflow.',
    ],
    goldingPatterns: [
      'Complete Multi-Tenant SaaS Control Plane Reference Architecture',
      'Separation of reusable core primitives from customer domain services',
      'Operator-first UX for multi-app SaaS management',
    ],
    goInterfaces: [
      'Public API: Submit / Get / Operation',
      'Resource Extension: Reduce / Observe / Ensure / Delete',
      'Providers: CommandLog / StateStore / Identity / Telemetry',
    ],
    formAndUxDecisions: [
      {
        element: 'Per-Page Inline Drawer + Consolidated Blueprint Page',
        why: 'Gives both contextual learning while clicking through forms AND a top-down architectural narrative in one place.',
      },
      {
        element: 'Responsive Viewport Design Notes (Phone / iPad / MacBook)',
        why: 'Explicitly documents how triage flows work on a phone while deep manifest/schema work scales up on iPad and desktop.',
      },
    ],
  },
}
