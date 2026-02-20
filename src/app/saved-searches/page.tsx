'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'

interface SavedSearch {
  id: string
  name: string | null
  makes: string[]
  models: string[]
  yearMin: number | null
  yearMax: number | null
  budgetMin: number | null
  budgetMax: number | null
  bodyStyles: string[]
  damageTypes: string[]
  locationState: string | null
  notifyEmail: boolean
  notifySms: boolean
  matchCount: number
  createdAt: string
  updatedAt: string
}

export default function SavedSearchesPage() {
  const { data: session, status } = useSession()
  const [searches, setSearches] = useState<SavedSearch[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'authenticated') {
      fetch('/api/saved-searches')
        .then(r => r.json())
        .then(data => {
          setSearches(data.searches || [])
          setLoading(false)
        })
        .catch(() => setLoading(false))
    } else if (status === 'unauthenticated') {
      setLoading(false)
    }
  }, [status])

  async function deleteSearch(id: string) {
    if (!confirm('Delete this saved search?')) return
    const res = await fetch(`/api/saved-searches/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setSearches(searches.filter(s => s.id !== id))
    }
  }

  async function toggleNotify(id: string, field: 'notifyEmail' | 'notifySms', current: boolean) {
    const res = await fetch(`/api/saved-searches/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: !current }),
    })
    if (res.ok) {
      setSearches(searches.map(s =>
        s.id === id ? { ...s, [field]: !current } : s
      ))
    }
  }

  function buildSearchUrl(search: SavedSearch): string {
    const params = new URLSearchParams()
    if (search.makes.length > 0) params.set('make', search.makes[0])
    if (search.models.length > 0) params.set('model', search.models[0])
    if (search.yearMin) params.set('yearMin', String(search.yearMin))
    if (search.yearMax) params.set('yearMax', String(search.yearMax))
    if (search.budgetMin) params.set('budgetMin', String(search.budgetMin))
    if (search.budgetMax) params.set('budgetMax', String(search.budgetMax))
    if (search.bodyStyles.length > 0) params.set('bodyStyle', search.bodyStyles[0])
    if (search.damageTypes.length > 0) params.set('damageType', search.damageTypes[0])
    if (search.locationState) params.set('state', search.locationState)
    return `/search?${params.toString()}`
  }

  if (status === 'unauthenticated') {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Saved Searches</h1>
          <p className="text-gray-600 mb-4">Sign in to save and manage your searches.</p>
          <Link href="/auth/signin" className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
            Sign In
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-blue-600">🔎 BidScout</Link>
          <Link href="/search" className="text-sm text-blue-600 hover:text-blue-700">← Back to Search</Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Saved Searches</h1>
          <span className="text-sm text-gray-500">{searches.length} saved</span>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-lg h-32 animate-pulse" />
            ))}
          </div>
        ) : searches.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <div className="text-5xl mb-4">🔍</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No Saved Searches</h2>
            <p className="text-gray-600 mb-6">
              Save your search criteria to get notified when new matching vehicles appear.
            </p>
            <Link href="/search" className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
              Start Searching
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {searches.map(search => (
              <div key={search.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Link href={buildSearchUrl(search)} className="text-lg font-semibold text-gray-900 hover:text-blue-600">
                        {search.name || 'Unnamed Search'}
                      </Link>
                      <span className="bg-blue-100 text-blue-700 text-xs font-medium px-2 py-0.5 rounded-full">
                        {search.matchCount} matches
                      </span>
                    </div>

                    {/* Criteria tags */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {search.makes.map(m => (
                        <span key={m} className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">{m}</span>
                      ))}
                      {search.models.map(m => (
                        <span key={m} className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">{m}</span>
                      ))}
                      {(search.yearMin || search.yearMax) && (
                        <span className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
                          {search.yearMin || '?'} – {search.yearMax || '?'}
                        </span>
                      )}
                      {(search.budgetMin != null || search.budgetMax != null) && (
                        <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded">
                          ${search.budgetMin?.toLocaleString() || '0'} – ${search.budgetMax?.toLocaleString() || '∞'}
                        </span>
                      )}
                      {search.bodyStyles.map(b => (
                        <span key={b} className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">{b}</span>
                      ))}
                      {search.locationState && (
                        <span className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">📍 {search.locationState}</span>
                      )}
                    </div>

                    {/* Notification toggles */}
                    <div className="flex items-center gap-4 text-sm">
                      <button
                        onClick={() => toggleNotify(search.id, 'notifyEmail', search.notifyEmail)}
                        className={`flex items-center gap-1 px-3 py-1 rounded-full border transition-colors ${
                          search.notifyEmail
                            ? 'bg-blue-50 border-blue-300 text-blue-700'
                            : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                        }`}
                      >
                        📧 Email {search.notifyEmail ? 'On' : 'Off'}
                      </button>
                      <button
                        onClick={() => toggleNotify(search.id, 'notifySms', search.notifySms)}
                        className={`flex items-center gap-1 px-3 py-1 rounded-full border transition-colors ${
                          search.notifySms
                            ? 'bg-blue-50 border-blue-300 text-blue-700'
                            : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                        }`}
                      >
                        📱 SMS {search.notifySms ? 'On' : 'Off'}
                      </button>
                      <span className="text-xs text-gray-400">
                        Created {new Date(search.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 ml-4">
                    <Link
                      href={buildSearchUrl(search)}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-blue-50"
                    >
                      View →
                    </Link>
                    <button
                      onClick={() => deleteSearch(search.id)}
                      className="text-red-500 hover:text-red-600 text-sm px-3 py-1.5 rounded-lg hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
