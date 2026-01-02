import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatROAS, calculateROAS } from '@/lib/utils'
import { Phone, FileText, DollarSign, TrendingUp, Users, CheckCircle } from 'lucide-react'
import { RecentLeadsTable } from '@/components/dashboard/recent-leads-table'

async function getDashboardStats(clientId: string | null) {
  const whereClause = clientId ? { clientId } : {}

  const [
    totalLeads,
    phoneCalls,
    formSubmissions,
    convertedLeads,
    leadsWithSales,
    totalAdSpend,
  ] = await Promise.all([
    prisma.lead.count({ where: whereClause }),
    prisma.lead.count({ where: { ...whereClause, source: 'PHONE_CALL' } }),
    prisma.lead.count({ where: { ...whereClause, source: 'LEAD_FORM' } }),
    prisma.lead.count({ where: { ...whereClause, status: 'CONVERTED' } }),
    prisma.lead.aggregate({
      where: { ...whereClause, saleAmount: { not: null } },
      _sum: { saleAmount: true },
    }),
    clientId
      ? prisma.campaign.aggregate({
          where: { clientId },
          _sum: { adSpend: true },
        })
      : prisma.campaign.aggregate({ _sum: { adSpend: true } }),
  ])

  const totalRevenue = leadsWithSales._sum.saleAmount || 0
  const adSpend = totalAdSpend._sum.adSpend || 0
  const roas = calculateROAS(totalRevenue, adSpend)

  return {
    totalLeads,
    phoneCalls,
    formSubmissions,
    convertedLeads,
    totalRevenue,
    adSpend,
    roas,
    conversionRate: totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0,
  }
}

async function getRecentLeads(clientId: string | null) {
  const whereClause = clientId ? { clientId } : {}

  return prisma.lead.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    take: 10,
    include: {
      campaign: true,
    },
  })
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const clientId = session?.user?.role === 'CLIENT' ? session.user.clientId : null

  const [stats, recentLeads] = await Promise.all([
    getDashboardStats(clientId),
    getRecentLeads(clientId),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">
          Overview of your leads and performance metrics
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalLeads}</div>
            <div className="flex gap-2 text-xs text-muted-foreground mt-1">
              <span className="flex items-center gap-1">
                <Phone className="h-3 w-3" /> {stats.phoneCalls}
              </span>
              <span className="flex items-center gap-1">
                <FileText className="h-3 w-3" /> {stats.formSubmissions}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversions</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.convertedLeads}</div>
            <p className="text-xs text-muted-foreground">
              {stats.conversionRate.toFixed(1)}% conversion rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">
              Ad Spend: {formatCurrency(stats.adSpend)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ROAS</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatROAS(stats.roas)}</div>
            <p className="text-xs text-muted-foreground">
              Return on Ad Spend
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Leads</CardTitle>
        </CardHeader>
        <CardContent>
          <RecentLeadsTable leads={recentLeads} />
        </CardContent>
      </Card>
    </div>
  )
}
