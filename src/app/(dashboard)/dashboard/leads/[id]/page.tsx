import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatCurrency, formatPhone, formatDuration } from '@/lib/utils'
import { Phone, FileText, Mail, MessageSquare, Calendar, DollarSign, Tag, Globe } from 'lucide-react'
import { LeadActions } from '@/components/dashboard/lead-actions'

async function getLead(id: string, clientId: string | null) {
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      campaign: true,
      client: true,
    },
  })

  if (!lead) return null

  // If user is a client, verify they own this lead
  if (clientId && lead.clientId !== clientId) {
    return null
  }

  return lead
}

const statusVariants: Record<string, 'default' | 'secondary' | 'success' | 'destructive' | 'warning' | 'info'> = {
  NEW: 'info',
  CONTACTED: 'secondary',
  QUALIFIED: 'warning',
  CONVERTED: 'success',
  LOST: 'destructive',
}

export default async function LeadDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await getServerSession(authOptions)
  const clientId = session?.user?.role === 'CLIENT' ? session.user.clientId : null

  const lead = await getLead(params.id, clientId)

  if (!lead) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {lead.name || 'Unknown Lead'}
          </h2>
          <p className="text-muted-foreground flex items-center gap-2 mt-1">
            {lead.source === 'PHONE_CALL' ? (
              <>
                <Phone className="h-4 w-4" /> Phone Call
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" /> Form Submission
              </>
            )}
            <span className="text-gray-300">|</span>
            {formatDate(lead.leadDate)}
          </p>
        </div>
        <Badge variant={statusVariants[lead.status]} className="text-sm">
          {lead.status}
        </Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {lead.name && (
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <span className="text-blue-600 font-medium">
                    {lead.name[0].toUpperCase()}
                  </span>
                </div>
                <span className="font-medium">{lead.name}</span>
              </div>
            )}
            {lead.phone && (
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <a href={`tel:${lead.phone}`} className="hover:underline">
                  {formatPhone(lead.phone)}
                </a>
              </div>
            )}
            {lead.email && (
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <a href={`mailto:${lead.email}`} className="hover:underline">
                  {lead.email}
                </a>
              </div>
            )}
            {lead.message && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MessageSquare className="h-4 w-4" />
                  Message
                </div>
                <p className="text-sm bg-gray-50 rounded p-3">{lead.message}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sales & Tracking</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                Sale Amount
              </div>
              <span className={lead.saleAmount ? 'font-bold text-green-600 text-lg' : 'text-muted-foreground'}>
                {formatCurrency(lead.saleAmount)}
              </span>
            </div>
            {lead.saleDate && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  Sale Date
                </div>
                <span className="text-sm">{formatDate(lead.saleDate)}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <Globe className="h-4 w-4 text-muted-foreground" />
                Google Ads Sync
              </div>
              <Badge
                variant={
                  lead.conversionStatus === 'SENT'
                    ? 'success'
                    : lead.conversionStatus === 'FAILED'
                    ? 'destructive'
                    : 'secondary'
                }
              >
                {lead.conversionStatus}
              </Badge>
            </div>
            {lead.conversionSentAt && (
              <p className="text-xs text-muted-foreground">
                Synced: {formatDate(lead.conversionSentAt)}
              </p>
            )}
            {lead.conversionError && (
              <p className="text-xs text-red-500">
                Error: {lead.conversionError}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Campaign Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <Tag className="h-4 w-4 text-muted-foreground" />
                Campaign
              </div>
              <span className="text-sm">{lead.campaign?.name || '-'}</span>
            </div>
            {lead.googleKeyword && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Keyword</span>
                <span className="text-sm">{lead.googleKeyword}</span>
              </div>
            )}
            {lead.googleClickId && (
              <div className="space-y-1">
                <span className="text-sm text-muted-foreground">GCLID</span>
                <p className="text-xs font-mono bg-gray-50 p-2 rounded break-all">
                  {lead.googleClickId}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {lead.source === 'PHONE_CALL' && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Call Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {lead.callDuration !== null && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Duration</span>
                  <span className="text-sm">{formatDuration(lead.callDuration)}</span>
                </div>
              )}
              {lead.callerNumber && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Caller Number</span>
                  <span className="text-sm">{formatPhone(lead.callerNumber)}</span>
                </div>
              )}
              {lead.callRecordingUrl && (
                <div className="space-y-2">
                  <span className="text-sm text-muted-foreground">Recording</span>
                  <audio controls className="w-full">
                    <source src={lead.callRecordingUrl} />
                  </audio>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <LeadActions lead={lead} />
        </CardContent>
      </Card>

      {lead.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{lead.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
