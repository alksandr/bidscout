/**
 * Saved Search Notification Checker
 * 
 * Finds new vehicles matching saved searches since last check.
 * Designed to run after each import.
 */

import prisma from '@/lib/db'

export interface SavedSearchMatch {
  searchId: string
  searchName: string
  userId: string
  userEmail: string
  userName: string | null
  notifyEmail: boolean
  notifySms: boolean
  vehicles: {
    id: string
    title: string
    lotNumber: string
    currentBid: number | null
    damageType: string | null
    locationState: string | null
    imageUrl: string | null
  }[]
}

export interface SavedSearchCheckResult {
  searchesChecked: number
  searchesWithMatches: number
  totalNewVehicles: number
  matches: SavedSearchMatch[]
}

/**
 * Check all saved searches with notifications enabled for new vehicle matches.
 * 
 * @param since - Only consider vehicles created after this date. 
 *                Defaults to 24 hours ago.
 */
export async function checkSavedSearches(since?: Date): Promise<SavedSearchCheckResult> {
  const sinceDate = since || new Date(Date.now() - 24 * 60 * 60 * 1000)

  // Get all saved searches with notifications enabled
  const searches = await prisma.savedSearch.findMany({
    where: {
      OR: [
        { notifyEmail: true },
        { notifySms: true },
      ],
    },
    include: {
      user: {
        select: { id: true, email: true, name: true },
      },
    },
  })

  const matches: SavedSearchMatch[] = []
  let totalNewVehicles = 0

  for (const search of searches) {
    const where = buildWhereClause(search, sinceDate)
    
    const vehicles = await prisma.vehicle.findMany({
      where,
      select: {
        id: true,
        year: true,
        make: true,
        model: true,
        lotNumber: true,
        currentBid: true,
        damageType: true,
        locationState: true,
        imageUrl: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50, // Cap per search to avoid huge emails
    })

    if (vehicles.length === 0) continue

    totalNewVehicles += vehicles.length

    matches.push({
      searchId: search.id,
      searchName: search.name || 'Saved Search',
      userId: search.user.id,
      userEmail: search.user.email,
      userName: search.user.name,
      notifyEmail: search.notifyEmail,
      notifySms: search.notifySms,
      vehicles: vehicles.map(v => ({
        id: v.id,
        title: [v.year, v.make, v.model].filter(Boolean).join(' '),
        lotNumber: v.lotNumber,
        currentBid: v.currentBid ? Number(v.currentBid) : null,
        damageType: v.damageType,
        locationState: v.locationState,
        imageUrl: v.imageUrl,
      })),
    })
  }

  return {
    searchesChecked: searches.length,
    searchesWithMatches: matches.length,
    totalNewVehicles,
    matches,
  }
}

function buildWhereClause(
  search: {
    makes: string[]
    models: string[]
    yearMin: number | null
    yearMax: number | null
    budgetMin: unknown
    budgetMax: unknown
    bodyStyles: string[]
    damageTypes: string[]
    locationState: string | null
  },
  since: Date
): Record<string, unknown> {
  const where: Record<string, unknown> = {
    createdAt: { gte: since },
  }

  if (search.makes.length > 0) where.make = { in: search.makes }
  if (search.models.length > 0) where.model = { in: search.models }
  if (search.yearMin || search.yearMax) {
    const year: Record<string, number> = {}
    if (search.yearMin) year.gte = search.yearMin
    if (search.yearMax) year.lte = search.yearMax
    where.year = year
  }
  if (search.budgetMin || search.budgetMax) {
    const bid: Record<string, number> = {}
    if (search.budgetMin) bid.gte = Number(search.budgetMin)
    if (search.budgetMax) bid.lte = Number(search.budgetMax)
    where.currentBid = bid
  }
  if (search.bodyStyles.length > 0) where.bodyStyle = { in: search.bodyStyles }
  if (search.damageTypes.length > 0) where.damageType = { in: search.damageTypes }
  if (search.locationState) where.locationState = search.locationState

  return where
}
