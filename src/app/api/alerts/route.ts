import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'

// GET /api/alerts?userId=xxx — list user's price alerts
export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get('userId')
  if (!userId) {
    return NextResponse.json({ error: 'userId required' }, { status: 400 })
  }

  const alerts = await prisma.priceAlert.findMany({
    where: { userId },
    include: {
      vehicle: {
        select: {
          id: true,
          lotNumber: true,
          year: true,
          make: true,
          model: true,
          currentBid: true,
          imageUrl: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ alerts })
}

// POST /api/alerts — create a price alert
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, vehicleId, targetPrice, alertType = 'below' } = body

    if (!userId || !vehicleId || targetPrice === undefined) {
      return NextResponse.json(
        { error: 'userId, vehicleId, and targetPrice are required' },
        { status: 400 }
      )
    }

    const alert = await prisma.priceAlert.upsert({
      where: { userId_vehicleId: { userId, vehicleId } },
      create: {
        userId,
        vehicleId,
        targetPrice,
        alertType,
      },
      update: {
        targetPrice,
        alertType,
        active: true,
      },
    })

    return NextResponse.json({ alert }, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create alert', details: String(error) },
      { status: 500 }
    )
  }
}

// DELETE /api/alerts?id=xxx — delete or deactivate an alert
export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'id required' }, { status: 400 })
  }

  await prisma.priceAlert.update({
    where: { id },
    data: { active: false },
  })

  return NextResponse.json({ success: true })
}
