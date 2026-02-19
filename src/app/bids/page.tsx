'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import Link from 'next/link'

interface BidRequest {
  id: string
  maxBid: string
  notes: string | null
  status: string
  createdAt: string
  vehicle: {
    lotNumber: string
    year: number | null
    make: string
    model: string
    imageUrl: string | null
    currentBid: string | null
    saleDate: string | null
  }
}

const STATUS_BADGE: Record<string, { class: string; icon: string }> = {
  PENDING: { class: 'bg-yellow-900 text-yellow-300 border-yellow-700', icon: '⏳' },
  APPROVED: { class: 'bg-green-900 text-green-300 border-green-700', icon: '✅' },
  BIDDING: { class: 'bg-blue-900 text-blue-300 border-blue-700', icon: '🔨' },
  WON: { class: 'bg-emerald-900 text-emerald-300 border-emerald-700', icon: '🏆' },
  LOST: { class: 'bg-gray-800 text-gray-400 border-gray-700', icon: '❌' },
  CANCELLED: { class: 'bg-gray-800 text-gray-500 border-gray-700', icon: '🚫' },
}

export default function MyBidsPage() {
  const { data: session, status: authStatus } = useSession()
  const [bids, setBids] = useState<BidRequest[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (authStatus === 'authenticated') {
      fetch('/api/bids')
        .then(r => r.json())
        .then(data => { setBids(data.bids || []); setLoading(false) })
        .catch(() => setLoading(false))
    } else if (authStatus === 'unauthenticated') {
      setLoading(false)
    }
  }, [authStatus])

  async function cancelBid(id: string) {
    const res = await fetch(`/api/bids/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cancel' }),
    })
    if (res.ok) {
      setBids(bids.map(b => b.id === id ? { ...b, status: 'CANCELLED' } : b))
    }
  }

  if (authStatus === 'unauthenticated') {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100">
        <nav className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0">
          <div className="max-w-5xl mx-auto px-4 py-3"><Link href="/" className="text-xl font-bold text-white">🏎️ BidScout</Link></div>
        </nav>
        <main className="max-w-5xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-400 mb-4">Sign in to view your bid requests.</p>
          <Link href="/auth/signin" className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-lg">Sign In</Link>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
          <Link href="/" className="text-xl font-bold text-white">🏎️ BidScout</Link>
          <span className="text-gray-500">My Bid Requests</span>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-6">My Bid Requests</h1>

        {loading ? (
          <div className="text-gray-500 text-center py-12">Loading...</div>
        ) : bids.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-400 mb-4">You haven&apos;t placed any bid requests yet.</p>
            <Link href="/" className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-lg">Search Vehicles</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bids.map(bid => {
              const badge = STATUS_BADGE[bid.status] || STATUS_BADGE.PENDING
              const v = bid.vehicle
              return (
                <div key={bid.id} className="bg-gray-900 border border-gray-800 rounded-lg p-5 flex gap-5">
                  {/* Image */}
                  <div className="w-32 h-24 bg-gray-800 rounded-lg flex-shrink-0 overflow-hidden">
                    {v.imageUrl ? (
                      <img src={v.imageUrl} alt={`${v.make} ${v.model}`} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-600 text-2xl">🚗</div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-white font-semibold">
                          {v.year} {v.make} {v.model}
                        </h3>
                        <p className="text-gray-500 text-sm">Lot #{v.lotNumber}</p>
                      </div>
                      <span className={`px-2.5 py-1 rounded text-xs border whitespace-nowrap ${badge.class}`}>
                        {badge.icon} {bid.status}
                      </span>
                    </div>

                    <div className="flex gap-6 mt-2 text-sm">
                      <div>
                        <span className="text-gray-400">Your max:</span>{' '}
                        <span className="text-white font-medium">${Number(bid.maxBid).toLocaleString()}</span>
                      </div>
                      {v.currentBid && (
                        <div>
                          <span className="text-gray-400">Current bid:</span>{' '}
                          <span className="text-gray-300">${Number(v.currentBid).toLocaleString()}</span>
                        </div>
                      )}
                      {v.saleDate && (
                        <div>
                          <span className="text-gray-400">Sale:</span>{' '}
                          <span className="text-gray-300">{new Date(v.saleDate).toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>

                    {bid.notes && <p className="text-gray-500 text-sm mt-1 truncate">{bid.notes}</p>}

                    <div className="flex gap-3 mt-3">
                      <span className="text-gray-600 text-xs">Submitted {new Date(bid.createdAt).toLocaleDateString()}</span>
                      {bid.status === 'PENDING' && (
                        <button
                          onClick={() => cancelBid(bid.id)}
                          className="text-red-400 hover:text-red-300 text-xs"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
