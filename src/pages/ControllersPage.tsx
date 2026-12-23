import React, { useState } from 'react'
import {
  CheckCircle2,
  Cpu,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldBan,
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

export function ControllersPage({ onToast }: { onToast: (msg: string) => void }) {
  const {
    state,
    filteredControllers,
    filteredResources,
    createController,
    updateController,
    fenceController,
    deleteController,
    reconcileResourceObservation,
  } = useAtlas()

  const [open, setOpen] = useState(false)
  const [planeId, setPlaneId] = useState(state.planes[0]?.id ?? '')
  const [name, setName] = useState('')
  const [environment, setEnvironment] = useState('')
  const [kindsStr, setKindsStr] = useState('Sandbox')
  const [secretRef, setSecretRef] = useState('')
  const [scopeLabel, setScopeLabel] = useState('pull:Sandbox, observe:Sandbox')
  const [compatNote, setCompatNote] = useState('KVM /dev/kvm verified · Firecracker v1.9')

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const plane = state.planes.find((p) => p.id === planeId)
    if (!plane || !name.trim()) return
    const res = createController({
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      name: name.trim(),
      environment: environment.trim() || 'Customer Infrastructure',
      resourceKinds: kindsStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      credentialRef:
        secretRef.trim() || `sm://${plane.name}/controllers/${name.trim().toLowerCase()}`,
      scopeLabel: scopeLabel.trim(),
      status: 'healthy',
      compatibilityNote: compatNote.trim(),
    })
    onToast(`${res.title}: ${res.detail}`)
    setOpen(false)
    setName('')
    setEnvironment('')
    setSecretRef('')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        pageId="controllers"
        title="External Controller Handshake & Fencing"
        description="Plane Atlas does not host these controllers—they run in your infrastructure and authenticate with narrowly scoped secret refs to pull committed intent and post Observe() receipts."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                <span>Register Controller</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Register Customer-Side Controller</DialogTitle>
                <DialogDescription>
                  No untrusted Go plugins run inside shared Plane Atlas workers. Controllers run in
                  customer infrastructure with narrowly scoped credentials.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3.5">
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
                    <Label htmlFor="ctrl-name">Controller Name</Label>
                    <Input
                      id="ctrl-name"
                      placeholder="firecracker-kvm-east-02"
                      className="font-mono text-xs"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ctrl-env">Customer Runtime Environment</Label>
                  <Input
                    id="ctrl-env"
                    placeholder="Customer Bare-Metal KVM Pool or Raspberry Pi 5 Cluster"
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="ctrl-kinds">Resource Kinds (comma separated)</Label>
                    <Input
                      id="ctrl-kinds"
                      value={kindsStr}
                      onChange={(e) => setKindsStr(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ctrl-scope">Narrow Permission Scope</Label>
                    <Input
                      id="ctrl-scope"
                      value={scopeLabel}
                      onChange={(e) => setScopeLabel(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ctrl-secret">Secret Manager Credential Reference</Label>
                  <Input
                    id="ctrl-secret"
                    placeholder="sm://acme/prod/controllers/kvm-east-02"
                    className="font-mono text-xs"
                    value={secretRef}
                    onChange={(e) => setSecretRef(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Plane Atlas stores only secret references—never raw private keys.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ctrl-compat">Hardware / Compatibility Check Note</Label>
                  <Input
                    id="ctrl-compat"
                    value={compatNote}
                    onChange={(e) => setCompatNote(e.target.value)}
                  />
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Register Controller</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Controller Nodes Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {filteredControllers.map((ctrl) => {
          const plane = state.planes.find((p) => p.id === ctrl.planeId)
          const pendingForController = filteredResources.filter(
            (r) => r.controllerId === ctrl.id && r.observedGeneration < r.desiredGeneration,
          )
          const lagRevs = Math.max(0, (plane?.headRevision ?? ctrl.pullRevision) - ctrl.pullRevision)

          return (
            <Card key={ctrl.id} className="min-w-0 overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Cpu className="h-4 w-4 text-primary shrink-0" />
                      <CardTitle className="font-mono text-sm break-all">{ctrl.name}</CardTitle>
                      <Badge
                        variant={
                          ctrl.status === 'healthy'
                            ? 'success'
                            : ctrl.status === 'fenced'
                              ? 'destructive'
                              : 'warning'
                        }
                      >
                        {ctrl.status}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1">{ctrl.environment}</CardDescription>
                  </div>
                  <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                    Epoch #{ctrl.fencingEpoch}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3.5 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-md bg-muted/50 p-2 min-w-0">
                    <div className="text-[10px] text-muted-foreground">Pull Cursor</div>
                    <div className="font-mono font-semibold mt-0.5 truncate">
                      r{ctrl.pullRevision}{' '}
                      <span className="text-[10px] font-normal text-muted-foreground">
                        ({lagRevs === 0 ? 'HEAD' : `-${lagRevs}`})
                      </span>
                    </div>
                  </div>
                  <div className="rounded-md bg-muted/50 p-2 min-w-0">
                    <div className="text-[10px] text-muted-foreground">Queue</div>
                    <div className="font-mono font-semibold mt-0.5 truncate">
                      {pendingForController.length || ctrl.reconcileQueueDepth} pending
                    </div>
                  </div>
                  <div className="rounded-md bg-muted/50 p-2 min-w-0">
                    <div className="text-[10px] text-muted-foreground">Heartbeat</div>
                    <div className="font-mono font-semibold mt-0.5 truncate">
                      {ctrl.lastHeartbeatSecAgo}s ago
                    </div>
                  </div>
                </div>

                <div className="rounded-md border bg-muted/25 p-2.5 space-y-1.5 font-mono text-[11px] min-w-0">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0">Secret Ref:</span>
                    <span className="text-foreground break-all sm:truncate">{ctrl.credentialRef}</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0">Narrow Scope:</span>
                    <span className="text-foreground break-words sm:truncate">{ctrl.scopeLabel}</span>
                  </div>
                  <div className="flex justify-between gap-2 min-w-0">
                    <span className="text-muted-foreground shrink-0">Kinds:</span>
                    <span className="text-foreground truncate">{ctrl.resourceKinds.join(', ')}</span>
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground">{ctrl.compatibilityNote}</p>

                {pendingForController.length > 0 && (
                  <div className="rounded-md border border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/30 p-2.5 space-y-2">
                    <div className="font-medium text-amber-900 dark:text-amber-200 text-[11px]">
                      Pending Ensure() Observations ({pendingForController.length})
                    </div>
                    {pendingForController.map((r) => (
                      <div key={r.id} className="flex items-center justify-between flex-wrap gap-2">
                        <span className="font-mono text-[11px] break-all">
                          {r.tenantName}/{r.name} (g{r.observedGeneration}→g{r.desiredGeneration})
                        </span>
                        <Button
                          size="sm"
                          className="h-6 text-[10.5px] px-2 shrink-0"
                          onClick={() => {
                            const out = reconcileResourceObservation(r.id)
                            updateController(ctrl.id, {
                              pullRevision: (plane?.headRevision ?? ctrl.pullRevision) + 1,
                              lastHeartbeatSecAgo: 1,
                            })
                            onToast(`${out.title}: ${out.detail}`)
                          }}
                        >
                          Post Observe()
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => {
                        updateController(ctrl.id, {
                          credentialRef: `${ctrl.credentialRef.split('#')[0]}#v${ctrl.fencingEpoch + 1}`,
                          lastHeartbeatSecAgo: 1,
                        })
                        onToast(`Rotated scoped credential reference for ${ctrl.name}.`)
                      }}
                    >
                      <KeyRound className="h-3 w-3" />
                      <span>Rotate Ref</span>
                    </Button>

                    {ctrl.status !== 'fenced' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1 text-rose-600 dark:text-rose-400"
                        onClick={() => {
                          const out = fenceController(ctrl.id)
                          onToast(`${out.title}: ${out.detail}`)
                        }}
                      >
                        <ShieldBan className="h-3 w-3" />
                        <span>Fence Owner</span>
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs gap-1 text-emerald-600"
                        onClick={() => {
                          updateController(ctrl.id, {
                            status: 'healthy',
                            pullRevision: plane?.headRevision ?? ctrl.pullRevision,
                            lastHeartbeatSecAgo: 1,
                          })
                          onToast(`Unfenced ${ctrl.name} under Epoch #${ctrl.fencingEpoch}.`)
                        }}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Re-admit</span>
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => {
                        updateController(ctrl.id, {
                          pullRevision: plane?.headRevision ?? ctrl.pullRevision,
                          lastHeartbeatSecAgo: 1,
                          status: ctrl.status === 'degraded' ? 'healthy' : ctrl.status,
                        })
                        onToast(`Synced pull cursor for ${ctrl.name} to HEAD r${plane?.headRevision}.`)
                      }}
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Sync HEAD</span>
                    </Button>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      deleteController(ctrl.id)
                      onToast(`Deregistered controller ${ctrl.name}.`)
                    }}
                    title="Deregister controller"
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
  )
}
