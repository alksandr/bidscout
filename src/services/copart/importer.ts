/**
 * Copart Vehicle Importer
 * 
 * Handles upserting vehicles to the database and tracking imports.
 */

import prisma from '@/lib/db'
import { parseCopartCSV, CopartVehicle } from './csv-parser'
import { dispatchNotifications } from '../notifications/dispatcher'

export interface ImportResult {
  success: boolean
  recordCount: number
  newRecords: number
  updatedRecords: number
  deletedRecords: number
  errors: string[]
}

export async function importCopartCSV(
  csvContent: string,
  filename?: string,
  deleteStale: boolean = false
): Promise<ImportResult> {
  const startedAt = new Date()
  const errors: string[] = []
  
  let vehicles: CopartVehicle[]
  try {
    vehicles = parseCopartCSV(csvContent)
  } catch (error) {
    return {
      success: false,
      recordCount: 0,
      newRecords: 0,
      updatedRecords: 0,
      deletedRecords: 0,
      errors: [error instanceof Error ? error.message : 'Failed to parse CSV'],
    }
  }
  
  if (vehicles.length === 0) {
    return {
      success: false,
      recordCount: 0,
      newRecords: 0,
      updatedRecords: 0,
      deletedRecords: 0,
      errors: ['No valid vehicles found in CSV'],
    }
  }
  
  let newRecords = 0
  let updatedRecords = 0
  
  // Get existing vehicles for comparison (including current prices)
  const existingVehicles = new Map(
    (await prisma.vehicle.findMany({
      where: { source: 'copart' },
      select: { lotNumber: true, id: true, currentBid: true, buyNowPrice: true },
    })).map(v => [v.lotNumber, v])
  )
  const existingLots = new Set(existingVehicles.keys())
  
  const importedLots = new Set<string>()
  
  // Upsert vehicles in batches
  const batchSize = 100
  for (let i = 0; i < vehicles.length; i += batchSize) {
    const batch = vehicles.slice(i, i + batchSize)
    
    for (const vehicle of batch) {
      try {
        importedLots.add(vehicle.lotNumber)
        
        const isNew = !existingLots.has(vehicle.lotNumber)
        const existing = existingVehicles.get(vehicle.lotNumber)
        
        const result = await prisma.vehicle.upsert({
          where: { lotNumber: vehicle.lotNumber },
          create: {
            ...vehicle,
            source: 'copart',
          },
          update: {
            ...vehicle,
            updatedAt: new Date(),
          },
        })
        
        // Record price history if bid or buyNow changed
        const bidChanged = existing && String(existing.currentBid) !== String(vehicle.currentBid)
        const buyNowChanged = existing && String(existing.buyNowPrice) !== String(vehicle.buyNowPrice)
        
        if (isNew || bidChanged || buyNowChanged) {
          await prisma.priceHistory.create({
            data: {
              vehicleId: result.id,
              bid: vehicle.currentBid ?? null,
              buyNow: vehicle.buyNowPrice ?? null,
              source: 'import',
            },
          })
        }
        
        if (isNew) {
          newRecords++
        } else {
          updatedRecords++
        }
      } catch (error) {
        errors.push(`Failed to upsert lot ${vehicle.lotNumber}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }
  }
  
  // Delete stale records if requested
  let deletedRecords = 0
  if (deleteStale) {
    const staleLots = [...existingLots].filter(lot => !importedLots.has(lot))
    
    if (staleLots.length > 0) {
      const result = await prisma.vehicle.deleteMany({
        where: {
          source: 'copart',
          lotNumber: { in: staleLots },
        },
      })
      deletedRecords = result.count
    }
  }
  
  // Dispatch notifications (price alerts + saved search matches)
  // Run async — don't block the import result
  dispatchNotifications(startedAt).catch(err =>
    console.error('[importer] Notification dispatch failed:', err)
  )

  // Log the import
  await prisma.importLog.create({
    data: {
      source: 'copart',
      filename,
      recordCount: vehicles.length,
      newRecords,
      updatedRecords,
      deletedRecords,
      status: errors.length === 0 ? 'success' : 'partial',
      errorMessage: errors.length > 0 ? errors.join('\n') : null,
      startedAt,
      completedAt: new Date(),
    },
  })
  
  return {
    success: errors.length === 0,
    recordCount: vehicles.length,
    newRecords,
    updatedRecords,
    deletedRecords,
    errors,
  }
}

export async function getImportStats() {
  const [totalVehicles, copartCount, recentImport] = await Promise.all([
    prisma.vehicle.count(),
    prisma.vehicle.count({ where: { source: 'copart' } }),
    prisma.importLog.findFirst({
      where: { source: 'copart' },
      orderBy: { startedAt: 'desc' },
    }),
  ])
  
  return {
    totalVehicles,
    copartCount,
    lastImport: recentImport,
  }
}
