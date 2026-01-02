'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Copy, Check } from 'lucide-react'

interface WebhookInfoProps {
  webhookToken?: string | null
}

export function WebhookInfo({ webhookToken }: WebhookInfoProps) {
  const [copiedLead, setCopiedLead] = useState(false)
  const [copiedCall, setCopiedCall] = useState(false)

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com'
  const leadFormUrl = `${baseUrl}/api/webhooks/lead-form${webhookToken ? `?token=${webhookToken}` : ''}`
  const phoneCallUrl = `${baseUrl}/api/webhooks/phone-call${webhookToken ? `?token=${webhookToken}` : ''}`

  const copyToClipboard = async (text: string, type: 'lead' | 'call') => {
    await navigator.clipboard.writeText(text)
    if (type === 'lead') {
      setCopiedLead(true)
      setTimeout(() => setCopiedLead(false), 2000)
    } else {
      setCopiedCall(true)
      setTimeout(() => setCopiedCall(false), 2000)
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label className="text-sm font-medium">Lead Form Webhook URL</label>
        <p className="text-xs text-muted-foreground">
          Use this URL in your Google Ads Lead Form Extension webhook settings
        </p>
        <div className="flex gap-2">
          <Input value={leadFormUrl} readOnly className="font-mono text-sm" />
          <Button
            variant="outline"
            size="icon"
            onClick={() => copyToClipboard(leadFormUrl, 'lead')}
          >
            {copiedLead ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">Phone Call Webhook URL</label>
        <p className="text-xs text-muted-foreground">
          Use this URL in your call tracking system to receive phone call leads
        </p>
        <div className="flex gap-2">
          <Input value={phoneCallUrl} readOnly className="font-mono text-sm" />
          <Button
            variant="outline"
            size="icon"
            onClick={() => copyToClipboard(phoneCallUrl, 'call')}
          >
            {copiedCall ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="p-4 bg-muted rounded-lg text-sm space-y-2">
        <p className="font-medium">Example Lead Form Payload:</p>
        <pre className="text-xs overflow-x-auto p-2 bg-background rounded">
{`{
  "gcl_id": "GCLID_FROM_GOOGLE",
  "campaign_id": "123456789",
  "user_column_data": [
    { "column_name": "Full Name", "string_value": "John Doe" },
    { "column_name": "Email", "string_value": "john@example.com" },
    { "column_name": "Phone Number", "string_value": "+1234567890" }
  ]
}`}
        </pre>
      </div>

      <div className="p-4 bg-muted rounded-lg text-sm space-y-2">
        <p className="font-medium">Example Phone Call Payload:</p>
        <pre className="text-xs overflow-x-auto p-2 bg-background rounded">
{`{
  "gclid": "GCLID_FROM_GOOGLE",
  "caller_number": "+1234567890",
  "call_duration": 120,
  "campaign_id": "123456789"
}`}
        </pre>
      </div>
    </div>
  )
}
