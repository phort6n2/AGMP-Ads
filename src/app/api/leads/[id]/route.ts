import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateLeadSchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST']).optional(),
  saleAmount: z.number().nullable().optional(),
  saleDate: z.string().datetime().nullable().optional(),
  notes: z.string().nullable().optional(),
})

export async function GET(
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
        campaign: true,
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

    return NextResponse.json(lead)
  } catch (error) {
    console.error('Error fetching lead:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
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
    })

    if (!lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    // Check client access
    if (session.user.role === 'CLIENT' && lead.clientId !== session.user.clientId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const data = updateLeadSchema.parse(body)

    const updateData: any = {}

    if (data.status !== undefined) {
      updateData.status = data.status
    }

    if (data.saleAmount !== undefined) {
      updateData.saleAmount = data.saleAmount
      // Set sale date when adding a sale amount
      if (data.saleAmount !== null && !lead.saleDate) {
        updateData.saleDate = new Date()
      }
      // Mark status as converted if adding a sale
      if (data.saleAmount !== null && data.status === undefined) {
        updateData.status = 'CONVERTED'
      }
    }

    if (data.notes !== undefined) {
      updateData.notes = data.notes
    }

    const updatedLead = await prisma.lead.update({
      where: { id: params.id },
      data: updateData,
    })

    return NextResponse.json(updatedLead)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid data', details: error.errors }, { status: 400 })
    }
    console.error('Error updating lead:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
