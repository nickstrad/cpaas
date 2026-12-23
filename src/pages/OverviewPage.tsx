import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Layers,
  Server,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { CreateSaaSDialog } from '@/components/CreateSaaSDialog'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { useAtlas } from '@/store/AtlasContext'
import type { NavPageId } from '@/types/atlas'

interface OverviewPageProps {
  onNavigate: (page: NavPageId) => void
  onToast: (msg: string) => void
}

export function OverviewPage({ onNavigate, onToast }: OverviewPageProps) {
  const {
    state,
    filteredPlanes,
    filteredTenants,
    filteredResources,
    filteredOperations,
    filteredControllers,
    filteredEvents,
    setScope,
  } = useAtlas()

  const activeSaaSApps =
    state.selectedSaaSId === 'all'
      ? state.saasApps
      : state.saasApps.filter((a) => a.id === state.selectedSaaSId)

  const avgCommitMs = filteredPlanes.length
    ? Math.round(
        filteredPlanes.reduce((acc, p) => acc + p.metrics.timeToCommitP95Ms, 0) /
          filteredPlanes.length,
      )
    : 0
  const avgApplyMs = filteredPlanes.length
    ? Math.round(
        filteredPlanes.reduce((acc, p) => acc + p.metrics.timeToApplyP95Ms, 0) /
          filteredPlanes.length,
      )
    : 0
  const maxOldestPending = filteredPlanes.length
    ? Math.max(...filteredPlanes.map((p) => p.metrics.oldestPendingMs))
    : 0
  const avgPutsPerCmd = filteredPlanes.length
    ? (
        filteredPlanes.reduce((acc, p) => acc + p.metrics.putsPerCommand, 0) /
        filteredPlanes.length
      ).toFixed(2)
    : '0.00'
  const totalConflicts = filteredPlanes
    .reduce((acc, p) => acc + p.metrics.publicationConflictsPerMin, 0)
    .toFixed(1)
  const maxCacheLag = filteredPlanes.length
    ? Math.max(...filteredPlanes.map((p) => p.metrics.cacheLagRevs))
    : 0

  const backpressuredPlanes = filteredPlanes.filter((p) => !p.admissionOpen || !p.objectStoreHealthy)
  const provisioningResources = filteredResources.filter((r) => r.status === 'provisioning' || r.status === 'blocked')
  const degradedControllers = filteredControllers.filter((c) => c.status !== 'healthy')

  return (
    <div className="space-y-5">
      <PageHeader
        pageId="overview"
        title="Situational Overview"
        description="Multi-SaaS control plane posture across your hosted planes—tracking admission, commit latency, quotas, and external controller handshakes."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => onNavigate('flows')}>
              User Flows &amp; Diagrams
            </Button>
            <Button variant="outline" size="sm" onClick={() => onNavigate('lab')}>
              Failure Lab
            </Button>
            <CreateSaaSDialog onCreated={onToast} />
          </>
        }
      />

      {/* Control Plane Only Scope & Boundary Banner */}
      <div className="grid gap-3 md:grid-cols-2">
        <Card className={backpressuredPlanes.length > 0 ? 'border-amber-300 dark:border-amber-800' : ''}>
          <CardContent className="p-4 flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                backpressuredPlanes.length > 0
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              }`}
            >
              {backpressuredPlanes.length > 0 ? (
                <AlertTriangle className="h-4.5 w-4.5" />
              ) : (
                <ShieldCheck className="h-4.5 w-4.5" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Plane Atlas Scope (Control Plane Only)
                </span>
                <Badge variant={backpressuredPlanes.length > 0 ? 'warning' : 'success'}>
                  {backpressuredPlanes.length > 0
                    ? `${backpressuredPlanes.length} Plane Backpressured`
                    : `${filteredPlanes.length}/${filteredPlanes.length} Planes Admitting`}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {backpressuredPlanes.length > 0
                  ? `Admission halted on ${backpressuredPlanes.map((p) => p.name).join(', ')} to protect bounded Redpanda retention while S3 storage recovers.`
                  : 'Owns tenant quotas, Redpanda command log, S3 conditional HEAD commits, disposable read cache, and scoped auth/telemetry.'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-dashed">
          <CardContent className="p-4 flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Server className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Outside Plane Atlas (Customer-Owned Workloads)
                </span>
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => onNavigate('flows')}
                >
                  See Boundary &amp; Flows <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Plane Atlas does <strong>not</strong> run Firecracker VMs or proxy storage data.
                Your external controllers pull intent and report observations so workloads keep running even during a control-plane outage.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Decision-Before-Scaling 6 Metrics Strip (from Plane Atlas Spec) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Decision-Before-Scaling Telemetry (Per-Plane Aggregate)
          </h2>
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            onClick={() => onNavigate('observability')}
          >
            Deep Observability <ArrowRight className="h-3 w-3 ml-1" />
          </Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <MetricTile
            label="Oldest Pending"
            value={`${maxOldestPending} ms`}
            sub="Redpanda queue age"
            status={maxOldestPending > 2000 ? 'warning' : 'ok'}
          />
          <MetricTile
            label="Commit p95"
            value={`${avgCommitMs} ms`}
            sub="S3 conditional HEAD"
            status={avgCommitMs > 250 ? 'warning' : 'ok'}
          />
          <MetricTile
            label="Apply p95"
            value={`${avgApplyMs} ms`}
            sub="Observed gen ready"
            status="ok"
          />
          <MetricTile
            label="Max Cache Lag"
            value={`${maxCacheLag} rev`}
            sub="Behind S3 HEAD"
            status={maxCacheLag > 2 ? 'warning' : 'ok'}
          />
          <MetricTile
            label="CAS Conflicts"
            value={`${totalConflicts}/m`}
            sub="ETag 412 retries"
            status={Number(totalConflicts) > 5 ? 'warning' : 'ok'}
          />
          <MetricTile
            label="PUTs / Command"
            value={avgPutsPerCmd}
            sub="Batched vs 1.0 direct"
            status="ok"
          />
        </div>
      </div>

      {/* SaaS Applications Portfolio Cards */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            SaaS Applications on Platform ({activeSaaSApps.length})
          </h2>
          {state.selectedSaaSId !== 'all' && (
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setScope('all', 'all')}>
              Show All SaaS Apps
            </Button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {activeSaaSApps.map((app) => {
            const appPlanes = state.planes.filter((p) => p.saasAppId === app.id)
            const appTenants = state.tenants.filter((t) => t.saasAppId === app.id)
            const appResources = state.resources.filter((r) => r.saasAppId === app.id)
            const appControllers = state.controllers.filter((c) => c.saasAppId === app.id)
            const appMrr = appTenants.reduce((sum, t) => sum + t.monthlyMeteredUsd, 0)
            const hasAlert = appPlanes.some((p) => !p.admissionOpen) || appControllers.some((c) => c.status !== 'healthy')

            return (
              <Card key={app.id} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base">{app.name}</CardTitle>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {app.domainType}
                        </Badge>
                      </div>
                      <CardDescription className="mt-1">{app.description}</CardDescription>
                    </div>
                    <Badge variant={hasAlert ? 'warning' : 'success'}>
                      {hasAlert ? 'Attention' : 'Healthy'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3.5 flex-1 flex flex-col justify-between">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="rounded-md bg-muted/50 p-2">
                      <div className="text-[10px] text-muted-foreground">Planes</div>
                      <div className="font-semibold font-mono mt-0.5">{appPlanes.length}</div>
                    </div>
                    <div className="rounded-md bg-muted/50 p-2">
                      <div className="text-[10px] text-muted-foreground">Tenants</div>
                      <div className="font-semibold font-mono mt-0.5">{appTenants.length}</div>
                    </div>
                    <div className="rounded-md bg-muted/50 p-2">
                      <div className="text-[10px] text-muted-foreground">Resources</div>
                      <div className="font-semibold font-mono mt-0.5">{appResources.length}</div>
                    </div>
                    <div className="rounded-md bg-muted/50 p-2">
                      <div className="text-[10px] text-muted-foreground">Metered / mo</div>
                      <div className="font-semibold font-mono mt-0.5">
                        ${appMrr.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Planes list inside SaaS Card */}
                  <div className="space-y-1.5">
                    {appPlanes.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-medium text-foreground">{p.name}</span>
                            <Badge variant="secondary" className="text-[10px] py-0">
                              {p.isolationTier}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              r{p.headRevision} · {p.deltaChainLength}Δ
                            </span>
                          </div>
                          <div className="text-[10.5px] text-muted-foreground font-mono truncate">
                            {p.id}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs shrink-0"
                          onClick={() => {
                            setScope(app.id, p.id)
                            onNavigate('resources')
                          }}
                        >
                          Inspect <ArrowRight className="h-3 w-3 ml-1" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t text-[11px] text-muted-foreground flex-wrap">
                    <span className="font-mono truncate">Data Plane: {app.dataPlaneEndpoint}</span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => {
                          setScope(app.id, 'all')
                          onNavigate('observability')
                        }}
                      >
                        Observability
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => {
                          setScope(app.id, 'all')
                          onNavigate('tenants')
                        }}
                      >
                        Tenants
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Bottom Split: Situational Feed + Triage Watchlist */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Situational Event Feed</CardTitle>
                <CardDescription>
                  Cross-plane commits, quota rejections, controller heartbeats, and exporter queue status.
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => onNavigate('operations')}>
                Full Ledger
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {filteredEvents.slice(0, 6).map((ev) => (
              <div
                key={ev.id}
                className="flex items-start gap-3 rounded-md border p-3 text-xs hover:bg-muted/30 transition-colors"
              >
                <div className="mt-0.5 shrink-0">
                  {ev.severity === 'critical' ? (
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                  ) : ev.severity === 'warning' ? (
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-medium text-foreground">{ev.title}</span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {ev.planeSide}
                      </Badge>
                      <span className="text-[10.5px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {ev.timestamp}
                      </span>
                    </div>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{ev.detail}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Operator Triage Watchlist */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Operator Watchlist</CardTitle>
            <CardDescription>Items needing reconciliation, quota review, or compaction.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-md border p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  Pending Reconciliation
                </span>
                <Badge variant={provisioningResources.length > 0 ? 'warning' : 'success'}>
                  {provisioningResources.length}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                Resources where <code className="text-foreground">desiredGen &gt; observedGen</code>{' '}
                or launch is blocked holding reservation.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-full h-7 text-xs mt-1"
                onClick={() => onNavigate('resources')}
              >
                Inspect Resources
              </Button>
            </div>

            <div className="rounded-md border p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 text-primary" />
                  Degraded / Fenced Controllers
                </span>
                <Badge variant={degradedControllers.length > 0 ? 'warning' : 'success'}>
                  {degradedControllers.length}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                Customer-side controllers lagging behind plane HEAD or awaiting fencing check.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-full h-7 text-xs mt-1"
                onClick={() => onNavigate('controllers')}
              >
                Review Controllers
              </Button>
            </div>

            <div className="rounded-md border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  High Quota Utilization
                </span>
                <span className="text-[11px] font-mono text-muted-foreground">
                  {filteredTenants.length} tenants
                </span>
              </div>
              {filteredTenants.slice(0, 3).map((t) => {
                const pct =
                  t.quotas.vcpuLimit > 0
                    ? Math.round((t.quotas.vcpuUsed / t.quotas.vcpuLimit) * 100)
                    : Math.round((t.quotas.storageGbUsed / Math.max(1, t.quotas.storageGbLimit)) * 100)
                return (
                  <div key={t.id} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-medium">{t.name}</span>
                      <span className="font-mono text-muted-foreground">{pct}%</span>
                    </div>
                    <Progress
                      value={pct}
                      indicatorClassName={pct >= 80 ? 'bg-amber-500' : 'bg-primary'}
                    />
                  </div>
                )
              })}
            </div>

            <div className="rounded-md bg-muted/50 p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-3.5 w-3.5 text-primary" />
                <span>Total Receipts Recorded</span>
              </div>
              <span className="font-mono font-semibold">{filteredOperations.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function MetricTile({
  label,
  value,
  sub,
  status,
}: {
  label: string
  value: string
  sub: string
  status: 'ok' | 'warning'
}) {
  return (
    <Card>
      <CardContent className="p-3.5">
        <div className="text-[11px] text-muted-foreground font-medium truncate">{label}</div>
        <div
          className={`text-lg font-semibold font-mono mt-1 tracking-tight ${
            status === 'warning' ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
          }`}
        >
          {value}
        </div>
        <div className="text-[10.5px] text-muted-foreground mt-0.5 truncate">{sub}</div>
      </CardContent>
    </Card>
  )
}
