import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  try {
    const history = await prisma.priceHistory.findMany({
      where: { vehicleId: id },
      orderBy: { recordedAt: 'asc' },
      select: {
        id: true,
        bid: true,
        buyNow: true,
        recordedAt: true,
        source: true,
      },
    })

    // Also get current vehicle info
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      select: {
        id: true,
        lotNumber: true,
        year: true,
        make: true,
        model: true,
        currentBid: true,
        buyNowPrice: true,
      },
    })

    if (!vehicle) {
      return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 })
    }

    return NextResponse.json({
      vehicle,
      history,
      totalRecords: history.length,
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch price history', details: String(error) },
      { status: 500 }
    )
  }
}
