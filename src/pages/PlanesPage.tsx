import React, { useState } from 'react'
import {
  Archive,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Plus,
  ServerCog,
  Trash2,
} from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAtlas } from '@/store/AtlasContext'
import type { DeploymentMode, IsolationTier } from '@/types/atlas'

export function PlanesPage({ onToast }: { onToast: (msg: string) => void }) {
  const {
    state,
    filteredPlanes,
    createControlPlane,
    updateControlPlane,
    deleteControlPlane,
    compactPlaneSnapshot,
  } = useAtlas()

  const [open, setOpen] = useState(false)
  const [saasAppId, setSaasAppId] = useState(state.saasApps[0]?.id ?? '')
  const [name, setName] = useState('')
  const [region, setRegion] = useState('us-west-2')
  const [deploymentMode, setDeploymentMode] = useState<DeploymentMode>('hosted-shared')
  const [isolationTier, setIsolationTier] = useState<IsolationTier>('pool')
  const [bootstrapRef, setBootstrapRef] = useState('')

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !saasAppId) return
    const res = createControlPlane({
      saasAppId,
      name,
      region,
      deploymentMode,
      isolationTier,
      bootstrapConfigRef: bootstrapRef,
    })
    setOpen(false)
    setName('')
    setBootstrapRef('')
    onToast(`${res.title}: ${res.detail}`)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        pageId="planes"
        title="Control Planes & Hosted Registry"
        description="Provision globally unique planes, configure Pool/Bridge/Silo failure boundaries, manage bootstrap recovery configs, and compact S3 manifest chains."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                <span>Provision Plane</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Provision New Control Plane</DialogTitle>
                <DialogDescription>
                  Assigns a globally unique plane ID, dedicated Redpanda partition mapping, and
                  independently bootable bootstrap configuration.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label>SaaS Application</Label>
                  <Select value={saasAppId} onValueChange={setSaasAppId}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {state.saasApps.map((app) => (
                        <SelectItem key={app.id} value={app.id}>
                          {app.name} ({app.slug})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="plane-name">Plane Name</Label>
                    <Input
                      id="plane-name"
                      placeholder="eu-prod"
                      className="font-mono text-xs"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="plane-region">Region</Label>
                    <Select value={region} onValueChange={setRegion}>
                      <SelectTrigger id="plane-region">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="us-west-2">us-west-2</SelectItem>
                        <SelectItem value="us-east-1">us-east-1</SelectItem>
                        <SelectItem value="eu-central-1">eu-central-1</SelectItem>
                        <SelectItem value="ap-northeast-1">ap-northeast-1</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Deployment Mode</Label>
                    <Select
                      value={deploymentMode}
                      onValueChange={(v) => setDeploymentMode(v as DeploymentMode)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hosted-shared">Hosted · Shared Logical Isolation</SelectItem>
                        <SelectItem value="hosted-dedicated">Hosted · Dedicated Worker & Store</SelectItem>
                        <SelectItem value="embedded-go">Embedded Go Library (Self-Hosted)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Golding Isolation Tier</Label>
                    <Select
                      value={isolationTier}
                      onValueChange={(v) => setIsolationTier(v as IsolationTier)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pool">Pool (Logical budgets)</SelectItem>
                        <SelectItem value="bridge">Bridge (Dedicated log/cache)</SelectItem>
                        <SelectItem value="silo">Silo (Separate failure boundary)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="boot-ref">Independent Bootstrap Config Reference</Label>
                  <Input
                    id="boot-ref"
                    placeholder="s3://atlas-registry-boot/plane/bootstrap.json"
                    className="font-mono text-xs"
                    value={bootstrapRef}
                    onChange={(e) => setBootstrapRef(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Must be independently bootable so a workload storage outage cannot block plane recovery.
                  </p>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Provision Control Plane</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Planes Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {filteredPlanes.map((plane) => {
          const app = state.saasApps.find((a) => a.id === plane.saasAppId)
          const tenantCount = state.tenants.filter((t) => t.planeId === plane.id).length
          const resourceCount = state.resources.filter((r) => r.planeId === plane.id).length
          const needsCompaction = plane.deltaChainLength >= 5

          return (
            <Card key={plane.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-base font-mono">
                        {app?.slug} / {plane.name}
                      </CardTitle>
                      <Badge
                        variant={
                          plane.status === 'healthy'
                            ? 'success'
                            : plane.status === 'backpressured'
                              ? 'destructive'
                              : 'warning'
                        }
                      >
                        {plane.status}
                      </Badge>
                    </div>
                    <CardDescription className="font-mono text-[11px] mt-1">
                      ID: {plane.id} · {plane.region}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant="secondary" className="uppercase text-[10px]">
                      {plane.isolationTier}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 text-xs">
                {/* Key Storage & Log State */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-md bg-muted/50 p-2">
                    <div className="text-[10px] text-muted-foreground">HEAD Rev</div>
                    <div className="font-mono font-semibold mt-0.5">r{plane.headRevision}</div>
                  </div>
                  <div className="rounded-md bg-muted/50 p-2">
                    <div className="text-[10px] text-muted-foreground">Snapshot / Deltas</div>
                    <div className="font-mono font-semibold mt-0.5">
                      r{plane.snapshotRevision} + {plane.deltaChainLength}Δ
                    </div>
                  </div>
                  <div className="rounded-md bg-muted/50 p-2">
                    <div className="text-[10px] text-muted-foreground">Redpanda Offset</div>
                    <div className="font-mono font-semibold mt-0.5">
                      {plane.redpandaPartition}:{plane.lowWatermarkOffset}
                    </div>
                  </div>
                  <div className="rounded-md bg-muted/50 p-2">
                    <div className="text-[10px] text-muted-foreground">Tenants / Res</div>
                    <div className="font-mono font-semibold mt-0.5">
                      {tenantCount} / {resourceCount}
                    </div>
                  </div>
                </div>

                {/* Manifest Pointer + Bootstrap */}
                <div className="rounded-md border bg-muted/25 p-2.5 space-y-1.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">S3 HEAD ETag:</span>
                    <span className="text-foreground truncate">{plane.headEtag}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Cache View:</span>
                    <span className="text-foreground">
                      r{plane.cacheRevision} ({plane.metrics.cacheLagMs}ms lag)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Deployment:</span>
                    <span className="text-foreground">{plane.deploymentMode}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Bootstrap:</span>
                    <span className="text-foreground truncate max-w-[65%]">{plane.bootstrapConfigRef}</span>
                  </div>
                </div>

                {/* Live Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant={needsCompaction ? 'default' : 'outline'}
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => {
                        const res = compactPlaneSnapshot(plane.id)
                        onToast(`${res.title}: ${res.detail}`)
                      }}
                    >
                      <Archive className="h-3.5 w-3.5" />
                      <span>Compact Snapshot</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => {
                        const nextMode: DeploymentMode =
                          plane.deploymentMode === 'hosted-shared'
                            ? 'hosted-dedicated'
                            : plane.deploymentMode === 'hosted-dedicated'
                              ? 'embedded-go'
                              : 'hosted-shared'
                        const nextTier: IsolationTier =
                          nextMode === 'hosted-dedicated'
                            ? 'silo'
                            : nextMode === 'embedded-go'
                              ? 'bridge'
                              : 'pool'
                        updateControlPlane(plane.id, {
                          deploymentMode: nextMode,
                          isolationTier: nextTier,
                        })
                        onToast(`Updated ${plane.name} boundary to ${nextMode} (${nextTier}).`)
                      }}
                    >
                      <ServerCog className="h-3.5 w-3.5" />
                      <span>Cycle Boundary</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => {
                        const nextOpen = !plane.admissionOpen
                        updateControlPlane(plane.id, {
                          admissionOpen: nextOpen,
                          status: nextOpen ? 'healthy' : 'paused',
                        })
                        onToast(
                          nextOpen
                            ? `Reopened API admission for ${plane.name}.`
                            : `Paused API admission on ${plane.name} (existing workloads keep running).`,
                        )
                      }}
                    >
                      {plane.admissionOpen ? (
                        <>
                          <PauseCircle className="h-3.5 w-3.5" />
                          <span>Pause Admission</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Resume</span>
                        </>
                      )}
                    </Button>
                  </div>

                  {state.planes.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        deleteControlPlane(plane.id)
                        onToast(`Removed plane ${plane.id} from registry.`)
                      }}
                      title="Delete plane"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Hosted vs Embedded Architecture Comparison Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Hosted CPaaS vs. Embedded Go Library Boundary</CardTitle>
          <CardDescription>
            How Plane Atlas splits reusable core mechanics from hosted operational services.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 text-xs">
          <div className="rounded-lg border p-3.5 space-y-2">
            <div className="font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              Embedded Go Library (Single Process)
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Supplies its own bootstrap config and runs API, bounded writer, and reconciler in one
              binary. Ideal for early adoption, local testing, and teams who want zero vendor lock-in.
            </p>
          </div>
          <div className="rounded-lg border p-3.5 space-y-2">
            <div className="font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Hosted Plane Atlas Registry (CPaaS)
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Adds the multi-plane registry: provisions planes, assigns shared or dedicated workers,
              binds scoped credentials, meters tenant usage, compacts snapshots, and automates upgrades &
              crash recovery.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
