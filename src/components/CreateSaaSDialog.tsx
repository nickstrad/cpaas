import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { Textarea } from '@/components/ui/textarea'
import { useAtlas } from '@/store/AtlasContext'
import type { SaaSApp } from '@/types/atlas'

interface CreateSaaSDialogProps {
  onCreated?: (message: string) => void
  trigger?: React.ReactNode
}

export function CreateSaaSDialog({ onCreated, trigger }: CreateSaaSDialogProps) {
  const { createSaaSApp } = useAtlas()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [domainType, setDomainType] = useState<SaaSApp['domainType']>('custom')
  const [endpoint, setEndpoint] = useState('')
  const [ownerTeam, setOwnerTeam] = useState('')
  const [description, setDescription] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const res = createSaaSApp({
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      domainType,
      dataPlaneEndpoint: endpoint,
      ownerTeam,
      description,
    })
    setOpen(false)
    setName('')
    setSlug('')
    setEndpoint('')
    setOwnerTeam('')
    setDescription('')
    onCreated?.(`${res.title}: ${res.detail}`)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm" className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            <span>New SaaS App</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Onboard New SaaS Application</DialogTitle>
          <DialogDescription>
            Registers a new SaaS product on Plane Atlas and bootstraps its initial{' '}
            <code className="text-foreground">prod</code> control plane with a globally unique ID
            and manifest snapshot.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="saas-name">SaaS App Name</Label>
              <Input
                id="saas-name"
                placeholder="e.g. PulseDB Serverless"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (!slug) {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
                  }
                }}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="saas-slug">App Slug (Namespace)</Label>
              <Input
                id="saas-slug"
                placeholder="pulsedb"
                className="font-mono text-xs"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Domain Archetype</Label>
              <Select
                value={domainType}
                onValueChange={(v) => setDomainType(v as SaaSApp['domainType'])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="firecracker-sandbox">Firecracker Sandbox</SelectItem>
                  <SelectItem value="object-storage">Object Storage Service</SelectItem>
                  <SelectItem value="custom">Custom Multi-Tenant SaaS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="saas-owner">Owning Platform Team</Label>
              <Input
                id="saas-owner"
                placeholder="Database Core"
                value={ownerTeam}
                onChange={(e) => setOwnerTeam(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="saas-endpoint">External Customer Data-Plane URL (Reference Metadata Only)</Label>
            <Input
              id="saas-endpoint"
              placeholder="https://data.pulsedb.io"
              className="font-mono text-xs"
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
            />
            <p className="text-[11px] text-muted-foreground">
              Stored purely as reference metadata—Plane Atlas never hosts or proxies your workload traffic.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="saas-desc">Architecture Summary</Label>
            <Textarea
              id="saas-desc"
              placeholder="Describe the application plane workloads vs. what Plane Atlas manages..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Provision SaaS & Prod Plane</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
