import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

// PATCH /api/bids/[id] — cancel a bid request (user) or update status (admin)
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const userId = (session.user as { id: string }).id
  const body = await request.json()

  const bid = await prisma.bidRequest.findUnique({ where: { id } })
  if (!bid) {
    return NextResponse.json({ error: 'Bid request not found' }, { status: 404 })
  }

  // User can only cancel their own pending bids
  if (bid.userId === userId) {
    if (body.action === 'cancel' && bid.status === 'PENDING') {
      const updated = await prisma.bidRequest.update({
        where: { id },
        data: { status: 'CANCELLED' },
      })
      return NextResponse.json(updated)
    }
    // User can update maxBid on pending bids
    if (body.maxBid && bid.status === 'PENDING') {
      const updated = await prisma.bidRequest.update({
        where: { id },
        data: { maxBid: parseFloat(body.maxBid) },
      })
      return NextResponse.json(updated)
    }
  }

  return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
}
