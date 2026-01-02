import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { WebhookInfo } from '@/components/dashboard/webhook-info'

async function getClientSettings(clientId: string | null) {
  if (!clientId) {
    return null
  }

  return prisma.client.findUnique({
    where: { id: clientId },
    include: {
      _count: {
        select: {
          leads: true,
          campaigns: true,
          users: true,
        },
      },
    },
  })
}

export default async function SettingsPage() {
  const session = await getServerSession(authOptions)
  const clientId = session?.user?.role === 'CLIENT' ? session.user.clientId : null

  const client = await getClientSettings(clientId)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground">
          Manage your account and integration settings
        </p>
      </div>

      {client && (
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm text-muted-foreground">Company Name</label>
                <p className="font-medium">{client.name}</p>
              </div>
              <div>
                <label className="text-sm text-muted-foreground">Google Ads Customer ID</label>
                <p className="font-medium">{client.googleAdsCustomerId || 'Not configured'}</p>
              </div>
              <div>
                <label className="text-sm text-muted-foreground">Total Leads</label>
                <p className="font-medium">{client._count.leads}</p>
              </div>
              <div>
                <label className="text-sm text-muted-foreground">Active Campaigns</label>
                <p className="font-medium">{client._count.campaigns}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Webhook Configuration</CardTitle>
          <CardDescription>
            Use these webhook URLs to receive leads from Google Ads
          </CardDescription>
        </CardHeader>
        <CardContent>
          <WebhookInfo webhookToken={client?.webhookToken} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Google Ads Integration</CardTitle>
          <CardDescription>
            Configure your Google Ads connection for conversion tracking
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <p className="font-medium">Connection Status</p>
              <p className="text-sm text-muted-foreground">
                Google Ads API connection for offline conversions
              </p>
            </div>
            <Badge variant={process.env.GOOGLE_ADS_DEVELOPER_TOKEN ? 'success' : 'secondary'}>
              {process.env.GOOGLE_ADS_DEVELOPER_TOKEN ? 'Connected' : 'Not Configured'}
            </Badge>
          </div>

          <div className="text-sm text-muted-foreground">
            <p className="font-medium mb-2">To enable Google Ads sync:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Set up a Google Ads API project in Google Cloud Console</li>
              <li>Generate OAuth2 credentials and a developer token</li>
              <li>Add the credentials to your environment variables</li>
              <li>Ensure your Google Ads account has a conversion action set up</li>
            </ol>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>User Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-sm text-muted-foreground">Name</label>
              <p className="font-medium">{session?.user?.name || '-'}</p>
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Email</label>
              <p className="font-medium">{session?.user?.email}</p>
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Role</label>
              <Badge variant="outline">{session?.user?.role}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
