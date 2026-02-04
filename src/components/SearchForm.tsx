'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

const POPULAR_MAKES = [
  'Toyota', 'Honda', 'Ford', 'Chevrolet', 'BMW', 'Mercedes-Benz',
  'Audi', 'Lexus', 'Nissan', 'Volkswagen', 'Hyundai', 'Kia',
]

const BODY_STYLES = [
  'Sedan', 'SUV', 'Truck', 'Coupe', 'Hatchback', 'Convertible', 'Van', 'Wagon'
]

interface SearchFormProps {
  variant?: 'hero' | 'compact'
}

export default function SearchForm({ variant = 'hero' }: SearchFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const [make, setMake] = useState(searchParams.get('make') || '')
  const [model, setModel] = useState(searchParams.get('model') || '')
  const [yearMin, setYearMin] = useState(searchParams.get('yearMin') || '')
  const [yearMax, setYearMax] = useState(searchParams.get('yearMax') || '')
  const [budgetMax, setBudgetMax] = useState(searchParams.get('budgetMax') || '')
  const [bodyStyle, setBodyStyle] = useState(searchParams.get('bodyStyle') || '')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    
    if (make) params.set('make', make)
    if (model) params.set('model', model)
    if (yearMin) params.set('yearMin', yearMin)
    if (yearMax) params.set('yearMax', yearMax)
    if (budgetMax) params.set('budgetMax', budgetMax)
    if (bodyStyle) params.set('bodyStyle', bodyStyle)
    
    router.push(`/search?${params.toString()}`)
  }

  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 30 }, (_, i) => currentYear - i)

  if (variant === 'compact') {
    return (
      <form onSubmit={handleSubmit} className="flex flex-wrap gap-2 items-center">
        <input
          type="text"
          value={make}
          onChange={(e) => setMake(e.target.value)}
          placeholder="Make"
          className="border border-gray-300 rounded px-3 py-2 w-32 text-sm"
        />
        <input
          type="text"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="Model"
          className="border border-gray-300 rounded px-3 py-2 w-32 text-sm"
        />
        <input
          type="number"
          value={budgetMax}
          onChange={(e) => setBudgetMax(e.target.value)}
          placeholder="Max $"
          className="border border-gray-300 rounded px-3 py-2 w-24 text-sm"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 text-sm font-medium"
        >
          Search
        </button>
      </form>
    )
  }

  // Hero variant - larger, more prominent
  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Make */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Make</label>
          <select
            value={make}
            onChange={(e) => setMake(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Any Make</option>
            {POPULAR_MAKES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {/* Model */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="e.g., Camry, Civic"
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Body Style */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Body Style</label>
          <select
            value={bodyStyle}
            onChange={(e) => setBodyStyle(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Any Style</option>
            {BODY_STYLES.map((style) => (
              <option key={style} value={style}>{style}</option>
            ))}
          </select>
        </div>

        {/* Year Range */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
          <div className="flex gap-2">
            <select
              value={yearMin}
              onChange={(e) => setYearMin(e.target.value)}
              className="w-1/2 border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Min</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <select
              value={yearMax}
              onChange={(e) => setYearMax(e.target.value)}
              className="w-1/2 border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Max</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Budget */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Max Budget</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
            <input
              type="number"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              placeholder="15,000"
              className="w-full border border-gray-300 rounded-md pl-7 pr-3 py-2 text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Search Button */}
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 px-6 rounded-md font-semibold hover:bg-blue-700 transition-colors focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Search Vehicles
          </button>
        </div>
      </div>
    </form>
  )
}
