import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import crypto from 'crypto'

/**
 * Webhook endpoint for Google Ads Lead Form Extensions
 *
 * This endpoint receives lead form submissions from Google Ads.
 * Configure this URL in your Google Ads account as the webhook destination.
 *
 * Expected payload structure from Google Ads:
 * {
 *   "lead_id": "...",
 *   "api_version": "1.0",
 *   "form_id": "...",
 *   "campaign_id": "...",
 *   "google_key": "...",
 *   "gcl_id": "...",
 *   "adgroup_id": "...",
 *   "user_column_data": [
 *     { "column_name": "Full Name", "string_value": "..." },
 *     { "column_name": "Email", "string_value": "..." },
 *     { "column_name": "Phone Number", "string_value": "..." }
 *   ]
 * }
 */

const leadFormSchema = z.object({
  lead_id: z.string().optional(),
  api_version: z.string().optional(),
  form_id: z.string().optional(),
  campaign_id: z.string().optional(),
  google_key: z.string().optional(),
  gcl_id: z.string().optional(),
  gclid: z.string().optional(), // Alternative field name
  adgroup_id: z.string().optional(),
  keyword: z.string().optional(),
  user_column_data: z
    .array(
      z.object({
        column_name: z.string(),
        string_value: z.string().optional(),
      })
    )
    .optional(),
  // Alternative flat structure
  name: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  message: z.string().optional(),
})

function verifyWebhookSignature(
  payload: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature || !secret) return true // Skip verification if not configured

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
    const data = leadFormSchema.parse(body)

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

    // Extract lead data from user_column_data or flat structure
    let name = data.name
    let email = data.email
    let phone = data.phone
    let message = data.message

    if (data.user_column_data) {
      for (const column of data.user_column_data) {
        const columnName = column.column_name.toLowerCase()
        const value = column.string_value

        if (columnName.includes('name') && value) {
          name = value
        } else if (columnName.includes('email') && value) {
          email = value
        } else if (columnName.includes('phone') && value) {
          phone = value
        } else if (
          (columnName.includes('message') || columnName.includes('comment')) &&
          value
        ) {
          message = value
        }
      }
    }

    // Get or create campaign
    let campaign = null
    if (data.campaign_id) {
      campaign = await prisma.campaign.upsert({
        where: {
          clientId_googleCampaignId: {
            clientId: client.id,
            googleCampaignId: data.campaign_id,
          },
        },
        update: {},
        create: {
          clientId: client.id,
          googleCampaignId: data.campaign_id,
          name: `Campaign ${data.campaign_id}`,
        },
      })
    }

    // Create the lead
    const lead = await prisma.lead.create({
      data: {
        clientId: client.id,
        campaignId: campaign?.id,
        source: 'LEAD_FORM',
        googleClickId: data.gcl_id || data.gclid || null,
        googleAdGroupId: data.adgroup_id,
        googleKeyword: data.keyword,
        name: name || null,
        email: email || null,
        phone: phone || null,
        message: message || null,
        status: 'NEW',
        conversionStatus: data.gcl_id || data.gclid ? 'PENDING' : 'NOT_ELIGIBLE',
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

// Handle GET for webhook verification (some systems send a GET request first)
export async function GET(request: NextRequest) {
  return NextResponse.json({ status: 'ok', message: 'Lead form webhook is active' })
}
