import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { uploadOfflineConversion } from '@/lib/google-ads'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const clientId = session.user.role === 'CLIENT' ? session.user.clientId : null
    const whereClause: any = {
      conversionStatus: 'PENDING',
      saleAmount: { not: null },
      googleClickId: { not: null },
    }

    if (clientId) {
      whereClause.clientId = clientId
    }

    // Get all pending conversions
    const pendingLeads = await prisma.lead.findMany({
      where: whereClause,
      include: {
        client: true,
      },
    })

    if (pendingLeads.length === 0) {
      return NextResponse.json({
        successful: 0,
        failed: 0,
        message: 'No pending conversions to sync',
      })
    }

    const results = {
      successful: 0,
      failed: 0,
      errors: [] as string[],
    }

    for (const lead of pendingLeads) {
      if (!lead.client?.googleAdsCustomerId) {
        results.failed++
        results.errors.push(`${lead.id}: No Google Ads Customer ID configured`)
        await prisma.lead.update({
          where: { id: lead.id },
          data: {
            conversionStatus: 'FAILED',
            conversionError: 'No Google Ads Customer ID configured',
          },
        })
        continue
      }

      try {
        await uploadOfflineConversion({
          customerId: lead.client.googleAdsCustomerId,
          gclid: lead.googleClickId!,
          conversionDateTime: lead.saleDate || new Date(),
          conversionValue: lead.saleAmount!,
          currencyCode: 'USD',
        })

        await prisma.lead.update({
          where: { id: lead.id },
          data: {
            conversionStatus: 'SENT',
            conversionSentAt: new Date(),
            conversionError: null,
          },
        })

        results.successful++
      } catch (error: any) {
        results.failed++
        results.errors.push(`${lead.id}: ${error.message}`)

        await prisma.lead.update({
          where: { id: lead.id },
          data: {
            conversionStatus: 'FAILED',
            conversionError: error.message || 'Unknown error',
          },
        })
      }
    }

    return NextResponse.json(results)
  } catch (error) {
    console.error('Batch sync error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
