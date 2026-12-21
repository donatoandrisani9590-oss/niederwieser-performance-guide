'use client'
// KI-Assistent, Browser-Teil: fragt nur die eigene Route /api/ki. Der Browser ruft Anthropic nie direkt auf und
// kennt keinen Schlüssel. Konzept: docs/konzept/KI-ASSISTENT.md.
import { useEffect, useState } from 'react'
import { firebase, IS_LIVE } from './firebase'
import { isReadOnly, serverGet, serverPost, ServerError } from './write'

export type KiMode = 'write' | 'copilot' | 'coach' | 'compare'
export type KiAnswer = { text: string; truncated: boolean }
/** Höchstlänge der Eingabe je Funktion (wie auf dem Server; der Server prüft selbst noch einmal). */
export const KI_MAX: Record<KiMode, number> = { write: 12000, copilot: 120000, coach: 60000, compare: 60000 }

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

type KiBody = { mode: KiMode; text: string; context?: string; names?: string[]; lang: string }
/**
 * Fragt die KI. Mit onText läuft die Antwort mit: onText bekommt jeweils den ganzen bisherigen Text. Antwortet der
 * Server in einem Stück (ältere Fassung, Fehler vor dem Aufruf), wird das genauso verstanden. signal bricht eine
 * mitlaufende Antwort ab; der Server beendet dann auch seinen Aufruf.
 */
export async function askKi(body: KiBody, onText?: (soFar: string) => void, signal?: AbortSignal): Promise<KiAnswer> {
  signal?.throwIfAborted() // inzwischen angehalten, Seite verlassen oder abgemeldet: Es geht nichts mehr hinaus
  if (!onText) return serverPost('/api/ki', body) as unknown as Promise<KiAnswer>
  if (isReadOnly()) throw new ServerError('nw/read-only', 403)
  const user = firebase().auth.currentUser
  if (!user) throw new ServerError('nw/not-signed-in', 401)
  const res = await fetch('/api/ki', { method: 'POST', signal, cache: 'no-store', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (await user.getIdToken()) }, body: JSON.stringify({ ...body, stream: true }) })
  if (!res.ok || !res.body || !/ndjson/.test(res.headers.get('content-type') || '')) {
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new ServerError(String(data.code || 'nw/failed'), res.status)
    const answer = { text: String(data.text || ''), truncated: data.truncated === true }
    onText(answer.text)
    return answer
  }
  const reader = res.body.getReader(), dec = new TextDecoder()
  let rest = '', text = '', end: { truncated: boolean } | null = null
  const take = (line: string) => {
    if (!line.trim()) return
    const ev = JSON.parse(line) as { t?: string; done?: boolean; truncated?: boolean; error?: string }
    if (ev.error) throw new ServerError(ev.error, 502)
    if (typeof ev.t === 'string') { text += ev.t; onText(text) }
    if (ev.done) end = { truncated: ev.truncated === true }
  }
  for (;;) {
    const { done, value } = await reader.read()
    rest += dec.decode(value || new Uint8Array(), { stream: !done })
    const lines = rest.split('\n')
    rest = done ? '' : lines.pop() || ''
    for (const line of lines) take(line)
    if (done) break
  }
  // ohne Abschluss-Zeile ist die Verbindung abgebrochen: nicht als fertige Antwort ausgeben
  if (!end) throw new ServerError('nw/ki-failed', 502)
  return { text, truncated: (end as { truncated: boolean }).truncated }
}

export type KiReason = 'wrong' | 'unclear' | 'language' | 'length'
/** Rückmeldung zu einer Antwort. Es gehen nur Funktion, Sprache, Daumen und Grund hinaus, kein Inhalt. */
export const sendKiFeedback = (body: { vote: 'up' | 'down'; mode: KiMode; lang: string; reason?: KiReason }) => serverPost('/api/ki/feedback', body)
/** Auswertung der Rückmeldungen (nur HR). */
export type KiFeedbackSummary = { total: number; up: number; down: number; byMode: Record<string, { up: number; down: number }>; reasons: Record<string, number> }
export const loadKiFeedback = () => serverGet('/api/ki/feedback').then((r) => r.summary as KiFeedbackSummary)
