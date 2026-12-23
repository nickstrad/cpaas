import {
  ArrowRight,
  Code2,
  Compass,
  Laptop,
  Layers,
  Smartphone,
  Tablet,
  UserCheck,
} from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PAGE_RATIONALES } from '@/data/rationales'
import type { NavPageId } from '@/types/atlas'

const ORDERED_PAGES: NavPageId[] = [
  'overview',
  'flows',
  'planes',
  'tenants',
  'resources',
  'operations',
  'controllers',
  'observability',
  'identity',
  'lab',
]

export function GuidePage({ onNavigate }: { onNavigate: (page: NavPageId) => void }) {
  return (
    <div className="space-y-6">
      <PageHeader
        pageId="guide"
        title="UX & Platform Architecture Blueprint"
        description="Complete page-by-page rationale explaining why each view, form, and interaction exists—and what each gives Plane Atlas (Go library + hosted CPaaS) and its multi-SaaS operator."
      />

      {/* Responsive Form-Factor Strategy (Phone / iPad / MacBook) */}
      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Smartphone className="h-4 w-4 text-primary" />
              Phone (On-Call Triage)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed space-y-1">
            <p>
              Sticky compact SaaS switcher + bottom 5-tab bar (Overview, Resources, Ops, Observe,
              More). Tables automatically collapse into touch-friendly cards so operators can bump a
              tenant quota, fence a controller, or check Control vs. App Plane blast radius one-handed.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Tablet className="h-4 w-4 text-primary" />
              iPad (Review & Operations)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed space-y-1">
            <p>
              Slide-over navigation drawer maximizes viewport width for 2-column plane/tenant grids,
              Recharts telemetry, and slide-over Rationale & Inspector sheets—ideal for architecture
              walkthroughs and incident coordination.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Laptop className="h-4 w-4 text-primary" />
              MacBook (Deep Control Plane Work)
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed space-y-1">
            <p>
              Persistent left sidebar with instant SaaS App + Control Plane scope switching, dense
              operator tables for incarnation UUIDs and idempotency testing, and full multi-panel
              observability & chaos lab workflows.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Go Library Core Contract Reference */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-primary" />
            Reusable Go Library Boundary Driven by This UI
          </CardTitle>
          <CardDescription>
            Every screen and form in this prototype maps cleanly to the core Go signatures defined in
            your Plane Atlas specification—so backend implementation stays crisp and domain-free.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3 text-xs">
          <div className="rounded-lg bg-slate-950 text-slate-100 p-3.5 font-mono text-[11px] space-y-1.5">
            <div className="text-sky-300 font-semibold">// Public Control API</div>
            <div>Submit(scope, requestID, cmd) → opID</div>
            <div>Get(scope, key, minRev) → (res, rev)</div>
            <div>Operation(scope, opID) → (dec, rev, obsGen)</div>
          </div>
          <div className="rounded-lg bg-slate-950 text-slate-100 p-3.5 font-mono text-[11px] space-y-1.5">
            <div className="text-emerald-300 font-semibold">// Resource Extension</div>
            <div>Reduce(state, cmd) → (nextState, out)</div>
            <div>Observe(scope, key) → actualState</div>
            <div>Ensure(scope, key, spec, gen) → obs</div>
            <div>Delete(scope, key, gen) → obs</div>
          </div>
          <div className="rounded-lg bg-slate-950 text-slate-100 p-3.5 font-mono text-[11px] space-y-1.5">
            <div className="text-amber-300 font-semibold">// Provider Interfaces</div>
            <div>CommandLog: Append / Replay</div>
            <div>StateStore: Snapshot / Put / CASHead</div>
            <div>Identity: Verify(iss, aud, sub)</div>
            <div>Telemetry: Redact &amp; BoundedExport</div>
          </div>
        </CardContent>
      </Card>

      {/* Page-by-Page Full Rationale Cards */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Page-by-Page Design Rationale ({ORDERED_PAGES.length} Views)
        </h2>

        {ORDERED_PAGES.map((pid, index) => {
          const r = PAGE_RATIONALES[pid]
          return (
            <Card key={pid}>
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary" className="font-mono">
                        {String(index + 1).padStart(2, '0')}
                      </Badge>
                      <CardTitle className="text-base">{r.title}</CardTitle>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        #{pid}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1">{r.subtitle}</CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="self-start sm:self-center gap-1 text-xs shrink-0"
                    onClick={() => onNavigate(pid)}
                  >
                    Open Live View <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 text-xs leading-relaxed">
                <div className="rounded-md bg-muted/40 p-3">
                  <div className="font-semibold text-foreground flex items-center gap-1.5 mb-1">
                    <Compass className="h-3.5 w-3.5 text-primary" />
                    Why We Suggest This View
                  </div>
                  <p className="text-muted-foreground">{r.whyThisView}</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="font-semibold text-foreground flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-primary" />
                      What It Gives the Platform
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                      {r.platformValue.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-semibold text-foreground flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 text-primary" />
                      What It Gives the User
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                      {r.userValue.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-foreground">Key Form &amp; UX Decisions</div>
                  <div className="grid gap-2 md:grid-cols-3">
                    {r.formAndUxDecisions.map((d, i) => (
                      <div key={i} className="rounded-md border p-2.5 bg-card">
                        <div className="font-medium text-foreground">{d.element}</div>
                        <div className="text-muted-foreground mt-0.5 text-[11px]">{d.why}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t">
                  <div className="flex flex-wrap gap-1.5">
                    {r.goldingPatterns.map((p, i) => (
                      <Badge key={i} variant="secondary" className="text-[10.5px] font-normal">
                        {p}
                      </Badge>
                    ))}
                  </div>
                  <div className="font-mono text-[10.5px] text-muted-foreground truncate">
                    {r.goInterfaces[0]}
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
