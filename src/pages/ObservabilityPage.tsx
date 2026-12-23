import React, { useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Plus,
  Radio,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { TELEMETRY_SERIES_BY_SAAS } from '@/data/seed'
import { useAtlas } from '@/store/AtlasContext'
import type { TelemetryExporter } from '@/types/atlas'

export function ObservabilityPage({ onToast }: { onToast: (msg: string) => void }) {
  const {
    state,
    filteredPlanes,
    filteredTenants,
    filteredExporters,
    createExporter,
    updateExporter,
    deleteExporter,
  } = useAtlas()

  const [open, setOpen] = useState(false)
  const [planeId, setPlaneId] = useState(state.planes[0]?.id ?? '')
  const [name, setName] = useState('')
  const [destType, setDestType] =
    useState<TelemetryExporter['destinationType']>('OTLP / Grafana')
  const [endpoint, setEndpoint] = useState('')
  const [secretRef, setSecretRef] = useState('')
  const [redactions, setRedactions] = useState('authorization, token, client_secret')
  const [auditRequired, setAuditRequired] = useState(false)
  const [batchWindowPreview, setBatchWindowPreview] = useState(25)

  const series =
    TELEMETRY_SERIES_BY_SAAS[state.selectedSaaSId] ?? TELEMETRY_SERIES_BY_SAAS.all

  const tenantChartData = filteredTenants.map((t) => ({
    name: t.name,
    usageUsd: t.monthlyMeteredUsd,
    utilizationPct:
      t.quotas.vcpuLimit > 0
        ? Math.round((t.quotas.vcpuUsed / t.quotas.vcpuLimit) * 100)
        : Math.round((t.quotas.storageGbUsed / Math.max(1, t.quotas.storageGbLimit)) * 100),
  }))

  const handleCreateExporter = (e: React.FormEvent) => {
    e.preventDefault()
    const plane = state.planes.find((p) => p.id === planeId)
    if (!plane || !name.trim()) return
    const res = createExporter({
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      name: name.trim(),
      destinationType: destType,
      endpoint: endpoint.trim() || 'https://otlp.customer.internal/v1/traces',
      secretRef: secretRef.trim() || `sm://${plane.name}/telemetry/${name.trim().toLowerCase()}`,
      redactionFields: redactions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      queueCapacity: auditRequired ? 5000 : 1000,
      status: 'streaming',
      auditRequired,
    })
    onToast(`${res.title}: ${res.detail}`)
    setOpen(false)
    setName('')
    setEndpoint('')
    setSecretRef('')
  }

  // Simulated batch trade-off from Plane Atlas "Decision before scaling"
  const estimatedPutsPerCmd = Math.max(0.12, Number((1 / (1 + batchWindowPreview / 12)).toFixed(2)))
  const estimatedCommitLatency = Math.round(35 + batchWindowPreview * 1.15)

  return (
    <div className="space-y-5">
      <PageHeader
        pageId="observability"
        title="Per-SaaS Observability & Telemetry Exporters"
        description="Measure commit/apply latency, compare direct CAS vs. batched publication before sharding, track tenant metering, and manage non-blocking exporters."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Exporter</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Attach Customer Telemetry Exporter</DialogTitle>
                <DialogDescription>
                  Routes redacted metrics and traces through bounded queues. Unavailable exporters
                  never stall commits or drop required audit records.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateExporter} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Control Plane</Label>
                    <Select value={planeId} onValueChange={setPlaneId}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {state.planes.map((p) => {
                          const app = state.saasApps.find((a) => a.id === p.saasAppId)
                          return (
                            <SelectItem key={p.id} value={p.id}>
                              {app?.slug} / {p.name}
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Destination Type</Label>
                    <Select
                      value={destType}
                      onValueChange={(v) =>
                        setDestType(v as TelemetryExporter['destinationType'])
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OTLP / Grafana">OTLP / Grafana</SelectItem>
                        <SelectItem value="Datadog">Datadog</SelectItem>
                        <SelectItem value="Honeycomb">Honeycomb</SelectItem>
                        <SelectItem value="S3 Audit Sink">S3 Audit Sink</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Exporter Name</Label>
                  <Input
                    placeholder="e.g. Honeycomb Prod Traces"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Destination Endpoint</Label>
                  <Input
                    placeholder="https://api.honeycomb.io/v1/traces"
                    className="font-mono text-xs"
                    value={endpoint}
                    onChange={(e) => setEndpoint(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Secret Manager Ref</Label>
                  <Input
                    placeholder="sm://acme/prod/telemetry/honeycomb-key"
                    className="font-mono text-xs"
                    value={secretRef}
                    onChange={(e) => setSecretRef(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Redacted Fields (comma-separated)</Label>
                  <Input
                    className="font-mono text-xs"
                    value={redactions}
                    onChange={(e) => setRedactions(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between rounded-md border p-3">
                  <div>
                    <div className="text-xs font-medium">Required Audit Record Sink</div>
                    <div className="text-[11px] text-muted-foreground">
                      Never shed records on queue pressure; uses durable spill buffer.
                    </div>
                  </div>
                  <Switch checked={auditRequired} onCheckedChange={setAuditRequired} />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Attach Exporter</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Charts Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Batched Commit vs. Direct CAS Baseline (p95 ms)</CardTitle>
            <CardDescription>
              Direct conditional-write baseline compared against batched publication across selected SaaS planes.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[240px] pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} unit="ms" />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="directCasBaselineMs"
                  name="Direct CAS Baseline"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="commitP95Ms"
                  name="Batched Commit p95"
                  stroke="#0284c7"
                  strokeWidth={2.5}
                />
                <Line
                  type="monotone"
                  dataKey="cacheLagMs"
                  name="Cache Lag"
                  stroke="#10b981"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Control Plane Throughput & Quota Rejections</CardTitle>
            <CardDescription>
              Commands/min alongside deterministic quota rejections committed to manifest receipts.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[240px] pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area
                  type="monotone"
                  dataKey="requestsPerMin"
                  name="Commands / min"
                  stroke="#0284c7"
                  fill="#0284c7"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="quotaRejections"
                  name="Quota Rejections"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Batching Tradeoff + Tenant Metering */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Decision Before Scaling: Batch Window Tuner
            </CardTitle>
            <CardDescription>
              Low-volume planes waste time waiting for batches—shorten the window or flush immediately before considering sharding.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label htmlFor="batch-slider">Writer Batch Flush Window</Label>
                <span className="font-mono font-semibold text-primary">
                  {batchWindowPreview === 0 ? '0 ms (Immediate Flush)' : `${batchWindowPreview} ms`}
                </span>
              </div>
              <input
                id="batch-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={batchWindowPreview}
                onChange={(e) => setBatchWindowPreview(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-md bg-muted/50 p-2.5">
                <div className="text-[10px] text-muted-foreground">Est. Commit p95</div>
                <div className="font-mono font-semibold text-sm mt-0.5">
                  {estimatedCommitLatency} ms
                </div>
              </div>
              <div className="rounded-md bg-muted/50 p-2.5">
                <div className="text-[10px] text-muted-foreground">Est. S3 PUTs / Cmd</div>
                <div className="font-mono font-semibold text-sm mt-0.5">
                  {estimatedPutsPerCmd}
                </div>
              </div>
              <div className="rounded-md bg-muted/50 p-2.5">
                <div className="text-[10px] text-muted-foreground">Sharding Verdict</div>
                <div className="font-mono font-semibold text-sm mt-0.5 text-emerald-600 dark:text-emerald-400">
                  1 HEAD OK
                </div>
              </div>
            </div>

            <div className="rounded-md border bg-muted/25 p-2.5 text-[11px] text-muted-foreground">
              Active planes in scope: {filteredPlanes.map((p) => `${p.name} (${p.metrics.batchWindowMs}ms)`).join(' · ')}.
              Split a plane only after defining how tenant quotas remain correct across shards.
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Tenant-Aware Metering & Utilization (Tod Golding Ch. 11–12)</CardTitle>
            <CardDescription>
              Per-tenant monthly metered revenue ($) alongside primary quota saturation (%).
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[225px] pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tenantChartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="usageUsd" name="Metered USD / mo" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="utilizationPct" name="Quota Used %" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Telemetry Exporters & Bounded Queues */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Customer Telemetry Exporters & Bounded Queues ({filteredExporters.length})
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredExporters.map((exp) => {
            const fillPct = Math.round((exp.queueDepth / Math.max(1, exp.queueCapacity)) * 100)
            return (
              <Card key={exp.id}>
                <CardHeader className="pb-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-sm flex items-center gap-1.5">
                        <Radio className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="truncate">{exp.name}</span>
                      </CardTitle>
                      <CardDescription className="font-mono text-[10.5px] truncate mt-0.5">
                        {exp.destinationType} · {exp.endpoint}
                      </CardDescription>
                    </div>
                    <Badge
                      variant={
                        exp.status === 'streaming'
                          ? 'success'
                          : exp.status === 'backpressured'
                            ? 'warning'
                            : 'destructive'
                      }
                    >
                      {exp.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Bounded Queue Fill</span>
                      <span className="font-mono">
                        {exp.queueDepth} / {exp.queueCapacity} ({fillPct}%)
                      </span>
                    </div>
                    <Progress
                      value={fillPct}
                      indicatorClassName={fillPct > 70 ? 'bg-amber-500' : 'bg-primary'}
                    />
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {exp.redactionFields.map((f) => (
                      <Badge key={f} variant="outline" className="font-mono text-[10px]">
                        redact:{f}
                      </Badge>
                    ))}
                  </div>

                  <div className="rounded-md bg-muted/40 p-2 text-[11px] flex items-center justify-between">
                    {exp.auditRequired ? (
                      <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Required Audit (0 drops)
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                        Non-audit shed: {exp.droppedNonAuditCount}
                      </span>
                    )}
                    <span className="font-mono text-[10px] text-muted-foreground truncate max-w-[110px]">
                      {exp.secretRef}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => {
                        const nextOffline = exp.status !== 'offline'
                        updateExporter(exp.id, {
                          status: nextOffline ? 'offline' : 'streaming',
                          queueDepth: nextOffline ? exp.queueCapacity : 18,
                          droppedNonAuditCount:
                            nextOffline && !exp.auditRequired
                              ? exp.droppedNonAuditCount + 45
                              : exp.droppedNonAuditCount,
                        })
                        onToast(
                          nextOffline
                            ? `Simulated outage on ${exp.name}: commits remain unblocked; ${exp.auditRequired ? 'audit sink spooled durably' : 'bounded queue shed non-audit metrics'}.`
                            : `Restored ${exp.name} streaming.`,
                        )
                      }}
                    >
                      {exp.status === 'offline' ? 'Restore Endpoint' : 'Simulate Outage'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        deleteExporter(exp.id)
                        onToast(`Removed telemetry exporter ${exp.name}.`)
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
