import React, { useState } from 'react'
import {
  CheckCircle2,
  KeyRound,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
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
import { Switch } from '@/components/ui/switch'
import { useAtlas } from '@/store/AtlasContext'
import type { IdentityProvider } from '@/types/atlas'

export function IdentityPage({ onToast }: { onToast: (msg: string) => void }) {
  const {
    state,
    filteredIdps,
    createIdentityProvider,
    deleteIdentityProvider,
    setRevocationCacheFresh,
  } = useAtlas()

  const [open, setOpen] = useState(false)
  const [planeId, setPlaneId] = useState(state.planes[0]?.id ?? '')
  const [name, setName] = useState('')
  const [protocol, setProtocol] = useState<IdentityProvider['protocol']>('OIDC')
  const [issuerUrl, setIssuerUrl] = useState('')
  const [audience, setAudience] = useState('')
  const [secretRef, setSecretRef] = useState('')
  const [freshnessSec, setFreshnessSec] = useState(30)

  // Interactive security simulators
  const [callerTenant, setCallerTenant] = useState('South')
  const [targetResource, setTargetResource] = useState('Acme / prod / North / Sandbox / build-7')
  const [probeResult, setProbeResult] = useState<{ allowed: boolean; text: string } | null>(null)
  const [revocationResult, setRevocationResult] = useState<{ allowed: boolean; text: string } | null>(
    null,
  )

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const plane = state.planes.find((p) => p.id === planeId)
    if (!plane || !name.trim()) return
    const res = createIdentityProvider({
      saasAppId: plane.saasAppId,
      planeId: plane.id,
      name: name.trim(),
      protocol,
      issuerUrl: issuerUrl.trim() || 'https://auth.customer.dev',
      audience: audience.trim() || `api://plane-atlas/${plane.id}`,
      secretRef: secretRef.trim() || `sm://${plane.name}/idp/${name.trim().toLowerCase()}`,
      status: 'verified',
      revocationFreshnessSec: Number(freshnessSec),
      claimMappings: [{ claim: 'groups=org:admins', tenantName: 'North', role: 'tenant-admin' }],
    })
    onToast(`${res.title}: ${res.detail}`)
    setOpen(false)
    setName('')
    setIssuerUrl('')
    setAudience('')
    setSecretRef('')
  }

  const runCrossTenantProbe = () => {
    const targetBelongsToCaller = targetResource.includes(`/ ${callerTenant} /`)
    if (targetBelongsToCaller) {
      setProbeResult({
        allowed: true,
        text: `200 ALLOW · Verified OIDC claim groups=org:${callerTenant.toLowerCase()} matches target scope (${targetResource}).`,
      })
    } else {
      setProbeResult({
        allowed: false,
        text: `403 DENY (Scope Violation) · Caller verified as tenant "${callerTenant}" attempted direct ID access to "${targetResource}". Knowing another tenant's resource ID grants zero access.`,
      })
    }
  }

  const runRevocationAction = () => {
    if (state.revocationCacheFresh) {
      setRevocationResult({
        allowed: true,
        text: `200 ALLOW · Authoritative revocation freshness verified within 30s TTL window. Sensitive action (Rotate Controller Token / Delete Tenant) permitted.`,
      })
    } else {
      setRevocationResult({
        allowed: false,
        text: `403 FAIL-CLOSED DENY · Cache freshness cannot be established (authoritative check unreachable / TTL expired). Per Plane Atlas spec, revocation-sensitive actions MUST deny rather than trust stale cache.`,
      })
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        pageId="identity"
        title="Identity Federation, Claims & Revocation"
        description="Verify issuer, audience, and subject; derive scoped tenant membership; and enforce fail-closed freshness for revocation-sensitive actions."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                <span>Connect IdP</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Connect Identity Provider</DialogTitle>
                <DialogDescription>
                  Verifies issuer, audience, and subject claims and stores client secrets only as
                  secret manager references.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Control Plane</Label>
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
                    <Label>Protocol</Label>
                    <Select
                      value={protocol}
                      onValueChange={(v) => setProtocol(v as IdentityProvider['protocol'])}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OIDC">OIDC</SelectItem>
                        <SelectItem value="SAML">SAML 2.0</SelectItem>
                        <SelectItem value="AWS IAM">AWS IAM Federation</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Provider Name</Label>
                  <Input
                    placeholder="e.g. Okta Enterprise OIDC"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Issuer URL</Label>
                  <Input
                    placeholder="https://acme.okta.com/oauth2/default"
                    className="font-mono text-xs"
                    value={issuerUrl}
                    onChange={(e) => setIssuerUrl(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Expected Audience</Label>
                    <Input
                      placeholder="api://plane-atlas/prod"
                      className="font-mono text-xs"
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Revocation Max TTL (sec)</Label>
                    <Input
                      type="number"
                      min={5}
                      value={freshnessSec}
                      onChange={(e) => setFreshnessSec(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Secret Manager Reference</Label>
                  <Input
                    placeholder="sm://acme/prod/idp/okta-client-secret"
                    className="font-mono text-xs"
                    value={secretRef}
                    onChange={(e) => setSecretRef(e.target.value)}
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Connect Provider</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Interactive Security Testers */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" />
              Cross-Tenant ID Probe Simulator
            </CardTitle>
            <CardDescription>
              Test Plane Atlas’s invariant: a caller who knows another tenant’s exact resource ID
              gains zero access.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label>Verified Caller Identity</Label>
                <Select value={callerTenant} onValueChange={setCallerTenant}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="North">North (org:north-engineering)</SelectItem>
                    <SelectItem value="South">South (org:south-platform)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Target Resource Key</Label>
                <Select value={targetResource} onValueChange={setTargetResource}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Acme / prod / North / Sandbox / build-7">
                      North / Sandbox / build-7
                    </SelectItem>
                    <SelectItem value="Acme / prod / South / Sandbox / build-7">
                      South / Sandbox / build-7
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button size="sm" onClick={runCrossTenantProbe}>
              Evaluate Policy.Authorize()
            </Button>
            {probeResult && (
              <div
                className={`rounded-md border p-2.5 font-mono text-[11px] leading-relaxed ${
                  probeResult.allowed
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {probeResult.text}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-primary" />
              Fail-Closed Revocation Freshness Check
            </CardTitle>
            <CardDescription>
              Revocation-sensitive actions require an authoritative check or short-lived permission.
              If freshness cannot be established, deny.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="font-medium">Authoritative Revocation Check Reachable</div>
                <div className="text-[11px] text-muted-foreground">
                  Toggle off to simulate IdP/revocation cache staleness.
                </div>
              </div>
              <Switch
                checked={state.revocationCacheFresh}
                onCheckedChange={(v) => {
                  setRevocationCacheFresh(v)
                  setRevocationResult(null)
                }}
              />
            </div>

            <Button size="sm" variant="outline" onClick={runRevocationAction}>
              Attempt Revocation-Sensitive Action (Rotate Secret / Delete Tenant)
            </Button>

            {revocationResult && (
              <div
                className={`rounded-md border p-2.5 font-mono text-[11px] leading-relaxed ${
                  revocationResult.allowed
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {revocationResult.text}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Connected IdPs List */}
      <div className="grid gap-4 lg:grid-cols-2">
        {filteredIdps.map((idp) => (
          <Card key={idp.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <KeyRound className="h-4 w-4 text-primary" />
                    <CardTitle className="text-sm">{idp.name}</CardTitle>
                    <Badge variant="outline">{idp.protocol}</Badge>
                  </div>
                  <CardDescription className="font-mono text-[10.5px] mt-1">
                    Issuer: {idp.issuerUrl}
                  </CardDescription>
                </div>
                <Badge variant="success" className="gap-1">
                  <ShieldCheck className="h-3 w-3" />
                  {idp.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="rounded-md bg-muted/40 p-2.5 font-mono text-[11px] space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Audience:</span>
                  <span className="text-foreground truncate">{idp.audience}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Secret Ref:</span>
                  <span className="text-foreground truncate">{idp.secretRef}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Max Freshness TTL:</span>
                  <span className="text-foreground">{idp.revocationFreshnessSec}s</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Verified Claim → Tenant Scope Mappings
                </div>
                <div className="rounded-md border divide-y text-[11px]">
                  {idp.claimMappings.map((m, idx) => (
                    <div key={idx} className="flex items-center justify-between px-2.5 py-1.5 gap-2">
                      <code className="text-foreground truncate">{m.claim}</code>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant="secondary" className="text-[10px]">
                          {m.tenantName}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {m.role}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Raw secrets never persisted in plane state
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    deleteIdentityProvider(idp.id)
                    onToast(`Disconnected Identity Provider ${idp.name}.`)
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
