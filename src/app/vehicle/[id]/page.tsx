import Link from 'next/link'
import prisma from '@/lib/db'
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils'
import { notFound } from 'next/navigation'
import BidRequestForm from '@/components/BidRequestForm'
import PriceHistoryChart from '@/components/PriceHistoryChart'

interface PageProps {
  params: Promise<{ id: string }>
}

async function getVehicle(id: string) {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
  })
  
  if (!vehicle) return null
  
  return {
    ...vehicle,
    currentBid: vehicle.currentBid ? Number(vehicle.currentBid) : null,
    buyNowPrice: vehicle.buyNowPrice ? Number(vehicle.buyNowPrice) : null,
  }
}

export default async function VehiclePage({ params }: PageProps) {
  const { id } = await params
  const vehicle = await getVehicle(id)
  
  if (!vehicle) {
    notFound()
  }

  const title = [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ')
  const location = [vehicle.locationCity, vehicle.locationState].filter(Boolean).join(', ')

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/search" className="text-gray-500 hover:text-gray-700">
              ← Back to search
            </Link>
            <span className="text-gray-300">|</span>
            <Link href="/" className="text-xl font-bold text-blue-600">
              🔎 BidScout
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left column - Images */}
          <div className="lg:col-span-2">
            {/* Main image */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="aspect-[16/10] bg-gray-200 flex items-center justify-center">
                {vehicle.imageUrl ? (
                  <img
                    src={vehicle.imageUrl}
                    alt={title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center text-gray-400">
                    <svg className="w-24 h-24 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="mt-2">No image available</p>
                  </div>
                )}
              </div>
            </div>

            {/* Vehicle details */}
            <div className="bg-white rounded-lg shadow mt-6 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Vehicle Details</h2>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <DetailItem label="VIN" value={vehicle.vin} />
                <DetailItem label="Year" value={vehicle.year?.toString()} />
                <DetailItem label="Make" value={vehicle.make} />
                <DetailItem label="Model" value={vehicle.model} />
                <DetailItem label="Trim" value={vehicle.trim} />
                <DetailItem label="Body Style" value={vehicle.bodyStyle} />
                <DetailItem label="Color" value={vehicle.color} />
                <DetailItem label="Engine" value={vehicle.engineType} />
                <DetailItem label="Transmission" value={vehicle.transmission} />
                <DetailItem label="Drive Type" value={vehicle.driveType} />
                <DetailItem label="Odometer" value={vehicle.odometer ? `${formatNumber(vehicle.odometer)} mi` : null} />
                <DetailItem label="Odometer Status" value={vehicle.odometerStatus} />
              </div>
            </div>

            {/* Damage info */}
            <div className="bg-white rounded-lg shadow mt-6 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Damage Information</h2>
              
              <div className="grid grid-cols-2 gap-4">
                <DetailItem label="Primary Damage" value={vehicle.damageType} highlight />
                <DetailItem label="Secondary Damage" value={vehicle.damageSecondary} />
                <DetailItem label="Sale Status" value={vehicle.saleStatus} />
              </div>
            </div>
          </div>

          {/* Right column - Pricing & Actions */}
          <div className="space-y-6">
            {/* Title card */}
            <div className="bg-white rounded-lg shadow p-6">
              <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
              <p className="text-gray-500 mt-1">Lot #{vehicle.lotNumber}</p>
              
              <div className="mt-4 flex items-center gap-2 text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{location || 'Location TBD'}</span>
              </div>
            </div>

            {/* Pricing card */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Pricing</h2>
              
              <div className="space-y-4">
                <div>
                  <div className="text-sm text-gray-500">Current Bid</div>
                  <div className="text-3xl font-bold text-green-600">
                    {formatCurrency(vehicle.currentBid)}
                  </div>
                </div>
                
                {vehicle.buyNowPrice && (
                  <div>
                    <div className="text-sm text-gray-500">Buy Now Price</div>
                    <div className="text-2xl font-semibold text-gray-700">
                      {formatCurrency(vehicle.buyNowPrice)}
                    </div>
                  </div>
                )}
                
                {vehicle.saleDate && (
                  <div className="pt-4 border-t">
                    <div className="text-sm text-gray-500">Sale Date</div>
                    <div className="text-lg font-medium text-gray-900">
                      {formatDate(vehicle.saleDate)}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Price History */}
            <PriceHistoryChart vehicleId={vehicle.id} />

            {/* Bid Request */}
            <BidRequestForm
              vehicleId={vehicle.id}
              currentBid={vehicle.currentBid}
              vehicleName={title}
            />

            {/* Actions */}
            <div className="bg-white rounded-lg shadow p-6 space-y-3">
              <button className="w-full border border-gray-300 text-gray-700 py-3 px-6 rounded-md font-semibold hover:bg-gray-50 transition-colors">
                Save Vehicle
              </button>
              
              {vehicle.detailUrl && (
                <a
                  href={vehicle.detailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full text-center border border-gray-300 text-gray-700 py-3 px-6 rounded-md font-semibold hover:bg-gray-50 transition-colors"
                >
                  View on Copart ↗
                </a>
              )}
            </div>

            {/* Location card */}
            {vehicle.locationName && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Auction Location</h2>
                <p className="font-medium">{vehicle.locationName}</p>
                <p className="text-gray-600">
                  {[vehicle.locationCity, vehicle.locationState, vehicle.locationZip].filter(Boolean).join(', ')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

function DetailItem({ 
  label, 
  value, 
  highlight = false 
}: { 
  label: string
  value: string | null | undefined
  highlight?: boolean 
}) {
  return (
    <div>
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className={`mt-1 font-medium ${highlight && value ? 'text-red-600' : 'text-gray-900'}`}>
        {value || '—'}
      </dd>
    </div>
  )
}
