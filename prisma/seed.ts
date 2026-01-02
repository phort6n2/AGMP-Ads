import { PrismaClient, LeadSource, LeadStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create a demo client
  const client = await prisma.client.upsert({
    where: { id: 'demo-client' },
    update: {},
    create: {
      id: 'demo-client',
      name: 'Demo Company',
      googleAdsCustomerId: '123-456-7890',
    },
  })

  console.log('Created client:', client.name)

  // Create an admin user
  const adminPassword = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      password: adminPassword,
      role: 'ADMIN',
    },
  })

  console.log('Created admin user:', admin.email)

  // Create a client user
  const clientPassword = await bcrypt.hash('client123', 10)
  const clientUser = await prisma.user.upsert({
    where: { email: 'client@example.com' },
    update: {},
    create: {
      email: 'client@example.com',
      name: 'Demo Client User',
      password: clientPassword,
      role: 'CLIENT',
      clientId: client.id,
    },
  })

  console.log('Created client user:', clientUser.email)

  // Create demo campaigns
  const campaigns = await Promise.all([
    prisma.campaign.upsert({
      where: {
        clientId_googleCampaignId: {
          clientId: client.id,
          googleCampaignId: 'campaign-1',
        },
      },
      update: {},
      create: {
        clientId: client.id,
        googleCampaignId: 'campaign-1',
        name: 'Brand Awareness Campaign',
        adSpend: 5000,
      },
    }),
    prisma.campaign.upsert({
      where: {
        clientId_googleCampaignId: {
          clientId: client.id,
          googleCampaignId: 'campaign-2',
        },
      },
      update: {},
      create: {
        clientId: client.id,
        googleCampaignId: 'campaign-2',
        name: 'Lead Generation Campaign',
        adSpend: 8000,
      },
    }),
  ])

  console.log('Created campaigns:', campaigns.length)

  // Create demo leads
  const leadData = [
    {
      clientId: client.id,
      campaignId: campaigns[0].id,
      source: 'LEAD_FORM' as LeadSource,
      googleClickId: 'CjwKCAiA1-6sBhAoEiwArqlGPp1',
      name: 'John Smith',
      email: 'john.smith@example.com',
      phone: '+1234567890',
      status: 'CONVERTED' as LeadStatus,
      saleAmount: 2500,
      saleDate: new Date('2024-01-10'),
      conversionStatus: 'SENT',
      conversionSentAt: new Date('2024-01-11'),
    },
    {
      clientId: client.id,
      campaignId: campaigns[0].id,
      source: 'PHONE_CALL' as LeadSource,
      googleClickId: 'CjwKCAiA1-6sBhAoEiwArqlGPp2',
      name: 'Jane Doe',
      phone: '+1987654321',
      callDuration: 180,
      status: 'CONVERTED' as LeadStatus,
      saleAmount: 5000,
      saleDate: new Date('2024-01-12'),
      conversionStatus: 'SENT',
      conversionSentAt: new Date('2024-01-13'),
    },
    {
      clientId: client.id,
      campaignId: campaigns[1].id,
      source: 'LEAD_FORM' as LeadSource,
      googleClickId: 'CjwKCAiA1-6sBhAoEiwArqlGPp3',
      name: 'Bob Johnson',
      email: 'bob.johnson@example.com',
      phone: '+1555555555',
      status: 'QUALIFIED' as LeadStatus,
      conversionStatus: 'PENDING',
    },
    {
      clientId: client.id,
      campaignId: campaigns[1].id,
      source: 'PHONE_CALL' as LeadSource,
      googleClickId: 'CjwKCAiA1-6sBhAoEiwArqlGPp4',
      phone: '+1666666666',
      callDuration: 45,
      status: 'CONTACTED' as LeadStatus,
      conversionStatus: 'PENDING',
    },
    {
      clientId: client.id,
      campaignId: campaigns[1].id,
      source: 'LEAD_FORM' as LeadSource,
      name: 'Alice Williams',
      email: 'alice@example.com',
      message: 'Interested in your services',
      status: 'NEW' as LeadStatus,
      conversionStatus: 'NOT_ELIGIBLE', // No GCLID
    },
    {
      clientId: client.id,
      campaignId: campaigns[0].id,
      source: 'LEAD_FORM' as LeadSource,
      googleClickId: 'CjwKCAiA1-6sBhAoEiwArqlGPp5',
      name: 'Charlie Brown',
      email: 'charlie@example.com',
      phone: '+1777777777',
      status: 'CONVERTED' as LeadStatus,
      saleAmount: 3200,
      saleDate: new Date('2024-01-15'),
      conversionStatus: 'PENDING',
    },
    {
      clientId: client.id,
      campaignId: campaigns[1].id,
      source: 'PHONE_CALL' as LeadSource,
      googleClickId: 'CjwKCAiA1-6sBhAoEiwArqlGPp6',
      phone: '+1888888888',
      callerNumber: '+1888888888',
      callDuration: 300,
      status: 'LOST' as LeadStatus,
      conversionStatus: 'PENDING',
    },
  ]

  for (const lead of leadData) {
    await prisma.lead.create({
      data: lead,
    })
  }

  console.log('Created demo leads:', leadData.length)

  console.log('\nSeeding complete!')
  console.log('\nDemo credentials:')
  console.log('Admin: admin@example.com / admin123')
  console.log('Client: client@example.com / client123')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
