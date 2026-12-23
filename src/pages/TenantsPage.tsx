import React, { useState } from 'react'
import { Edit3, Plus, ShieldAlert, ShieldCheck, Trash2, Users } from 'lucide-react'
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
import { useAtlas } from '@/store/AtlasContext'
import type { IsolationTier, Tenant, TenantTier } from '@/types/atlas'

export function TenantsPage({ onToast }: { onToast: (msg: string) => void }) {
  const { state, filteredPlanes, filteredTenants, createTenant, updateTenant, deleteTenant } =
    useAtlas()

  const [createOpen, setCreateOpen] = useState(false)
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null)

  const [planeId, setPlaneId] = useState(filteredPlanes[0]?.id ?? state.planes[0]?.id ?? '')
  const [name, setName] = useState('')
  const [tier, setTier] = useState<TenantTier>('growth')
  const [isolationModel, setIsolationModel] = useState<IsolationTier>('pool')
  const [vcpuLimit, setVcpuLimit] = useState(8)
  const [storageGbLimit, setStorageGbLimit] = useState(500)
  const [resourceCountLimit, setResourceCountLimit] = useState(15)
  const [rpmLimit, setRpmLimit] = useState(300)
  const [idpGroupClaim, setIdpGroupClaim] = useState('')

  // Edit quota state
  const [editVcpu, setEditVcpu] = useState(8)
  const [editStorage, setEditStorage] = useState(500)
  const [editResLimit, setEditResLimit] = useState(15)
  const [editTier, setEditTier] = useState<TenantTier>('growth')
  const [editStatus, setEditStatus] = useState<Tenant['status']>('active')

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !planeId) return
    const res = createTenant({
      planeId,
      name,
      tier,
      isolationModel,
      vcpuLimit: Number(vcpuLimit),
      storageGbLimit: Number(storageGbLimit),
      resourceCountLimit: Number(resourceCountLimit),
      rpmLimit: Number(rpmLimit),
      idpGroupClaim,
    })
    setCreateOpen(false)
    setName('')
    setIdpGroupClaim('')
    onToast(`${res.title}: ${res.detail}`)
  }

  const openEdit = (t: Tenant) => {
    setEditingTenant(t)
    setEditVcpu(t.quotas.vcpuLimit)
    setEditStorage(t.quotas.storageGbLimit)
    setEditResLimit(t.quotas.resourceCountLimit)
    setEditTier(t.tier)
    setEditStatus(t.status)
  }

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTenant) return
    updateTenant(editingTenant.id, {
      tier: editTier,
      status: editStatus,
      quotas: {
        ...editingTenant.quotas,
        vcpuLimit: Number(editVcpu),
        storageGbLimit: Number(editStorage),
        resourceCountLimit: Number(editResLimit),
      },
    })
    onToast(`Updated quotas & tier for tenant ${editingTenant.name}.`)
    setEditingTenant(null)
  }

  // Detect same-name resources across different tenants (e.g. build-7 in North & South)
  const sharedNameProof = state.resources.filter((r) => r.name === 'build-7')

  return (
    <div className="space-y-5">
      <PageHeader
        pageId="tenants"
        title="Tenants, Tiers & Quota Budgets"
        description="Onboard tenants under globally unique planes, bind verified IdP membership claims, and tune quota envelopes enforced inside deterministic Reduce()."
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                <span>Onboard Tenant</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Onboard Multi-Tenant Customer</DialogTitle>
                <DialogDescription>
                  Scopes all resources, receipts, cache keys, and controller credentials under a
                  dedicated tenant ID inside the selected control plane.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Target Control Plane</Label>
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
                    <Label htmlFor="ten-name">Tenant Name</Label>
                    <Input
                      id="ten-name"
                      placeholder="e.g. West Logistics"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>SaaS Tier</Label>
                    <Select value={tier} onValueChange={(v) => setTier(v as TenantTier)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="free">Free</SelectItem>
                        <SelectItem value="growth">Growth</SelectItem>
                        <SelectItem value="enterprise">Enterprise</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Isolation Model</Label>
                    <Select
                      value={isolationModel}
                      onValueChange={(v) => setIsolationModel(v as IsolationTier)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pool">Pool (Shared plane + strict tenant scope)</SelectItem>
                        <SelectItem value="bridge">Bridge (Dedicated queue / quota priority)</SelectItem>
                        <SelectItem value="silo">Silo (Dedicated controller & failure domain)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="q-vcpu">vCPU Limit</Label>
                    <Input
                      id="q-vcpu"
                      type="number"
                      min={0}
                      value={vcpuLimit}
                      onChange={(e) => setVcpuLimit(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="q-gb">Storage GB</Label>
                    <Input
                      id="q-gb"
                      type="number"
                      min={0}
                      value={storageGbLimit}
                      onChange={(e) => setStorageGbLimit(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="q-res">Max Resources</Label>
                    <Input
                      id="q-res"
                      type="number"
                      min={1}
                      value={resourceCountLimit}
                      onChange={(e) => setResourceCountLimit(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="q-rpm">API RPM</Label>
                    <Input
                      id="q-rpm"
                      type="number"
                      min={10}
                      value={rpmLimit}
                      onChange={(e) => setRpmLimit(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ten-claim">Verified IdP Membership Claim</Label>
                  <Input
                    id="ten-claim"
                    placeholder="org:west-logistics-admins"
                    className="font-mono text-xs"
                    value={idpGroupClaim}
                    onChange={(e) => setIdpGroupClaim(e.target.value)}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Access is derived strictly from verified identity and membership—never from knowing another tenant’s resource ID.
                  </p>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Onboard Tenant</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Tenant Namespace Isolation Proof Banner */}
      {sharedNameProof.length >= 2 && (
        <Card className="bg-muted/30">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <div className="font-semibold text-foreground">
                  Tenant Namespace Isolation Active (Identical Resource Names Verified)
                </div>
                <div className="flex flex-wrap gap-2 font-mono text-[11px] text-muted-foreground">
                  {sharedNameProof.map((r) => (
                    <span key={r.id} className="rounded bg-card border px-2 py-0.5 text-foreground">
                      {r.scopedPath} ({r.incarnationId.slice(0, 12)})
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <Badge variant="success" className="self-start sm:self-center">
              Separate Quotas & Receipts
            </Badge>
          </CardContent>
        </Card>
      )}

      {/* Tenants Responsive Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredTenants.map((tenant) => {
          const plane = state.planes.find((p) => p.id === tenant.planeId)
          const app = state.saasApps.find((a) => a.id === tenant.saasAppId)
          const vcpuPct =
            tenant.quotas.vcpuLimit > 0
              ? Math.round((tenant.quotas.vcpuUsed / tenant.quotas.vcpuLimit) * 100)
              : 0
          const storagePct =
            tenant.quotas.storageGbLimit > 0
              ? Math.round((tenant.quotas.storageGbUsed / tenant.quotas.storageGbLimit) * 100)
              : 0
          const resPct = Math.round(
            (tenant.quotas.resourceCountUsed / Math.max(1, tenant.quotas.resourceCountLimit)) * 100,
          )

          return (
            <Card key={tenant.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-base">{tenant.name}</CardTitle>
                      <Badge
                        variant={
                          tenant.status === 'active'
                            ? 'success'
                            : tenant.status === 'throttled'
                              ? 'warning'
                              : 'destructive'
                        }
                      >
                        {tenant.status}
                      </Badge>
                    </div>
                    <CardDescription className="font-mono text-[11px] mt-1">
                      {app?.slug} / {plane?.name} · {tenant.id}
                    </CardDescription>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant="outline" className="uppercase text-[10px]">
                      {tenant.tier} · {tenant.isolationModel}
                    </Badge>
                    <span className="text-[11px] font-mono text-muted-foreground">
                      ${tenant.monthlyMeteredUsd.toLocaleString()}/mo
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3.5 text-xs flex-1 flex flex-col justify-between">
                <div className="space-y-2.5">
                  {tenant.quotas.vcpuLimit > 0 && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">vCPU Reservation</span>
                        <span className="font-mono font-medium">
                          {tenant.quotas.vcpuUsed} / {tenant.quotas.vcpuLimit} vCPU ({vcpuPct}%)
                        </span>
                      </div>
                      <Progress
                        value={vcpuPct}
                        indicatorClassName={vcpuPct >= 75 ? 'bg-amber-500' : 'bg-primary'}
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Storage Envelope</span>
                      <span className="font-mono font-medium">
                        {tenant.quotas.storageGbUsed.toLocaleString()} /{' '}
                        {tenant.quotas.storageGbLimit.toLocaleString()} GB ({storagePct}%)
                      </span>
                    </div>
                    <Progress
                      value={storagePct}
                      indicatorClassName={storagePct >= 85 ? 'bg-amber-500' : 'bg-primary'}
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Scoped Resources</span>
                      <span className="font-mono font-medium">
                        {tenant.quotas.resourceCountUsed} / {tenant.quotas.resourceCountLimit} ({resPct}%)
                      </span>
                    </div>
                    <Progress value={resPct} />
                  </div>
                </div>

                <div className="rounded-md bg-muted/40 px-2.5 py-2 space-y-1 font-mono text-[10.5px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">IdP Claim:</span>
                    <span className="text-foreground truncate">{tenant.idpGroupClaim}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Throttle Cap:</span>
                    <span className="text-foreground">{tenant.quotas.rpmLimit} req/min</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t">
                  <div className="flex items-center gap-1.5">
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => openEdit(tenant)}>
                      <Edit3 className="h-3 w-3" />
                      <span>Edit Quotas</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => {
                        const next = tenant.status === 'suspended' ? 'active' : 'suspended'
                        updateTenant(tenant.id, { status: next })
                        onToast(`Tenant ${tenant.name} status changed to ${next}.`)
                      }}
                    >
                      {tenant.status === 'suspended' ? 'Restore' : 'Suspend'}
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      deleteTenant(tenant.id)
                      onToast(`Deleted tenant ${tenant.name} and its scoped resources.`)
                    }}
                    title="Delete tenant"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}

        {filteredTenants.length === 0 && (
          <Card className="md:col-span-2 xl:col-span-3">
            <CardContent className="p-8 text-center text-xs text-muted-foreground space-y-2">
              <Users className="h-6 w-6 mx-auto opacity-50" />
              <p>No tenants onboarded in this plane scope yet.</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit Quota Dialog */}
      <Dialog open={!!editingTenant} onOpenChange={(o) => !o && setEditingTenant(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Tenant Quotas & Tier — {editingTenant?.name}</DialogTitle>
            <DialogDescription>
              Quota changes apply immediately to subsequent deterministic <code className="text-foreground">Reduce()</code> checks.
            </DialogDescription>
          </DialogHeader>
          {editingTenant && (
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Tier</Label>
                  <Select value={editTier} onValueChange={(v) => setEditTier(v as TenantTier)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="growth">Growth</SelectItem>
                      <SelectItem value="enterprise">Enterprise</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select
                    value={editStatus}
                    onValueChange={(v) => setEditStatus(v as Tenant['status'])}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="throttled">Throttled</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <Label>vCPU Limit</Label>
                  <Input
                    type="number"
                    min={0}
                    value={editVcpu}
                    onChange={(e) => setEditVcpu(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Storage GB</Label>
                  <Input
                    type="number"
                    min={0}
                    value={editStorage}
                    onChange={(e) => setEditStorage(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Max Resources</Label>
                  <Input
                    type="number"
                    min={1}
                    value={editResLimit}
                    onChange={(e) => setEditResLimit(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="rounded-md border border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/30 p-2.5 text-[11px] flex items-start gap-2 text-amber-900 dark:text-amber-200">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Lowering a quota below current usage does not kill running workloads; it blocks
                  new reservations in <code className="font-mono">Reduce()</code> until usage drops.
                </span>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditingTenant(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save Quotas</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
