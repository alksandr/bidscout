/**
 * Price Alert Checker
 * 
 * Scans active price alerts and generates notifications when
 * vehicle prices drop below user-defined thresholds.
 * 
 * Designed to run after each import or on a schedule.
 */

import prisma from '@/lib/db'

export interface AlertNotification {
  alertId: string
  userId: string
  userEmail: string
  userName: string | null
  vehicleId: string
  vehicleTitle: string
  lotNumber: string
  targetPrice: number
  currentBid: number
  previousBid: number | null
  dropAmount: number | null
  dropPercent: number | null
  alertType: string
}

export interface AlertCheckResult {
  checked: number
  triggered: number
  notifications: AlertNotification[]
}

export async function checkPriceAlerts(): Promise<AlertCheckResult> {
  // Get all active alerts with vehicle and user data
  const alerts = await prisma.priceAlert.findMany({
    where: { active: true },
    include: {
      vehicle: {
        select: {
          id: true,
          lotNumber: true,
          year: true,
          make: true,
          model: true,
          currentBid: true,
        },
      },
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  })

  const notifications: AlertNotification[] = []

  for (const alert of alerts) {
    const currentBid = alert.vehicle.currentBid ? Number(alert.vehicle.currentBid) : null
    if (currentBid === null) continue

    const targetPrice = Number(alert.targetPrice)
    let shouldNotify = false

    if (alert.alertType === 'below' && currentBid <= targetPrice) {
      shouldNotify = true
    } else if (alert.alertType === 'any_change') {
      // Check if price changed since last notification
      const lastHistory = await prisma.priceHistory.findFirst({
        where: { vehicleId: alert.vehicleId },
        orderBy: { recordedAt: 'desc' },
        skip: 1, // Get the previous record (not the current one)
      })
      if (lastHistory && Number(lastHistory.bid) !== currentBid) {
        shouldNotify = true
      }
    }

    if (!shouldNotify) continue

    // Don't spam — skip if notified in the last 6 hours
    if (alert.lastNotified) {
      const hoursSince = (Date.now() - alert.lastNotified.getTime()) / (1000 * 60 * 60)
      if (hoursSince < 6) continue
    }

    // Get previous bid for context
    const prevHistory = await prisma.priceHistory.findFirst({
      where: { vehicleId: alert.vehicleId },
      orderBy: { recordedAt: 'desc' },
      skip: 1,
    })
    const previousBid = prevHistory?.bid ? Number(prevHistory.bid) : null

    const vehicleTitle = [alert.vehicle.year, alert.vehicle.make, alert.vehicle.model]
      .filter(Boolean)
      .join(' ')

    notifications.push({
      alertId: alert.id,
      userId: alert.user.id,
      userEmail: alert.user.email,
      userName: alert.user.name,
      vehicleId: alert.vehicle.id,
      vehicleTitle,
      lotNumber: alert.vehicle.lotNumber,
      targetPrice,
      currentBid,
      previousBid,
      dropAmount: previousBid !== null ? previousBid - currentBid : null,
      dropPercent: previousBid !== null && previousBid > 0
        ? Math.round(((previousBid - currentBid) / previousBid) * 100)
        : null,
      alertType: alert.alertType,
    })

    // Update alert tracking
    await prisma.priceAlert.update({
      where: { id: alert.id },
      data: {
        lastNotified: new Date(),
        notifyCount: { increment: 1 },
      },
    })
  }

  return {
    checked: alerts.length,
    triggered: notifications.length,
    notifications,
  }
}
