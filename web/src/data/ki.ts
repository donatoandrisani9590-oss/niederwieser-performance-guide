'use client'
// KI-Assistent, Browser-Teil: fragt nur die eigene Route /api/ki. Der Browser ruft Anthropic nie direkt auf und
// kennt keinen Schlüssel. Konzept: docs/konzept/KI-ASSISTENT.md.
import { useEffect, useState } from 'react'
import { IS_LIVE } from './firebase'
import { isReadOnly, serverGet, serverPost } from './write'

export type KiMode = 'write' | 'copilot' | 'coach'
export type KiAnswer = { text: string; truncated: boolean }
/** Höchstlänge der Eingabe je Funktion (wie auf dem Server; der Server prüft selbst noch einmal). */
export const KI_MAX: Record<KiMode, number> = { write: 4000, copilot: 60000, coach: 12000 }

/** Im Teststand lassen sich die Knöpfe für Prüfungen einschalten (Browser-Schlüssel nw_web_ki, nur ohne echte Daten). */
const testFlag = () => { try { return typeof window !== 'undefined' && window.sessionStorage.getItem('nw_web_ki') === '1' } catch { return false } }
/** Schalter der Oberfläche. In der Leseprobe bleibt die KI aus (dort wird nichts übernommen und nichts gezählt). */
export const kiUiOn = () => (process.env.NEXT_PUBLIC_NW_KI === 'on' || (!IS_LIVE && testFlag())) && !isReadOnly()

let asked: { uid: string; answer: Promise<boolean> } | null = null
/** Darf dieses Konto die KI nutzen? Der Server entscheidet (Schalter, Pilotliste, Schlüssel hinterlegt). */
export function useKiAllowed(uid: string | undefined): boolean {
  const [state, setState] = useState<{ uid: string; ok: boolean }>({ uid: '', ok: false })
  useEffect(() => {
    if (!uid || !kiUiOn()) return
    let alive = true
    if (!asked || asked.uid !== uid) asked = { uid, answer: serverGet('/api/ki').then((r) => r.ready === true).catch(() => false) }
    asked.answer.then((ok) => { if (alive) setState({ uid, ok }) })
    return () => { alive = false }
  }, [uid])
  return !!uid && state.uid === uid && state.ok
}

export const askKi = (body: { mode: KiMode; text: string; context?: string; names?: string[]; lang: string }) =>
  serverPost('/api/ki', body) as unknown as Promise<KiAnswer>
