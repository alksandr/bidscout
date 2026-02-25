/**
 * Notification Dispatcher
 * 
 * Orchestrates checking alerts and saved searches, then dispatches
 * notifications via the appropriate channels (email, SMS).
 * 
 * Call after each import or on a schedule.
 */

import { checkPriceAlerts, type AlertNotification } from '../alerts/checker'
import { checkSavedSearches } from './saved-search-checker'
import { sendPriceAlertEmail, sendSavedSearchEmail } from './email'

export interface DispatchResult {
  priceAlerts: {
    checked: number
    triggered: number
    emailsSent: number
    emailsFailed: number
  }
  savedSearches: {
    checked: number
    withMatches: number
    emailsSent: number
    emailsFailed: number
  }
}

/**
 * Run all notification checks and dispatch emails.
 * 
 * @param since - For saved searches, only match vehicles created after this date
 */
export async function dispatchNotifications(since?: Date): Promise<DispatchResult> {
  const result: DispatchResult = {
    priceAlerts: { checked: 0, triggered: 0, emailsSent: 0, emailsFailed: 0 },
    savedSearches: { checked: 0, withMatches: 0, emailsSent: 0, emailsFailed: 0 },
  }

  // 1. Price alerts
  try {
    const alertResult = await checkPriceAlerts()
    result.priceAlerts.checked = alertResult.checked
    result.priceAlerts.triggered = alertResult.triggered

    for (const notification of alertResult.notifications) {
      const emailResult = await sendPriceAlertEmail(mapAlertToEmail(notification))
      if (emailResult.success) {
        result.priceAlerts.emailsSent++
      } else {
        result.priceAlerts.emailsFailed++
      }
    }
  } catch (err) {
    console.error('[dispatcher] Price alert check failed:', err)
  }

  // 2. Saved searches
  try {
    const searchResult = await checkSavedSearches(since)
    result.savedSearches.checked = searchResult.searchesChecked
    result.savedSearches.withMatches = searchResult.searchesWithMatches

    for (const match of searchResult.matches) {
      if (match.notifyEmail) {
        const emailResult = await sendSavedSearchEmail({
          to: match.userEmail,
          userName: match.userName,
          searchName: match.searchName,
          searchId: match.searchId,
          vehicles: match.vehicles,
        })
        if (emailResult.success) {
          result.savedSearches.emailsSent++
        } else {
          result.savedSearches.emailsFailed++
        }
      }
    }
  } catch (err) {
    console.error('[dispatcher] Saved search check failed:', err)
  }

  console.log(
    `[dispatcher] Price alerts: ${result.priceAlerts.triggered}/${result.priceAlerts.checked} triggered, ` +
    `${result.priceAlerts.emailsSent} emails sent. ` +
    `Saved searches: ${result.savedSearches.withMatches}/${result.savedSearches.checked} with matches, ` +
    `${result.savedSearches.emailsSent} emails sent.`
  )

  return result
}

function mapAlertToEmail(n: AlertNotification) {
  return {
    to: n.userEmail,
    userName: n.userName,
    vehicleTitle: n.vehicleTitle,
    lotNumber: n.lotNumber,
    currentBid: n.currentBid,
    targetPrice: n.targetPrice,
    previousBid: n.previousBid,
    dropAmount: n.dropAmount,
    dropPercent: n.dropPercent,
    vehicleId: n.vehicleId,
  }
}
