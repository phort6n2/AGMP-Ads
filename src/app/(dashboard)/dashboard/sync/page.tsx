import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatCurrency } from '@/lib/utils'
import { SyncActions } from '@/components/dashboard/sync-actions'

async function getSyncData(clientId: string | null) {
  const whereClause = clientId ? { clientId } : {}

  const [pending, sent, failed, notEligible] = await Promise.all([
    prisma.lead.findMany({
      where: {
        ...whereClause,
        conversionStatus: 'PENDING',
        saleAmount: { not: null },
        googleClickId: { not: null },
      },
      orderBy: { leadDate: 'desc' },
      take: 50,
    }),
    prisma.lead.count({
      where: { ...whereClause, conversionStatus: 'SENT' },
    }),
    prisma.lead.count({
      where: { ...whereClause, conversionStatus: 'FAILED' },
    }),
    prisma.lead.count({
      where: { ...whereClause, conversionStatus: 'NOT_ELIGIBLE' },
    }),
  ])

  return { pending, sent, failed, notEligible }
}

export default async function SyncPage() {
  const session = await getServerSession(authOptions)
  const clientId = session?.user?.role === 'CLIENT' ? session.user.clientId : null

  const data = await getSyncData(clientId)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Google Ads Sync</h2>
        <p className="text-muted-foreground">
          Upload conversion data to Google Ads to improve lead quality
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Ready to Sync</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {data.pending.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Synced</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{data.sent}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Failed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{data.failed}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Not Eligible</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">
              {data.notEligible}
            </div>
            <p className="text-xs text-muted-foreground">No GCLID</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Conversions</CardTitle>
          <CardDescription>
            Leads with sale amounts ready to be uploaded to Google Ads
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.pending.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No conversions pending. Add sale amounts to leads with GCLIDs to sync them.
            </div>
          ) : (
            <div className="space-y-4">
              <SyncActions pendingCount={data.pending.length} />

              <div className="border rounded-lg divide-y">
                {data.pending.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-4 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-medium">{lead.name || 'Unknown'}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(lead.leadDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-green-600">
                        {formatCurrency(lead.saleAmount)}
                      </p>
                      <Badge variant="info">Pending</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>How It Works</CardTitle>
        </CardHeader>
        <CardContent className="prose prose-sm max-w-none">
          <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
            <li>
              <strong>Leads come in</strong> from Google Ads with a GCLID (Google Click ID)
            </li>
            <li>
              <strong>You add sale amounts</strong> to leads that convert to customers
            </li>
            <li>
              <strong>Sync to Google Ads</strong> uploads the conversion value
            </li>
            <li>
              <strong>Google learns</strong> which clicks lead to sales and optimizes accordingly
            </li>
          </ol>
          <p className="mt-4 text-muted-foreground">
            This helps Google's machine learning find more leads like your best customers,
            improving your ROAS over time.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
