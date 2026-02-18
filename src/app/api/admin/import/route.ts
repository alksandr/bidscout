import { NextRequest, NextResponse } from 'next/server'
import { importCopartCSV, getImportStats } from '@/services/copart/importer'

// Simple admin key check (replace with proper auth later)
function isAuthorized(request: NextRequest): boolean {
  const key = request.headers.get('x-admin-key') || request.nextUrl.searchParams.get('key')
  const adminKey = process.env.ADMIN_KEY
  if (!adminKey) return true // No key configured = open (dev mode)
  return key === adminKey
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  try {
    const stats = await getImportStats()
    return NextResponse.json(stats)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to get stats', details: String(error) }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const deleteStale = formData.get('deleteStale') === 'true'

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json({ error: 'File must be a CSV' }, { status: 400 })
    }

    const csvContent = await file.text()
    const result = await importCopartCSV(csvContent, file.name, deleteStale)

    return NextResponse.json(result, { status: result.success ? 200 : 207 })
  } catch (error) {
    return NextResponse.json({ error: 'Import failed', details: String(error) }, { status: 500 })
  }
}
