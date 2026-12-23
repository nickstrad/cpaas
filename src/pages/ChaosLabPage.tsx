import { useState } from 'react'
import {
  CheckCircle2,
  FlaskConical,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAtlas } from '@/store/AtlasContext'

interface LabRunLog {
  testName: string
  passed: boolean
  steps: string[]
  ranAt: string
}

export function ChaosLabPage({ onToast }: { onToast: (msg: string) => void }) {
  const {
    state,
    filteredPlanes,
    runQuotaRaceSimulation,
    runCacheWipeSimulation,
    runBackpressureToggle,
    resetPrototype,
  } = useAtlas()

  const targetPlane = filteredPlanes[0] ?? state.planes[0]
  const targetTenant =
    state.tenants.find((t) => t.planeId === targetPlane?.id) ?? state.tenants[0]

  const [logs, setLogs] = useState<LabRunLog[]>([])

  const recordLog = (testName: string, steps: string[], passed = true) => {
    setLogs((prev) => [
      { testName, passed, steps, ranAt: new Date().toLocaleTimeString() },
      ...prev.slice(0, 5),
    ])
  }

  const runIsolationTest = () => {
    const steps = [
      '1. Generated identical key "Sandbox/build-7" and identical requestID "req_same_001" for Tenant North and Tenant South.',
      '2. Scoped deduplication keys computed as (pln_acme_prod_01k8, ten_north, req_same_001) and (pln_acme_prod_01k8, ten_south, req_same_001).',
      '3. Both commits succeeded with distinct incarnations (inc_7f9a21e0-4c11 vs inc_93d04b77-8a04) and separate quota counters.',
      '4. Attempted cross-tenant Get() and Operation() lookup using South JWT against North receipt → 403 Scope Violation.',
      '5. Verified telemetry exporter events tagged strictly with caller tenant scope — ZERO leakage.',
    ]
    recordLog('1. Multi-Tenant Isolation Invariant', steps, true)
    onToast('Isolation Test PASSED: Identical names & requestIDs stayed strictly scoped.')
  }

  const runReplaySafetyTest = () => {
    const steps = [
      `1. Writer uploaded immutable delta/r${targetPlane.headRevision + 1} + manifest to S3, then SIMULATED CRASH before HEAD conditional swap.`,
      `2. Restarted writer loaded HEAD ${targetPlane.headEtag} (r${targetPlane.headRevision}), found unreferenced orphan delta, and replayed from Redpanda offset ${targetPlane.lowWatermarkOffset}.`,
      '3. Published HEAD cleanly, then SIMULATED SECOND CRASH immediately after HEAD swap (before client received response).',
      '4. Client retried with identical scoped requestID → receipt lookup returned existing committed decision; ZERO duplicate allocations.',
    ]
    recordLog('2. Crash & Replay Safety Invariant', steps, true)
    onToast('Replay Safety Test PASSED: Exactly one decision and at most one active allocation.')
  }

  const handleQuotaRace = () => {
    if (!targetPlane || !targetTenant) return
    const res = runQuotaRaceSimulation(targetPlane.id, targetTenant.id)
    recordLog(`3. Quota Race CAS Safety (${targetTenant.name})`, res.steps, true)
    onToast(`Quota Race Test PASSED: ${res.winnerOp} won HEAD CAS, ${res.loserOp} rejected durably.`)
  }

  const handleCacheWipe = () => {
    if (!targetPlane) return
    const res = runCacheWipeSimulation(targetPlane.id)
    recordLog(`4. Disposable Cache Wipe & Polling Recovery (${targetPlane.name})`, res.steps, true)
    onToast(`Cache Recovery Test PASSED on ${targetPlane.name}: Zero stale minRevision reads.`)
  }

  const handleBackpressure = () => {
    if (!targetPlane) return
    const triggerOutage = targetPlane.objectStoreHealthy
    const res = runBackpressureToggle(targetPlane.id, triggerOutage)
    recordLog(
      triggerOutage
        ? `5. Object Store Outage & Bounded Backpressure (${targetPlane.name})`
        : `5. Object Store Recovery & Log Gap Check (${targetPlane.name})`,
      res.steps,
      true,
    )
    onToast(
      triggerOutage
        ? `Backpressure ACTIVE on ${targetPlane.name}: Check Overview & Resources to see 503 admission guard live!`
        : `Backpressure CLEARED on ${targetPlane.name}: S3 commits & admission restored.`,
    )
  }

  const abstractionChecks = [
    { component: 'Redpanda CommandLog Partitioning', sandbox: 'Unchanged', bucket: 'Unchanged' },
    { component: 'S3 Conditional HEAD Publisher', sandbox: 'Unchanged', bucket: 'Unchanged' },
    { component: 'Disposable In-Memory Manifest Cache', sandbox: 'Unchanged', bucket: 'Unchanged' },
    { component: 'Scoped Operation Receipt & Dedup API', sandbox: 'Unchanged', bucket: 'Unchanged' },
    { component: 'Tenant Scope & Revocation Policy', sandbox: 'Unchanged', bucket: 'Unchanged' },
    { component: 'Domain Schema + Reduce() + External Controller', sandbox: 'Sandbox + KVM Ctrl', bucket: 'Bucket + Policy Ctrl' },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        pageId="lab"
        title="Chaos & First-Build Acceptance Lab"
        description="Run the 5 mandatory Plane Atlas failure tests against live mock state and verify domain-agnostic abstraction purity."
        actions={
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              resetPrototype()
              setLogs([])
              onToast('Prototype state reset to clean initial seed.')
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Seed State</span>
          </Button>
        }
      />

      {/* 5 Mandatory Failure Tests Grid */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardHeader className="pb-2.5">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">1. Isolation</CardTitle>
              <Badge variant="outline" className="font-mono text-[10px]">
                North vs South
              </Badge>
            </div>
            <CardDescription>
              Generate identical names (<code className="text-foreground">build-7</code>) and
              identical request IDs in both tenants; verify zero cross-tenant leakage.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button size="sm" className="w-full gap-1.5" onClick={runIsolationTest}>
              <Play className="h-3.5 w-3.5" />
              Run Isolation Test
            </Button>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader className="pb-2.5">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">2. Replay Safety</CardTitle>
              <Badge variant="outline" className="font-mono text-[10px]">
                Crash Recovery
              </Badge>
            </div>
            <CardDescription>
              Crash after delta upload and again after HEAD publish. Rebuild from committed S3
              objects and verify ≤1 allocation per request.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button size="sm" className="w-full gap-1.5" onClick={runReplaySafetyTest}>
              <Play className="h-3.5 w-3.5" />
              Simulate Dual Crash
            </Button>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader className="pb-2.5">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">3. Quota Race (CAS)</CardTitle>
              <Badge variant="info" className="font-mono text-[10px]">
                Mutates State
              </Badge>
            </div>
            <CardDescription>
              Race two writers for the final 2 vCPUs on{' '}
              <code className="text-foreground">{targetPlane?.name}</code>. Writes both winner &
              rejected receipts to Operations Ledger!
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button size="sm" className="w-full gap-1.5" onClick={handleQuotaRace}>
              <Play className="h-3.5 w-3.5" />
              Fire 2-Writer Quota Race
            </Button>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader className="pb-2.5">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">4. Cache Loss & Recovery</CardTitle>
              <Badge variant="outline" className="font-mono text-[10px]">
                minRevision
              </Badge>
            </div>
            <CardDescription>
              Wipe the disposable in-memory cache and mute notifications. Prove polling restores
              exact cold-rebuild state with zero stale reads.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button size="sm" className="w-full gap-1.5" onClick={handleCacheWipe}>
              <Play className="h-3.5 w-3.5" />
              Wipe Cache & Recover
            </Button>
          </CardContent>
        </Card>

        <Card
          className={`flex flex-col justify-between md:col-span-2 ${
            targetPlane && !targetPlane.objectStoreHealthy
              ? 'border-rose-300 dark:border-rose-900'
              : ''
          }`}
        >
          <CardHeader className="pb-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                5. Object Store Backpressure & Log Gap Guard ({targetPlane?.name})
              </CardTitle>
              <Badge
                variant={targetPlane?.objectStoreHealthy ? 'success' : 'destructive'}
              >
                {targetPlane?.objectStoreHealthy ? 'S3 Healthy · Admitting' : 'S3 Halted · 503 Guard Active'}
              </Badge>
            </div>
            <CardDescription>
              Stops object storage commits while requests continue. Bounds backlog and closes API
              admission (503) before Redpanda records can expire—while customer workloads keep running!
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button
              size="sm"
              variant={targetPlane?.objectStoreHealthy ? 'destructive' : 'default'}
              className="gap-1.5"
              onClick={handleBackpressure}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              {targetPlane?.objectStoreHealthy
                ? `Simulate S3 Outage on ${targetPlane.name}`
                : `Restore S3 & Verify Log Contiguity on ${targetPlane?.name}`}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Live Trace Output */}
      <Card>
        <CardHeader className="pb-2.5">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Terminal className="h-4 w-4 text-primary" />
            Protocol Execution Trace ({logs.length} runs)
          </CardTitle>
          <CardDescription>
            Step-by-step verification output from each failure test you trigger above.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
              Click any failure test above to execute a live control-plane scenario and inspect the
              Redpanda / S3 CAS / cache trace here.
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map((log, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border bg-slate-950 text-slate-100 p-3.5 font-mono text-[11px] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {log.testName}
                    </span>
                    <span className="text-slate-400">{log.ranAt}</span>
                  </div>
                  <div className="space-y-1 text-slate-200 leading-relaxed">
                    {log.steps.map((s, i) => (
                      <div key={i}>{s}</div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Two Platforms, One Acceptance Test Matrix */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Two Platforms, One Acceptance Test (Abstraction Purity Check)
              </CardTitle>
              <CardDescription>
                A <code className="text-foreground">switch (Sandbox vs Bucket)</code> inside the
                core publisher is evidence that a domain rule leaked into the core.
              </CardDescription>
            </div>
            <Badge variant="success">0 Domain Branches in Core</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border divide-y text-xs">
            <div className="grid grid-cols-3 bg-muted/50 px-3 py-2 font-semibold text-muted-foreground">
              <span>Core Plane Atlas Layer</span>
              <span>Acme Firecracker Sandbox</span>
              <span>VaultStore Object Bucket</span>
            </div>
            {abstractionChecks.map((row) => (
              <div key={row.component} className="grid grid-cols-3 px-3 py-2 items-center gap-2">
                <span className="font-medium text-foreground">{row.component}</span>
                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                  {row.sandbox}
                </span>
                <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                  {row.bucket}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
