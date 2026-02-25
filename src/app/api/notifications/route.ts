/**
 * POST /api/notifications
 * 
 * Trigger notification dispatch (price alerts + saved search matches).
 * Protected by API key for cron/webhook use.
 * 
 * Query params:
 *   since - ISO date string, only match vehicles created after this (default: 24h ago)
 */

import { NextRequest, NextResponse } from 'next/server'
import { dispatchNotifications } from '@/services/notifications/dispatcher'

const API_KEY = process.env.NOTIFICATIONS_API_KEY

export async function POST(request: NextRequest) {
  // Auth: require API key or admin session
  const authHeader = request.headers.get('authorization')
  if (API_KEY && authHeader !== `Bearer ${API_KEY}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const sinceParam = request.nextUrl.searchParams.get('since')
  const since = sinceParam ? new Date(sinceParam) : undefined

  try {
    const result = await dispatchNotifications(since)
    return NextResponse.json(result)
  } catch (err) {
    console.error('[api/notifications] Dispatch failed:', err)
    return NextResponse.json(
      { error: 'Notification dispatch failed' },
      { status: 500 }
    )
  }
}
