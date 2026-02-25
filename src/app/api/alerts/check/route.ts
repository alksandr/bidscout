import { NextRequest, NextResponse } from 'next/server'
import { checkPriceAlerts } from '@/services/alerts/checker'

// POST /api/alerts/check — run the alert checker (admin/cron endpoint)
export async function POST(request: NextRequest) {
  const key = request.headers.get('x-admin-key') || request.nextUrl.searchParams.get('key')
  const adminKey = process.env.ADMIN_KEY
  if (adminKey && key !== adminKey) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const result = await checkPriceAlerts()

    // TODO: Actually send emails/SMS here using result.notifications
    // For now, just log and return the results
    if (result.triggered > 0) {
      console.log(`🔔 ${result.triggered} price alerts triggered:`)
      for (const n of result.notifications) {
        console.log(`   ${n.vehicleTitle} (Lot #${n.lotNumber}): $${n.currentBid} ≤ $${n.targetPrice} target → ${n.userEmail}`)
      }
    }

    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json(
      { error: 'Alert check failed', details: String(error) },
      { status: 500 }
    )
  }
}
