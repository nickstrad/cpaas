import React, { useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  BookMarked,
  Box,
  Code2,
  Cpu,
  FlaskConical,
  GitBranch,
  GitCommitHorizontal,
  KeyRound,
  Layers,
  LayoutDashboard,
  ShieldCheck,
  Smartphone,
  Terminal,
  UserCog,
  Users,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { NavPageId } from '@/types/atlas'

interface FlowStep {
  stepNumber: string
  actor: 'Control Plane UI' | 'Control Plane API' | 'External Controller' | 'Tenant Caller'
  title: string
  screenId: NavPageId
  screenLabel: string
  action: string
  result: string
}

interface PersonaFlow {
  id: string
  label: string
  shortLabel: string
  icon: React.ComponentType<{ className?: string }>
  roleSummary: string
  goal: string
  consoleAccessNote: string
  steps: FlowStep[]
}

const PERSONA_FLOWS: PersonaFlow[] = [
  {
    id: 'founder',
    label: 'SaaS Founder / Platform Team',
    shortLabel: 'SaaS Founder',
    icon: UserCog,
    roleSummary:
      'You — building and operating multiple SaaS products (Acme Sandboxes, VaultStore, or a new app) using Plane Atlas as your hosted control plane.',
    goal: 'Onboard a SaaS product, define its resource schema & isolation boundary, wire up IdP + telemetry, and connect your external controller without writing control-plane plumbing.',
    consoleAccessNote: 'Uses the Plane Atlas Operator Console directly (MacBook / iPad).',
    steps: [
      {
        stepNumber: '01',
        actor: 'Control Plane UI',
        title: 'Register SaaS App',
        screenId: 'overview',
        screenLabel: 'Situational Overview',
        action: 'Click "New SaaS App" to register a product (e.g., Acme Sandboxes or a new SaaS) and bootstrap its initial prod plane.',
        result: 'Globally unique planeId created with snapshot/r1 and external data-plane metadata.',
      },
      {
        stepNumber: '02',
        actor: 'Control Plane UI',
        title: 'Set Isolation & Bootstrap',
        screenId: 'planes',
        screenLabel: 'Control Planes',
        action: 'Choose Hosted Shared (Pool), Dedicated Worker/Store (Silo), or Embedded Go, and verify the independent bootstrap recovery config.',
        result: 'Failure boundary & Redpanda partition checkpoint locked per plane.',
      },
      {
        stepNumber: '03',
        actor: 'Control Plane UI',
        title: 'Register Vetted Resource Schema',
        screenId: 'resources',
        screenLabel: 'Resources & Schemas',
        action: 'Open the Vetted Schemas tab and register declarative specs (Sandbox, Bucket, or custom kind) + deterministic Reduce() quota rules.',
        result: 'Core publisher accepts the new kind with zero domain-specific branches.',
      },
      {
        stepNumber: '04',
        actor: 'Control Plane UI',
        title: 'Connect IdP & Tenant Claims',
        screenId: 'identity',
        screenLabel: 'Identity & Revocation',
        action: 'Attach OIDC/SAML/IAM via secret manager reference (sm://...) and map verified group claims to tenant roles.',
        result: 'Tenant membership is derived strictly from verified JWT claims.',
      },
      {
        stepNumber: '05',
        actor: 'External Controller',
        title: 'Bind External Controller Handshake',
        screenId: 'controllers',
        screenLabel: 'External Controllers',
        action: 'Issue a narrowly scoped credential ref so your own KVM/RPi/Storage controller can pull committed intent and post Observe().',
        result: 'Workloads stay 100% in your infrastructure; zero customer code runs in Plane Atlas.',
      },
      {
        stepNumber: '06',
        actor: 'Control Plane UI',
        title: 'Attach Telemetry & Measure Scaling',
        screenId: 'observability',
        screenLabel: 'Observability & Scaling',
        action: 'Configure redacted OTLP/Datadog/S3 Audit exporters with bounded queues and compare Direct CAS vs. Batched commit latency.',
        result: 'Evidence-driven scaling decisions without exporter outages stalling commits.',
      },
    ],
  },
  {
    id: 'tenant',
    label: 'Tenant End-User / API Caller',
    shortLabel: 'Tenant Caller',
    icon: Users,
    roleSummary:
      'A customer of your SaaS (e.g., Acme Tenant "North" or "South") calling the Plane Atlas scoped API via CLI, SDK, or your customer portal.',
    goal: 'Create or update a resource like Sandbox "build-7" safely—getting clear answers for Accepted, Committed (won quota?), and Applied (ready?).',
    consoleAccessNote:
      'Calls the Scoped API only (never logs into your operator console). Below is how their request flows through the console screens you inspect.',
    steps: [
      {
        stepNumber: '01',
        actor: 'Tenant Caller',
        title: 'Authenticate with Scoped Token',
        screenId: 'identity',
        screenLabel: 'Identity & Revocation',
        action: 'Tenant "North" sends a JWT carrying verified issuer, audience, subject, and group claim org:north-engineering.',
        result: 'Plane Atlas resolves Scope{Plane: prod, Tenant: North}; knowing South’s IDs grants zero access.',
      },
      {
        stepNumber: '02',
        actor: 'Control Plane API',
        title: 'Submit Command → 202 Accepted',
        screenId: 'resources',
        screenLabel: 'Resources & Schemas',
        action: 'Calls Submit(scope, requestID, Create Sandbox build-7). Try "Submit Resource" to simulate this exact call.',
        result: 'Appended to Redpanda partition with replicated ack; operationID returned immediately.',
      },
      {
        stepNumber: '03',
        actor: 'Control Plane API',
        title: 'Deterministic Quota Check in Reduce()',
        screenId: 'tenants',
        screenLabel: 'Tenants & Quotas',
        action: 'Bounded batch writer checks North’s vCPU budget (6/8 used) deterministically against the evolving revision.',
        result: 'Either reserves vCPUs with a unique incarnation UUID or commits a final QuotaExceeded rejection.',
      },
      {
        stepNumber: '04',
        actor: 'Control Plane API',
        title: 'Publish Immutable S3 Manifest',
        screenId: 'operations',
        screenLabel: 'Operations & Chain',
        action: 'Writer uploads delta + manifest and performs S3 Conditional PUT on HEAD using If-Match ETag.',
        result: 'Decision is now durable; idempotent retries with the same requestID recover this receipt.',
      },
      {
        stepNumber: '05',
        actor: 'External Controller',
        title: 'Customer Controller Applies & Observes',
        screenId: 'controllers',
        screenLabel: 'External Controllers',
        action: 'Acme’s KVM controller pulls r42, boots Firecracker build-7 in customer infra, and posts Observe(incarnationID, g1).',
        result: 'observedGeneration matches desiredGeneration → resource flips from provisioning to Ready.',
      },
      {
        stepNumber: '06',
        actor: 'Tenant Caller',
        title: 'Read-Your-Writes Get(minRevision)',
        screenId: 'resources',
        screenLabel: 'Resources & Schemas',
        action: 'Caller runs Get(scope, build-7, minRevision=r42). Click the eye icon on any resource to test this inspector.',
        result: 'Disposable in-memory view serves r42+ (or waits/returns Pending)—never stale data.',
      },
    ],
  },
  {
    id: 'sre',
    label: 'On-Call SRE (Phone / iPad)',
    shortLabel: 'On-Call SRE',
    icon: Smartphone,
    roleSummary:
      'You on your phone or iPad when an alert fires (backpressure, quota spikes, controller heartbeat lag, or exporter queue fill).',
    goal: 'Triage blast radius in under 30 seconds, confirm customer workloads are unaffected, and resolve or fence safely.',
    consoleAccessNote: 'Optimized for Phone bottom tab bar & stacked cards + iPad slide-over sheets.',
    steps: [
      {
        stepNumber: '01',
        actor: 'Control Plane UI',
        title: 'Scope to Alerting SaaS & Plane',
        screenId: 'overview',
        screenLabel: 'Situational Overview',
        action: 'Use the top SaaS switcher to filter from Fleet view down to Acme/prod or VaultStore/us-east-prod.',
        result: 'Instantly verifies whether admission is open and confirms customer workloads are isolated.',
      },
      {
        stepNumber: '02',
        actor: 'Control Plane UI',
        title: 'Branch A: Quota Pressure / Noisy Neighbor',
        screenId: 'tenants',
        screenLabel: 'Tenants & Quotas',
        action: 'Spot tenants above 80% vCPU/storage or throttled status; tap "Edit Quotas" to bump limits or "Suspend" an abusive tenant.',
        result: 'Next Reduce() batch immediately enforces updated tenant quota without restarting anything.',
      },
      {
        stepNumber: '03',
        actor: 'Control Plane UI',
        title: 'Branch B: Lagging or Split-Brain Controller',
        screenId: 'controllers',
        screenLabel: 'External Controllers',
        action: 'Check controller heartbeat and pull cursor lag. Before replacing an unreachable KVM host, click "Fence Owner" to bump fencing epoch.',
        result: 'Old owner loses exclusivity cleanly before any replacement VM is scheduled.',
      },
      {
        stepNumber: '04',
        actor: 'Control Plane UI',
        title: 'Branch C: Long Delta Chain or Exporter Lag',
        screenId: 'planes',
        screenLabel: 'Control Planes',
        action: 'Trigger "Compact Snapshot" on planes with long delta chains; check Observability to confirm offline exporters aren’t stalling commits.',
        result: 'Cold rebuild time stays fast and required audit sinks keep zero drops.',
      },
      {
        stepNumber: '05',
        actor: 'Control Plane UI',
        title: 'Verify Recovery Under Failure',
        screenId: 'lab',
        screenLabel: 'Chaos & Failure Lab',
        action: 'Simulate S3 backpressure or cache wipe to confirm 503 admission guards and polling recovery behave cleanly.',
        result: 'Confidence that the incident won’t cause duplicate allocations or silent log expiry.',
      },
    ],
  },
  {
    id: 'builder',
    label: 'Go Library / Backend Builder',
    shortLabel: 'Go Implementer',
    icon: Terminal,
    roleSummary:
      'You (next phase) turning this validated UX prototype into the reusable Go core library and hosted CPaaS backend.',
    goal: 'Extract exact API contracts, verify zero domain leakage between Sandbox and Bucket, and lock down the 5 first-build correctness tests.',
    consoleAccessNote: 'Uses interactive simulators + per-page "Why this view?" drawers & Blueprint.',
    steps: [
      {
        stepNumber: '01',
        actor: 'Control Plane UI',
        title: 'Validate Public API Shapes',
        screenId: 'resources',
        screenLabel: 'Resources & Schemas',
        action: 'Inspect how Submit(scope, requestID, cmd) and Get(scope, key, minRevision) map directly to UI create/edit/inspect forms.',
        result: 'Confirms incarnationId, desiredGen, observedGen, and minRevision are first-class fields.',
      },
      {
        stepNumber: '02',
        actor: 'Control Plane UI',
        title: 'Audit Manifest Chain & Idempotency',
        screenId: 'operations',
        screenLabel: 'Operations & Chain',
        action: 'Click manifest nodes (HEAD → snapshot + deltas) and trigger "Retry Same" (200) vs. "Mutate Payload" (409 Conflict).',
        result: 'Locks down exact receipt storage schema and deduplication window semantics.',
      },
      {
        stepNumber: '03',
        actor: 'Control Plane UI',
        title: 'Verify Security Invariants',
        screenId: 'identity',
        screenLabel: 'Identity & Revocation',
        action: 'Run the Cross-Tenant Probe and toggle revocation freshness off to confirm fail-closed denial on sensitive actions.',
        result: 'Specifies exact Identity and Policy provider interface contracts.',
      },
      {
        stepNumber: '04',
        actor: 'Control Plane UI',
        title: 'Run the 5 First-Build Acceptance Tests',
        screenId: 'lab',
        screenLabel: 'Chaos & Failure Lab',
        action: 'Execute Isolation, Replay Safety, 2-Writer Quota Race, Cache Recovery, and Backpressure tests plus the Two-Platform Purity Matrix.',
        result: 'Turns the spec’s acceptance checklist into concrete Go test suite targets.',
      },
      {
        stepNumber: '05',
        actor: 'Control Plane UI',
        title: 'Review Consolidated Go Contract Blueprint',
        screenId: 'guide',
        screenLabel: 'UX & Arch Blueprint',
        action: 'Read the unified page-by-page rationale and Go signatures (Public API, Resource Extension, Provider Interfaces).',
        result: 'Ready to implement the minimal Go core before scaling or sharding.',
      },
    ],
  },
]

const SCREEN_MAP: Array<{
  phase: string
  subtitle: string
  screens: Array<{
    id: NavPageId
    name: string
    icon: React.ComponentType<{ className?: string }>
    purpose: string
  }>
}> = [
  {
    phase: '1. Configure Once (Per SaaS / Plane)',
    subtitle: 'Done when onboarding a new SaaS product or environment onto Plane Atlas.',
    screens: [
      {
        id: 'planes',
        name: 'Control Planes',
        icon: Layers,
        purpose: 'Provision plane IDs, Pool/Bridge/Silo boundaries, bootstrap configs & snapshot compaction.',
      },
      {
        id: 'resources',
        name: 'Vetted Schemas Tab',
        icon: Box,
        purpose: 'Register declarative resource kinds (Sandbox, Bucket) & pure Reduce() policy rules.',
      },
      {
        id: 'identity',
        name: 'Identity & Revocation',
        icon: KeyRound,
        purpose: 'Connect OIDC/SAML/IAM, map claims to tenants, and enforce fail-closed revocation.',
      },
      {
        id: 'controllers',
        name: 'External Controllers',
        icon: Cpu,
        purpose: 'Issue scoped secret refs for customer-hosted controllers that pull intent & post Observe().',
      },
    ],
  },
  {
    phase: '2. Day-to-Day Multi-Tenant Operations',
    subtitle: 'Where you spend 90% of time operating live SaaS apps across Phone, iPad & MacBook.',
    screens: [
      {
        id: 'overview',
        name: 'Situational Overview',
        icon: LayoutDashboard,
        purpose: 'Multi-SaaS command view: admission posture, 6 scaling metrics, and event feed.',
      },
      {
        id: 'tenants',
        name: 'Tenants & Quotas',
        icon: Users,
        purpose: 'Onboard tenants, edit vCPU/storage quotas, spot noisy neighbors, and track metering.',
      },
      {
        id: 'resources',
        name: 'Live Resources Tab',
        icon: Box,
        purpose: 'CRUD scoped resources, inspect incarnations/generations, and test minRevision reads.',
      },
      {
        id: 'operations',
        name: 'Operations & Chain',
        icon: GitCommitHorizontal,
        purpose: 'Trace Accepted → Committed → Applied receipts, inspect S3 HEAD chain, test retries.',
      },
    ],
  },
  {
    phase: '3. Observe, Chaos-Test & Spec Backend',
    subtitle: 'Used to decide when to scale, prove correctness invariants, and guide Go implementation.',
    screens: [
      {
        id: 'observability',
        name: 'Observability & Scaling',
        icon: Activity,
        purpose: 'Compare Direct CAS vs. Batched writes, tune batch windows, manage bounded exporters.',
      },
      {
        id: 'lab',
        name: 'Chaos & Failure Lab',
        icon: FlaskConical,
        purpose: 'Run the 5 first-build failure tests (Isolation, Replay, Quota Race, Cache, Backpressure).',
      },
      {
        id: 'guide',
        name: 'UX & Arch Blueprint',
        icon: BookMarked,
        purpose: 'Read every page’s UX rationale, Tod Golding pattern map, and Go interface contracts.',
      },
    ],
  },
]

export function FlowsPage({ onNavigate }: { onNavigate: (page: NavPageId) => void }) {
  const [selectedPersona, setSelectedPersona] = useState<string>('founder')

  const actorBadgeVariant = (actor: FlowStep['actor']) => {
    if (actor === 'Control Plane UI') return 'info' as const
    if (actor === 'Control Plane API') return 'default' as const
    if (actor === 'External Controller') return 'warning' as const
    return 'secondary' as const
  }

  return (
    <div className="space-y-6">
      <PageHeader
        pageId="flows"
        title="User Flows & CPaaS Boundary Guide"
        description="Clarifies strictly what Plane Atlas owns (Control Plane only—not customer workloads) and maps every screen flow from each user's perspective."
      />

      {/* Explicit Architecture Clarification: Control Plane ONLY vs Customer Infrastructure */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4.5 w-4.5 text-primary" />
                Clear Boundary: Plane Atlas Is Control Plane ONLY (Not an Application Plane)
              </CardTitle>
              <CardDescription className="mt-1">
                Plane Atlas never executes customer Firecracker VMs or serves object storage data.
                External controllers only appear in this console to manage their{' '}
                <strong className="text-foreground">authenticated pull/observe handshake</strong>.
              </CardDescription>
            </div>
            <Badge variant="info" className="self-start sm:self-center">
              CPaaS Only · Zero Workload Hosting
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          {/* Visual 3-Column / Stacked Architecture Diagram */}
          <div className="grid gap-3 lg:grid-cols-[1.35fr_auto_1fr] items-stretch">
            {/* Box 1: INSIDE PLANE ATLAS */}
            <div className="rounded-xl border-2 border-primary/35 bg-accent/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Inside Plane Atlas (This Console &amp; Go Core)
                </span>
                <Badge variant="default" className="text-[10px]">
                  Control Plane as a Service
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border bg-card p-2.5">
                  <div className="font-semibold text-foreground">1. Registry &amp; Tenancy</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    SaaS apps, globally unique plane IDs, Pool/Silo isolation, tenant quotas &amp; IdP claims.
                  </div>
                </div>
                <div className="rounded-lg border bg-card p-2.5">
                  <div className="font-semibold text-foreground">2. Durable Commit Pipeline</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Redpanda 202 log, deterministic <code className="text-foreground">Reduce()</code>, S3 CAS <code className="text-foreground">HEAD</code> manifests.
                  </div>
                </div>
                <div className="rounded-lg border bg-card p-2.5">
                  <div className="font-semibold text-foreground">3. Disposable Read View</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    In-memory cache rebuilt from S3 manifests, <code className="text-foreground">minRevision</code> reads &amp; receipts.
                  </div>
                </div>
                <div className="rounded-lg border bg-card p-2.5">
                  <div className="font-semibold text-foreground">4. Scoped Telemetry &amp; Audit</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Redacted metrics/traces via bounded queues that never stall commits.
                  </div>
                </div>
              </div>
            </div>

            {/* Connector: Narrow API Handshake */}
            <div className="flex flex-row lg:flex-col items-center justify-center gap-2 py-1 lg:px-2">
              <div className="flex lg:flex-col items-center gap-1.5 rounded-lg border border-dashed bg-muted/50 px-3 py-2 text-center">
                <ArrowLeftRight className="h-4 w-4 text-primary shrink-0" />
                <div className="text-[10.5px] font-mono leading-tight">
                  <div className="font-semibold text-foreground">Narrow Handshake</div>
                  <div className="text-muted-foreground mt-0.5">PullIntent(rev)</div>
                  <div className="text-muted-foreground">Observe(gen)</div>
                  <div className="text-muted-foreground">sm:// secret ref</div>
                </div>
              </div>
            </div>

            {/* Box 2: OUTSIDE PLANE ATLAS (CUSTOMER OWNED) */}
            <div className="rounded-xl border border-dashed border-muted-foreground/40 bg-muted/25 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Outside Plane Atlas (Customer-Owned)
                </span>
                <Badge variant="outline" className="text-[10px]">
                  Not Hosted Here
                </Badge>
              </div>
              <div className="space-y-2 text-xs">
                <div className="rounded-lg border bg-card/80 p-2.5">
                  <div className="font-semibold text-foreground">Customer-Hosted Controllers</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Acme’s KVM / Raspberry Pi supervisor or VaultStore’s bucket policy agent. Runs in{' '}
                    <strong>customer infra</strong>, executes <code className="text-foreground">Ensure()</code> /{' '}
                    <code className="text-foreground">Delete()</code>.
                  </div>
                </div>
                <div className="rounded-lg border bg-card/80 p-2.5">
                  <div className="font-semibold text-foreground">Direct Customer Workloads &amp; Data</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    Running Firecracker builds and S3 PUT/GET traffic go straight to customer servers—continuing even during a Plane Atlas outage.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Interactive Persona Flow Diagrams */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <GitBranch className="h-4.5 w-4.5 text-primary" />
            End-to-End Screen Flows by User Perspective
          </CardTitle>
          <CardDescription>
            Pick a persona below to trace how they experience this platform—click any step node in
            the diagram to jump straight into that live screen.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs value={selectedPersona} onValueChange={setSelectedPersona}>
            <TabsList className="grid grid-cols-2 md:grid-cols-4 h-auto gap-1 p-1 w-full">
              {PERSONA_FLOWS.map((p) => {
                const Icon = p.icon
                return (
                  <TabsTrigger
                    key={p.id}
                    value={p.id}
                    className="py-2 px-2.5 gap-1.5 text-xs justify-start sm:justify-center"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{p.shortLabel}</span>
                  </TabsTrigger>
                )
              })}
            </TabsList>

            {PERSONA_FLOWS.map((persona) => (
              <TabsContent key={persona.id} value={persona.id} className="space-y-4 mt-4">
                {/* Persona Context Strip */}
                <div className="rounded-lg border bg-muted/35 p-3.5 grid gap-3 md:grid-cols-3 text-xs">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Who This User Is
                    </div>
                    <p className="mt-1 text-foreground leading-relaxed">{persona.roleSummary}</p>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Primary Goal
                    </div>
                    <p className="mt-1 text-muted-foreground leading-relaxed">{persona.goal}</p>
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      How They Interact
                    </div>
                    <p className="mt-1 text-muted-foreground leading-relaxed">
                      {persona.consoleAccessNote}
                    </p>
                  </div>
                </div>

                {/* Visual Connected Flow Diagram */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Interactive Journey Diagram ({persona.steps.length} Steps)
                    </span>
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      <Badge variant="info">Control Plane UI</Badge>
                      <Badge variant="default">Control Plane API</Badge>
                      <Badge variant="warning">External Controller</Badge>
                      <Badge variant="secondary">Tenant Caller</Badge>
                    </div>
                  </div>

                  {/* Responsive Connected Flow Grid */}
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {persona.steps.map((step, idx) => (
                      <div key={step.stepNumber} className="relative flex flex-col min-w-0">
                        <div className="flex-1 min-w-0 rounded-xl border bg-card p-3.5 shadow-xs hover:border-primary/50 transition-colors flex flex-col justify-between gap-3">
                          <div className="space-y-2 min-w-0">
                            <div className="flex items-start justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary font-mono text-xs font-bold">
                                  {step.stepNumber}
                                </span>
                                <span className="text-xs font-semibold text-foreground break-words">
                                  {step.title}
                                </span>
                              </div>
                              <Badge variant={actorBadgeVariant(step.actor)} className="text-[9.5px] shrink-0">
                                {step.actor}
                              </Badge>
                            </div>

                            <p className="text-xs text-muted-foreground leading-relaxed break-words">
                              {step.action}
                            </p>

                            <div className="rounded-md bg-muted/45 px-2.5 py-2 text-[11px] leading-relaxed break-words">
                              <span className="font-semibold text-foreground">Outcome: </span>
                              <span className="text-muted-foreground">{step.result}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between flex-wrap pt-2 border-t gap-2">
                            <span className="text-[10.5px] font-mono text-muted-foreground">
                              #{step.screenId}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1 max-w-full"
                              onClick={() => onNavigate(step.screenId)}
                            >
                              <span className="truncate">{step.screenLabel}</span>
                              <ArrowRight className="h-3 w-3 shrink-0" />
                            </Button>
                          </div>
                        </div>

                        {/* Mobile vertical flow arrow */}
                        {idx < persona.steps.length - 1 && (
                          <div className="flex justify-center py-1 md:hidden text-muted-foreground">
                            <ArrowDown className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Lifecycle Screen Map: Where Every Screen Fits */}
      <div className="space-y-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Complete Screen Map by Operational Cadence
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Not every screen is used every day—here is how the 11 views group into Setup, Daily Ops, and Verification.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {SCREEN_MAP.map((group) => (
            <Card key={group.phase} className="flex flex-col">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">{group.phase}</CardTitle>
                <CardDescription>{group.subtitle}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 flex-1">
                {group.screens.map((s) => {
                  const Icon = s.icon
                  return (
                    <button
                      key={`${group.phase}-${s.id}-${s.name}`}
                      type="button"
                      onClick={() => onNavigate(s.id)}
                      className="w-full text-left rounded-lg border p-2.5 hover:bg-muted/50 hover:border-primary/40 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                          {s.name}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                        {s.purpose}
                      </p>
                    </button>
                  )
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Quick Link to Full Architecture Blueprint */}
      <Card className="bg-muted/25">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <Code2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold text-foreground">
                Want the written rationale behind every form field &amp; Go signature?
              </div>
              <p className="text-muted-foreground mt-0.5">
                Every page has a <strong>“Why this view?”</strong> button in the top-right, or view all rationales together in the UX &amp; Architecture Blueprint.
              </p>
            </div>
          </div>
          <Button
            variant="default"
            size="sm"
            className="self-start sm:self-center shrink-0 gap-1.5"
            onClick={() => onNavigate('guide')}
          >
            <span>Open Full Blueprint</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
