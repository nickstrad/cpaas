import React, { useState } from 'react'
import {
  CheckCircle2,
  Edit3,
  Eye,
  FileCode2,
  Plus,
  RefreshCw,
  Search,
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useAtlas } from '@/store/AtlasContext'
import type { ManagedResource } from '@/types/atlas'

export function ResourcesPage({ onToast }: { onToast: (msg: string) => void }) {
  const {
    state,
    filteredResources,
    filteredSchemas,
    filteredTenants,
    submitCreateResource,
    submitUpdateResource,
    submitDeleteResource,
    reconcileResourceObservation,
    createSchema,
  } = useAtlas()

  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [schemaOpen, setSchemaOpen] = useState(false)
  const [editingResource, setEditingResource] = useState<ManagedResource | null>(null)
  const [readInspectResource, setReadInspectResource] = useState<ManagedResource | null>(null)
  const [minRevInput, setMinRevInput] = useState(42)
  const [readResult, setReadResult] = useState<string | null>(null)

  // Create resource form state
  const defaultTenant = filteredTenants[0] ?? state.tenants[0]
  const [selectedTenantId, setSelectedTenantId] = useState(defaultTenant?.id ?? '')
  const [kind, setKind] = useState('Sandbox')
  const [name, setName] = useState('')
  const [requestId, setRequestId] = useState(() => `req_${Math.random().toString(16).slice(2, 8)}`)
  const [vcpu, setVcpu] = useState(2)
  const [memoryMb, setMemoryMb] = useState(4096)
  const [image, setImage] = useState('firecracker/ubuntu-24.04-ci:v3')
  const [retentionDays, setRetentionDays] = useState(30)
  const [quotaGb, setQuotaGb] = useState(500)

  // Edit resource form
  const [editUnits, setEditUnits] = useState(2)
  const [editImageOrRetention, setEditImageOrRetention] = useState('')
  const [editRequestId, setEditRequestId] = useState('')

  // Schema form
  const [schemaPlaneId, setSchemaPlaneId] = useState(state.planes[0]?.id ?? '')
  const [schemaKind, setSchemaKind] = useState('')
  const [schemaVersion, setSchemaVersion] = useState('v1')
  const [schemaQuotaUnit, setSchemaQuotaUnit] = useState<'vcpu' | 'storageGb' | 'count'>('count')
  const [schemaPolicy, setSchemaPolicy] = useState('')

  const visibleResources = filteredResources.filter((r) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      r.scopedPath.toLowerCase().includes(q) ||
      r.incarnationId.toLowerCase().includes(q) ||
      r.kind.toLowerCase().includes(q) ||
      r.tenantName.toLowerCase().includes(q)
    )
  })

  const handleCreateResource = (e: React.FormEvent) => {
    e.preventDefault()
    const tenant = state.tenants.find((t) => t.id === selectedTenantId)
    if (!tenant || !name.trim()) return

    const isBucket = kind === 'Bucket'
    const res = submitCreateResource({
      planeId: tenant.planeId,
      tenantId: tenant.id,
      kind,
      name: name.trim(),
      requestId: requestId.trim() || `req_${Math.random().toString(16).slice(2, 8)}`,
      spec: isBucket
        ? { retentionDays: Number(retentionDays), quotaGb: Number(quotaGb), encryption: 'KMS' }
        : { vcpu: Number(vcpu), memoryMb: Number(memoryMb), image, kvmRequired: true },
      reservationUnits: isBucket ? Number(quotaGb) : Number(vcpu),
      reservationUnitLabel: isBucket ? 'GB' : 'vCPU',
    })
    onToast(`${res.title}: ${res.detail}`)
    if (res.ok) {
      setCreateOpen(false)
      setName('')
      setRequestId(`req_${Math.random().toString(16).slice(2, 8)}`)
    }
  }

  const openEditResource = (r: ManagedResource) => {
    setEditingResource(r)
    setEditUnits(r.reservationUnits)
    setEditImageOrRetention(
      r.kind === 'Bucket' ? String(r.spec.retentionDays ?? 30) : String(r.spec.image ?? ''),
    )
    setEditRequestId(`req_upd_${Math.random().toString(16).slice(2, 8)}`)
  }

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingResource) return
    const isBucket = editingResource.kind === 'Bucket'
    const patch: Record<string, string | number | boolean> = isBucket
      ? { retentionDays: Number(editImageOrRetention), quotaGb: Number(editUnits) }
      : { vcpu: Number(editUnits), image: editImageOrRetention }
    const res = submitUpdateResource(editingResource.id, patch, Number(editUnits), editRequestId)
    onToast(`${res.title}: ${res.detail}`)
    if (res.ok) setEditingResource(null)
  }

  const handleCreateSchema = (e: React.FormEvent) => {
    e.preventDefault()
    const plane = state.planes.find((p) => p.id === schemaPlaneId)
    if (!plane || !schemaKind.trim()) return
    const res = createSchema({
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      kind: schemaKind.trim(),
      version: schemaVersion.trim() || 'v1',
      vetted: true,
      quotaUnit: schemaQuotaUnit,
      reducePolicySummary:
        schemaPolicy.trim() ||
        'Deterministic, I/O-free Reduce() validates schema fields and tenant quota before committing delta.',
      specFields: [
        { name: 'tier', type: 'string', example: 'standard', required: true },
        { name: 'capacity', type: 'int', example: '10', required: true },
      ],
    })
    onToast(`${res.title}: ${res.detail}`)
    setSchemaOpen(false)
    setSchemaKind('')
    setSchemaPolicy('')
  }

  const runReadConsistencyCheck = () => {
    if (!readInspectResource) return
    const plane = state.planes.find((p) => p.id === readInspectResource.planeId)
    if (!plane) return
    if (minRevInput <= plane.cacheRevision) {
      setReadResult(
        `200 OK · Served from in-memory view at servedRevision=r${plane.cacheRevision} (satisfies minRevision=r${minRevInput}). Incarnation=${readInspectResource.incarnationId}, desiredGen=g${readInspectResource.desiredGeneration}, observedGen=g${readInspectResource.observedGeneration}.`,
      )
    } else if (minRevInput <= plane.headRevision) {
      setReadResult(
        `202 PENDING REFRESH · Cache view is at r${plane.cacheRevision}, HEAD is r${plane.headRevision}. Client requested minRevision=r${minRevInput} → waiting briefly for notification/poll refresh rather than returning stale data.`,
      )
    } else {
      setReadResult(
        `202 PENDING · Requested minRevision=r${minRevInput} exceeds current plane HEAD (r${plane.headRevision}). Read will never return an older value as current.`,
      )
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        pageId="resources"
        title="Scoped Resources & Schema Registry"
        description="Manage tenant-scoped resources with idempotent Submit(), incarnation UUIDs, desired vs. observed generations, and vetted schemas."
        actions={
          <>
            <Dialog open={schemaOpen} onOpenChange={setSchemaOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <FileCode2 className="h-3.5 w-3.5" />
                  <span>Register Schema</span>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Register Vetted Resource Schema</DialogTitle>
                  <DialogDescription>
                    Add a new resource kind without modifying the core command log, publisher,
                    cache, or tenant isolation engine.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateSchema} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <Label>Target Plane</Label>
                    <Select value={schemaPlaneId} onValueChange={setSchemaPlaneId}>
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
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Resource Kind</Label>
                      <Input
                        placeholder="e.g. DatabaseBranch"
                        value={schemaKind}
                        onChange={(e) => setSchemaKind(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Schema Version</Label>
                      <Input
                        value={schemaVersion}
                        onChange={(e) => setSchemaVersion(e.target.value)}
                        className="font-mono text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Primary Quota Metric</Label>
                    <Select
                      value={schemaQuotaUnit}
                      onValueChange={(v) => setSchemaQuotaUnit(v as 'vcpu' | 'storageGb' | 'count')}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="vcpu">vCPU Reservation</SelectItem>
                        <SelectItem value="storageGb">Storage GB Envelope</SelectItem>
                        <SelectItem value="count">Resource Count</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Deterministic Reduce() Policy Rules</Label>
                    <Textarea
                      placeholder="Describe pure validation & quota checks (zero external I/O)..."
                      value={schemaPolicy}
                      onChange={(e) => setSchemaPolicy(e.target.value)}
                      rows={3}
                    />
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setSchemaOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">Register Vetted Schema</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Submit Resource</span>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Submit(scope, requestID, CreateCommand)</DialogTitle>
                  <DialogDescription>
                    Appends to Redpanda (202), checks tenant quota inside Reduce(), commits an S3
                    manifest, and allocates a fresh incarnation UUID.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateResource} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Tenant Scope</Label>
                      <Select value={selectedTenantId} onValueChange={setSelectedTenantId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose tenant" />
                        </SelectTrigger>
                        <SelectContent>
                          {state.tenants.map((t) => {
                            const p = state.planes.find((pl) => pl.id === t.planeId)
                            return (
                              <SelectItem key={t.id} value={t.id}>
                                {t.name} ({p?.name})
                              </SelectItem>
                            )
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Resource Kind</Label>
                      <Select value={kind} onValueChange={setKind}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Sandbox">Sandbox (Firecracker)</SelectItem>
                          <SelectItem value="Bucket">Bucket (Object Storage)</SelectItem>
                          {state.schemas
                            .filter((s) => s.kind !== 'Sandbox' && s.kind !== 'Bucket')
                            .map((s) => (
                              <SelectItem key={s.id} value={s.kind}>
                                {s.kind} ({s.version})
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="res-name">Resource Name</Label>
                      <Input
                        id="res-name"
                        placeholder="e.g. build-7 or logs-eu"
                        className="font-mono text-xs"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="res-reqid">Scoped Request ID (Idempotency)</Label>
                      <Input
                        id="res-reqid"
                        className="font-mono text-xs"
                        value={requestId}
                        onChange={(e) => setRequestId(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  {kind === 'Bucket' ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Retention Policy (Days)</Label>
                        <Input
                          type="number"
                          min={1}
                          value={retentionDays}
                          onChange={(e) => setRetentionDays(Number(e.target.value))}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Storage Quota (GB)</Label>
                        <Input
                          type="number"
                          min={10}
                          value={quotaGb}
                          onChange={(e) => setQuotaGb(Number(e.target.value))}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label>vCPU Reservation</Label>
                          <Input
                            type="number"
                            min={1}
                            max={16}
                            value={vcpu}
                            onChange={(e) => setVcpu(Number(e.target.value))}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Memory (MB)</Label>
                          <Input
                            type="number"
                            min={512}
                            step={512}
                            value={memoryMb}
                            onChange={(e) => setMemoryMb(Number(e.target.value))}
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Firecracker Rootfs Image</Label>
                        <Input
                          className="font-mono text-xs"
                          value={image}
                          onChange={(e) => setImage(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">Submit Command</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </>
        }
      />

      <Tabs defaultValue="inventory">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="inventory">Live Inventory ({visibleResources.length})</TabsTrigger>
            <TabsTrigger value="schemas">Vetted Schemas ({filteredSchemas.length})</TabsTrigger>
          </TabsList>

          <div className="relative w-full sm:w-72">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
            <Input
              placeholder="Filter by tenant, name, incarnation..."
              className="pl-8 h-8 text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <TabsContent value="inventory" className="space-y-3">
          {/* Desktop / iPad Landscape Dense Table */}
          <Card className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Scoped Resource Key</TableHead>
                  <TableHead>Incarnation UUID</TableHead>
                  <TableHead>Generations</TableHead>
                  <TableHead>Reservation</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleResources.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-mono font-medium text-foreground">{r.scopedPath}</div>
                      <div className="text-[10.5px] text-muted-foreground font-mono mt-0.5">
                        rev r{r.commitRevision} · {r.updatedAt}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">
                      {r.incarnationId}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 font-mono text-[11px]">
                        <Badge variant="outline">desired g{r.desiredGeneration}</Badge>
                        <span>/</span>
                        <Badge
                          variant={
                            r.observedGeneration === r.desiredGeneration ? 'success' : 'warning'
                          }
                        >
                          obs g{r.observedGeneration}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {r.reservationUnits.toLocaleString()} {r.reservationUnitLabel}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          r.status === 'ready'
                            ? 'success'
                            : r.status === 'blocked'
                              ? 'destructive'
                              : 'warning'
                        }
                      >
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        {r.observedGeneration < r.desiredGeneration && (
                          <Button
                            variant="default"
                            size="sm"
                            className="h-7 text-[11px] gap-1"
                            onClick={() => {
                              const out = reconcileResourceObservation(r.id)
                              onToast(`${out.title}: ${out.detail}`)
                            }}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Observe g{r.desiredGeneration}</span>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Get(minRevision) Read Inspector"
                          onClick={() => {
                            setReadInspectResource(r)
                            setMinRevInput(r.commitRevision)
                            setReadResult(null)
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Update spec"
                          onClick={() => openEditResource(r)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:text-destructive"
                          title="Delete incarnation"
                          onClick={() => {
                            const out = submitDeleteResource(r.id, `req_del_${r.incarnationId}`)
                            onToast(`${out.title}: ${out.detail}`)
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {/* Phone / Small Tablet Responsive Cards */}
          <div className="grid gap-3 md:hidden">
            {visibleResources.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-mono font-medium text-foreground break-all">
                      {r.scopedPath}
                    </div>
                    <Badge
                      variant={
                        r.status === 'ready'
                          ? 'success'
                          : r.status === 'blocked'
                            ? 'destructive'
                            : 'warning'
                      }
                    >
                      {r.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5 font-mono text-[10.5px]">
                    <Badge variant="outline">{r.incarnationId}</Badge>
                    <Badge variant="secondary">
                      g{r.observedGeneration}/{r.desiredGeneration}
                    </Badge>
                    <Badge variant="outline">
                      {r.reservationUnits} {r.reservationUnitLabel}
                    </Badge>
                    <Badge variant="outline">r{r.commitRevision}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t">
                    {r.observedGeneration < r.desiredGeneration && (
                      <Button
                        size="sm"
                        className="h-7 text-xs gap-1"
                        onClick={() => {
                          const out = reconcileResourceObservation(r.id)
                          onToast(`${out.title}: ${out.detail}`)
                        }}
                      >
                        <RefreshCw className="h-3 w-3" />
                        Observe g{r.desiredGeneration}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => {
                        setReadInspectResource(r)
                        setMinRevInput(r.commitRevision)
                        setReadResult(null)
                      }}
                    >
                      Get(minRev)
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => openEditResource(r)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-destructive ml-auto"
                      onClick={() => {
                        const out = submitDeleteResource(r.id, `req_del_${r.incarnationId}`)
                        onToast(`${out.title}: ${out.detail}`)
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="schemas">
          <div className="grid gap-4 md:grid-cols-2">
            {filteredSchemas.map((schema) => (
              <Card key={schema.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="font-mono text-base">
                      {schema.kind} · {schema.version}
                    </CardTitle>
                    <Badge variant="success">Vetted Core Schema</Badge>
                  </div>
                  <CardDescription>{schema.reducePolicySummary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Declarative Spec Fields
                  </div>
                  <div className="rounded-md border divide-y font-mono text-[11px]">
                    {schema.specFields.map((f) => (
                      <div key={f.name} className="flex items-center justify-between px-2.5 py-1.5">
                        <span className="font-medium text-foreground">
                          {f.name}
                          {f.required ? '*' : ''}
                        </span>
                        <span className="text-muted-foreground">
                          {f.type} (ex: {f.example})
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Resource Dialog */}
      <Dialog open={!!editingResource} onOpenChange={(o) => !o && setEditingResource(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Resource Spec — {editingResource?.name}</DialogTitle>
            <DialogDescription>
              Commits a new <code className="text-foreground">desiredGeneration</code> at HEAD.
              Resource remains <code className="text-foreground">provisioning</code> until the
              controller reports matching <code className="text-foreground">observedGeneration</code>.
            </DialogDescription>
          </DialogHeader>
          {editingResource && (
            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="rounded-md bg-muted/50 px-3 py-2 font-mono text-[11px]">
                {editingResource.scopedPath} · {editingResource.incarnationId}
              </div>
              <div className="space-y-1.5">
                <Label>
                  {editingResource.kind === 'Bucket' ? 'Storage Quota (GB)' : 'vCPU Reservation'}
                </Label>
                <Input
                  type="number"
                  min={1}
                  value={editUnits}
                  onChange={(e) => setEditUnits(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>
                  {editingResource.kind === 'Bucket'
                    ? 'Retention Policy (Days)'
                    : 'Firecracker Rootfs Image'}
                </Label>
                <Input
                  className="font-mono text-xs"
                  value={editImageOrRetention}
                  onChange={(e) => setEditImageOrRetention(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Scoped Request ID</Label>
                <Input
                  className="font-mono text-xs"
                  value={editRequestId}
                  onChange={(e) => setEditRequestId(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditingResource(null)}>
                  Cancel
                </Button>
                <Button type="submit">Commit Generation g{editingResource.desiredGeneration + 1}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Get(scope, key, minRevision) Inspector Dialog */}
      <Dialog
        open={!!readInspectResource}
        onOpenChange={(o) => !o && setReadInspectResource(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Read Consistency Inspector — Get(scope, key, minRevision)</DialogTitle>
            <DialogDescription>
              Tests Plane Atlas’s read promise against the disposable in-memory manifest cache.
            </DialogDescription>
          </DialogHeader>
          {readInspectResource && (
            <div className="space-y-3.5 text-xs">
              <div className="rounded-md border bg-muted/30 p-3 font-mono text-[11px] space-y-1">
                <div>Key: {readInspectResource.scopedPath}</div>
                <div>Incarnation: {readInspectResource.incarnationId}</div>
                <div>
                  Spec: {JSON.stringify(readInspectResource.spec)}
                </div>
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="min-rev">Client minRevision</Label>
                  <Input
                    id="min-rev"
                    type="number"
                    min={1}
                    value={minRevInput}
                    onChange={(e) => setMinRevInput(Number(e.target.value))}
                    className="font-mono text-xs"
                  />
                </div>
                <Button onClick={runReadConsistencyCheck}>Execute Get()</Button>
              </div>
              {readResult && (
                <div className="rounded-md bg-slate-950 text-slate-100 p-3 font-mono text-[11px] leading-relaxed">
                  {readResult}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
