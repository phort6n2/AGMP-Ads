import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { uploadOfflineConversion } from '@/lib/google-ads'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const lead = await prisma.lead.findUnique({
      where: { id: params.id },
      include: {
        client: true,
      },
    })

    if (!lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    // Check client access
    if (session.user.role === 'CLIENT' && lead.clientId !== session.user.clientId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Validate lead can be synced
    if (!lead.googleClickId) {
      return NextResponse.json(
        { error: 'Lead does not have a GCLID' },
        { status: 400 }
      )
    }

    if (!lead.saleAmount) {
      return NextResponse.json(
        { error: 'Lead does not have a sale amount' },
        { status: 400 }
      )
    }

    if (lead.conversionStatus === 'SENT') {
      return NextResponse.json(
        { error: 'Conversion already sent to Google Ads' },
        { status: 400 }
      )
    }

    if (!lead.client?.googleAdsCustomerId) {
      return NextResponse.json(
        { error: 'Client does not have a Google Ads Customer ID configured' },
        { status: 400 }
      )
    }

    try {
      // Upload conversion to Google Ads
      await uploadOfflineConversion({
        customerId: lead.client.googleAdsCustomerId,
        gclid: lead.googleClickId,
        conversionDateTime: lead.saleDate || new Date(),
        conversionValue: lead.saleAmount,
        currencyCode: 'USD',
      })

      // Update lead status
      await prisma.lead.update({
        where: { id: params.id },
        data: {
          conversionStatus: 'SENT',
          conversionSentAt: new Date(),
          conversionError: null,
        },
      })

      return NextResponse.json({ success: true })
    } catch (error: any) {
      // Update lead with error
      await prisma.lead.update({
        where: { id: params.id },
        data: {
          conversionStatus: 'FAILED',
          conversionError: error.message || 'Unknown error',
        },
      })

      return NextResponse.json(
        { error: 'Failed to sync to Google Ads', details: error.message },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Error syncing lead:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
