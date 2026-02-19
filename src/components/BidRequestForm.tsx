'use client'

import { useSession } from 'next-auth/react'
import { useState } from 'react'
import Link from 'next/link'

interface Props {
  vehicleId: string
  currentBid?: number | null
  vehicleName: string
}

const STATUS_BADGE: Record<string, string> = {
  PENDING: 'bg-yellow-900 text-yellow-300 border-yellow-700',
  APPROVED: 'bg-green-900 text-green-300 border-green-700',
  BIDDING: 'bg-blue-900 text-blue-300 border-blue-700',
  WON: 'bg-emerald-900 text-emerald-300 border-emerald-700',
  LOST: 'bg-gray-800 text-gray-400 border-gray-700',
  CANCELLED: 'bg-gray-800 text-gray-500 border-gray-700',
}

export default function BidRequestForm({ vehicleId, currentBid, vehicleName }: Props) {
  const { data: session } = useSession()
  const [maxBid, setMaxBid] = useState(currentBid ? String(Math.ceil(Number(currentBid) * 1.1)) : '')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string; status?: string } | null>(null)

  if (!session) {
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <h3 className="text-white font-semibold mb-2">🏷️ Place a Bid Request</h3>
        <p className="text-gray-400 text-sm mb-3">Sign in to place bid requests on vehicles.</p>
        <Link href="/auth/signin" className="inline-block bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors">
          Sign In
        </Link>
      </div>
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setResult(null)

    try {
      const res = await fetch('/api/bids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vehicleId, maxBid, notes }),
      })
      const data = await res.json()

      if (res.ok) {
        setResult({ success: true, message: 'Bid request submitted!', status: 'PENDING' })
      } else {
        setResult({ success: false, message: data.error || 'Failed to submit' })
      }
    } catch {
      setResult({ success: false, message: 'Network error' })
    } finally {
      setSubmitting(false)
    }
  }

  if (result?.success) {
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <h3 className="text-white font-semibold mb-2">✅ Bid Request Submitted</h3>
        <p className="text-gray-400 text-sm mb-2">Your bid request for <strong className="text-white">{vehicleName}</strong> has been submitted.</p>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-gray-400 text-sm">Max bid:</span>
          <span className="text-white font-medium">${Number(maxBid).toLocaleString()}</span>
          <span className={`px-2 py-0.5 rounded text-xs border ${STATUS_BADGE[result.status || 'PENDING']}`}>
            {result.status || 'PENDING'}
          </span>
        </div>
        <Link href="/bids" className="text-blue-400 hover:text-blue-300 text-sm">View all your bid requests →</Link>
      </div>
    )
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
      <h3 className="text-white font-semibold mb-3">🏷️ Place a Bid Request</h3>

      {result && !result.success && (
        <div className="bg-red-900/40 border border-red-700 text-red-300 rounded-lg p-3 mb-3 text-sm">{result.message}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-gray-300 text-sm mb-1">Maximum Bid ($) *</label>
          <input
            type="number"
            min="1"
            step="1"
            required
            value={maxBid}
            onChange={(e) => setMaxBid(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
            placeholder="Enter your maximum bid"
          />
          {currentBid && (
            <p className="text-gray-500 text-xs mt-1">Current bid: ${Number(currentBid).toLocaleString()}</p>
          )}
        </div>
        <div>
          <label className="block text-gray-300 text-sm mb-1">Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 text-sm"
            placeholder="Special instructions, transport needs, etc."
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white py-2.5 rounded-lg font-medium transition-colors"
        >
          {submitting ? 'Submitting...' : 'Submit Bid Request'}
        </button>
      </form>
    </div>
  )
}
