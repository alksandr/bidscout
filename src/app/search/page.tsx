import { Suspense } from 'react'
import Link from 'next/link'
import SearchForm from '@/components/SearchForm'
import FilterSidebar from '@/components/FilterSidebar'
import VehicleGrid from '@/components/VehicleGrid'
import prisma from '@/lib/db'
import { Decimal } from '@prisma/client/runtime/library'

interface SearchParams {
  make?: string
  model?: string
  yearMin?: string
  yearMax?: string
  budgetMin?: string
  budgetMax?: string
  bodyStyle?: string
  damageType?: string
  state?: string
  mileageMax?: string
  sort?: string
  page?: string
}

async function searchVehicles(params: SearchParams) {
  const where: Record<string, unknown> = {}
  
  if (params.make) where.make = { contains: params.make, mode: 'insensitive' }
  if (params.model) where.model = { contains: params.model, mode: 'insensitive' }
  if (params.bodyStyle) where.bodyStyle = { contains: params.bodyStyle, mode: 'insensitive' }
  if (params.damageType) where.damageType = { contains: params.damageType, mode: 'insensitive' }
  if (params.state) where.locationState = params.state
  
  if (params.yearMin || params.yearMax) {
    where.year = {}
    if (params.yearMin) (where.year as Record<string, number>).gte = parseInt(params.yearMin)
    if (params.yearMax) (where.year as Record<string, number>).lte = parseInt(params.yearMax)
  }
  
  if (params.budgetMin || params.budgetMax) {
    where.currentBid = {}
    if (params.budgetMin) (where.currentBid as Record<string, number>).gte = parseInt(params.budgetMin)
    if (params.budgetMax) (where.currentBid as Record<string, number>).lte = parseInt(params.budgetMax)
  }
  
  if (params.mileageMax) {
    where.odometer = { lte: parseInt(params.mileageMax) }
  }

  const page = parseInt(params.page || '1')
  const limit = 24
  const skip = (page - 1) * limit

  // Sort options
  type SortOption = { currentBid: 'asc' | 'desc' } | { saleDate: 'asc' | 'desc' } | { year: 'desc' } | { createdAt: 'desc' }
  let orderBy: SortOption = { createdAt: 'desc' }
  switch (params.sort) {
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

  const [vehicles, total] = await Promise.all([
    prisma.vehicle.findMany({
      where,
      orderBy,
      skip,
      take: limit,
    }),
    prisma.vehicle.count({ where }),
  ])

  // Get filter counts
  const [makes, bodyStyles, damageTypes, states] = await Promise.all([
    prisma.vehicle.groupBy({
      by: ['make'],
      _count: true,
      orderBy: { _count: { make: 'desc' } },
      take: 20,
    }),
    prisma.vehicle.groupBy({
      by: ['bodyStyle'],
      _count: true,
      where: { bodyStyle: { not: null } },
      orderBy: { _count: { bodyStyle: 'desc' } },
    }),
    prisma.vehicle.groupBy({
      by: ['damageType'],
      _count: true,
      where: { damageType: { not: null } },
      orderBy: { _count: { damageType: 'desc' } },
      take: 15,
    }),
    prisma.vehicle.groupBy({
      by: ['locationState'],
      _count: true,
      where: { locationState: { not: null } },
      orderBy: { _count: { locationState: 'desc' } },
    }),
  ])

  return {
    vehicles: vehicles.map(v => ({
      ...v,
      currentBid: v.currentBid ? Number(v.currentBid) : null,
      buyNowPrice: v.buyNowPrice ? Number(v.buyNowPrice) : null,
    })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
    filters: {
      makes: makes.map(m => ({ name: m.make, count: m._count })),
      bodyStyles: bodyStyles.map(b => ({ name: b.bodyStyle!, count: b._count })),
      damageTypes: damageTypes.map(d => ({ name: d.damageType!, count: d._count })),
      states: states.map(s => ({ name: s.locationState!, count: s._count })),
    },
  }
}

// Demo data for when database is empty
function getDemoVehicles() {
  return {
    vehicles: [
      {
        id: 'demo-1',
        lotNumber: '12345678',
        year: 2020,
        make: 'Toyota',
        model: 'Camry',
        trim: 'SE',
        bodyStyle: 'Sedan',
        color: 'Silver',
        odometer: 45000,
        damageType: 'Front End',
        currentBid: 8500,
        buyNowPrice: 12000,
        saleDate: new Date('2026-02-10'),
        locationCity: 'Detroit',
        locationState: 'MI',
        imageUrl: null,
      },
      {
        id: 'demo-2',
        lotNumber: '23456789',
        year: 2019,
        make: 'Honda',
        model: 'Civic',
        trim: 'LX',
        bodyStyle: 'Sedan',
        color: 'Blue',
        odometer: 62000,
        damageType: 'Rear End',
        currentBid: 6200,
        buyNowPrice: null,
        saleDate: new Date('2026-02-12'),
        locationCity: 'Chicago',
        locationState: 'IL',
        imageUrl: null,
      },
      {
        id: 'demo-3',
        lotNumber: '34567890',
        year: 2021,
        make: 'Ford',
        model: 'F-150',
        trim: 'XLT',
        bodyStyle: 'Truck',
        color: 'White',
        odometer: 28000,
        damageType: 'Side',
        currentBid: 22000,
        buyNowPrice: 28000,
        saleDate: new Date('2026-02-08'),
        locationCity: 'Dallas',
        locationState: 'TX',
        imageUrl: null,
      },
      {
        id: 'demo-4',
        lotNumber: '45678901',
        year: 2018,
        make: 'BMW',
        model: '3 Series',
        trim: '330i',
        bodyStyle: 'Sedan',
        color: 'Black',
        odometer: 78000,
        damageType: 'All Over',
        currentBid: 9800,
        buyNowPrice: 14500,
        saleDate: new Date('2026-02-15'),
        locationCity: 'Los Angeles',
        locationState: 'CA',
        imageUrl: null,
      },
    ],
    total: 4,
    page: 1,
    totalPages: 1,
    filters: {
      makes: [
        { name: 'Toyota', count: 1 },
        { name: 'Honda', count: 1 },
        { name: 'Ford', count: 1 },
        { name: 'BMW', count: 1 },
      ],
      bodyStyles: [
        { name: 'Sedan', count: 3 },
        { name: 'Truck', count: 1 },
      ],
      damageTypes: [
        { name: 'Front End', count: 1 },
        { name: 'Rear End', count: 1 },
        { name: 'Side', count: 1 },
        { name: 'All Over', count: 1 },
      ],
      states: [
        { name: 'MI', count: 1 },
        { name: 'IL', count: 1 },
        { name: 'TX', count: 1 },
        { name: 'CA', count: 1 },
      ],
    },
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  
  let results
  try {
    results = await searchVehicles(params)
    // If no vehicles in DB, show demo data
    if (results.total === 0 && Object.keys(params).length === 0) {
      results = getDemoVehicles()
    }
  } catch {
    // Database not available, show demo data
    results = getDemoVehicles()
  }

  const { vehicles, total, page, totalPages, filters } = results

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="text-2xl font-bold text-blue-600">
              🔎 BidScout
            </Link>
            <Suspense fallback={<div className="w-64 h-10 bg-gray-100 rounded animate-pulse" />}>
              <SearchForm variant="compact" />
            </Suspense>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <Suspense fallback={<div className="h-96 bg-white rounded-lg animate-pulse" />}>
              <FilterSidebar filters={filters} />
            </Suspense>
          </aside>

          {/* Main content */}
          <div className="flex-1">
            {/* Results header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  {total.toLocaleString()} vehicles found
                </h1>
                {Object.keys(params).length > 0 && (
                  <p className="text-sm text-gray-500">
                    Filtered results
                  </p>
                )}
              </div>
              
              {/* Sort dropdown */}
              <select
                defaultValue={params.sort || ''}
                onChange={(e) => {
                  const url = new URL(window.location.href)
                  if (e.target.value) {
                    url.searchParams.set('sort', e.target.value)
                  } else {
                    url.searchParams.delete('sort')
                  }
                  window.location.href = url.toString()
                }}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="">Sort: Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="date_asc">Sale Date: Soonest</option>
                <option value="year_desc">Year: Newest</option>
              </select>
            </div>

            {/* Vehicle grid */}
            <VehicleGrid vehicles={vehicles} />

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center gap-2">
                {page > 1 && (
                  <Link
                    href={`/search?${new URLSearchParams({ ...params, page: String(page - 1) }).toString()}`}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Previous
                  </Link>
                )}
                
                <span className="px-4 py-2 text-gray-600">
                  Page {page} of {totalPages}
                </span>
                
                {page < totalPages && (
                  <Link
                    href={`/search?${new URLSearchParams({ ...params, page: String(page + 1) }).toString()}`}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Next
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
