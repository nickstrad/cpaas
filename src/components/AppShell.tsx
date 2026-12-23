import React, { useEffect, useState } from 'react'
import {
  Activity,
  BookMarked,
  Box,
  Cpu,
  FlaskConical,
  GitBranch,
  GitCommitHorizontal,
  Globe,
  KeyRound,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  RotateCcw,
  Sun,
  Users,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { useAtlas } from '@/store/AtlasContext'
import type { NavPageId } from '@/types/atlas'

interface NavItem {
  id: NavPageId
  label: string
  shortLabel: string
  icon: React.ComponentType<{ className?: string }>
  group: 'Command' | 'Multi-Tenant Control' | 'Runtime & Telemetry' | 'Verify & Blueprint'
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Situational Overview', shortLabel: 'Overview', icon: LayoutDashboard, group: 'Command' },
  { id: 'flows', label: 'User Flows & Diagrams', shortLabel: 'Flows', icon: GitBranch, group: 'Command' },
  { id: 'planes', label: 'Control Planes', shortLabel: 'Planes', icon: Layers, group: 'Command' },
  { id: 'tenants', label: 'Tenants & Quotas', shortLabel: 'Tenants', icon: Users, group: 'Multi-Tenant Control' },
  { id: 'resources', label: 'Resources & Schemas', shortLabel: 'Resources', icon: Box, group: 'Multi-Tenant Control' },
  { id: 'operations', label: 'Operations & Chain', shortLabel: 'Ops', icon: GitCommitHorizontal, group: 'Runtime & Telemetry' },
  { id: 'controllers', label: 'External Controllers', shortLabel: 'Controllers', icon: Cpu, group: 'Runtime & Telemetry' },
  { id: 'observability', label: 'Observability & Scaling', shortLabel: 'Observe', icon: Activity, group: 'Runtime & Telemetry' },
  { id: 'identity', label: 'Identity & Revocation', shortLabel: 'Identity', icon: KeyRound, group: 'Verify & Blueprint' },
  { id: 'lab', label: 'Chaos & Failure Lab', shortLabel: 'Lab', icon: FlaskConical, group: 'Verify & Blueprint' },
  { id: 'guide', label: 'UX & Arch Blueprint', shortLabel: 'Guide', icon: BookMarked, group: 'Verify & Blueprint' },
]

const MOBILE_PRIMARY_TABS: NavPageId[] = ['overview', 'flows', 'resources', 'operations']

interface AppShellProps {
  activePage: NavPageId
  onNavigate: (page: NavPageId) => void
  toastMessage: string | null
  onDismissToast: () => void
  children: React.ReactNode
}

export function AppShell({
  activePage,
  onNavigate,
  toastMessage,
  onDismissToast,
  children,
}: AppShellProps) {
  const { state, setScope, resetPrototype, filteredPlanes } = useAtlas()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false
    return localStorage.getItem('plane-atlas-theme') === 'dark'
  })

  useEffect(() => {
    const root = document.documentElement
    if (darkMode) {
      root.classList.add('dark')
      localStorage.setItem('plane-atlas-theme', 'dark')
    } else {
      root.classList.remove('dark')
      localStorage.setItem('plane-atlas-theme', 'light')
    }
  }, [darkMode])

  const planesForSelectedSaaS =
    state.selectedSaaSId === 'all'
      ? state.planes
      : state.planes.filter((p) => p.saasAppId === state.selectedSaaSId)

  const backpressuredCount = filteredPlanes.filter((p) => !p.admissionOpen || !p.objectStoreHealthy).length
  const groups = ['Command', 'Multi-Tenant Control', 'Runtime & Telemetry', 'Verify & Blueprint'] as const

  const handleNavClick = (page: NavPageId) => {
    onNavigate(page)
    setMobileMenuOpen(false)
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-4 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-mono text-xs font-bold shadow-xs">
          PA
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold tracking-tight leading-none">Plane Atlas</div>
          <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
            Multi-Tenant CPaaS Prototype
          </div>
        </div>
      </div>

      {/* Multi-SaaS Scope Selector */}
      <div className="px-3 pb-3 space-y-2">
        <div className="space-y-1">
          <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            SaaS Application
          </span>
          <Select
            value={state.selectedSaaSId}
            onValueChange={(val) => setScope(val, 'all')}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All SaaS Apps" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All SaaS Apps ({state.saasApps.length})</SelectItem>
              {state.saasApps.map((app) => (
                <SelectItem key={app.id} value={app.id}>
                  {app.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Control Plane
          </span>
          <Select
            value={state.selectedPlaneId}
            onValueChange={(val) => setScope(state.selectedSaaSId, val)}
          >
            <SelectTrigger className="h-8 text-xs font-mono">
              <SelectValue placeholder="All Planes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                All Planes ({planesForSelectedSaaS.length})
              </SelectItem>
              {planesForSelectedSaaS.map((p) => {
                const app = state.saasApps.find((a) => a.id === p.saasAppId)
                return (
                  <SelectItem key={p.id} value={p.id}>
                    {app?.slug} / {p.name} (r{p.headRevision})
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />

      {/* Nav Groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {groups.map((group) => (
          <div key={group} className="space-y-0.5">
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group}
            </div>
            {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
              const Icon = item.icon
              const isActive = activePage === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                    isActive
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground font-semibold'
                      : 'text-sidebar-foreground/80 hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')} />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'lab' && backpressuredCount > 0 && (
                    <Badge variant="destructive" className="ml-auto px-1.5 py-0 text-[10px]">
                      Alert
                    </Badge>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      <Separator />

      {/* Footer Utilities */}
      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 h-8 text-xs gap-1.5"
            onClick={() => setDarkMode((d) => !d)}
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2.5 text-xs gap-1 text-muted-foreground"
            onClick={resetPrototype}
            title="Reset browser mock state to seed data"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        </div>
        <div className="rounded-md bg-muted/60 px-2.5 py-1.5 text-[10.5px] text-muted-foreground flex items-center justify-between">
          <span>Browser Mock Store</span>
          <span className="font-mono text-foreground">localStorage</span>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r bg-sidebar z-30">
        {sidebarContent}
      </aside>

      {/* Mobile & Tablet Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b bg-card/95 backdrop-blur px-3 py-2.5 lg:hidden">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground font-mono text-[11px] font-bold shrink-0">
            PA
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold leading-none truncate">Plane Atlas</div>
            <div className="text-[10px] text-muted-foreground truncate mt-0.5">
              {state.selectedSaaSId === 'all'
                ? `All SaaS (${state.saasApps.length})`
                : state.saasApps.find((a) => a.id === state.selectedSaaSId)?.name}
            </div>
          </div>
        </div>

        {/* Quick Mobile/iPad SaaS Switcher */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Select
            value={state.selectedSaaSId}
            onValueChange={(val) => setScope(val, 'all')}
          >
            <SelectTrigger className="h-8 w-[125px] sm:w-[165px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All SaaS</SelectItem>
              {state.saasApps.map((app) => (
                <SelectItem key={app.id} value={app.id}>
                  {app.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setDarkMode((d) => !d)}
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {/* Mobile & Tablet Slide-Out Navigation Sheet */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="p-0 w-[82vw] max-w-[280px]">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation Menu</SheetTitle>
          </SheetHeader>
          {sidebarContent}
        </SheetContent>
      </Sheet>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Desktop Context Strip */}
        <div className="hidden lg:flex items-center justify-between border-b bg-card/70 px-6 py-2.5 text-xs sticky top-0 z-20 backdrop-blur">
          <div className="flex items-center gap-2 text-muted-foreground min-w-0">
            <Globe className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="font-medium text-foreground">
              {state.selectedSaaSId === 'all'
                ? 'Platform Fleet (All SaaS Apps)'
                : state.saasApps.find((a) => a.id === state.selectedSaaSId)?.name}
            </span>
            <span>/</span>
            <span className="font-mono text-[11px]">
              {state.selectedPlaneId === 'all'
                ? `${filteredPlanes.length} control planes`
                : filteredPlanes[0]?.id}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  backpressuredCount > 0 ? 'bg-amber-500' : 'bg-emerald-500',
                )}
              />
              <span className="text-muted-foreground">
                Control Plane:{' '}
                <strong className="text-foreground font-medium">
                  {backpressuredCount > 0 ? `${backpressuredCount} Backpressured` : 'Healthy'}
                </strong>
              </span>
            </div>
            <Separator orientation="vertical" className="h-3.5" />
            <button
              type="button"
              onClick={() => handleNavClick('flows')}
              className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <GitBranch className="h-3.5 w-3.5 text-primary" />
              <span>
                Scope: <strong className="text-foreground font-medium">CPaaS Only · Flows</strong>
              </span>
            </button>
          </div>
        </div>

        {/* Live Protocol Toast Feedback */}
        {toastMessage && (
          <div className="px-4 sm:px-6 pt-3">
            <div className="flex items-start justify-between gap-3 rounded-lg border border-primary/25 bg-accent/60 px-3.5 py-2.5 text-xs text-foreground shadow-xs">
              <div className="font-mono leading-relaxed">{toastMessage}</div>
              <button
                type="button"
                onClick={onDismissToast}
                className="rounded p-0.5 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 px-3.5 py-4 sm:px-6 sm:py-5 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Phone / Small Tablet UX) */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t bg-card/95 backdrop-blur md:hidden pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          {MOBILE_PRIMARY_TABS.map((tabId) => {
            const item = NAV_ITEMS.find((i) => i.id === tabId)!
            const Icon = item.icon
            const active = activePage === tabId
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => handleNavClick(tabId)}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-muted-foreground cursor-pointer"
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
