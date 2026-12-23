import React, { useState } from 'react'
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Code2,
  Compass,
  Layers,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { PAGE_RATIONALES } from '@/data/rationales'
import type { NavPageId } from '@/types/atlas'

interface PageHeaderProps {
  pageId: NavPageId
  title: string
  description: string
  actions?: React.ReactNode
}

export function PageHeader({ pageId, title, description, actions }: PageHeaderProps) {
  const rationale = PAGE_RATIONALES[pageId]
  const [inlineExpanded, setInlineExpanded] = useState(false)

  return (
    <div className="space-y-3 mb-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-3xl leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {actions}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                <span>Why this view?</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[94vw] sm:w-[520px] md:w-[580px]">
              <SheetHeader>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="info">UX & Platform Rationale</Badge>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    /{pageId}
                  </Badge>
                </div>
                <SheetTitle>{rationale.title}</SheetTitle>
                <SheetDescription>{rationale.subtitle}</SheetDescription>
              </SheetHeader>

              <div className="mt-4 space-y-5 text-xs leading-relaxed">
                <section className="space-y-1.5">
                  <h3 className="font-semibold text-foreground flex items-center gap-1.5">
                    <Compass className="h-3.5 w-3.5 text-primary" />
                    Why this view & interaction model?
                  </h3>
                  <p className="text-muted-foreground">{rationale.whyThisView}</p>
                </section>

                <section className="space-y-2">
                  <h3 className="font-semibold text-foreground flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-primary" />
                    What it gives the Platform (CPaaS & Go Library)
                  </h3>
                  <ul className="space-y-1.5 text-muted-foreground list-disc pl-4">
                    {rationale.platformValue.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </section>

                <section className="space-y-2">
                  <h3 className="font-semibold text-foreground flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-primary" />
                    What it gives the User (Multi-SaaS Operator)
                  </h3>
                  <ul className="space-y-1.5 text-muted-foreground list-disc pl-4">
                    {rationale.userValue.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </section>

                <section className="space-y-2">
                  <h3 className="font-semibold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    Specific Form & UX Decisions on This Page
                  </h3>
                  <div className="space-y-2">
                    {rationale.formAndUxDecisions.map((d, idx) => (
                      <div key={idx} className="rounded-md border bg-muted/40 p-2.5">
                        <div className="font-medium text-foreground">{d.element}</div>
                        <div className="text-muted-foreground mt-0.5">{d.why}</div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="font-semibold text-foreground">
                    Tod Golding Multi-Tenant SaaS Patterns
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {rationale.goldingPatterns.map((p, idx) => (
                      <Badge key={idx} variant="secondary" className="font-normal">
                        {p}
                      </Badge>
                    ))}
                  </div>
                </section>

                <section className="space-y-2 pb-4">
                  <h3 className="font-semibold text-foreground flex items-center gap-1.5">
                    <Code2 className="h-3.5 w-3.5 text-primary" />
                    Implied Core Go Library / API Contracts
                  </h3>
                  <div className="rounded-md border bg-slate-950 text-slate-100 p-3 font-mono text-[11px] space-y-1.5 overflow-x-auto">
                    {rationale.goInterfaces.map((sig, idx) => (
                      <div key={idx}>{sig}</div>
                    ))}
                  </div>
                </section>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Quick inline collapsible rationale banner for immediate discoverability */}
      {pageId !== 'guide' && (
        <div className="rounded-lg border bg-card/70 px-3.5 py-2.5 text-xs">
          <button
            type="button"
            onClick={() => setInlineExpanded((v) => !v)}
            className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-primary/10 text-primary shrink-0">
                <BookOpen className="h-3 w-3" />
              </span>
              <span className="font-medium text-foreground truncate">
                Design Note: Why this page exists & what it defines for the Go library
              </span>
            </div>
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground shrink-0">
              {inlineExpanded ? 'Hide' : 'Read inline'}
              {inlineExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {inlineExpanded && (
            <div className="mt-3 pt-3 border-t grid gap-3 md:grid-cols-3 text-xs leading-relaxed">
              <div>
                <div className="font-semibold text-foreground mb-1">Why this UX</div>
                <p className="text-muted-foreground">{rationale.whyThisView}</p>
              </div>
              <div>
                <div className="font-semibold text-foreground mb-1">Platform Value</div>
                <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                  {rationale.platformValue.slice(0, 2).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-foreground mb-1">User Value & Go Contract</div>
                <ul className="list-disc pl-4 space-y-1 text-muted-foreground mb-2">
                  {rationale.userValue.slice(0, 2).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
                <code className="block rounded bg-muted px-2 py-1 text-[10.5px] text-foreground truncate">
                  {rationale.goInterfaces[0]}
                </code>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
