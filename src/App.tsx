import { useEffect, useState } from 'react'
import { AppShell, NAV_ITEMS } from '@/components/AppShell'
import { ChaosLabPage } from '@/pages/ChaosLabPage'
import { ControllersPage } from '@/pages/ControllersPage'
import { FlowsPage } from '@/pages/FlowsPage'
import { GuidePage } from '@/pages/GuidePage'
import { IdentityPage } from '@/pages/IdentityPage'
import { ObservabilityPage } from '@/pages/ObservabilityPage'
import { OperationsPage } from '@/pages/OperationsPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { PlanesPage } from '@/pages/PlanesPage'
import { ResourcesPage } from '@/pages/ResourcesPage'
import { TenantsPage } from '@/pages/TenantsPage'
import { AtlasProvider } from '@/store/AtlasContext'
import type { NavPageId } from '@/types/atlas'

const VALID_PAGES = new Set<NavPageId>(NAV_ITEMS.map((i) => i.id))

function parseHashPage(): NavPageId {
  if (typeof window === 'undefined') return 'overview'
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as NavPageId
  return VALID_PAGES.has(raw) ? raw : 'overview'
}

function AtlasRouter() {
  const [activePage, setActivePage] = useState<NavPageId>(() => parseHashPage())
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  useEffect(() => {
    const onHashChange = () => setActivePage(parseHashPage())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => setToastMessage(null), 7000)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
  }, [activePage])

  const navigate = (page: NavPageId) => {
    setActivePage(page)
    window.location.hash = `#/${page}`
  }

  return (
    <AppShell
      activePage={activePage}
      onNavigate={navigate}
      toastMessage={toastMessage}
      onDismissToast={() => setToastMessage(null)}
    >
      {activePage === 'overview' && (
        <OverviewPage onNavigate={navigate} onToast={setToastMessage} />
      )}
      {activePage === 'flows' && <FlowsPage onNavigate={navigate} />}
      {activePage === 'planes' && <PlanesPage onToast={setToastMessage} />}
      {activePage === 'tenants' && <TenantsPage onToast={setToastMessage} />}
      {activePage === 'resources' && <ResourcesPage onToast={setToastMessage} />}
      {activePage === 'operations' && <OperationsPage onToast={setToastMessage} />}
      {activePage === 'controllers' && <ControllersPage onToast={setToastMessage} />}
      {activePage === 'observability' && <ObservabilityPage onToast={setToastMessage} />}
      {activePage === 'identity' && <IdentityPage onToast={setToastMessage} />}
      {activePage === 'lab' && <ChaosLabPage onToast={setToastMessage} />}
      {activePage === 'guide' && <GuidePage onNavigate={navigate} />}
    </AppShell>
  )
}

export default function App() {
  return (
    <AtlasProvider>
      <AtlasRouter />
    </AtlasProvider>
  )
}
