'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Lead, Campaign, LeadSource } from '@prisma/client'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { formatDate, formatCurrency, formatPhone, formatDuration } from '@/lib/utils'
import { Phone, FileText, DollarSign, ChevronLeft, ChevronRight, Upload } from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'

type LeadWithCampaign = Lead & {
  campaign: Campaign | null
}

const statusVariants: Record<string, 'default' | 'secondary' | 'success' | 'destructive' | 'warning' | 'info'> = {
  NEW: 'info',
  CONTACTED: 'secondary',
  QUALIFIED: 'warning',
  CONVERTED: 'success',
  LOST: 'destructive',
}

const statusOptions = ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST']

interface LeadsTableProps {
  leads: LeadWithCampaign[]
  currentPage: number
  totalPages: number
  source?: LeadSource
}

export function LeadsTable({ leads, currentPage, totalPages, source }: LeadsTableProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [selectedLead, setSelectedLead] = useState<LeadWithCampaign | null>(null)
  const [saleAmount, setSaleAmount] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)

  const handleUpdateLead = async () => {
    if (!selectedLead) return

    setLoading(true)
    try {
      const response = await fetch(`/api/leads/${selectedLead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          saleAmount: saleAmount ? parseFloat(saleAmount) : null,
          status: status || selectedLead.status,
        }),
      })

      if (!response.ok) throw new Error('Failed to update lead')

      toast({
        title: 'Lead updated',
        description: 'The lead has been updated successfully.',
        variant: 'success',
      })

      setDialogOpen(false)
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

  const handleSyncToGoogle = async (leadId: string) => {
    try {
      const response = await fetch(`/api/leads/${leadId}/sync`, {
        method: 'POST',
      })

      if (!response.ok) throw new Error('Failed to sync')

      toast({
        title: 'Synced to Google Ads',
        description: 'Conversion data has been sent to Google Ads.',
        variant: 'success',
      })

      router.refresh()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to sync to Google Ads. Please try again.',
        variant: 'destructive',
      })
    }
  }

  const openDialog = (lead: LeadWithCampaign) => {
    setSelectedLead(lead)
    setSaleAmount(lead.saleAmount?.toString() || '')
    setStatus(lead.status)
    setDialogOpen(true)
  }

  const buildPageUrl = (page: number) => {
    const params = new URLSearchParams()
    if (source) params.set('source', source)
    params.set('page', page.toString())
    return `/dashboard/leads?${params.toString()}`
  }

  if (leads.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground border rounded-lg">
        No leads found. Leads will appear here when they come in from Google Ads.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Source</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Campaign</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Sale Amount</TableHead>
              <TableHead>Google Sync</TableHead>
              <TableHead>Date</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leads.map((lead) => (
              <TableRow key={lead.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {lead.source === 'PHONE_CALL' ? (
                      <>
                        <Phone className="h-4 w-4 text-blue-500" />
                        <span className="text-sm">
                          {lead.callDuration ? formatDuration(lead.callDuration) : 'Call'}
                        </span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 text-green-500" />
                        <span className="text-sm">Form</span>
                      </>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Link
                    href={`/dashboard/leads/${lead.id}`}
                    className="hover:underline"
                  >
                    <div className="font-medium">{lead.name || 'Unknown'}</div>
                    <div className="text-sm text-muted-foreground">
                      {lead.phone ? formatPhone(lead.phone) : lead.email || '-'}
                    </div>
                  </Link>
                </TableCell>
                <TableCell>
                  <span className="text-sm">{lead.campaign?.name || '-'}</span>
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariants[lead.status] || 'default'}>
                    {lead.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className={lead.saleAmount ? 'font-medium text-green-600' : 'text-muted-foreground'}>
                    {formatCurrency(lead.saleAmount)}
                  </span>
                </TableCell>
                <TableCell>
                  {lead.conversionStatus === 'SENT' ? (
                    <Badge variant="success">Synced</Badge>
                  ) : lead.conversionStatus === 'FAILED' ? (
                    <Badge variant="destructive">Failed</Badge>
                  ) : lead.googleClickId ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSyncToGoogle(lead.id)}
                      disabled={!lead.saleAmount}
                      title={!lead.saleAmount ? 'Add sale amount first' : 'Sync to Google Ads'}
                    >
                      <Upload className="h-3 w-3 mr-1" />
                      Sync
                    </Button>
                  ) : (
                    <Badge variant="secondary">No GCLID</Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDate(lead.leadDate)}
                </TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openDialog(lead)}
                  >
                    <DollarSign className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              asChild
            >
              <Link href={buildPageUrl(currentPage - 1)}>
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              asChild
            >
              <Link href={buildPageUrl(currentPage + 1)}>
                Next
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Lead</DialogTitle>
            <DialogDescription>
              Update the status and sale amount for {selectedLead?.name || 'this lead'}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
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
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="Enter sale amount"
                value={saleAmount}
                onChange={(e) => setSaleAmount(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Adding a sale amount will allow you to sync this conversion to Google Ads.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateLead} disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
