/**
 * Copart CSV Parser
 * 
 * Parses Copart vehicle export CSV files into Vehicle records.
 * Handles common CSV formats and field variations.
 */

export interface CopartVehicle {
  lotNumber: string
  vin: string | null
  year: number | null
  make: string
  model: string
  trim: string | null
  bodyStyle: string | null
  color: string | null
  engineType: string | null
  transmission: string | null
  driveType: string | null
  odometer: number | null
  odometerStatus: string | null
  damageType: string | null
  damageSecondary: string | null
  saleStatus: string | null
  currentBid: number | null
  buyNowPrice: number | null
  saleDate: Date | null
  locationName: string | null
  locationCity: string | null
  locationState: string | null
  locationZip: string | null
  imageUrl: string | null
  detailUrl: string | null
}

// Common CSV header mappings (Copart exports vary)
const HEADER_MAPPINGS: Record<string, keyof CopartVehicle> = {
  'lot number': 'lotNumber',
  'lot': 'lotNumber',
  'lot_number': 'lotNumber',
  'vin': 'vin',
  'year': 'year',
  'make': 'make',
  'model': 'model',
  'trim': 'trim',
  'body style': 'bodyStyle',
  'body_style': 'bodyStyle',
  'bodystyle': 'bodyStyle',
  'color': 'color',
  'engine type': 'engineType',
  'engine': 'engineType',
  'transmission': 'transmission',
  'drive type': 'driveType',
  'drive': 'driveType',
  'odometer': 'odometer',
  'mileage': 'odometer',
  'odometer status': 'odometerStatus',
  'primary damage': 'damageType',
  'damage type': 'damageType',
  'damage': 'damageType',
  'secondary damage': 'damageSecondary',
  'sale status': 'saleStatus',
  'current bid': 'currentBid',
  'high bid': 'currentBid',
  'bid': 'currentBid',
  'buy now': 'buyNowPrice',
  'buy now price': 'buyNowPrice',
  'sale date': 'saleDate',
  'auction date': 'saleDate',
  'location': 'locationName',
  'yard': 'locationName',
  'yard name': 'locationName',
  'city': 'locationCity',
  'state': 'locationState',
  'zip': 'locationZip',
  'zipcode': 'locationZip',
  'image': 'imageUrl',
  'image url': 'imageUrl',
  'photo': 'imageUrl',
  'detail url': 'detailUrl',
  'url': 'detailUrl',
  'link': 'detailUrl',
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().trim().replace(/[_\s]+/g, ' ')
}

function parseNumber(value: string | undefined): number | null {
  if (!value) return null
  const cleaned = value.replace(/[,$]/g, '').trim()
  const num = parseFloat(cleaned)
  return isNaN(num) ? null : num
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null
  const date = new Date(value)
  return isNaN(date.getTime()) ? null : date
}

function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    const nextChar = line[i + 1]
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"'
        i++ // Skip next quote
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  
  result.push(current.trim())
  return result
}

export function parseCopartCSV(csvContent: string): CopartVehicle[] {
  const lines = csvContent.split(/\r?\n/).filter(line => line.trim())
  
  if (lines.length < 2) {
    throw new Error('CSV must have at least a header row and one data row')
  }
  
  // Parse header
  const headerLine = lines[0]
  const headers = parseCSVLine(headerLine)
  
  // Map headers to our fields
  const headerMap: (keyof CopartVehicle | null)[] = headers.map(h => {
    const normalized = normalizeHeader(h)
    return HEADER_MAPPINGS[normalized] || null
  })
  
  // Check required fields
  const lotIndex = headerMap.indexOf('lotNumber')
  const makeIndex = headerMap.indexOf('make')
  const modelIndex = headerMap.indexOf('model')
  
  if (lotIndex === -1) {
    throw new Error('CSV must contain a Lot Number column')
  }
  if (makeIndex === -1) {
    throw new Error('CSV must contain a Make column')
  }
  if (modelIndex === -1) {
    throw new Error('CSV must contain a Model column')
  }
  
  // Parse data rows
  const vehicles: CopartVehicle[] = []
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) continue
    
    const values = parseCSVLine(line)
    
    const vehicle: Partial<CopartVehicle> = {}
    
    for (let j = 0; j < headerMap.length; j++) {
      const field = headerMap[j]
      const value = values[j]
      
      if (!field || !value) continue
      
      switch (field) {
        case 'year':
        case 'odometer':
          vehicle[field] = parseNumber(value) as number | null
          break
        case 'currentBid':
        case 'buyNowPrice':
          vehicle[field] = parseNumber(value)
          break
        case 'saleDate':
          vehicle[field] = parseDate(value)
          break
        default:
          (vehicle as Record<string, string>)[field] = value
      }
    }
    
    // Validate required fields
    if (!vehicle.lotNumber || !vehicle.make || !vehicle.model) {
      console.warn(`Skipping row ${i + 1}: missing required fields`)
      continue
    }
    
    vehicles.push({
      lotNumber: vehicle.lotNumber,
      vin: vehicle.vin || null,
      year: vehicle.year || null,
      make: vehicle.make,
      model: vehicle.model,
      trim: vehicle.trim || null,
      bodyStyle: vehicle.bodyStyle || null,
      color: vehicle.color || null,
      engineType: vehicle.engineType || null,
      transmission: vehicle.transmission || null,
      driveType: vehicle.driveType || null,
      odometer: vehicle.odometer || null,
      odometerStatus: vehicle.odometerStatus || null,
      damageType: vehicle.damageType || null,
      damageSecondary: vehicle.damageSecondary || null,
      saleStatus: vehicle.saleStatus || null,
      currentBid: vehicle.currentBid || null,
      buyNowPrice: vehicle.buyNowPrice || null,
      saleDate: vehicle.saleDate || null,
      locationName: vehicle.locationName || null,
      locationCity: vehicle.locationCity || null,
      locationState: vehicle.locationState || null,
      locationZip: vehicle.locationZip || null,
      imageUrl: vehicle.imageUrl || null,
      detailUrl: vehicle.detailUrl || null,
    })
  }
  
  return vehicles
}
