'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useCallback } from 'react'

interface FilterCounts {
  makes: { name: string; count: number }[]
  bodyStyles: { name: string; count: number }[]
  damageTypes: { name: string; count: number }[]
  states: { name: string; count: number }[]
}

interface FilterSidebarProps {
  filters?: FilterCounts
}

const DAMAGE_TYPES = [
  'Front End', 'Rear End', 'Side', 'All Over', 'Minor Dents/Scratches',
  'Undercarriage', 'Water/Flood', 'Fire', 'Theft Recovery', 'Unknown'
]

export default function FilterSidebar({ filters }: FilterSidebarProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [priceMin, setPriceMin] = useState(searchParams.get('budgetMin') || '')
  const [priceMax, setPriceMax] = useState(searchParams.get('budgetMax') || '')
  const [mileageMax, setMileageMax] = useState(searchParams.get('mileageMax') || '')

  const updateFilter = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    params.delete('page') // Reset to page 1 on filter change
    router.push(`/search?${params.toString()}`)
  }, [router, searchParams])

  const toggleFilter = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    const current = params.get(key)
    if (current === value) {
      params.delete(key)
    } else {
      params.set(key, value)
    }
    params.delete('page')
    router.push(`/search?${params.toString()}`)
  }, [router, searchParams])

  const clearFilters = () => {
    router.push('/search')
  }

  const currentMake = searchParams.get('make')
  const currentBodyStyle = searchParams.get('bodyStyle')
  const currentDamage = searchParams.get('damageType')
  const currentState = searchParams.get('state')

  return (
    <div className="bg-white rounded-lg shadow p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-gray-900">Filters</h3>
        <button
          onClick={clearFilters}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          Clear all
        </button>
      </div>

      {/* Price Range */}
      <div>
        <h4 className="font-medium text-gray-700 mb-2">Price Range</h4>
        <div className="flex gap-2 items-center">
          <input
            type="number"
            value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)}
            onBlur={(e) => updateFilter('budgetMin', e.target.value)}
            placeholder="Min"
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
          />
          <span className="text-gray-400">—</span>
          <input
            type="number"
            value={priceMax}
            onChange={(e) => setPriceMax(e.target.value)}
            onBlur={(e) => updateFilter('budgetMax', e.target.value)}
            placeholder="Max"
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
          />
        </div>
      </div>

      {/* Mileage */}
      <div>
        <h4 className="font-medium text-gray-700 mb-2">Max Mileage</h4>
        <input
          type="number"
          value={mileageMax}
          onChange={(e) => setMileageMax(e.target.value)}
          onBlur={(e) => updateFilter('mileageMax', e.target.value)}
          placeholder="e.g., 100000"
          className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
        />
      </div>

      {/* Make */}
      {filters?.makes && filters.makes.length > 0 && (
        <div>
          <h4 className="font-medium text-gray-700 mb-2">Make</h4>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {filters.makes.slice(0, 10).map(({ name, count }) => (
              <button
                key={name}
                onClick={() => toggleFilter('make', name)}
                className={`w-full text-left px-2 py-1 rounded text-sm flex justify-between ${
                  currentMake === name
                    ? 'bg-blue-100 text-blue-700'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span>{name}</span>
                <span className="text-gray-400">{count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Body Style */}
      {filters?.bodyStyles && filters.bodyStyles.length > 0 && (
        <div>
          <h4 className="font-medium text-gray-700 mb-2">Body Style</h4>
          <div className="space-y-1">
            {filters.bodyStyles.map(({ name, count }) => (
              <button
                key={name}
                onClick={() => toggleFilter('bodyStyle', name)}
                className={`w-full text-left px-2 py-1 rounded text-sm flex justify-between ${
                  currentBodyStyle === name
                    ? 'bg-blue-100 text-blue-700'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span>{name}</span>
                <span className="text-gray-400">{count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Damage Type */}
      <div>
        <h4 className="font-medium text-gray-700 mb-2">Damage Type</h4>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {(filters?.damageTypes || DAMAGE_TYPES.map(d => ({ name: d, count: 0 }))).map(({ name, count }) => (
            <button
              key={name}
              onClick={() => toggleFilter('damageType', name)}
              className={`w-full text-left px-2 py-1 rounded text-sm flex justify-between ${
                currentDamage === name
                  ? 'bg-blue-100 text-blue-700'
                  : 'hover:bg-gray-100 text-gray-700'
              }`}
            >
              <span>{name}</span>
              {count > 0 && <span className="text-gray-400">{count}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Location State */}
      {filters?.states && filters.states.length > 0 && (
        <div>
          <h4 className="font-medium text-gray-700 mb-2">State</h4>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {filters.states.slice(0, 15).map(({ name, count }) => (
              <button
                key={name}
                onClick={() => toggleFilter('state', name)}
                className={`w-full text-left px-2 py-1 rounded text-sm flex justify-between ${
                  currentState === name
                    ? 'bg-blue-100 text-blue-700'
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                <span>{name}</span>
                <span className="text-gray-400">{count}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
