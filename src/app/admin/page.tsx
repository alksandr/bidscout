'use client'

import { useState, useEffect } from 'react'

interface ImportResult {
  success: boolean
  recordCount: number
  newRecords: number
  updatedRecords: number
  deletedRecords: number
  errors: string[]
}

interface ImportStats {
  totalVehicles: number
  copartCount: number
  lastImport: {
    filename: string | null
    recordCount: number
    newRecords: number
    updatedRecords: number
    status: string
    startedAt: string
    completedAt: string | null
  } | null
}

export default function AdminPage() {
  const [stats, setStats] = useState<ImportStats | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [deleteStale, setDeleteStale] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  useEffect(() => { loadStats() }, [])

  async function loadStats() {
    try {
      const res = await fetch('/api/admin/import')
      if (res.ok) setStats(await res.json())
    } catch { /* ignore */ }
  }

  async function handleUpload(file: File) {
    setUploading(true)
    setResult(null)
    setError(null)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('deleteStale', String(deleteStale))

    try {
      const res = await fetch('/api/admin/import', { method: 'POST', body: formData })
      const data = await res.json()
      if (res.status >= 400) {
        setError(data.error || 'Import failed')
      } else {
        setResult(data)
        loadStats()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleUpload(file)
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleUpload(file)
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-4">
          <a href="/" className="text-xl font-bold text-white">🏎️ BidScout</a>
          <span className="text-gray-500">Admin</span>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 text-center">
            <div className="text-3xl font-bold text-white">{stats?.totalVehicles ?? '—'}</div>
            <div className="text-gray-400 text-sm">Total Vehicles</div>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 text-center">
            <div className="text-3xl font-bold text-white">{stats?.copartCount ?? '—'}</div>
            <div className="text-gray-400 text-sm">Copart</div>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 text-center">
            <div className="text-3xl font-bold text-white">
              {stats?.lastImport ? new Date(stats.lastImport.startedAt).toLocaleDateString() : '—'}
            </div>
            <div className="text-gray-400 text-sm">Last Import</div>
          </div>
        </div>

        {/* Last import details */}
        {stats?.lastImport && (
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
            <h2 className="text-lg font-semibold text-white mb-3">Last Import</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-400">File:</span> <span className="text-gray-200">{stats.lastImport.filename || 'Unknown'}</span></div>
              <div><span className="text-gray-400">Status:</span> <span className={stats.lastImport.status === 'success' ? 'text-green-400' : 'text-yellow-400'}>{stats.lastImport.status}</span></div>
              <div><span className="text-gray-400">Records:</span> <span className="text-gray-200">{stats.lastImport.recordCount}</span></div>
              <div><span className="text-gray-400">New:</span> <span className="text-green-400">{stats.lastImport.newRecords}</span> / <span className="text-gray-400">Updated:</span> <span className="text-blue-400">{stats.lastImport.updatedRecords}</span></div>
            </div>
          </div>
        )}

        {/* Upload */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-white mb-4">📤 Import Copart CSV</h2>

          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
              dragOver ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-gray-600'
            }`}
          >
            {uploading ? (
              <div className="text-blue-400">⏳ Importing...</div>
            ) : (
              <>
                <div className="text-gray-400 mb-3">Drop a Copart CSV file here, or</div>
                <label className="inline-block bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-lg cursor-pointer transition-colors">
                  Choose File
                  <input type="file" accept=".csv" onChange={handleFileInput} className="hidden" />
                </label>
              </>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2">
            <input
              type="checkbox"
              id="deleteStale"
              checked={deleteStale}
              onChange={(e) => setDeleteStale(e.target.checked)}
              className="rounded border-gray-600"
            />
            <label htmlFor="deleteStale" className="text-gray-400 text-sm">
              Delete vehicles not in this CSV (full replace)
            </label>
          </div>
        </div>

        {/* Result */}
        {result && (
          <div className={`border rounded-lg p-5 ${result.success ? 'bg-green-900/30 border-green-700' : 'bg-yellow-900/30 border-yellow-700'}`}>
            <h3 className="font-semibold text-white mb-2">{result.success ? '✅ Import Successful' : '⚠️ Import Completed with Errors'}</h3>
            <div className="grid grid-cols-4 gap-3 text-sm mb-2">
              <div><span className="text-gray-400">Total:</span> <span className="text-white">{result.recordCount}</span></div>
              <div><span className="text-gray-400">New:</span> <span className="text-green-400">{result.newRecords}</span></div>
              <div><span className="text-gray-400">Updated:</span> <span className="text-blue-400">{result.updatedRecords}</span></div>
              <div><span className="text-gray-400">Deleted:</span> <span className="text-red-400">{result.deletedRecords}</span></div>
            </div>
            {result.errors.length > 0 && (
              <div className="mt-3 text-sm text-red-400 max-h-32 overflow-y-auto">
                {result.errors.map((e, i) => <div key={i}>{e}</div>)}
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 text-red-300">{error}</div>
        )}
      </main>
    </div>
  )
}
