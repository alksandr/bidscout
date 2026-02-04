'use client'

import Link from 'next/link'
import { formatCurrency, formatNumber } from '@/lib/utils'

export interface VehicleCardProps {
  id: string
  lotNumber: string
  year: number | null
  make: string
  model: string
  trim: string | null
  bodyStyle: string | null
  color: string | null
  odometer: number | null
  damageType: string | null
  currentBid: number | null
  buyNowPrice: number | null
  saleDate: Date | string | null
  locationCity: string | null
  locationState: string | null
  imageUrl: string | null
}

export default function VehicleCard({
  id,
  lotNumber,
  year,
  make,
  model,
  trim,
  bodyStyle,
  color,
  odometer,
  damageType,
  currentBid,
  buyNowPrice,
  saleDate,
  locationCity,
  locationState,
  imageUrl,
}: VehicleCardProps) {
  const title = [year, make, model, trim].filter(Boolean).join(' ')
  const location = [locationCity, locationState].filter(Boolean).join(', ')
  
  return (
    <Link href={`/vehicle/${id}`} className="group">
      <div className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow bg-white">
        {/* Image */}
        <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
          
          {/* Damage badge */}
          {damageType && (
            <span className="absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-1 rounded">
              {damageType}
            </span>
          )}
          
          {/* Body style badge */}
          {bodyStyle && (
            <span className="absolute top-2 right-2 bg-gray-800/70 text-white text-xs px-2 py-1 rounded">
              {bodyStyle}
            </span>
          )}
        </div>
        
        {/* Details */}
        <div className="p-4">
          <h3 className="font-semibold text-gray-900 truncate group-hover:text-blue-600">
            {title}
          </h3>
          
          <div className="mt-2 space-y-1 text-sm text-gray-600">
            {/* Color & Mileage */}
            <div className="flex justify-between">
              <span>{color || 'Unknown color'}</span>
              <span>{formatNumber(odometer)} mi</span>
            </div>
            
            {/* Location */}
            <div className="text-gray-500">
              📍 {location || 'Location TBD'}
            </div>
          </div>
          
          {/* Price section */}
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex justify-between items-end">
              <div>
                <div className="text-xs text-gray-500">Current Bid</div>
                <div className="font-bold text-lg text-green-600">
                  {formatCurrency(currentBid)}
                </div>
              </div>
              {buyNowPrice && (
                <div className="text-right">
                  <div className="text-xs text-gray-500">Buy Now</div>
                  <div className="font-semibold text-gray-700">
                    {formatCurrency(buyNowPrice)}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {/* Lot number */}
          <div className="mt-2 text-xs text-gray-400">
            Lot #{lotNumber}
          </div>
        </div>
      </div>
    </Link>
  )
}
