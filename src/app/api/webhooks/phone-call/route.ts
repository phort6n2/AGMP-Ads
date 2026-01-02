import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import crypto from 'crypto'

/**
 * Webhook endpoint for Google Ads Call Tracking
 *
 * This endpoint receives phone call data from Google Ads call extensions
 * or call-only ads. Configure this URL in your call tracking system.
 *
 * Expected payload structure:
 * {
 *   "call_id": "...",
 *   "caller_number": "+1234567890",
 *   "call_duration": 120, // seconds
 *   "call_start_time": "2024-01-15T10:30:00Z",
 *   "gclid": "...",
 *   "campaign_id": "...",
 *   "adgroup_id": "...",
 *   "keyword": "...",
 *   "recording_url": "https://..."
 * }
 */

const phoneCallSchema = z.object({
  call_id: z.string().optional(),
  caller_number: z.string().optional(),
  callerNumber: z.string().optional(), // Alternative field name
  phone: z.string().optional(), // Another alternative
  call_duration: z.number().optional(),
  callDuration: z.number().optional(),
  duration: z.number().optional(),
  call_start_time: z.string().optional(),
  callStartTime: z.string().optional(),
  timestamp: z.string().optional(),
  gclid: z.string().optional(),
  gcl_id: z.string().optional(),
  campaign_id: z.string().optional(),
  campaignId: z.string().optional(),
  adgroup_id: z.string().optional(),
  adgroupId: z.string().optional(),
  keyword: z.string().optional(),
  recording_url: z.string().url().optional().or(z.literal('')),
  recordingUrl: z.string().url().optional().or(z.literal('')),
  // Caller information if available
  caller_name: z.string().optional(),
  callerName: z.string().optional(),
})

function verifyWebhookSignature(
  payload: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature || !secret) return true

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex')

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  )
}

export async function POST(request: NextRequest) {
  try {
    // Get webhook token from URL or header
    const webhookToken = request.nextUrl.searchParams.get('token')
    const signature = request.headers.get('x-webhook-signature')

    // Get raw body for signature verification
    const rawBody = await request.text()

    // Verify webhook signature if secret is configured
    const webhookSecret = process.env.WEBHOOK_SECRET
    if (webhookSecret && !verifyWebhookSignature(rawBody, signature, webhookSecret)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    // Parse the body
    const body = JSON.parse(rawBody)
    const data = phoneCallSchema.parse(body)

    // Find client by webhook token
    let client = null
    if (webhookToken) {
      client = await prisma.client.findUnique({
        where: { webhookToken },
      })
    }

    if (!client) {
      // Try to find a default client or return error
      client = await prisma.client.findFirst()
      if (!client) {
        return NextResponse.json(
          { error: 'No client configured' },
          { status: 400 }
        )
      }
    }

    // Normalize field names
    const callerNumber = data.caller_number || data.callerNumber || data.phone
    const callDuration = data.call_duration || data.callDuration || data.duration
    const callTime = data.call_start_time || data.callStartTime || data.timestamp
    const gclid = data.gclid || data.gcl_id
    const campaignId = data.campaign_id || data.campaignId
    const adgroupId = data.adgroup_id || data.adgroupId
    const recordingUrl = data.recording_url || data.recordingUrl
    const callerName = data.caller_name || data.callerName

    // Get or create campaign
    let campaign = null
    if (campaignId) {
      campaign = await prisma.campaign.upsert({
        where: {
          clientId_googleCampaignId: {
            clientId: client.id,
            googleCampaignId: campaignId,
          },
        },
        update: {},
        create: {
          clientId: client.id,
          googleCampaignId: campaignId,
          name: `Campaign ${campaignId}`,
        },
      })
    }

    // Parse call time
    let leadDate = new Date()
    if (callTime) {
      try {
        leadDate = new Date(callTime)
      } catch {
        // Use current time if parsing fails
      }
    }

    // Create the lead
    const lead = await prisma.lead.create({
      data: {
        clientId: client.id,
        campaignId: campaign?.id,
        source: 'PHONE_CALL',
        googleClickId: gclid || null,
        googleAdGroupId: adgroupId,
        googleKeyword: data.keyword,
        name: callerName || null,
        phone: callerNumber || null,
        callerNumber: callerNumber || null,
        callDuration: callDuration || null,
        callRecordingUrl: recordingUrl || null,
        leadDate,
        status: 'NEW',
        conversionStatus: gclid ? 'PENDING' : 'NOT_ELIGIBLE',
      },
    })

    return NextResponse.json({
      success: true,
      leadId: lead.id,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Validation error:', error.errors)
      return NextResponse.json(
        { error: 'Invalid payload', details: error.errors },
        { status: 400 }
      )
    }
    console.error('Webhook error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Handle GET for webhook verification
export async function GET(request: NextRequest) {
  return NextResponse.json({ status: 'ok', message: 'Phone call webhook is active' })
}
