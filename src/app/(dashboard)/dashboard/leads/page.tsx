import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { LeadsTable } from '@/components/dashboard/leads-table'
import { LeadSource } from '@prisma/client'

interface LeadsPageProps {
  searchParams: { source?: string; status?: string; page?: string }
}

async function getLeads(
  clientId: string | null,
  source?: LeadSource,
  status?: string,
  page = 1,
  limit = 25
) {
  const whereClause: any = {}

  if (clientId) {
    whereClause.clientId = clientId
  }

  if (source) {
    whereClause.source = source
  }

  if (status) {
    whereClause.status = status
  }

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where: whereClause,
      orderBy: { leadDate: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        campaign: true,
      },
    }),
    prisma.lead.count({ where: whereClause }),
  ])

  return { leads, total, pages: Math.ceil(total / limit) }
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const session = await getServerSession(authOptions)
  const clientId = session?.user?.role === 'CLIENT' ? session.user.clientId : null

  const source = searchParams.source as LeadSource | undefined
  const status = searchParams.status
  const page = parseInt(searchParams.page || '1')

  const { leads, total, pages } = await getLeads(clientId, source, status, page)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          {source === 'PHONE_CALL'
            ? 'Phone Call Leads'
            : source === 'LEAD_FORM'
            ? 'Form Submission Leads'
            : 'All Leads'}
        </h2>
        <p className="text-muted-foreground">
          {total} total leads
        </p>
      </div>

      <LeadsTable
        leads={leads}
        currentPage={page}
        totalPages={pages}
        source={source}
      />
    </div>
  )
}
