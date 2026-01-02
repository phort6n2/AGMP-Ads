'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatROAS } from '@/lib/utils'

interface CampaignStats {
  id: string
  name: string
  googleCampaignId: string
  leads: number
  conversions: number
  revenue: number
  adSpend: number
  roas: number | null
  conversionRate: number
}

export function CampaignTable({ campaigns }: { campaigns: CampaignStats[] }) {
  if (campaigns.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No campaign data available yet
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Campaign</TableHead>
          <TableHead className="text-right">Leads</TableHead>
          <TableHead className="text-right">Conversions</TableHead>
          <TableHead className="text-right">Conv. Rate</TableHead>
          <TableHead className="text-right">Ad Spend</TableHead>
          <TableHead className="text-right">Revenue</TableHead>
          <TableHead className="text-right">ROAS</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {campaigns.map((campaign) => (
          <TableRow key={campaign.id}>
            <TableCell>
              <div>
                <p className="font-medium">{campaign.name}</p>
                <p className="text-xs text-muted-foreground">
                  {campaign.googleCampaignId}
                </p>
              </div>
            </TableCell>
            <TableCell className="text-right">{campaign.leads}</TableCell>
            <TableCell className="text-right">{campaign.conversions}</TableCell>
            <TableCell className="text-right">
              <Badge
                variant={
                  campaign.conversionRate >= 20
                    ? 'success'
                    : campaign.conversionRate >= 10
                    ? 'warning'
                    : 'secondary'
                }
              >
                {campaign.conversionRate.toFixed(1)}%
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              {formatCurrency(campaign.adSpend)}
            </TableCell>
            <TableCell className="text-right font-medium text-green-600">
              {formatCurrency(campaign.revenue)}
            </TableCell>
            <TableCell className="text-right">
              <Badge
                variant={
                  campaign.roas && campaign.roas >= 3
                    ? 'success'
                    : campaign.roas && campaign.roas >= 1
                    ? 'warning'
                    : 'destructive'
                }
              >
                {formatROAS(campaign.roas)}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
