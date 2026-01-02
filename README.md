# AGMP Leads - Google Ads Lead Tracking & ROAS Tool

A client-facing leads reporting tool for tracking leads from Google Ads phone calls and lead forms. Clients can view leads, add sale amounts to track ROAS, and the app sends conversion data back to Google Ads to help train their algorithm to find better leads.

## Features

- **Lead Tracking**: Automatically capture leads from Google Ads lead form extensions and call tracking
- **Sales Tracking**: Add sale amounts to leads to calculate ROAS (Return on Ad Spend)
- **Google Ads Integration**: Upload offline conversions to Google Ads to improve lead quality
- **Client Dashboard**: Beautiful, responsive dashboard for viewing and managing leads
- **Reports & Analytics**: Track performance by campaign with ROAS calculations
- **Multi-tenant**: Support for multiple clients with separate data and access

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js
- **Styling**: Tailwind CSS with shadcn/ui components
- **Charts**: Recharts

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database
- Google Ads API credentials (for conversion upload feature)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd AGMP-Ads
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/agmp_leads"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key"

# Google Ads API (optional, for conversion upload)
GOOGLE_ADS_CLIENT_ID="your-client-id"
GOOGLE_ADS_CLIENT_SECRET="your-client-secret"
GOOGLE_ADS_DEVELOPER_TOKEN="your-developer-token"
GOOGLE_ADS_REFRESH_TOKEN="your-refresh-token"

# Webhook Security (optional)
WEBHOOK_SECRET="your-webhook-secret"
```

4. Set up the database:
```bash
npm run db:push
npm run db:seed  # Optional: adds demo data
```

5. Start the development server:
```bash
npm run dev
```

Visit `http://localhost:3000` to access the application.

### Demo Credentials

After running the seed script:
- **Admin**: admin@example.com / admin123
- **Client**: client@example.com / client123

## Webhook Endpoints

### Lead Form Webhook
```
POST /api/webhooks/lead-form?token=<client-webhook-token>
```

Expected payload:
```json
{
  "gcl_id": "GCLID_FROM_GOOGLE",
  "campaign_id": "123456789",
  "user_column_data": [
    { "column_name": "Full Name", "string_value": "John Doe" },
    { "column_name": "Email", "string_value": "john@example.com" },
    { "column_name": "Phone Number", "string_value": "+1234567890" }
  ]
}
```

### Phone Call Webhook
```
POST /api/webhooks/phone-call?token=<client-webhook-token>
```

Expected payload:
```json
{
  "gclid": "GCLID_FROM_GOOGLE",
  "caller_number": "+1234567890",
  "call_duration": 120,
  "campaign_id": "123456789"
}
```

## Google Ads Integration

The app can upload offline conversions to Google Ads to help improve lead quality. This requires:

1. A Google Ads API project set up in Google Cloud Console
2. OAuth2 credentials with the Google Ads API scope
3. A developer token from your Google Ads manager account
4. A conversion action set up in Google Ads

When a sale amount is added to a lead with a GCLID, you can sync it to Google Ads either:
- Individually from the lead detail page
- In bulk from the Sync page

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (dashboard)/       # Dashboard routes (protected)
│   ├── api/               # API routes
│   └── login/             # Login page
├── components/            # React components
│   ├── dashboard/         # Dashboard-specific components
│   └── ui/                # shadcn/ui components
├── lib/                   # Utility functions and configs
│   ├── auth.ts           # NextAuth configuration
│   ├── google-ads.ts     # Google Ads API integration
│   ├── prisma.ts         # Prisma client
│   └── utils.ts          # Utility functions
└── types/                 # TypeScript type definitions

prisma/
├── schema.prisma          # Database schema
└── seed.ts                # Database seed script
```

## License

MIT
