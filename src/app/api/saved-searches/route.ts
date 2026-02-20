import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = (session.user as { id: string }).id
  const searches = await prisma.savedSearch.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
  })

  // For each search, get matching vehicle count
  const withCounts = await Promise.all(
    searches.map(async (s) => {
      const where = buildWhereFromSearch(s)
      const count = await prisma.vehicle.count({ where })
      return {
        ...s,
        budgetMin: s.budgetMin ? Number(s.budgetMin) : null,
        budgetMax: s.budgetMax ? Number(s.budgetMax) : null,
        matchCount: count,
      }
    })
  )

  return NextResponse.json({ searches: withCounts })
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = (session.user as { id: string }).id
  const body = await request.json()

  const {
    name,
    makes,
    models,
    yearMin,
    yearMax,
    budgetMin,
    budgetMax,
    bodyStyles,
    damageTypes,
    locationState,
    notifyEmail,
    notifySms,
  } = body

  const search = await prisma.savedSearch.create({
    data: {
      userId,
      name: name || generateSearchName(body),
      makes: Array.isArray(makes) ? makes.filter(Boolean) : [],
      models: Array.isArray(models) ? models.filter(Boolean) : [],
      yearMin: yearMin ? parseInt(yearMin) : null,
      yearMax: yearMax ? parseInt(yearMax) : null,
      budgetMin: budgetMin ? parseFloat(budgetMin) : null,
      budgetMax: budgetMax ? parseFloat(budgetMax) : null,
      bodyStyles: Array.isArray(bodyStyles) ? bodyStyles.filter(Boolean) : [],
      damageTypes: Array.isArray(damageTypes) ? damageTypes.filter(Boolean) : [],
      locationState: locationState || null,
      notifyEmail: notifyEmail ?? false,
      notifySms: notifySms ?? false,
    },
  })

  return NextResponse.json(search, { status: 201 })
}

function generateSearchName(params: Record<string, unknown>): string {
  const parts: string[] = []
  if (params.makes && (params.makes as string[]).length > 0) {
    parts.push((params.makes as string[]).join('/'))
  }
  if (params.models && (params.models as string[]).length > 0) {
    parts.push((params.models as string[]).join('/'))
  }
  if (params.yearMin || params.yearMax) {
    parts.push(`${params.yearMin || '?'}-${params.yearMax || '?'}`)
  }
  if (params.budgetMax) {
    parts.push(`under $${Number(params.budgetMax).toLocaleString()}`)
  }
  return parts.length > 0 ? parts.join(' ') : 'Saved Search'
}

function buildWhereFromSearch(search: {
  makes: string[]
  models: string[]
  yearMin: number | null
  yearMax: number | null
  budgetMin: unknown
  budgetMax: unknown
  bodyStyles: string[]
  damageTypes: string[]
  locationState: string | null
}): Record<string, unknown> {
  const where: Record<string, unknown> = {}

  if (search.makes.length > 0) {
    where.make = { in: search.makes }
  }
  if (search.models.length > 0) {
    where.model = { in: search.models }
  }
  if (search.yearMin || search.yearMax) {
    where.year = {}
    if (search.yearMin) (where.year as Record<string, number>).gte = search.yearMin
    if (search.yearMax) (where.year as Record<string, number>).lte = search.yearMax
  }
  if (search.budgetMin || search.budgetMax) {
    where.currentBid = {}
    if (search.budgetMin) (where.currentBid as Record<string, number>).gte = Number(search.budgetMin)
    if (search.budgetMax) (where.currentBid as Record<string, number>).lte = Number(search.budgetMax)
  }
  if (search.bodyStyles.length > 0) {
    where.bodyStyle = { in: search.bodyStyles }
  }
  if (search.damageTypes.length > 0) {
    where.damageType = { in: search.damageTypes }
  }
  if (search.locationState) {
    where.locationState = search.locationState
  }

  return where
}
