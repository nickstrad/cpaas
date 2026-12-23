import { useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  GitCommitHorizontal,
  RefreshCcw,
  ShieldAlert,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAtlas } from '@/store/AtlasContext'
import type { ManifestNode } from '@/types/atlas'

export function OperationsPage({ onToast }: { onToast: (msg: string) => void }) {
  const { filteredOperations, filteredManifests, filteredPlanes, replayOperation } = useAtlas()
  const [selectedManifest, setSelectedManifest] = useState<ManifestNode | null>(
    filteredManifests[0] ?? null,
  )
  const [filterDecision, setFilterDecision] = useState<'all' | 'approved' | 'rejected'>('all')

  const visibleOps = filteredOperations.filter((op) =>
    filterDecision === 'all' ? true : op.decision === filterDecision,
  )

  const activeManifest =
    selectedManifest && filteredManifests.some((m) => m.manifestId === selectedManifest.manifestId)
      ? selectedManifest
      : filteredManifests[0] ?? null

  return (
    <div className="space-y-5">
      <PageHeader
        pageId="operations"
        title="Operations Ledger & Manifest Commit Chain"
        description="Distinguish Accepted (Redpanda 202) → Committed (S3 Conditional HEAD) → Applied (Controller Observation) and verify idempotent retry receipts."
      />

      {/* 3-Stage Durability Pipeline Visual */}
      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                1. Accepted
              </span>
              <Badge variant="info">HTTP 202</Badge>
            </div>
            <div className="text-sm font-semibold">Redpanda Log Append</div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Validates caller & command shape, assigns <code className="text-foreground">operationID</code>,
              and returns 202 only after replicated acknowledgement on the plane’s stable partition.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                2. Committed
              </span>
              <Badge variant="secondary">S3 CAS ETag</Badge>
            </div>
            <div className="text-sm font-semibold">Immutable Delta + Manifest</div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Bounded writer runs deterministic <code className="text-foreground">Reduce()</code> for
              quotas & generations, then atomically swaps <code className="text-foreground">HEAD</code>{' '}
              via conditional write. Rejection here is final.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                3. Applied
              </span>
              <Badge variant="success">obsGen == desGen</Badge>
            </div>
            <div className="text-sm font-semibold">Target Controller Confirms</div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Customer controller reconciles target VM/bucket and submits observation command. Ready
              only when observed generation matches committed generation.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Manifest Chain Explorer */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle>S3 Immutable Manifest Chain Explorer</CardTitle>
              <CardDescription>
                Click any published revision to inspect its HEAD pointer, ETag, snapshot base, and delta references.
              </CardDescription>
            </div>
            {filteredPlanes[0] && (
              <Badge variant="outline" className="font-mono text-[11px] self-start">
                planes/{filteredPlanes[0].name}/HEAD → r{filteredPlanes[0].headRevision}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {filteredManifests.slice(0, 8).map((node, idx) => {
              const isSelected = activeManifest?.manifestId === node.manifestId
              return (
                <div key={node.manifestId} className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedManifest(node)}
                    className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-primary bg-accent/60 text-foreground'
                        : 'bg-card hover:bg-muted/50 text-muted-foreground'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                      <GitCommitHorizontal className="h-3.5 w-3.5 text-primary" />
                      <span>r{node.revision}</span>
                      {idx === 0 && (
                        <Badge variant="success" className="text-[9px] px-1 py-0">
                          HEAD
                        </Badge>
                      )}
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground mt-0.5">
                      {node.snapshotRef} + {node.deltaRefs.length}Δ
                    </div>
                  </button>
                  {idx < Math.min(filteredManifests.length, 8) - 1 && (
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  )}
                </div>
              )
            })}
          </div>

          {activeManifest && (
            <div className="rounded-lg border bg-slate-950 text-slate-100 p-3.5 font-mono text-[11px] space-y-2 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-300 border-b border-slate-800 pb-2">
                <span>
                  HEAD → <strong className="text-sky-300">{activeManifest.manifestId}</strong>
                </span>
                <span>ETag: {activeManifest.etag}</span>
              </div>
              <div>
                <span className="text-slate-400">Chain: </span>
                <span className="text-emerald-300">{activeManifest.snapshotRef}</span>
                {activeManifest.deltaRefs.length > 0 && (
                  <span className="text-amber-300">
                    {' '}
                    + {activeManifest.deltaRefs.join(' + ')}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-4 text-slate-400">
                <span>Consumed Log Offset: {activeManifest.consumedLogOffset}</span>
                <span>Receipts in Batch: {activeManifest.receiptCount}</span>
                <span>Committed: {activeManifest.committedAt}</span>
              </div>
              <div className="text-slate-200 pt-1">Summary: {activeManifest.summary}</div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Operation Receipts & Idempotency Testing */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle>Operation Receipts ({visibleOps.length})</CardTitle>
              <CardDescription>
                Test idempotent retry recovery (same scoped requestID + same payload) vs. conflict
                rejection (same requestID + mutated payload).
              </CardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              {(['all', 'approved', 'rejected'] as const).map((f) => (
                <Button
                  key={f}
                  variant={filterDecision === f ? 'default' : 'outline'}
                  size="sm"
                  className="h-7 text-xs capitalize"
                  onClick={() => setFilterDecision(f)}
                >
                  {f}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0 sm:p-5 sm:pt-0">
          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Operation & Request ID</TableHead>
                  <TableHead>Tenant / Target</TableHead>
                  <TableHead>Stage & Decision</TableHead>
                  <TableHead>Revision / Gen</TableHead>
                  <TableHead className="text-right">Idempotency Test</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleOps.map((op) => (
                  <TableRow key={op.operationId}>
                    <TableCell>
                      <div className="font-mono font-medium text-foreground">{op.operationId}</div>
                      <div className="font-mono text-[10.5px] text-muted-foreground">
                        req: {op.requestId}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {op.tenantName} / {op.resourceKind} /{' '}
                        <span className="font-mono">{op.resourceName}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground max-w-md truncate">
                        {op.decisionReason}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            op.stage === 'applied'
                              ? 'success'
                              : op.stage === 'committed'
                                ? 'info'
                                : 'secondary'
                          }
                        >
                          {op.stage}
                        </Badge>
                        <Badge
                          variant={
                            op.decision === 'approved'
                              ? 'success'
                              : op.decision === 'rejected'
                                ? 'destructive'
                                : 'warning'
                          }
                        >
                          {op.decision}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-[11px]">
                      <div>r{op.commitRevision ?? '—'} · off:{op.redpandaOffset}</div>
                      <div className="text-muted-foreground">
                        obs g{op.observedGeneration} / des g{op.desiredGeneration}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-[11px] gap-1"
                          onClick={() => {
                            const out = replayOperation(op.operationId, false)
                            onToast(`${out.title}: ${out.detail}`)
                          }}
                        >
                          <RefreshCcw className="h-3 w-3" />
                          <span>Retry Same</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-[11px] gap-1 text-rose-600 dark:text-rose-400"
                          onClick={() => {
                            const out = replayOperation(op.operationId, true)
                            onToast(`${out.title}: ${out.detail}`)
                          }}
                        >
                          <ShieldAlert className="h-3 w-3" />
                          <span>Mutate Payload</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-2.5 p-3 md:hidden">
            {visibleOps.map((op) => (
              <div key={op.operationId} className="rounded-lg border p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold">{op.operationId}</span>
                  <div className="flex items-center gap-1">
                    <Badge variant={op.stage === 'applied' ? 'success' : 'info'}>{op.stage}</Badge>
                    <Badge variant={op.decision === 'rejected' ? 'destructive' : 'success'}>
                      {op.decision}
                    </Badge>
                  </div>
                </div>
                <div className="font-medium">
                  {op.tenantName} / {op.resourceKind} / <span className="font-mono">{op.resourceName}</span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {op.decisionReason}
                </p>
                <div className="flex items-center justify-between text-[10.5px] font-mono text-muted-foreground">
                  <span>req: {op.requestId}</span>
                  <span>r{op.commitRevision ?? '—'}</span>
                </div>
                <div className="flex gap-1.5 pt-2 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs flex-1"
                    onClick={() => {
                      const out = replayOperation(op.operationId, false)
                      onToast(`${out.title}: ${out.detail}`)
                    }}
                  >
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Retry Same
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs flex-1 text-rose-600"
                    onClick={() => {
                      const out = replayOperation(op.operationId, true)
                      onToast(`${out.title}: ${out.detail}`)
                    }}
                  >
                    <AlertCircle className="h-3 w-3 mr-1" />
                    Mutate (409)
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Clock className="h-3.5 w-3.5" />
        <span>
          Timeout after publication? Always query <code className="text-foreground">Operation(scope, operationID)</code>{' '}
          or replay with the identical scoped <code className="text-foreground">requestID</code> before creating a new request.
        </span>
      </div>
    </div>
  )
}
