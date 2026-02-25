/**
 * Email Notification Service
 * 
 * Sends transactional emails via Resend for:
 * - Price alert triggers
 * - New vehicles matching saved searches
 */

import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

const FROM_EMAIL = process.env.FROM_EMAIL || 'BidScout <alerts@bidscout.app>'
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

interface PriceAlertEmailData {
  to: string
  userName: string | null
  vehicleTitle: string
  lotNumber: string
  currentBid: number
  targetPrice: number
  previousBid: number | null
  dropAmount: number | null
  dropPercent: number | null
  vehicleId: string
}

interface SavedSearchEmailData {
  to: string
  userName: string | null
  searchName: string
  searchId: string
  vehicles: {
    id: string
    title: string
    lotNumber: string
    currentBid: number | null
    damageType: string | null
    locationState: string | null
    imageUrl: string | null
  }[]
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

export async function sendPriceAlertEmail(data: PriceAlertEmailData): Promise<{ success: boolean; error?: string }> {
  const greeting = data.userName ? `Hi ${data.userName}` : 'Hi there'
  const dropInfo = data.dropAmount !== null && data.dropPercent !== null
    ? `<p style="color:#16a34a;font-weight:bold;">📉 Price dropped ${formatCurrency(data.dropAmount)} (${data.dropPercent}%)</p>`
    : ''
  const vehicleUrl = `${APP_URL}/vehicles/${data.vehicleId}`

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: `🔔 Price Alert: ${data.vehicleTitle} is now ${formatCurrency(data.currentBid)}`,
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
          <h2 style="color:#1e40af;">🔔 Price Alert Triggered</h2>
          <p>${greeting},</p>
          <p>A vehicle you're watching has hit your target price!</p>
          
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:16px 0;">
            <h3 style="margin:0 0 8px;">${data.vehicleTitle}</h3>
            <p style="margin:4px 0;color:#64748b;">Lot #${data.lotNumber}</p>
            <p style="margin:8px 0;">
              <span style="font-size:24px;font-weight:bold;color:#1e40af;">${formatCurrency(data.currentBid)}</span>
              <span style="color:#64748b;margin-left:8px;">Target: ${formatCurrency(data.targetPrice)}</span>
            </p>
            ${data.previousBid !== null ? `<p style="margin:4px 0;color:#64748b;">Previous: ${formatCurrency(data.previousBid)}</p>` : ''}
            ${dropInfo}
          </div>
          
          <a href="${vehicleUrl}" style="display:inline-block;background:#1e40af;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;">
            View Vehicle →
          </a>
          
          <p style="color:#94a3b8;font-size:12px;margin-top:32px;">
            You're receiving this because you set a price alert on BidScout.
            <a href="${APP_URL}/settings/alerts" style="color:#94a3b8;">Manage alerts</a>
          </p>
        </div>
      `,
    })
    return { success: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error(`[notifications] Failed to send price alert email to ${data.to}:`, message)
    return { success: false, error: message }
  }
}

export async function sendSavedSearchEmail(data: SavedSearchEmailData): Promise<{ success: boolean; error?: string }> {
  const greeting = data.userName ? `Hi ${data.userName}` : 'Hi there'
  const count = data.vehicles.length
  const searchUrl = `${APP_URL}/saved-searches/${data.searchId}`

  const vehicleCards = data.vehicles.slice(0, 10).map(v => `
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;margin:8px 0;">
      <div style="display:flex;gap:12px;align-items:center;">
        ${v.imageUrl ? `<img src="${v.imageUrl}" alt="" style="width:80px;height:60px;object-fit:cover;border-radius:4px;" />` : ''}
        <div>
          <a href="${APP_URL}/vehicles/${v.id}" style="font-weight:600;color:#1e40af;text-decoration:none;">${v.title}</a>
          <p style="margin:2px 0;color:#64748b;font-size:13px;">Lot #${v.lotNumber}</p>
          ${v.currentBid !== null ? `<p style="margin:2px 0;font-weight:600;">${formatCurrency(v.currentBid)}</p>` : ''}
          <p style="margin:2px 0;color:#64748b;font-size:12px;">
            ${[v.damageType, v.locationState].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
    </div>
  `).join('')

  const moreText = count > 10 ? `<p style="color:#64748b;">...and ${count - 10} more</p>` : ''

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: `🚗 ${count} new vehicle${count !== 1 ? 's' : ''} matching "${data.searchName}"`,
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
          <h2 style="color:#1e40af;">🚗 New Matches Found</h2>
          <p>${greeting},</p>
          <p><strong>${count}</strong> new vehicle${count !== 1 ? 's' : ''} match${count === 1 ? 'es' : ''} your saved search "<strong>${data.searchName}</strong>".</p>
          
          ${vehicleCards}
          ${moreText}
          
          <a href="${searchUrl}" style="display:inline-block;background:#1e40af;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600;margin-top:16px;">
            View All Matches →
          </a>
          
          <p style="color:#94a3b8;font-size:12px;margin-top:32px;">
            You're receiving this because you enabled notifications for this saved search.
            <a href="${APP_URL}/settings/searches" style="color:#94a3b8;">Manage searches</a>
          </p>
        </div>
      `,
    })
    return { success: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error(`[notifications] Failed to send saved search email to ${data.to}:`, message)
    return { success: false, error: message }
  }
}
