'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Lead } from '@prisma/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { DollarSign, Upload, Save } from 'lucide-react'

const statusOptions = ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST']

export function LeadActions({ lead }: { lead: Lead }) {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [syncLoading, setSyncLoading] = useState(false)
  const [status, setStatus] = useState(lead.status)
  const [saleAmount, setSaleAmount] = useState(lead.saleAmount?.toString() || '')
  const [notes, setNotes] = useState(lead.notes || '')

  const handleUpdate = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          saleAmount: saleAmount ? parseFloat(saleAmount) : null,
          notes: notes || null,
        }),
      })

      if (!response.ok) throw new Error('Failed to update')

      toast({
        title: 'Lead updated',
        description: 'Changes have been saved successfully.',
        variant: 'success',
      })

      router.refresh()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update lead. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSyncToGoogle = async () => {
    if (!lead.googleClickId) {
      toast({
        title: 'Cannot sync',
        description: 'This lead does not have a Google Click ID (GCLID).',
        variant: 'destructive',
      })
      return
    }

    if (!saleAmount) {
      toast({
        title: 'Sale amount required',
        description: 'Please enter a sale amount before syncing to Google Ads.',
        variant: 'destructive',
      })
      return
    }

    setSyncLoading(true)
    try {
      const response = await fetch(`/api/leads/${lead.id}/sync`, {
        method: 'POST',
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to sync')
      }

      toast({
        title: 'Synced to Google Ads',
        description: 'Conversion data has been sent to Google Ads.',
        variant: 'success',
      })

      router.refresh()
    } catch (error: any) {
      toast({
        title: 'Sync failed',
        description: error.message || 'Failed to sync to Google Ads.',
        variant: 'destructive',
      })
    } finally {
      setSyncLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label className="text-sm font-medium">Status</label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Sale Amount ($)</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={saleAmount}
              onChange={(e) => setSaleAmount(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Notes</label>
        <Textarea
          placeholder="Add notes about this lead..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
        />
      </div>

      <div className="flex gap-3">
        <Button onClick={handleUpdate} disabled={loading}>
          <Save className="h-4 w-4 mr-2" />
          {loading ? 'Saving...' : 'Save Changes'}
        </Button>

        {lead.googleClickId && (
          <Button
            variant="outline"
            onClick={handleSyncToGoogle}
            disabled={syncLoading || lead.conversionStatus === 'SENT'}
          >
            <Upload className="h-4 w-4 mr-2" />
            {syncLoading
              ? 'Syncing...'
              : lead.conversionStatus === 'SENT'
              ? 'Already Synced'
              : 'Sync to Google Ads'}
          </Button>
        )}
      </div>

      {!lead.googleClickId && (
        <p className="text-sm text-muted-foreground">
          This lead cannot be synced to Google Ads because it does not have a GCLID.
        </p>
      )}
    </div>
  )
}
