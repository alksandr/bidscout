'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useSearchParams, useRouter } from 'next/navigation'

export default function SaveSearchButton() {
  const { data: session } = useSession()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')

  // Don't show if no active filters
  const hasFilters = searchParams.toString().length > 0
  if (!hasFilters) return null

  async function saveSearch() {
    if (!session?.user) {
      router.push('/auth/signin')
      return
    }

    setSaving(true)
    try {
      const body: Record<string, unknown> = { name: name || undefined }

      const make = searchParams.get('make')
      const model = searchParams.get('model')
      if (make) body.makes = [make]
      if (model) body.models = [model]
      if (searchParams.get('yearMin')) body.yearMin = searchParams.get('yearMin')
      if (searchParams.get('yearMax')) body.yearMax = searchParams.get('yearMax')
      if (searchParams.get('budgetMin')) body.budgetMin = searchParams.get('budgetMin')
      if (searchParams.get('budgetMax')) body.budgetMax = searchParams.get('budgetMax')
      if (searchParams.get('bodyStyle')) body.bodyStyles = [searchParams.get('bodyStyle')]
      if (searchParams.get('damageType')) body.damageTypes = [searchParams.get('damageType')]
      if (searchParams.get('state')) body.locationState = searchParams.get('state')

      const res = await fetch('/api/saved-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (res.ok) {
        setSaved(true)
        setShowForm(false)
        setTimeout(() => setSaved(false), 3000)
      }
    } finally {
      setSaving(false)
    }
  }

  if (saved) {
    return (
      <span className="inline-flex items-center gap-1.5 text-green-600 text-sm font-medium">
        ✅ Search Saved!
      </span>
    )
  }

  if (showForm) {
    return (
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Search name (optional)"
          className="border border-gray-300 rounded-md px-3 py-1.5 text-sm w-48 focus:outline-none focus:border-blue-500"
          autoFocus
          onKeyDown={e => e.key === 'Enter' && saveSearch()}
        />
        <button
          onClick={saveSearch}
          disabled={saving}
          className="bg-blue-600 text-white text-sm px-3 py-1.5 rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
        <button
          onClick={() => setShowForm(false)}
          className="text-gray-400 hover:text-gray-600 text-sm px-2"
        >
          ✕
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={() => session ? setShowForm(true) : router.push('/auth/signin')}
      className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-700 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-blue-50 border border-blue-200 transition-colors"
    >
      🔔 Save Search
    </button>
  )
}
