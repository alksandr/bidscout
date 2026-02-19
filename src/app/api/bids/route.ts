import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

// GET /api/bids — list current user's bid requests
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = (session.user as { id: string }).id
  const bids = await prisma.bidRequest.findMany({
    where: { userId },
    include: { vehicle: { select: { lotNumber: true, year: true, make: true, model: true, imageUrl: true, currentBid: true, saleDate: true } } },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ bids })
}

// POST /api/bids — create a new bid request
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = (session.user as { id: string }).id

  try {
    const { vehicleId, maxBid, notes } = await request.json()

    if (!vehicleId || !maxBid) {
      return NextResponse.json({ error: 'vehicleId and maxBid are required' }, { status: 400 })
    }

    if (parseFloat(maxBid) <= 0) {
      return NextResponse.json({ error: 'maxBid must be positive' }, { status: 400 })
    }

    // Check vehicle exists
    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } })
    if (!vehicle) {
      return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 })
    }

    // Check for existing pending bid on same vehicle
    const existing = await prisma.bidRequest.findFirst({
      where: { userId, vehicleId, status: { in: ['PENDING', 'APPROVED', 'BIDDING'] } },
    })
    if (existing) {
      return NextResponse.json({ error: 'You already have an active bid request on this vehicle' }, { status: 409 })
    }

    const bid = await prisma.bidRequest.create({
      data: {
        userId,
        vehicleId,
        maxBid: parseFloat(maxBid),
        notes: notes || null,
      },
    })

    return NextResponse.json(bid, { status: 201 })
  } catch (error) {
    console.error('Failed to create bid request:', error)
    return NextResponse.json({ error: 'Failed to create bid request' }, { status: 500 })
  }
}
