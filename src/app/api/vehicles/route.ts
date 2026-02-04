import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import type { Vehicle } from '@prisma/client'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  
  const where: Record<string, unknown> = {}
  
  const make = searchParams.get('make')
  const model = searchParams.get('model')
  const bodyStyle = searchParams.get('bodyStyle')
  const damageType = searchParams.get('damageType')
  const state = searchParams.get('state')
  const yearMin = searchParams.get('yearMin')
  const yearMax = searchParams.get('yearMax')
  const budgetMin = searchParams.get('budgetMin')
  const budgetMax = searchParams.get('budgetMax')
  const mileageMax = searchParams.get('mileageMax')
  
  if (make) where.make = { contains: make, mode: 'insensitive' }
  if (model) where.model = { contains: model, mode: 'insensitive' }
  if (bodyStyle) where.bodyStyle = { contains: bodyStyle, mode: 'insensitive' }
  if (damageType) where.damageType = { contains: damageType, mode: 'insensitive' }
  if (state) where.locationState = state
  
  if (yearMin || yearMax) {
    where.year = {}
    if (yearMin) (where.year as Record<string, number>).gte = parseInt(yearMin)
    if (yearMax) (where.year as Record<string, number>).lte = parseInt(yearMax)
  }
  
  if (budgetMin || budgetMax) {
    where.currentBid = {}
    if (budgetMin) (where.currentBid as Record<string, number>).gte = parseInt(budgetMin)
    if (budgetMax) (where.currentBid as Record<string, number>).lte = parseInt(budgetMax)
  }
  
  if (mileageMax) {
    where.odometer = { lte: parseInt(mileageMax) }
  }

  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '24')
  const skip = (page - 1) * limit

  // Sort options
  const sort = searchParams.get('sort')
  type SortOption = { currentBid: 'asc' | 'desc' } | { saleDate: 'asc' | 'desc' } | { year: 'desc' } | { createdAt: 'desc' }
  let orderBy: SortOption = { createdAt: 'desc' }
  switch (sort) {
    case 'price_asc':
      orderBy = { currentBid: 'asc' }
      break
    case 'price_desc':
      orderBy = { currentBid: 'desc' }
      break
    case 'date_asc':
      orderBy = { saleDate: 'asc' }
      break
    case 'date_desc':
      orderBy = { saleDate: 'desc' }
      break
    case 'year_desc':
      orderBy = { year: 'desc' }
      break
  }

  try {
    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        orderBy,
        skip,
        take: limit,
      }),
      prisma.vehicle.count({ where }),
    ])

    return NextResponse.json({
      vehicles: vehicles.map((v: Vehicle) => ({
        ...v,
        currentBid: v.currentBid ? Number(v.currentBid) : null,
        buyNowPrice: v.buyNowPrice ? Number(v.buyNowPrice) : null,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
      { error: 'Failed to search vehicles' },
      { status: 500 }
    )
  }
}
