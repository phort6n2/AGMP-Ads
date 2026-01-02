import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatCurrency, formatROAS, calculateROAS } from '@/lib/utils'
import { ROASChart } from '@/components/dashboard/roas-chart'
import { CampaignTable } from '@/components/dashboard/campaign-table'

async function getReportData(clientId: string | null) {
  const whereClause = clientId ? { clientId } : {}
  const campaignWhere = clientId ? { clientId } : {}

  // Get overall stats
  const [totalLeads, leadsWithSales, adSpend] = await Promise.all([
    prisma.lead.count({ where: whereClause }),
    prisma.lead.aggregate({
      where: { ...whereClause, saleAmount: { not: null } },
      _sum: { saleAmount: true },
      _count: true,
    }),
    prisma.campaign.aggregate({
      where: campaignWhere,
      _sum: { adSpend: true },
    }),
  ])

  // Get data by campaign
  const campaigns = await prisma.campaign.findMany({
    where: campaignWhere,
    include: {
      _count: {
        select: { leads: true },
      },
      leads: {
        select: {
          saleAmount: true,
          status: true,
        },
      },
    },
  })

  const campaignStats = campaigns.map((campaign) => {
    const totalRevenue = campaign.leads.reduce(
      (sum, lead) => sum + (lead.saleAmount || 0),
      0
    )
    const conversions = campaign.leads.filter(
      (lead) => lead.status === 'CONVERTED'
    ).length
    const roas = calculateROAS(totalRevenue, campaign.adSpend)

    return {
      id: campaign.id,
      name: campaign.name,
      googleCampaignId: campaign.googleCampaignId,
      leads: campaign._count.leads,
      conversions,
      revenue: totalRevenue,
      adSpend: campaign.adSpend,
      roas,
      conversionRate: campaign._count.leads > 0
        ? (conversions / campaign._count.leads) * 100
        : 0,
    }
  })

  // Get monthly data for chart
  const sixMonthsAgo = new Date()
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

  const monthlyLeads = await prisma.lead.groupBy({
    by: ['leadDate'],
    where: {
      ...whereClause,
      leadDate: { gte: sixMonthsAgo },
    },
    _count: true,
    _sum: { saleAmount: true },
  })

  // Aggregate by month
  const monthlyData: Record<string, { leads: number; revenue: number }> = {}

  monthlyLeads.forEach((item) => {
    const date = new Date(item.leadDate)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = { leads: 0, revenue: 0 }
    }

    monthlyData[monthKey].leads += item._count
    monthlyData[monthKey].revenue += item._sum.saleAmount || 0
  })

  const chartData = Object.entries(monthlyData)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      leads: data.leads,
      revenue: data.revenue,
    }))

  return {
    totalLeads,
    totalRevenue: leadsWithSales._sum.saleAmount || 0,
    conversions: leadsWithSales._count,
    totalAdSpend: adSpend._sum.adSpend || 0,
    roas: calculateROAS(
      leadsWithSales._sum.saleAmount || 0,
      adSpend._sum.adSpend || 0
    ),
    campaignStats,
    chartData,
  }
}

export default async function ReportsPage() {
  const session = await getServerSession(authOptions)
  const clientId = session?.user?.role === 'CLIENT' ? session.user.clientId : null

  const data = await getReportData(clientId)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Reports</h2>
        <p className="text-muted-foreground">
          Analyze your lead performance and ROAS
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.totalLeads}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Conversions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.conversions}</div>
            <p className="text-xs text-muted-foreground">
              {data.totalLeads > 0
                ? `${((data.conversions / data.totalLeads) * 100).toFixed(1)}% rate`
                : '0% rate'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(data.totalRevenue)}
            </div>
            <p className="text-xs text-muted-foreground">
              Ad Spend: {formatCurrency(data.totalAdSpend)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">ROAS</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatROAS(data.roas)}</div>
            <p className="text-xs text-muted-foreground">
              Return on Ad Spend
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="campaigns">By Campaign</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Leads & Revenue Over Time</CardTitle>
            </CardHeader>
            <CardContent className="h-[400px]">
              <ROASChart data={data.chartData} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="campaigns">
          <Card>
            <CardHeader>
              <CardTitle>Campaign Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <CampaignTable campaigns={data.campaignStats} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
