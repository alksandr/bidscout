'use client'

import { useEffect, useState } from 'react'

interface PricePoint {
  id: string
  bid: string | null
  buyNow: string | null
  recordedAt: string
  source: string | null
}

interface PriceHistoryData {
  vehicle: {
    id: string
    lotNumber: string
    year: number | null
    make: string
    model: string
    currentBid: string | null
    buyNowPrice: string | null
  }
  history: PricePoint[]
  totalRecords: number
}

export default function PriceHistoryChart({ vehicleId }: { vehicleId: string }) {
  const [data, setData] = useState<PriceHistoryData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/vehicles/${vehicleId}/price-history`)
      .then(r => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [vehicleId])

  if (loading) return <div className="animate-pulse h-48 bg-gray-100 rounded-lg" />
  if (!data || data.history.length === 0) {
    return (
      <div className="text-sm text-gray-500 py-4 text-center">
        No price history available
      </div>
    )
  }

  const bids = data.history
    .filter(p => p.bid !== null)
    .map(p => ({ value: parseFloat(p.bid!), date: new Date(p.recordedAt) }))

  if (bids.length === 0) return null

  const minBid = Math.min(...bids.map(b => b.value))
  const maxBid = Math.max(...bids.map(b => b.value))
  const range = maxBid - minBid || 1

  // SVG chart dimensions
  const width = 400
  const height = 160
  const padding = { top: 20, right: 20, bottom: 30, left: 60 }
  const chartW = width - padding.left - padding.right
  const chartH = height - padding.top - padding.bottom

  const points = bids.map((b, i) => {
    const x = padding.left + (bids.length === 1 ? chartW / 2 : (i / (bids.length - 1)) * chartW)
    const y = padding.top + chartH - ((b.value - minBid) / range) * chartH
    return { x, y, ...b }
  })

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')

  // Price change
  const firstBid = bids[0].value
  const lastBid = bids[bids.length - 1].value
  const change = lastBid - firstBid
  const changePct = firstBid > 0 ? ((change / firstBid) * 100).toFixed(1) : '0'

  const fmt = (n: number) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 })

  return (
    <div className="bg-white border rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-gray-700">Price History</h3>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500">{bids.length} records</span>
          {bids.length > 1 && (
            <span className={change >= 0 ? 'text-red-600' : 'text-green-600'}>
              {change >= 0 ? '↑' : '↓'} {fmt(Math.abs(change))} ({changePct}%)
            </span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ maxHeight: '200px' }}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map(pct => {
          const y = padding.top + chartH - pct * chartH
          const val = minBid + pct * range
          return (
            <g key={pct}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="#e5e7eb" strokeWidth="1" />
              <text x={padding.left - 5} y={y + 4} textAnchor="end" fill="#9ca3af" fontSize="10">
                {fmt(val)}
              </text>
            </g>
          )
        })}

        {/* Line */}
        <path d={pathD} fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinejoin="round" />

        {/* Area fill */}
        <path
          d={`${pathD} L ${points[points.length - 1].x} ${padding.top + chartH} L ${points[0].x} ${padding.top + chartH} Z`}
          fill="url(#bidGradient)"
        />
        <defs>
          <linearGradient id="bidGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Data points */}
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill="#3b82f6" stroke="white" strokeWidth="1.5" />
        ))}

        {/* Date labels */}
        {points.length > 0 && (
          <>
            <text x={points[0].x} y={height - 5} textAnchor="start" fill="#9ca3af" fontSize="9">
              {bids[0].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </text>
            {points.length > 1 && (
              <text x={points[points.length - 1].x} y={height - 5} textAnchor="end" fill="#9ca3af" fontSize="9">
                {bids[bids.length - 1].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </text>
            )}
          </>
        )}
      </svg>
    </div>
  )
}
