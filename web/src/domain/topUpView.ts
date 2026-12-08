// Sonderaufstockung P1: Aufstockung je Person, für die Anzeige in der Gehaltsrunde. Reine Funktionen, nur lesen.
//
// Je Person zählt dieselbe Beurteilung, aus der „Aus Beurteilungen übernehmen“ den GPS nimmt (importFromReviews in
// salary.ts): Beurteilung (type 'review' oder ohne Typ) mit GPS über 0, Name normalisiert, abgeschlossene vor Entwürfen,
// sonst die zuletzt geänderte; bei Gleichstand die zuerst gelesene. importFromReviews bleibt, wie es ist; die Regel steht
// hier ein zweites Mal, und topUpView.test.ts prüft beide gegeneinander. Trägt diese Beurteilung keine Aufstockung, ist
// der Betrag 0; eine ältere Beurteilung springt nicht ein (die Aufstockung ist einmalig und gehört zu ihrer Beurteilung).
import { topUpOf, topUpReasonOf } from './bonusTopUp.ts'
import { cycleYear, type AppraisalDoc } from './placement.ts'

export interface TopUpEntry {
  /** Beurteilung, aus der die Werte stammen */
  id: string
  /** Name, wie er in dieser Beurteilung steht */
  name: string
  /** ganze Euro, 0 ohne Aufstockung */
  amount: number
  /** wie gespeichert, '' ohne */
  reason: string
  /** Beurteilungsjahr wie in der Team-Übersicht (cycleYear) */
  year: string
  /** gespeicherter Status, '' ohne */
  status: string
  done: boolean
}

/** Schlüssel zum Nachschlagen: wie importFromReviews den Namen vergleicht (klein, ohne Rand, Leerzeichen zusammengefasst). */
export const topUpNameKey = (n: unknown) => String(n || '').trim().toLowerCase().replace(/\s+/g, ' ')

const nameOf = (a: AppraisalDoc) => String(a.employeeName || (a.formData ? (a.formData as Record<string, unknown>).employee : '') || '')
const done = (a: AppraisalDoc) => (a.status === 'completed' ? 1 : 0)
const stamp = (a: AppraisalDoc) => String(a.updatedAt || a.createdAt || '')

/** Je Person (Schlüssel topUpNameKey) Betrag, Begründung, Jahr und Status aus der Beurteilung, die die Gehaltsrunde nimmt. */
export function topUpByName(appraisals: AppraisalDoc[]): Map<string, TopUpEntry> {
  const latest = new Map<string, AppraisalDoc>()
  for (const a of appraisals) {
    if (!((a.type === 'review' || !a.type) && Number(a.gpsScore) > 0)) continue
    const key = topUpNameKey(nameOf(a))
    if (!key) continue
    const prev = latest.get(key)
    if (!prev || done(a) - done(prev) > 0 || (done(a) === done(prev) && stamp(a) > stamp(prev))) latest.set(key, a)
  }
  const out = new Map<string, TopUpEntry>()
  for (const [key, a] of latest) {
    const fd = a.formData && typeof a.formData === 'object' ? (a.formData as Record<string, unknown>) : null
    out.set(key, { id: a.id, name: nameOf(a), amount: topUpOf(fd), reason: topUpReasonOf(fd), year: cycleYear(a), status: String(a.status || ''), done: a.status === 'completed' })
  }
  return out
}
