'use client'
// Glocke, Browser-Teil (Auftrag des Auftraggebers vom 07.12.2026): fragt nur die eigene Route /api/mitteilungen.
// Schalter: NEXT_PUBLIC_NW_GLOCKE=on, im Teststand auch der Browser-Schlüssel nw_web_glocke (nur ohne echte Daten).
// Standardmäßig aus; in der Leseprobe immer aus (dort wird nichts gemerkt).
import { IS_LIVE } from './firebase'
import { isReadOnly, serverGet, serverPost } from './write'
import type { Notice } from '@/domain/notices'

const testFlag = () => { try { return typeof window !== 'undefined' && window.sessionStorage.getItem('nw_web_glocke') === '1' } catch { return false } }
export const bellOn = () => (process.env.NEXT_PUBLIC_NW_GLOCKE === 'on' || (!IS_LIVE && testFlag())) && !isReadOnly()

export async function loadNotices(): Promise<{ seenAt: string; items: Notice[] }> {
  const r = await serverGet('/api/mitteilungen')
  return { seenAt: String(r.seenAt || ''), items: Array.isArray(r.items) ? (r.items as Notice[]) : [] }
}
export const markNoticesSeen = () => serverPost('/api/mitteilungen', { action: 'seen' })

/**
 * Teilen begonnen oder beendet melden, NACHDEM die App sharedWith geschrieben hat. Bei ausgeschalteter Glocke
 * passiert nichts. Ein Fehler hier ändert nichts am Teilen selbst (das ist schon gespeichert), er wird nur vermerkt.
 */
export function reportShare(kind: 'share_ended' | 'share_started', memberId: string, emails: string[]): void {
  if (!bellOn() || emails.length === 0) return
  void serverPost('/api/mitteilungen', { action: kind, memberId, emails }).catch((err) => console.warn('Mitteilung nicht gesendet:', err))
}
