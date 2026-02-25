/**
 * Copart CSV Directory Watcher
 * 
 * Monitors a directory for new CSV files and auto-imports them.
 * Processes files once, then moves them to a "processed" subdirectory.
 * 
 * Usage:
 *   npx tsx src/services/copart/watcher.ts [watch-dir]
 * 
 * Default watch directory: ./imports/
 * 
 * Environment:
 *   DATABASE_URL — Prisma connection string
 *   IMPORT_DIR   — Override watch directory
 */

import fs from 'fs'
import path from 'path'
import { importCopartCSV } from './importer'
import { checkPriceAlerts } from '../alerts/checker'

const POLL_INTERVAL_MS = 10_000 // Check every 10 seconds
const IMPORT_DIR = process.env.IMPORT_DIR || process.argv[2] || './imports'
const PROCESSED_DIR = path.join(IMPORT_DIR, 'processed')
const FAILED_DIR = path.join(IMPORT_DIR, 'failed')

// Track files we're currently processing to avoid double-imports
const processing = new Set<string>()

function ensureDirs() {
  for (const dir of [IMPORT_DIR, PROCESSED_DIR, FAILED_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
      console.log(`📁 Created directory: ${dir}`)
    }
  }
}

function timestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
}

async function processFile(filePath: string): Promise<void> {
  const filename = path.basename(filePath)
  
  if (processing.has(filePath)) return
  processing.add(filePath)

  console.log(`\n📥 Processing: ${filename}`)
  const start = Date.now()

  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    const result = await importCopartCSV(content, filename, false)
    const elapsed = ((Date.now() - start) / 1000).toFixed(1)

    if (result.success) {
      console.log(`✅ Success: ${result.recordCount} records (${result.newRecords} new, ${result.updatedRecords} updated) in ${elapsed}s`)
      // Move to processed
      const dest = path.join(PROCESSED_DIR, `${timestamp()}_${filename}`)
      fs.renameSync(filePath, dest)
      console.log(`📦 Moved to: ${path.relative('.', dest)}`)
      
      // Check price alerts after successful import
      try {
        const alertResult = await checkPriceAlerts()
        if (alertResult.triggered > 0) {
          console.log(`🔔 ${alertResult.triggered} price alerts triggered`)
        }
      } catch (e) {
        console.log(`⚠️  Alert check failed: ${e instanceof Error ? e.message : e}`)
      }
    } else {
      console.log(`⚠️  Partial: ${result.recordCount} records with ${result.errors.length} errors in ${elapsed}s`)
      for (const err of result.errors.slice(0, 5)) {
        console.log(`   ${err}`)
      }
      // Still move to processed (data was partially imported)
      const dest = path.join(PROCESSED_DIR, `${timestamp()}_${filename}`)
      fs.renameSync(filePath, dest)
    }
  } catch (error) {
    const elapsed = ((Date.now() - start) / 1000).toFixed(1)
    console.error(`❌ Failed: ${error instanceof Error ? error.message : error} (${elapsed}s)`)
    // Move to failed
    const dest = path.join(FAILED_DIR, `${timestamp()}_${filename}`)
    try { fs.renameSync(filePath, dest) } catch {}
  } finally {
    processing.delete(filePath)
  }
}

async function scanAndProcess(): Promise<void> {
  let files: string[]
  try {
    files = fs.readdirSync(IMPORT_DIR)
      .filter(f => f.toLowerCase().endsWith('.csv'))
      .map(f => path.join(IMPORT_DIR, f))
      .filter(f => !processing.has(f))
  } catch {
    return
  }

  for (const file of files) {
    // Check file isn't still being written (wait for stable size)
    try {
      const stat1 = fs.statSync(file)
      await new Promise(r => setTimeout(r, 500))
      const stat2 = fs.statSync(file)
      if (stat1.size !== stat2.size) {
        console.log(`⏳ File still writing: ${path.basename(file)}, skipping...`)
        continue
      }
    } catch { continue }

    await processFile(file)
  }
}

async function main() {
  ensureDirs()

  console.log('🔎 BidScout CSV Watcher')
  console.log(`   Watching: ${path.resolve(IMPORT_DIR)}`)
  console.log(`   Processed: ${path.resolve(PROCESSED_DIR)}`)
  console.log(`   Failed: ${path.resolve(FAILED_DIR)}`)
  console.log(`   Poll interval: ${POLL_INTERVAL_MS / 1000}s`)
  console.log(`   Press Ctrl+C to stop\n`)

  // Initial scan
  await scanAndProcess()

  // Poll loop
  const interval = setInterval(scanAndProcess, POLL_INTERVAL_MS)

  // Also use fs.watch for instant detection where supported
  try {
    const watcher = fs.watch(IMPORT_DIR, async (eventType, filename) => {
      if (!filename?.toLowerCase().endsWith('.csv')) return
      // Small delay to let file finish writing
      setTimeout(() => scanAndProcess(), 1000)
    })

    process.on('SIGINT', () => {
      console.log('\n👋 Shutting down watcher...')
      watcher.close()
      clearInterval(interval)
      process.exit(0)
    })
  } catch {
    // fs.watch not available, rely on polling
    process.on('SIGINT', () => {
      console.log('\n👋 Shutting down watcher...')
      clearInterval(interval)
      process.exit(0)
    })
  }
}

// Run if executed directly
main().catch(err => {
  console.error('Fatal error:', err)
  process.exit(1)
})
