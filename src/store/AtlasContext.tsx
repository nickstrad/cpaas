import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { INITIAL_ATLAS_STATE } from '@/data/seed'
import type {
  AtlasState,
  ControlPlane,
  ControllerNode,
  DeploymentMode,
  IdentityProvider,
  IsolationTier,
  ManagedResource,
  OperationReceipt,
  ResourceSchema,
  SaaSApp,
  SituationalEvent,
  TelemetryExporter,
  Tenant,
  TenantTier,
} from '@/types/atlas'

const STORAGE_KEY = 'plane-atlas-prototype-v1'

function randHex(len: number): string {
  const chars = '0123456789abcdef'
  let out = ''
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export interface SubmitResourceInput {
  planeId: string
  tenantId: string
  kind: string
  name: string
  requestId: string
  spec: Record<string, string | number | boolean>
  reservationUnits: number
  reservationUnitLabel: string
}

export interface ActionOutcome {
  ok: boolean
  code: number
  title: string
  detail: string
  operationId?: string
}

interface AtlasContextValue {
  state: AtlasState
  filteredPlanes: ControlPlane[]
  filteredTenants: Tenant[]
  filteredResources: ManagedResource[]
  filteredOperations: OperationReceipt[]
  filteredManifests: AtlasState['manifests']
  filteredControllers: ControllerNode[]
  filteredIdps: IdentityProvider[]
  filteredExporters: TelemetryExporter[]
  filteredEvents: SituationalEvent[]
  filteredSchemas: ResourceSchema[]
  setScope: (saasId: string, planeId?: string) => void
  resetPrototype: () => void

  // SaaS & Planes CRUD
  createSaaSApp: (input: {
    name: string
    slug: string
    domainType: SaaSApp['domainType']
    description: string
    dataPlaneEndpoint: string
    ownerTeam: string
  }) => ActionOutcome
  createControlPlane: (input: {
    saasAppId: string
    name: string
    region: string
    deploymentMode: DeploymentMode
    isolationTier: IsolationTier
    bootstrapConfigRef: string
  }) => ActionOutcome
  updateControlPlane: (planeId: string, patch: Partial<ControlPlane>) => void
  deleteControlPlane: (planeId: string) => void
  compactPlaneSnapshot: (planeId: string) => ActionOutcome

  // Tenants CRUD
  createTenant: (input: {
    planeId: string
    name: string
    tier: TenantTier
    isolationModel: IsolationTier
    vcpuLimit: number
    storageGbLimit: number
    resourceCountLimit: number
    rpmLimit: number
    idpGroupClaim: string
  }) => ActionOutcome
  updateTenant: (tenantId: string, patch: Partial<Tenant>) => void
  deleteTenant: (tenantId: string) => void

  // Schemas & Resources CRUD
  createSchema: (input: Omit<ResourceSchema, 'id'>) => ActionOutcome
  submitCreateResource: (input: SubmitResourceInput) => ActionOutcome
  submitUpdateResource: (
    resourceId: string,
    specPatch: Record<string, string | number | boolean>,
    newReservationUnits: number,
    requestId: string,
  ) => ActionOutcome
  submitDeleteResource: (resourceId: string, requestId: string) => ActionOutcome
  reconcileResourceObservation: (resourceId: string) => ActionOutcome

  // Operations idempotency tests
  replayOperation: (operationId: string, mutatePayload: boolean) => ActionOutcome

  // Controllers CRUD
  createController: (input: Omit<ControllerNode, 'id' | 'fencingEpoch' | 'pullRevision' | 'reconcileQueueDepth' | 'lastHeartbeatSecAgo'>) => ActionOutcome
  updateController: (controllerId: string, patch: Partial<ControllerNode>) => void
  fenceController: (controllerId: string) => ActionOutcome
  deleteController: (controllerId: string) => void

  // Identity CRUD
  createIdentityProvider: (input: Omit<IdentityProvider, 'id'>) => ActionOutcome
  updateIdentityProvider: (idpId: string, patch: Partial<IdentityProvider>) => void
  deleteIdentityProvider: (idpId: string) => void
  setRevocationCacheFresh: (fresh: boolean) => void

  // Telemetry Exporters CRUD
  createExporter: (input: Omit<TelemetryExporter, 'id' | 'queueDepth' | 'droppedNonAuditCount'>) => ActionOutcome
  updateExporter: (exporterId: string, patch: Partial<TelemetryExporter>) => void
  deleteExporter: (exporterId: string) => void

  // Chaos & First-Build Failure Tests
  runQuotaRaceSimulation: (planeId: string, tenantId: string) => { steps: string[]; winnerOp: string; loserOp: string }
  runCacheWipeSimulation: (planeId: string) => { steps: string[] }
  runBackpressureToggle: (planeId: string, outage: boolean) => { steps: string[] }
}

const AtlasContext = createContext<AtlasContextValue | null>(null)

export function AtlasProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AtlasState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as AtlasState
        if (parsed && Array.isArray(parsed.saasApps) && Array.isArray(parsed.planes)) {
          return parsed
        }
      }
    } catch {
      // Fallback to initial seed
    }
    return INITIAL_ATLAS_STATE
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, [state])

  const appendEvent = (
    prev: AtlasState,
    event: Omit<SituationalEvent, 'id' | 'timestamp'>,
  ): SituationalEvent[] => [
    {
      ...event,
      id: `evt_${randHex(6)}`,
      timestamp: 'just now',
    },
    ...prev.events.slice(0, 29),
  ]

  const setScope = (saasId: string, planeId = 'all') => {
    setState((prev) => ({
      ...prev,
      selectedSaaSId: saasId,
      selectedPlaneId: planeId,
    }))
  }

  const resetPrototype = () => {
    localStorage.removeItem(STORAGE_KEY)
    setState(INITIAL_ATLAS_STATE)
  }

  const createSaaSApp: AtlasContextValue['createSaaSApp'] = (input) => {
    const cleanSlug = input.slug.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'app'
    const saasId = `saas_${cleanSlug}_${randHex(4)}`
    const planeId = `pln_${cleanSlug}_prod_${randHex(4)}`
    const newApp: SaaSApp = {
      id: saasId,
      name: input.name.trim(),
      slug: cleanSlug,
      domainType: input.domainType,
      description: input.description.trim() || 'Multi-tenant SaaS application controlled by Plane Atlas.',
      dataPlaneEndpoint: input.dataPlaneEndpoint.trim() || `https://api.${cleanSlug}.dev`,
      dataPlaneStatus: 'operational',
      ownerTeam: input.ownerTeam.trim() || 'Platform Team',
      createdAt: new Date().toISOString().slice(0, 10),
    }
    const defaultPlane: ControlPlane = {
      id: planeId,
      saasAppId: saasId,
      name: 'prod',
      region: 'us-west-2',
      deploymentMode: 'hosted-shared',
      isolationTier: 'pool',
      status: 'healthy',
      headRevision: 1,
      headEtag: `"etag-r1-${randHex(6)}"`,
      snapshotRevision: 1,
      deltaChainLength: 0,
      redpandaPartition: `cmd-p${Math.floor(12 + Math.random() * 20)}`,
      lowWatermarkOffset: 100,
      cacheRevision: 1,
      objectStoreHealthy: true,
      notificationsEnabled: true,
      admissionOpen: true,
      bootstrapConfigRef: `s3://atlas-registry-boot/${planeId}/bootstrap.json`,
      metrics: {
        oldestPendingMs: 9,
        timeToCommitP95Ms: 41,
        timeToApplyP95Ms: 420,
        cacheLagRevs: 0,
        cacheLagMs: 8,
        publicationConflictsPerMin: 0,
        putsPerCommand: 0.45,
        batchWindowMs: 15,
        pendingBacklog: 0,
        maxBacklog: 250,
        directCasBaselineMs: 52,
      },
    }
    setState((prev) => ({
      ...prev,
      saasApps: [...prev.saasApps, newApp],
      planes: [...prev.planes, defaultPlane],
      selectedSaaSId: saasId,
      selectedPlaneId: planeId,
      manifests: [
        {
          revision: 1,
          manifestId: `manifest/r1-${randHex(6)}`,
          planeId,
          etag: defaultPlane.headEtag,
          snapshotRef: 'snapshot/r1',
          deltaRefs: [],
          consumedLogOffset: 100,
          receiptCount: 1,
          committedAt: 'just now',
          summary: `Initial bootstrap manifest for ${newApp.name} / prod`,
        },
        ...prev.manifests,
      ],
      events: appendEvent(prev, {
        saasAppId: saasId,
        planeId,
        severity: 'info',
        planeSide: 'control-plane',
        title: `Provisioned SaaS App "${newApp.name}" & Control Plane prod`,
        detail: `Assigned globally unique plane ID ${planeId} and bootstrap snapshot/r1.`,
      }),
    }))
    return {
      ok: true,
      code: 201,
      title: 'SaaS App & Control Plane Provisioned',
      detail: `Created ${newApp.name} with globally unique plane ${planeId}.`,
    }
  }

  const createControlPlane: AtlasContextValue['createControlPlane'] = (input) => {
    const app = state.saasApps.find((a) => a.id === input.saasAppId)
    const slug = app?.slug ?? 'plane'
    const cleanName = input.name.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'env'
    const planeId = `pln_${slug}_${cleanName}_${randHex(4)}`
    const etag = `"etag-r1-${randHex(6)}"`
    const newPlane: ControlPlane = {
      id: planeId,
      saasAppId: input.saasAppId,
      name: cleanName,
      region: input.region,
      deploymentMode: input.deploymentMode,
      isolationTier: input.isolationTier,
      status: 'healthy',
      headRevision: 1,
      headEtag: etag,
      snapshotRevision: 1,
      deltaChainLength: 0,
      redpandaPartition: `cmd-p${Math.floor(10 + Math.random() * 30)}`,
      lowWatermarkOffset: 1,
      cacheRevision: 1,
      objectStoreHealthy: true,
      notificationsEnabled: true,
      admissionOpen: true,
      bootstrapConfigRef:
        input.bootstrapConfigRef.trim() || `s3://atlas-registry-boot/${planeId}/bootstrap.json`,
      metrics: {
        oldestPendingMs: 11,
        timeToCommitP95Ms: 44,
        timeToApplyP95Ms: 510,
        cacheLagRevs: 0,
        cacheLagMs: 10,
        publicationConflictsPerMin: 0,
        putsPerCommand: 0.4,
        batchWindowMs: 20,
        pendingBacklog: 0,
        maxBacklog: 250,
        directCasBaselineMs: 60,
      },
    }
    setState((prev) => ({
      ...prev,
      planes: [...prev.planes, newPlane],
      manifests: [
        {
          revision: 1,
          manifestId: `manifest/r1-${randHex(6)}`,
          planeId,
          etag,
          snapshotRef: 'snapshot/r1',
          deltaRefs: [],
          consumedLogOffset: 1,
          receiptCount: 0,
          committedAt: 'just now',
          summary: `Bootstrap manifest for ${app?.name ?? 'App'} / ${cleanName}`,
        },
        ...prev.manifests,
      ],
      events: appendEvent(prev, {
        saasAppId: input.saasAppId,
        planeId,
        severity: 'info',
        planeSide: 'control-plane',
        title: `Created control plane ${cleanName} (${planeId})`,
        detail: `Mode: ${input.deploymentMode} · Isolation: ${input.isolationTier.toUpperCase()}`,
      }),
    }))
    return {
      ok: true,
      code: 201,
      title: 'Control Plane Created',
      detail: `Provisioned ${planeId} in ${input.region}.`,
    }
  }

  const updateControlPlane: AtlasContextValue['updateControlPlane'] = (planeId, patch) => {
    setState((prev) => ({
      ...prev,
      planes: prev.planes.map((p) => (p.id === planeId ? { ...p, ...patch } : p)),
    }))
  }

  const deleteControlPlane: AtlasContextValue['deleteControlPlane'] = (planeId) => {
    setState((prev) => ({
      ...prev,
      planes: prev.planes.filter((p) => p.id !== planeId),
      tenants: prev.tenants.filter((t) => t.planeId !== planeId),
      resources: prev.resources.filter((r) => r.planeId !== planeId),
      controllers: prev.controllers.filter((c) => c.planeId !== planeId),
      selectedPlaneId: prev.selectedPlaneId === planeId ? 'all' : prev.selectedPlaneId,
    }))
  }

  const compactPlaneSnapshot: AtlasContextValue['compactPlaneSnapshot'] = (planeId) => {
    const plane = state.planes.find((p) => p.id === planeId)
    if (!plane) return { ok: false, code: 404, title: 'Plane not found', detail: planeId }
    const nextRev = plane.headRevision + 1
    const nextEtag = `"etag-r${nextRev}-${randHex(6)}"`
    const snapRef = `snapshot/r${nextRev}`
    setState((prev) => ({
      ...prev,
      planes: prev.planes.map((p) =>
        p.id === planeId
          ? {
              ...p,
              headRevision: nextRev,
              headEtag: nextEtag,
              snapshotRevision: nextRev,
              deltaChainLength: 0,
              cacheRevision: nextRev,
            }
          : p,
      ),
      manifests: [
        {
          revision: nextRev,
          manifestId: `manifest/r${nextRev}-${randHex(6)}`,
          planeId,
          etag: nextEtag,
          snapshotRef: snapRef,
          deltaRefs: [],
          consumedLogOffset: plane.lowWatermarkOffset,
          receiptCount: 0,
          committedAt: 'just now',
          summary: `Compacted ${plane.deltaChainLength} deltas into ${snapRef}; prior objects preserved for active readers`,
        },
        ...prev.manifests,
      ],
      events: appendEvent(prev, {
        saasAppId: plane.saasAppId,
        planeId,
        severity: 'info',
        planeSide: 'commit-pipeline',
        title: `Compacted manifest chain for ${plane.name} → ${snapRef}`,
        detail: `CAS HEAD updated to ${nextEtag}. Prior delta objects kept reachable for active readers.`,
      }),
    }))
    return {
      ok: true,
      code: 200,
      title: 'Snapshot Compacted',
      detail: `Published ${snapRef} at revision r${nextRev} with CAS ETag ${nextEtag}.`,
    }
  }

  const createTenant: AtlasContextValue['createTenant'] = (input) => {
    const plane = state.planes.find((p) => p.id === input.planeId)
    if (!plane) return { ok: false, code: 404, title: 'Plane not found', detail: input.planeId }
    const tenantId = `ten_${input.name.toLowerCase().replace(/[^a-z0-9]/g, '')}_${randHex(4)}`
    const newTenant: Tenant = {
      id: tenantId,
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      name: input.name.trim(),
      tier: input.tier,
      isolationModel: input.isolationModel,
      status: 'active',
      quotas: {
        vcpuLimit: input.vcpuLimit,
        vcpuUsed: 0,
        storageGbLimit: input.storageGbLimit,
        storageGbUsed: 0,
        resourceCountLimit: input.resourceCountLimit,
        resourceCountUsed: 0,
        rpmLimit: input.rpmLimit,
      },
      monthlyMeteredUsd: input.tier === 'enterprise' ? 2500 : input.tier === 'growth' ? 490 : 0,
      idpGroupClaim: input.idpGroupClaim.trim() || `org:${input.name.toLowerCase().replace(/\s+/g, '-')}`,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    setState((prev) => ({
      ...prev,
      tenants: [newTenant, ...prev.tenants],
      events: appendEvent(prev, {
        saasAppId: plane.saasAppId,
        planeId: plane.id,
        severity: 'info',
        planeSide: 'control-plane',
        title: `Onboarded tenant "${newTenant.name}" (${newTenant.tier})`,
        detail: `Scoped under ${plane.id} · IdP claim ${newTenant.idpGroupClaim}`,
      }),
    }))
    return {
      ok: true,
      code: 201,
      title: 'Tenant Onboarded',
      detail: `${newTenant.name} (${tenantId}) scoped to plane ${plane.name}.`,
    }
  }

  const updateTenant: AtlasContextValue['updateTenant'] = (tenantId, patch) => {
    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === tenantId ? { ...t, ...patch } : t)),
    }))
  }

  const deleteTenant: AtlasContextValue['deleteTenant'] = (tenantId) => {
    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.filter((t) => t.id !== tenantId),
      resources: prev.resources.filter((r) => r.tenantId !== tenantId),
    }))
  }

  const createSchema: AtlasContextValue['createSchema'] = (input) => {
    const newSchema: ResourceSchema = {
      ...input,
      id: `sch_${input.kind.toLowerCase()}_${randHex(4)}`,
    }
    setState((prev) => ({
      ...prev,
      schemas: [newSchema, ...prev.schemas],
      events: appendEvent(prev, {
        saasAppId: input.saasAppId,
        planeId: input.planeId,
        severity: 'info',
        planeSide: 'control-plane',
        title: `Registered vetted schema ${input.kind} (${input.version})`,
        detail: 'Core publisher, Redpanda log, and S3 manifest chain require zero code changes.',
      }),
    }))
    return {
      ok: true,
      code: 201,
      title: 'Resource Schema Registered',
      detail: `Vetted ${input.kind} ${input.version} added to plane schema registry.`,
    }
  }

  const submitCreateResource: AtlasContextValue['submitCreateResource'] = (input) => {
    const plane = state.planes.find((p) => p.id === input.planeId)
    const tenant = state.tenants.find((t) => t.id === input.tenantId)
    if (!plane || !tenant) {
      return { ok: false, code: 404, title: 'Scope not found', detail: 'Invalid plane or tenant scope.' }
    }
    if (!plane.admissionOpen || !plane.objectStoreHealthy) {
      return {
        ok: false,
        code: 503,
        title: '503 Admission Backpressured',
        detail:
          'Object storage publication is halted and backlog is bounded. Refusing admission before uncommitted Redpanda records can expire.',
      }
    }
    if (tenant.status === 'suspended') {
      return {
        ok: false,
        code: 403,
        title: '403 Tenant Suspended',
        detail: `Tenant ${tenant.name} is suspended in plane ${plane.name}.`,
      }
    }

    const payloadSummary = JSON.stringify(input.spec)
    const payloadHash = `sha256:${randHex(4)}...${randHex(4)}`
    // Deduplication check scoped by (planeId, tenantId, requestId)
    const existingOp = state.operations.find(
      (o) =>
        o.planeId === plane.id &&
        o.tenantId === tenant.id &&
        o.requestId === input.requestId.trim(),
    )
    if (existingOp) {
      if (existingOp.payloadSummary === payloadSummary) {
        return {
          ok: true,
          code: 200,
          title: 'Idempotent Retry — Existing Receipt Returned',
          detail: `Scoped requestID "${input.requestId}" matched existing operation ${existingOp.operationId} (decision: ${existingOp.decision}, r${existingOp.commitRevision}).`,
          operationId: existingOp.operationId,
        }
      }
      return {
        ok: false,
        code: 409,
        title: '409 Conflict — Request ID Reuse With Different Payload',
        detail: `Scoped requestID "${input.requestId}" already belongs to ${existingOp.operationId} with a different payload. Rejecting mutation.`,
      }
    }

    // Check deterministic quota in Reduce
    const isVcpu = input.reservationUnitLabel === 'vCPU'
    const isStorage = input.reservationUnitLabel === 'GB'
    const quotaExceeded =
      (isVcpu && tenant.quotas.vcpuUsed + input.reservationUnits > tenant.quotas.vcpuLimit) ||
      (isStorage &&
        tenant.quotas.storageGbUsed + input.reservationUnits > tenant.quotas.storageGbLimit) ||
      tenant.quotas.resourceCountUsed + 1 > tenant.quotas.resourceCountLimit

    const opId = `op_${randHex(8)}`
    const nextRev = plane.headRevision + 1
    const nextOffset = plane.lowWatermarkOffset + 1
    const nextEtag = `"etag-r${nextRev}-${randHex(6)}"`
    const app = state.saasApps.find((a) => a.id === plane.saasAppId)
    const scopedPath = `${app?.name.split(' ')[0] ?? 'App'} / ${plane.name} / ${tenant.name} / ${input.kind} / ${input.name}`
    const controller =
      state.controllers.find((c) => c.planeId === plane.id && c.resourceKinds.includes(input.kind)) ??
      state.controllers.find((c) => c.planeId === plane.id)

    if (quotaExceeded) {
      const rejectedOp: OperationReceipt = {
        operationId: opId,
        requestId: input.requestId.trim(),
        payloadHash,
        saasAppId: plane.saasAppId,
        planeId: plane.id,
        tenantId: tenant.id,
        tenantName: tenant.name,
        resourceKind: input.kind,
        resourceName: input.name,
        commandType: 'Create',
        stage: 'committed',
        decision: 'rejected',
        decisionReason: `Committed rejection at r${nextRev}: ${tenant.name} quota limit exceeded for ${input.reservationUnits} ${input.reservationUnitLabel}.`,
        commitRevision: nextRev,
        desiredGeneration: 0,
        observedGeneration: 0,
        redpandaOffset: nextOffset,
        createdAt: 'just now',
        updatedAt: 'just now',
        payloadSummary,
      }
      setState((prev) => ({
        ...prev,
        planes: prev.planes.map((p) =>
          p.id === plane.id
            ? {
                ...p,
                headRevision: nextRev,
                headEtag: nextEtag,
                deltaChainLength: p.deltaChainLength + 1,
                lowWatermarkOffset: nextOffset,
                cacheRevision: p.notificationsEnabled ? nextRev : p.cacheRevision,
              }
            : p,
        ),
        operations: [rejectedOp, ...prev.operations],
        manifests: [
          {
            revision: nextRev,
            manifestId: `manifest/r${nextRev}-${randHex(6)}`,
            planeId: plane.id,
            etag: nextEtag,
            snapshotRef: `snapshot/r${plane.snapshotRevision}`,
            deltaRefs: Array.from(
              { length: plane.deltaChainLength + 1 },
              (_, i) => `delta/r${plane.snapshotRevision + i + 1}`,
            ),
            consumedLogOffset: nextOffset,
            receiptCount: 1,
            committedAt: 'just now',
            summary: `Committed QuotaExceeded rejection for ${tenant.name}/${input.name}`,
          },
          ...prev.manifests,
        ],
        events: appendEvent(prev, {
          saasAppId: plane.saasAppId,
          planeId: plane.id,
          severity: 'warning',
          planeSide: 'commit-pipeline',
          title: `Quota rejection committed for ${tenant.name} / ${input.name}`,
          detail: `Redpanda 202 accepted → Reduce rejected durably at r${nextRev}.`,
        }),
      }))
      return {
        ok: false,
        code: 409,
        title: 'Accepted (202) → Committed Rejection (Quota Exceeded)',
        detail: `Operation ${opId} was durably recorded as REJECTED at manifest r${nextRev} because ${tenant.name} exceeded its quota.`,
        operationId: opId,
      }
    }

    const incarnationId = `inc_${randHex(8)}-${randHex(4)}`
    const newResource: ManagedResource = {
      id: `res_${randHex(8)}`,
      scopedPath,
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      tenantId: tenant.id,
      tenantName: tenant.name,
      kind: input.kind,
      name: input.name.trim(),
      incarnationId,
      desiredGeneration: 1,
      observedGeneration: 0,
      commitRevision: nextRev,
      status: 'provisioning',
      spec: input.spec,
      reservationUnits: input.reservationUnits,
      reservationUnitLabel: input.reservationUnitLabel,
      controllerId: controller?.id ?? 'unassigned',
      updatedAt: 'just now',
    }

    const approvedOp: OperationReceipt = {
      operationId: opId,
      requestId: input.requestId.trim(),
      payloadHash,
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      tenantId: tenant.id,
      tenantName: tenant.name,
      resourceKind: input.kind,
      resourceName: input.name.trim(),
      commandType: 'Create',
      stage: 'committed',
      decision: 'approved',
      decisionReason: `Committed at r${nextRev} (${nextEtag}) with incarnation ${incarnationId}; waiting for controller observation g1.`,
      commitRevision: nextRev,
      desiredGeneration: 1,
      observedGeneration: 0,
      redpandaOffset: nextOffset,
      createdAt: 'just now',
      updatedAt: 'just now',
      payloadSummary,
    }

    setState((prev) => ({
      ...prev,
      planes: prev.planes.map((p) =>
        p.id === plane.id
          ? {
              ...p,
              headRevision: nextRev,
              headEtag: nextEtag,
              deltaChainLength: p.deltaChainLength + 1,
              lowWatermarkOffset: nextOffset,
              cacheRevision: p.notificationsEnabled ? nextRev : p.cacheRevision,
            }
          : p,
      ),
      tenants: prev.tenants.map((t) =>
        t.id === tenant.id
          ? {
              ...t,
              quotas: {
                ...t.quotas,
                vcpuUsed: isVcpu ? t.quotas.vcpuUsed + input.reservationUnits : t.quotas.vcpuUsed,
                storageGbUsed: isStorage
                  ? t.quotas.storageGbUsed + input.reservationUnits
                  : t.quotas.storageGbUsed,
                resourceCountUsed: t.quotas.resourceCountUsed + 1,
              },
            }
          : t,
      ),
      resources: [newResource, ...prev.resources],
      operations: [approvedOp, ...prev.operations],
      manifests: [
        {
          revision: nextRev,
          manifestId: `manifest/r${nextRev}-${randHex(6)}`,
          planeId: plane.id,
          etag: nextEtag,
          snapshotRef: `snapshot/r${plane.snapshotRevision}`,
          deltaRefs: Array.from(
            { length: plane.deltaChainLength + 1 },
            (_, i) => `delta/r${plane.snapshotRevision + i + 1}`,
          ),
          consumedLogOffset: nextOffset,
          receiptCount: 1,
          committedAt: 'just now',
          summary: `Create ${scopedPath} (${incarnationId}) approved & reserved`,
        },
        ...prev.manifests,
      ],
      events: appendEvent(prev, {
        saasAppId: plane.saasAppId,
        planeId: plane.id,
        severity: 'info',
        planeSide: 'commit-pipeline',
        title: `Committed Create ${tenant.name} / ${input.kind} / ${input.name} at r${nextRev}`,
        detail: `Incarnation ${incarnationId} reserved. Awaiting controller Ensure() observation g1.`,
      }),
    }))

    return {
      ok: true,
      code: 202,
      title: `202 Accepted → Committed at r${nextRev}`,
      detail: `Created ${scopedPath} (${incarnationId}). Click "Observe / Apply" in Resources or Controllers to advance g0 → g1.`,
      operationId: opId,
    }
  }

  const submitUpdateResource: AtlasContextValue['submitUpdateResource'] = (
    resourceId,
    specPatch,
    newReservationUnits,
    requestId,
  ) => {
    const res = state.resources.find((r) => r.id === resourceId)
    if (!res) return { ok: false, code: 404, title: 'Resource not found', detail: resourceId }
    const plane = state.planes.find((p) => p.id === res.planeId)
    const tenant = state.tenants.find((t) => t.id === res.tenantId)
    if (!plane || !tenant) return { ok: false, code: 404, title: 'Scope missing', detail: '' }
    if (!plane.admissionOpen || !plane.objectStoreHealthy) {
      return {
        ok: false,
        code: 503,
        title: '503 Admission Backpressured',
        detail: 'Object store unavailable — admission halted to protect bounded Redpanda log.',
      }
    }

    const deltaUnits = newReservationUnits - res.reservationUnits
    const isVcpu = res.reservationUnitLabel === 'vCPU'
    const isStorage = res.reservationUnitLabel === 'GB'
    if (
      (isVcpu && tenant.quotas.vcpuUsed + deltaUnits > tenant.quotas.vcpuLimit) ||
      (isStorage && tenant.quotas.storageGbUsed + deltaUnits > tenant.quotas.storageGbLimit)
    ) {
      return {
        ok: false,
        code: 409,
        title: 'Committed Rejection — Quota Exceeded',
        detail: `Cannot scale ${res.name} by +${deltaUnits} ${res.reservationUnitLabel}; tenant ${tenant.name} would exceed quota.`,
      }
    }

    const nextGen = res.desiredGeneration + 1
    const nextRev = plane.headRevision + 1
    const nextOffset = plane.lowWatermarkOffset + 1
    const nextEtag = `"etag-r${nextRev}-${randHex(6)}"`
    const opId = `op_${randHex(8)}`
    const mergedSpec = { ...res.spec, ...specPatch }

    const op: OperationReceipt = {
      operationId: opId,
      requestId: requestId.trim() || `req_upd_${randHex(6)}`,
      payloadHash: `sha256:${randHex(4)}...${randHex(4)}`,
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      tenantId: tenant.id,
      tenantName: tenant.name,
      resourceKind: res.kind,
      resourceName: res.name,
      commandType: 'Update',
      stage: 'committed',
      decision: 'approved',
      decisionReason: `Committed generation g${nextGen} at r${nextRev}; awaiting controller convergence.`,
      commitRevision: nextRev,
      desiredGeneration: nextGen,
      observedGeneration: res.observedGeneration,
      redpandaOffset: nextOffset,
      createdAt: 'just now',
      updatedAt: 'just now',
      payloadSummary: JSON.stringify(mergedSpec),
    }

    setState((prev) => ({
      ...prev,
      planes: prev.planes.map((p) =>
        p.id === plane.id
          ? {
              ...p,
              headRevision: nextRev,
              headEtag: nextEtag,
              deltaChainLength: p.deltaChainLength + 1,
              lowWatermarkOffset: nextOffset,
              cacheRevision: p.notificationsEnabled ? nextRev : p.cacheRevision,
            }
          : p,
      ),
      tenants: prev.tenants.map((t) =>
        t.id === tenant.id
          ? {
              ...t,
              quotas: {
                ...t.quotas,
                vcpuUsed: isVcpu ? t.quotas.vcpuUsed + deltaUnits : t.quotas.vcpuUsed,
                storageGbUsed: isStorage
                  ? t.quotas.storageGbUsed + deltaUnits
                  : t.quotas.storageGbUsed,
              },
            }
          : t,
      ),
      resources: prev.resources.map((r) =>
        r.id === resourceId
          ? {
              ...r,
              spec: mergedSpec,
              reservationUnits: newReservationUnits,
              desiredGeneration: nextGen,
              commitRevision: nextRev,
              status: 'provisioning',
              updatedAt: 'just now',
            }
          : r,
      ),
      operations: [op, ...prev.operations],
      manifests: [
        {
          revision: nextRev,
          manifestId: `manifest/r${nextRev}-${randHex(6)}`,
          planeId: plane.id,
          etag: nextEtag,
          snapshotRef: `snapshot/r${plane.snapshotRevision}`,
          deltaRefs: Array.from(
            { length: plane.deltaChainLength + 1 },
            (_, i) => `delta/r${plane.snapshotRevision + i + 1}`,
          ),
          consumedLogOffset: nextOffset,
          receiptCount: 1,
          committedAt: 'just now',
          summary: `Update ${res.scopedPath} desiredGeneration → g${nextGen}`,
        },
        ...prev.manifests,
      ],
    }))

    return {
      ok: true,
      code: 202,
      title: `Committed Spec Update (g${nextGen})`,
      detail: `Resource ${res.name} updated at r${nextRev}. Status is provisioning until controller reports observedGeneration=${nextGen}.`,
      operationId: opId,
    }
  }

  const submitDeleteResource: AtlasContextValue['submitDeleteResource'] = (resourceId, requestId) => {
    const res = state.resources.find((r) => r.id === resourceId)
    if (!res) return { ok: false, code: 404, title: 'Resource not found', detail: resourceId }
    const plane = state.planes.find((p) => p.id === res.planeId)
    const tenant = state.tenants.find((t) => t.id === res.tenantId)
    if (!plane || !tenant) return { ok: false, code: 404, title: 'Scope missing', detail: '' }

    const isVcpu = res.reservationUnitLabel === 'vCPU'
    const isStorage = res.reservationUnitLabel === 'GB'
    const nextRev = plane.headRevision + 1
    const nextOffset = plane.lowWatermarkOffset + 1
    const nextEtag = `"etag-r${nextRev}-${randHex(6)}"`
    const opId = `op_${randHex(8)}`

    const delOp: OperationReceipt = {
      operationId: opId,
      requestId: requestId || `req_del_${randHex(6)}`,
      payloadHash: `sha256:${randHex(4)}...${randHex(4)}`,
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      tenantId: tenant.id,
      tenantName: tenant.name,
      resourceKind: res.kind,
      resourceName: res.name,
      commandType: 'Delete',
      stage: 'applied',
      decision: 'approved',
      decisionReason: `Released ${res.reservationUnits} ${res.reservationUnitLabel} reservation for incarnation ${res.incarnationId}.`,
      commitRevision: nextRev,
      desiredGeneration: res.desiredGeneration + 1,
      observedGeneration: res.desiredGeneration + 1,
      redpandaOffset: nextOffset,
      createdAt: 'just now',
      updatedAt: 'just now',
      payloadSummary: JSON.stringify({ deleteIncarnation: res.incarnationId }),
    }

    setState((prev) => ({
      ...prev,
      planes: prev.planes.map((p) =>
        p.id === plane.id
          ? {
              ...p,
              headRevision: nextRev,
              headEtag: nextEtag,
              deltaChainLength: p.deltaChainLength + 1,
              lowWatermarkOffset: nextOffset,
              cacheRevision: p.notificationsEnabled ? nextRev : p.cacheRevision,
            }
          : p,
      ),
      tenants: prev.tenants.map((t) =>
        t.id === tenant.id
          ? {
              ...t,
              quotas: {
                ...t.quotas,
                vcpuUsed: Math.max(0, isVcpu ? t.quotas.vcpuUsed - res.reservationUnits : t.quotas.vcpuUsed),
                storageGbUsed: Math.max(
                  0,
                  isStorage ? t.quotas.storageGbUsed - res.reservationUnits : t.quotas.storageGbUsed,
                ),
                resourceCountUsed: Math.max(0, t.quotas.resourceCountUsed - 1),
              },
            }
          : t,
      ),
      resources: prev.resources.filter((r) => r.id !== resourceId),
      operations: [delOp, ...prev.operations],
      events: appendEvent(prev, {
        saasAppId: plane.saasAppId,
        planeId: plane.id,
        severity: 'info',
        planeSide: 'commit-pipeline',
        title: `Deleted ${res.tenantName} / ${res.name} (${res.incarnationId})`,
        detail: `Reservation released cleanly; delayed deletes targeting ${res.incarnationId} cannot affect future replacements.`,
      }),
    }))

    return {
      ok: true,
      code: 200,
      title: 'Resource Deleted & Reservation Released',
      detail: `Incarnation ${res.incarnationId} removed at r${nextRev}.`,
      operationId: opId,
    }
  }

  const reconcileResourceObservation: AtlasContextValue['reconcileResourceObservation'] = (resourceId) => {
    const res = state.resources.find((r) => r.id === resourceId)
    if (!res) return { ok: false, code: 404, title: 'Resource not found', detail: resourceId }
    const plane = state.planes.find((p) => p.id === res.planeId)
    if (!plane) return { ok: false, code: 404, title: 'Plane not found', detail: '' }

    const nextRev = plane.headRevision + 1
    const nextOffset = plane.lowWatermarkOffset + 1
    const nextEtag = `"etag-r${nextRev}-${randHex(6)}"`
    const opId = `op_${randHex(8)}`

    const obsOp: OperationReceipt = {
      operationId: opId,
      requestId: `ctrl_obs_${res.incarnationId}_g${res.desiredGeneration}`,
      payloadHash: `sha256:${randHex(4)}...${randHex(4)}`,
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      tenantId: res.tenantId,
      tenantName: res.tenantName,
      resourceKind: res.kind,
      resourceName: res.name,
      commandType: 'Observe',
      stage: 'applied',
      decision: 'approved',
      decisionReason: `Controller confirmed observedGeneration=${res.desiredGeneration} for ${res.incarnationId}. Marked Ready.`,
      commitRevision: nextRev,
      desiredGeneration: res.desiredGeneration,
      observedGeneration: res.desiredGeneration,
      redpandaOffset: nextOffset,
      createdAt: 'just now',
      updatedAt: 'just now',
      payloadSummary: JSON.stringify({
        incarnationId: res.incarnationId,
        observedGeneration: res.desiredGeneration,
        status: 'ready',
      }),
    }

    setState((prev) => ({
      ...prev,
      planes: prev.planes.map((p) =>
        p.id === plane.id
          ? {
              ...p,
              headRevision: nextRev,
              headEtag: nextEtag,
              deltaChainLength: p.deltaChainLength + 1,
              lowWatermarkOffset: nextOffset,
              cacheRevision: p.notificationsEnabled ? nextRev : p.cacheRevision,
            }
          : p,
      ),
      resources: prev.resources.map((r) =>
        r.id === resourceId
          ? {
              ...r,
              observedGeneration: r.desiredGeneration,
              commitRevision: nextRev,
              status: 'ready',
              updatedAt: 'just now',
            }
          : r,
      ),
      operations: [
        obsOp,
        ...prev.operations.map((o) =>
          o.planeId === res.planeId &&
          o.tenantId === res.tenantId &&
          o.resourceName === res.name &&
          o.stage === 'committed' &&
          o.decision === 'approved'
            ? { ...o, stage: 'applied' as const, observedGeneration: res.desiredGeneration, updatedAt: 'just now' }
            : o,
        ),
      ],
      events: appendEvent(prev, {
        saasAppId: plane.saasAppId,
        planeId: plane.id,
        severity: 'info',
        planeSide: 'application-plane',
        title: `Controller applied ${res.tenantName} / ${res.name} (g${res.desiredGeneration})`,
        detail: `Observed generation now equals committed generation; resource marked Ready.`,
      }),
    }))

    return {
      ok: true,
      code: 200,
      title: 'Observation Committed → Ready',
      detail: `${res.scopedPath} reached observedGeneration=${res.desiredGeneration} at r${nextRev}.`,
      operationId: opId,
    }
  }

  const replayOperation: AtlasContextValue['replayOperation'] = (operationId, mutatePayload) => {
    const op = state.operations.find((o) => o.operationId === operationId)
    if (!op) return { ok: false, code: 404, title: 'Operation not found', detail: operationId }
    if (mutatePayload) {
      return {
        ok: false,
        code: 409,
        title: '409 Conflict — Deduplication Payload Mismatch',
        detail: `Scoped requestID "${op.requestId}" was already recorded with hash ${op.payloadHash}. Reusing an ID with a mutated payload is strictly rejected.`,
      }
    }
    return {
      ok: true,
      code: 200,
      title: '200 OK — Idempotent Receipt Recovered',
      detail: `Replayed "${op.requestId}" with identical payload → returned original receipt ${op.operationId} (decision: ${op.decision.toUpperCase()}, rev: r${op.commitRevision ?? 'pending'}). No duplicate allocation.`,
    }
  }

  const createController: AtlasContextValue['createController'] = (input) => {
    const ctrl: ControllerNode = {
      ...input,
      id: `ctrl_${randHex(6)}`,
      fencingEpoch: 1,
      pullRevision: state.planes.find((p) => p.id === input.planeId)?.headRevision ?? 1,
      reconcileQueueDepth: 0,
      lastHeartbeatSecAgo: 1,
    }
    setState((prev) => ({
      ...prev,
      controllers: [ctrl, ...prev.controllers],
      events: appendEvent(prev, {
        saasAppId: input.saasAppId,
        planeId: input.planeId,
        severity: 'info',
        planeSide: 'application-plane',
        title: `Registered customer controller "${ctrl.name}"`,
        detail: `Scoped secret ref ${ctrl.credentialRef} · Epoch #1`,
      }),
    }))
    return {
      ok: true,
      code: 201,
      title: 'Controller Registered',
      detail: `${ctrl.name} bound with narrow scope "${ctrl.scopeLabel}".`,
    }
  }

  const updateController: AtlasContextValue['updateController'] = (controllerId, patch) => {
    setState((prev) => ({
      ...prev,
      controllers: prev.controllers.map((c) => (c.id === controllerId ? { ...c, ...patch } : c)),
    }))
  }

  const fenceController: AtlasContextValue['fenceController'] = (controllerId) => {
    const ctrl = state.controllers.find((c) => c.id === controllerId)
    if (!ctrl) return { ok: false, code: 404, title: 'Controller not found', detail: controllerId }
    const nextEpoch = ctrl.fencingEpoch + 1
    setState((prev) => ({
      ...prev,
      controllers: prev.controllers.map((c) =>
        c.id === controllerId
          ? { ...c, status: 'fenced', fencingEpoch: nextEpoch, reconcileQueueDepth: 0 }
          : c,
      ),
      events: appendEvent(prev, {
        saasAppId: ctrl.saasAppId,
        planeId: ctrl.planeId,
        severity: 'warning',
        planeSide: 'application-plane',
        title: `Fenced controller "${ctrl.name}" → Epoch #${nextEpoch}`,
        detail: `Revoked prior exclusive lease before permitting replacement guest placement.`,
      }),
    }))
    return {
      ok: true,
      code: 200,
      title: `Controller Fenced (Epoch #${nextEpoch})`,
      detail: `${ctrl.name} can no longer perform exclusive work; safe to replace unreachable workloads.`,
    }
  }

  const deleteController: AtlasContextValue['deleteController'] = (controllerId) => {
    setState((prev) => ({
      ...prev,
      controllers: prev.controllers.filter((c) => c.id !== controllerId),
    }))
  }

  const createIdentityProvider: AtlasContextValue['createIdentityProvider'] = (input) => {
    const idp: IdentityProvider = { ...input, id: `idp_${randHex(6)}` }
    setState((prev) => ({
      ...prev,
      identityProviders: [idp, ...prev.identityProviders],
      events: appendEvent(prev, {
        saasAppId: input.saasAppId,
        planeId: input.planeId,
        severity: 'info',
        planeSide: 'control-plane',
        title: `Connected Identity Provider "${idp.name}" (${idp.protocol})`,
        detail: `Issuer ${idp.issuerUrl} · Secret stored via ${idp.secretRef}`,
      }),
    }))
    return { ok: true, code: 201, title: 'Identity Provider Connected', detail: idp.name }
  }

  const updateIdentityProvider: AtlasContextValue['updateIdentityProvider'] = (idpId, patch) => {
    setState((prev) => ({
      ...prev,
      identityProviders: prev.identityProviders.map((i) => (i.id === idpId ? { ...i, ...patch } : i)),
    }))
  }

  const deleteIdentityProvider: AtlasContextValue['deleteIdentityProvider'] = (idpId) => {
    setState((prev) => ({
      ...prev,
      identityProviders: prev.identityProviders.filter((i) => i.id !== idpId),
    }))
  }

  const setRevocationCacheFresh = (fresh: boolean) => {
    setState((prev) => ({ ...prev, revocationCacheFresh: fresh }))
  }

  const createExporter: AtlasContextValue['createExporter'] = (input) => {
    const exp: TelemetryExporter = {
      ...input,
      id: `exp_${randHex(6)}`,
      queueDepth: 0,
      droppedNonAuditCount: 0,
    }
    setState((prev) => ({
      ...prev,
      exporters: [exp, ...prev.exporters],
      events: appendEvent(prev, {
        saasAppId: input.saasAppId,
        planeId: input.planeId,
        severity: 'info',
        planeSide: 'control-plane',
        title: `Attached Telemetry Exporter "${exp.name}"`,
        detail: `Bounded queue (${exp.queueCapacity}) with ${exp.redactionFields.length} redaction rules.`,
      }),
    }))
    return { ok: true, code: 201, title: 'Telemetry Exporter Created', detail: exp.name }
  }

  const updateExporter: AtlasContextValue['updateExporter'] = (exporterId, patch) => {
    setState((prev) => ({
      ...prev,
      exporters: prev.exporters.map((e) => (e.id === exporterId ? { ...e, ...patch } : e)),
    }))
  }

  const deleteExporter: AtlasContextValue['deleteExporter'] = (exporterId) => {
    setState((prev) => ({
      ...prev,
      exporters: prev.exporters.filter((e) => e.id !== exporterId),
    }))
  }

  // Chaos Lab simulations
  const runQuotaRaceSimulation: AtlasContextValue['runQuotaRaceSimulation'] = (planeId, tenantId) => {
    const plane = state.planes.find((p) => p.id === planeId) ?? state.planes[0]
    const tenant = state.tenants.find((t) => t.id === tenantId) ?? state.tenants[0]
    const winnerOp = `op_raceA_${randHex(4)}`
    const loserOp = `op_raceB_${randHex(4)}`
    const nextRevA = plane.headRevision + 1
    const nextRevB = plane.headRevision + 2
    const etagA = `"etag-r${nextRevA}-${randHex(5)}"`
    const etagB = `"etag-r${nextRevB}-${randHex(5)}"`
    const steps = [
      `1. API Node 1 & API Node 2 both accept 2-vCPU Sandbox requests for tenant "${tenant.name}" → Redpanda partition ${plane.redpandaPartition} returns 202 Accepted (${winnerOp}, ${loserOp}).`,
      `2. Writer A and Writer B both load HEAD ${plane.headEtag} (r${plane.headRevision}) where only 2 vCPUs remain.`,
      `3. Writer A uploads delta/r${nextRevA} + manifest/r${nextRevA} approving ${winnerOp}, then runs S3 Conditional PUT If-Match: ${plane.headEtag} → SUCCEEDS (${etagA}).`,
      `4. Writer B attempts S3 Conditional PUT If-Match: ${plane.headEtag} → 412 Precondition Failed (CAS conflict detected!).`,
      `5. Writer B reloads HEAD ${etagA}, re-runs pure Reduce() for ${loserOp} against updated vCPU count → 0 vCPUs remaining.`,
      `6. Writer B publishes manifest/r${nextRevB} (${etagB}) recording a FINAL QuotaExceeded rejection for ${loserOp}. Both callers recover deterministic outcomes.`,
    ]

    setState((prev) => ({
      ...prev,
      planes: prev.planes.map((p) =>
        p.id === plane.id
          ? {
              ...p,
              headRevision: nextRevB,
              headEtag: etagB,
              deltaChainLength: p.deltaChainLength + 2,
              lowWatermarkOffset: p.lowWatermarkOffset + 2,
              cacheRevision: p.notificationsEnabled ? nextRevB : p.cacheRevision,
              metrics: {
                ...p.metrics,
                publicationConflictsPerMin: Number((p.metrics.publicationConflictsPerMin + 1.0).toFixed(1)),
              },
            }
          : p,
      ),
      operations: [
        {
          operationId: loserOp,
          requestId: `req_race_loser_${randHex(4)}`,
          payloadHash: `sha256:${randHex(4)}...${randHex(4)}`,
          saasAppId: plane.saasAppId,
          planeId: plane.id,
          tenantId: tenant.id,
          tenantName: tenant.name,
          resourceKind: 'Sandbox',
          resourceName: `race-vm-b-${randHex(3)}`,
          commandType: 'Create',
          stage: 'committed',
          decision: 'rejected',
          decisionReason: `Lost S3 HEAD CAS race to ${winnerOp}; reloaded ${etagA} and committed deterministic QuotaExceeded rejection.`,
          commitRevision: nextRevB,
          desiredGeneration: 0,
          observedGeneration: 0,
          redpandaOffset: plane.lowWatermarkOffset + 2,
          createdAt: 'just now',
          updatedAt: 'just now',
          payloadSummary: '{"vcpu":2,"race":"writer-B"}',
        },
        {
          operationId: winnerOp,
          requestId: `req_race_winner_${randHex(4)}`,
          payloadHash: `sha256:${randHex(4)}...${randHex(4)}`,
          saasAppId: plane.saasAppId,
          planeId: plane.id,
          tenantId: tenant.id,
          tenantName: tenant.name,
          resourceKind: 'Sandbox',
          resourceName: `race-vm-a-${randHex(3)}`,
          commandType: 'Create',
          stage: 'committed',
          decision: 'approved',
          decisionReason: `Won S3 HEAD conditional write (${etagA}) for final 2 vCPUs.`,
          commitRevision: nextRevA,
          desiredGeneration: 1,
          observedGeneration: 0,
          redpandaOffset: plane.lowWatermarkOffset + 1,
          createdAt: 'just now',
          updatedAt: 'just now',
          payloadSummary: '{"vcpu":2,"race":"writer-A"}',
        },
        ...prev.operations,
      ],
      events: appendEvent(prev, {
        saasAppId: plane.saasAppId,
        planeId: plane.id,
        severity: 'warning',
        planeSide: 'commit-pipeline',
        title: `Quota Race Test passed on ${plane.name} (${winnerOp} won, ${loserOp} rejected)`,
        detail: `CAS ETag conflict resolved cleanly without exceeding tenant ${tenant.name} quota.`,
      }),
    }))

    return { steps, winnerOp, loserOp }
  }

  const runCacheWipeSimulation: AtlasContextValue['runCacheWipeSimulation'] = (planeId) => {
    const plane = state.planes.find((p) => p.id === planeId) ?? state.planes[0]
    const steps = [
      `1. Wiped entire in-memory read view for ${plane.id} (cacheRevision dropped to r0) and suppressed push notifications.`,
      `2. Client called Get(scope, key, minRevision=r${plane.headRevision}) → Read API refused stale response (returned 202 Pending / Waiting for refresh).`,
      `3. Background poller read planes/${plane.name}/HEAD → ${plane.headEtag} (r${plane.headRevision}).`,
      `4. Cold rebuild fetched snapshot/r${plane.snapshotRevision} + ${plane.deltaChainLength} immutable deltas, validated checksums, and atomically published view r${plane.headRevision}.`,
      `5. Subsequent Get(minRevision=r${plane.headRevision}) succeeded immediately with servedRevision=r${plane.headRevision} matching cold rebuild 100%.`,
    ]
    setState((prev) => ({
      ...prev,
      planes: prev.planes.map((p) =>
        p.id === plane.id
          ? {
              ...p,
              cacheRevision: p.headRevision,
              metrics: { ...p.metrics, cacheLagRevs: 0, cacheLagMs: 12 },
            }
          : p,
      ),
      events: appendEvent(prev, {
        saasAppId: plane.saasAppId,
        planeId: plane.id,
        severity: 'info',
        planeSide: 'control-plane',
        title: `Cache wipe & polling recovery verified on ${plane.name}`,
        detail: `Rebuilt r${plane.headRevision} from snapshot/r${plane.snapshotRevision} + ${plane.deltaChainLength} deltas with zero stale reads.`,
      }),
    }))
    return { steps }
  }

  const runBackpressureToggle: AtlasContextValue['runBackpressureToggle'] = (planeId, outage) => {
    const plane = state.planes.find((p) => p.id === planeId) ?? state.planes[0]
    const steps = outage
      ? [
          `1. Simulated S3 Object Store outage on ${plane.id} (objectStoreHealthy = false).`,
          `2. Writer stopped advancing Redpanda partition ${plane.redpandaPartition} low watermark (${plane.lowWatermarkOffset}).`,
          `3. Pending backlog climbed to ${plane.metrics.maxBacklog}/${plane.metrics.maxBacklog} → API switched admissionOpen = false (returning 503 Backpressure before log retention can expire).`,
          `4. Application Plane workloads (running Sandboxes / Bucket PUT-GET traffic) remained 100% OPERATIONAL.`,
        ]
      : [
          `1. Restored S3 Object Store health on ${plane.id} (objectStoreHealthy = true).`,
          `2. Writer verified contiguous Redpanda log range starting at offset ${plane.lowWatermarkOffset} (no log gap detected).`,
          `3. Drained bounded backlog, reopened API admissionOpen = true, and resumed conditional HEAD commits.`,
        ]

    setState((prev) => ({
      ...prev,
      planes: prev.planes.map((p) =>
        p.id === plane.id
          ? {
              ...p,
              objectStoreHealthy: !outage,
              admissionOpen: !outage,
              status: outage ? 'backpressured' : 'healthy',
              metrics: {
                ...p.metrics,
                pendingBacklog: outage ? p.metrics.maxBacklog : 2,
                oldestPendingMs: outage ? 14800 : 35,
              },
            }
          : p,
      ),
      events: appendEvent(prev, {
        saasAppId: plane.saasAppId,
        planeId: plane.id,
        severity: outage ? 'critical' : 'info',
        planeSide: 'commit-pipeline',
        title: outage
          ? `Backpressure active on ${plane.name} — S3 commits paused, admission halted`
          : `Recovered ${plane.name} — S3 commits & admission restored`,
        detail: outage
          ? 'Existing Application Plane workloads unaffected. New Submit() calls return 503 until storage recovers.'
          : 'Zero log gaps detected; backlog drained safely.',
      }),
    }))

    return { steps }
  }

  const filtered = useMemo(() => {
    const matchScope = (saasAppId: string, planeId?: string) => {
      if (state.selectedSaaSId !== 'all' && saasAppId !== state.selectedSaaSId) return false
      if (planeId && state.selectedPlaneId !== 'all' && planeId !== state.selectedPlaneId) return false
      return true
    }
    return {
      filteredPlanes: state.planes.filter((p) => matchScope(p.saasAppId, p.id)),
      filteredTenants: state.tenants.filter((t) => matchScope(t.saasAppId, t.planeId)),
      filteredResources: state.resources.filter((r) => matchScope(r.saasAppId, r.planeId)),
      filteredOperations: state.operations.filter((o) => matchScope(o.saasAppId, o.planeId)),
      filteredManifests: state.manifests.filter((m) => {
        const plane = state.planes.find((p) => p.id === m.planeId)
        return plane ? matchScope(plane.saasAppId, plane.id) : false
      }),
      filteredControllers: state.controllers.filter((c) => matchScope(c.saasAppId, c.planeId)),
      filteredIdps: state.identityProviders.filter((i) => matchScope(i.saasAppId, i.planeId)),
      filteredExporters: state.exporters.filter((e) => matchScope(e.saasAppId, e.planeId)),
      filteredEvents: state.events.filter((ev) => matchScope(ev.saasAppId, ev.planeId)),
      filteredSchemas: state.schemas.filter((s) => matchScope(s.saasAppId, s.planeId)),
    }
  }, [state])

  const value: AtlasContextValue = {
    state,
    ...filtered,
    setScope,
    resetPrototype,
    createSaaSApp,
    createControlPlane,
    updateControlPlane,
    deleteControlPlane,
    compactPlaneSnapshot,
    createTenant,
    updateTenant,
    deleteTenant,
    createSchema,
    submitCreateResource,
    submitUpdateResource,
    submitDeleteResource,
    reconcileResourceObservation,
    replayOperation,
    createController,
    updateController,
    fenceController,
    deleteController,
    createIdentityProvider,
    updateIdentityProvider,
    deleteIdentityProvider,
    setRevocationCacheFresh,
    createExporter,
    updateExporter,
    deleteExporter,
    runQuotaRaceSimulation,
    runCacheWipeSimulation,
    runBackpressureToggle,
  }

  return <AtlasContext.Provider value={value}>{children}</AtlasContext.Provider>
}

export function useAtlas() {
  const ctx = useContext(AtlasContext)
  if (!ctx) throw new Error('useAtlas must be used inside AtlasProvider')
  return ctx
}
