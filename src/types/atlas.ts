export type NavPageId =
  | 'overview'
  | 'flows'
  | 'planes'
  | 'tenants'
  | 'resources'
  | 'operations'
  | 'controllers'
  | 'observability'
  | 'identity'
  | 'lab'
  | 'guide'

export type IsolationTier = 'pool' | 'bridge' | 'silo'
export type DeploymentMode = 'hosted-shared' | 'hosted-dedicated' | 'embedded-go'
export type TenantTier = 'free' | 'growth' | 'enterprise'

export interface SaaSApp {
  id: string
  name: string
  slug: string
  domainType: 'firecracker-sandbox' | 'object-storage' | 'custom'
  description: string
  dataPlaneEndpoint: string
  dataPlaneStatus: 'operational' | 'degraded'
  ownerTeam: string
  createdAt: string
}

export interface PlaneMetrics {
  oldestPendingMs: number
  timeToCommitP95Ms: number
  timeToApplyP95Ms: number
  cacheLagRevs: number
  cacheLagMs: number
  publicationConflictsPerMin: number
  putsPerCommand: number
  batchWindowMs: number
  pendingBacklog: number
  maxBacklog: number
  directCasBaselineMs: number
}

export interface ControlPlane {
  id: string // globally unique plane ID, e.g. pln_acme_prod_01k8
  saasAppId: string
  name: string // e.g. prod, staging, us-east-prod
  region: string
  deploymentMode: DeploymentMode
  isolationTier: IsolationTier
  status: 'healthy' | 'degraded' | 'backpressured' | 'paused'
  headRevision: number
  headEtag: string
  snapshotRevision: number
  deltaChainLength: number
  redpandaPartition: string
  lowWatermarkOffset: number
  cacheRevision: number
  objectStoreHealthy: boolean
  notificationsEnabled: boolean
  admissionOpen: boolean
  bootstrapConfigRef: string
  metrics: PlaneMetrics
}

export interface TenantQuotas {
  vcpuLimit: number
  vcpuUsed: number
  storageGbLimit: number
  storageGbUsed: number
  resourceCountLimit: number
  resourceCountUsed: number
  rpmLimit: number
}

export interface Tenant {
  id: string
  saasAppId: string
  planeId: string
  name: string
  tier: TenantTier
  isolationModel: IsolationTier
  status: 'active' | 'throttled' | 'suspended'
  quotas: TenantQuotas
  monthlyMeteredUsd: number
  idpGroupClaim: string
  createdAt: string
}

export interface ResourceSchema {
  id: string
  saasAppId: string
  planeId: string
  kind: string
  version: string
  vetted: boolean
  quotaUnit: 'vcpu' | 'storageGb' | 'count'
  reducePolicySummary: string
  specFields: Array<{ name: string; type: string; example: string; required: boolean }>
}

export interface ManagedResource {
  id: string
  scopedPath: string // e.g. Acme / prod / North / Sandbox / build-7
  saasAppId: string
  planeId: string
  tenantId: string
  tenantName: string
  kind: string
  name: string
  incarnationId: string
  desiredGeneration: number
  observedGeneration: number
  commitRevision: number
  status: 'provisioning' | 'ready' | 'blocked' | 'deleting'
  spec: Record<string, string | number | boolean>
  reservationUnits: number
  reservationUnitLabel: string
  controllerId: string
  updatedAt: string
}

export interface ManifestNode {
  revision: number
  manifestId: string
  planeId: string
  etag: string
  snapshotRef: string
  deltaRefs: string[]
  consumedLogOffset: number
  receiptCount: number
  committedAt: string
  summary: string
}

export interface OperationReceipt {
  operationId: string
  requestId: string
  payloadHash: string
  saasAppId: string
  planeId: string
  tenantId: string
  tenantName: string
  resourceKind: string
  resourceName: string
  commandType: 'Create' | 'Update' | 'Delete' | 'Observe'
  stage: 'accepted' | 'committed' | 'applied'
  decision: 'pending' | 'approved' | 'rejected'
  decisionReason: string
  commitRevision: number | null
  desiredGeneration: number
  observedGeneration: number
  redpandaOffset: number
  createdAt: string
  updatedAt: string
  payloadSummary: string
}

export interface ControllerNode {
  id: string
  saasAppId: string
  planeId: string
  name: string
  environment: string
  resourceKinds: string[]
  credentialRef: string
  scopeLabel: string
  status: 'healthy' | 'degraded' | 'fenced' | 'draining'
  fencingEpoch: number
  pullRevision: number
  reconcileQueueDepth: number
  lastHeartbeatSecAgo: number
  compatibilityNote: string
}

export interface IdentityProvider {
  id: string
  saasAppId: string
  planeId: string
  name: string
  protocol: 'OIDC' | 'SAML' | 'AWS IAM'
  issuerUrl: string
  audience: string
  secretRef: string
  status: 'verified' | 'warning'
  revocationFreshnessSec: number
  claimMappings: Array<{
    claim: string
    tenantName: string
    role: 'tenant-admin' | 'developer' | 'controller-agent' | 'auditor'
  }>
}

export interface TelemetryExporter {
  id: string
  saasAppId: string
  planeId: string
  name: string
  destinationType: 'OTLP / Grafana' | 'Datadog' | 'Honeycomb' | 'S3 Audit Sink'
  endpoint: string
  secretRef: string
  redactionFields: string[]
  queueDepth: number
  queueCapacity: number
  status: 'streaming' | 'backpressured' | 'offline'
  auditRequired: boolean
  droppedNonAuditCount: number
}

export interface SituationalEvent {
  id: string
  saasAppId: string
  planeId: string
  severity: 'info' | 'warning' | 'critical'
  planeSide: 'control-plane' | 'application-plane' | 'commit-pipeline'
  title: string
  detail: string
  timestamp: string
}

export interface TelemetrySeriesPoint {
  time: string
  commitP95Ms: number
  applyP95Ms: number
  directCasBaselineMs: number
  batchedPutsPerCmd: number
  cacheLagMs: number
  requestsPerMin: number
  quotaRejections: number
}

export interface AtlasState {
  saasApps: SaaSApp[]
  planes: ControlPlane[]
  tenants: Tenant[]
  schemas: ResourceSchema[]
  resources: ManagedResource[]
  manifests: ManifestNode[]
  operations: OperationReceipt[]
  controllers: ControllerNode[]
  identityProviders: IdentityProvider[]
  exporters: TelemetryExporter[]
  events: SituationalEvent[]
  selectedSaaSId: string // 'all' or saasAppId
  selectedPlaneId: string // 'all' or planeId
  revocationCacheFresh: boolean
}
