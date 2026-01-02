'use client'

import Link from 'next/link'
import { Lead, Campaign } from '@prisma/client'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatCurrency, formatPhone, formatDuration } from '@/lib/utils'
import { Phone, FileText } from 'lucide-react'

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

export function RecentLeadsTable({ leads }: { leads: LeadWithCampaign[] }) {
  if (leads.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No leads yet. Leads will appear here when they come in from Google Ads.
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Source</TableHead>
          <TableHead>Contact</TableHead>
          <TableHead>Campaign</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Sale Amount</TableHead>
          <TableHead>Date</TableHead>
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
              <span className="text-sm">
                {lead.campaign?.name || '-'}
              </span>
            </TableCell>
            <TableCell>
              <Badge variant={statusVariants[lead.status] || 'default'}>
                {lead.status}
              </Badge>
            </TableCell>
            <TableCell>
              <span className={lead.saleAmount ? 'font-medium text-green-600' : ''}>
                {formatCurrency(lead.saleAmount)}
              </span>
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatDate(lead.leadDate)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
