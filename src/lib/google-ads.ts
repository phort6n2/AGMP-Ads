/**
 * Google Ads API Integration for Offline Conversion Uploads
 *
 * This module handles uploading offline conversions to Google Ads to help
 * train Google's algorithm to find better leads.
 */

interface OfflineConversion {
  customerId: string
  gclid: string
  conversionDateTime: Date
  conversionValue: number
  currencyCode: string
  conversionAction?: string
}

interface GoogleAdsConfig {
  clientId: string
  clientSecret: string
  developerToken: string
  refreshToken: string
}

function getGoogleAdsConfig(): GoogleAdsConfig {
  const config = {
    clientId: process.env.GOOGLE_ADS_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_ADS_CLIENT_SECRET || '',
    developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '',
    refreshToken: process.env.GOOGLE_ADS_REFRESH_TOKEN || '',
  }

  if (!config.clientId || !config.clientSecret || !config.developerToken || !config.refreshToken) {
    throw new Error('Google Ads API credentials not configured')
  }

  return config
}

async function getAccessToken(config: GoogleAdsConfig): Promise<string> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: config.refreshToken,
      grant_type: 'refresh_token',
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to get access token: ${error}`)
  }

  const data = await response.json()
  return data.access_token
}

function formatConversionDateTime(date: Date): string {
  // Format: yyyy-mm-dd hh:mm:ss+|-hh:mm
  const pad = (n: number) => n.toString().padStart(2, '0')

  const year = date.getFullYear()
  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())
  const seconds = pad(date.getSeconds())

  // Get timezone offset
  const offset = -date.getTimezoneOffset()
  const offsetSign = offset >= 0 ? '+' : '-'
  const offsetHours = pad(Math.floor(Math.abs(offset) / 60))
  const offsetMinutes = pad(Math.abs(offset) % 60)

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}${offsetSign}${offsetHours}:${offsetMinutes}`
}

export async function uploadOfflineConversion(conversion: OfflineConversion): Promise<void> {
  const config = getGoogleAdsConfig()
  const accessToken = await getAccessToken(config)

  // Remove dashes from customer ID
  const customerId = conversion.customerId.replace(/-/g, '')

  // Default conversion action name - this should be configured per client
  const conversionActionName = conversion.conversionAction || 'Lead Conversion'

  const requestBody = {
    conversions: [
      {
        gclid: conversion.gclid,
        conversionAction: `customers/${customerId}/conversionActions/${conversionActionName}`,
        conversionDateTime: formatConversionDateTime(conversion.conversionDateTime),
        conversionValue: conversion.conversionValue,
        currencyCode: conversion.currencyCode,
      },
    ],
    partialFailure: true,
  }

  const response = await fetch(
    `https://googleads.googleapis.com/v15/customers/${customerId}:uploadClickConversions`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'developer-token': config.developerToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    }
  )

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Google Ads API error: ${error}`)
  }

  const result = await response.json()

  // Check for partial failures
  if (result.partialFailureError) {
    throw new Error(`Partial failure: ${JSON.stringify(result.partialFailureError)}`)
  }
}

export async function uploadBatchConversions(conversions: OfflineConversion[]): Promise<{
  successful: number
  failed: number
  errors: string[]
}> {
  const results = {
    successful: 0,
    failed: 0,
    errors: [] as string[],
  }

  // Group conversions by customer ID
  const conversionsByCustomer = conversions.reduce((acc, conv) => {
    if (!acc[conv.customerId]) {
      acc[conv.customerId] = []
    }
    acc[conv.customerId].push(conv)
    return acc
  }, {} as Record<string, OfflineConversion[]>)

  for (const [customerId, customerConversions] of Object.entries(conversionsByCustomer)) {
    for (const conversion of customerConversions) {
      try {
        await uploadOfflineConversion(conversion)
        results.successful++
      } catch (error: any) {
        results.failed++
        results.errors.push(`${conversion.gclid}: ${error.message}`)
      }
    }
  }

  return results
}
