import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

const IMPORT_DIR = process.env.IMPORT_DIR || './imports'
const PROCESSED_DIR = path.join(IMPORT_DIR, 'processed')
const FAILED_DIR = path.join(IMPORT_DIR, 'failed')

function listDir(dir: string): { name: string; size: number; modified: string }[] {
  try {
    return fs.readdirSync(dir)
      .filter(f => f.endsWith('.csv'))
      .map(f => {
        const stat = fs.statSync(path.join(dir, f))
        return { name: f, size: stat.size, modified: stat.mtime.toISOString() }
      })
      .sort((a, b) => b.modified.localeCompare(a.modified))
  } catch {
    return []
  }
}

export async function GET(request: NextRequest) {
  const pending = listDir(IMPORT_DIR)
  const processed = listDir(PROCESSED_DIR).slice(0, 20)
  const failed = listDir(FAILED_DIR).slice(0, 10)

  return NextResponse.json({
    importDir: path.resolve(IMPORT_DIR),
    pending: { count: pending.length, files: pending },
    processed: { count: processed.length, files: processed },
    failed: { count: failed.length, files: failed },
  })
}
