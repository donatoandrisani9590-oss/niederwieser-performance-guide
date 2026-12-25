// Änderung begründen und informieren, direkt beim erneuten Abschließen (freigegeben am 22.12.2026,
// docs/konzept/AENDERUNG-BEGRUENDEN.md). Entscheidet, ob beim Abschließen nach dem Grund gefragt wird, was in der Liste
// steht und welche Freigabe-Felder zusammen mit der Beurteilung geschrieben werden. Reine Funktionen ohne DOM und
// ohne Speicherzugriff.
import { shareUpdate } from './memberActions.ts'
import type { AppraisalDoc, MemberDoc } from './placement.ts'
import { canReshare, isReleased, readCopy, reshareUpdate, reviewChanges, type ReviewChange, type SharedHistoryEntry } from './reviewChanges.ts'

type Rec = Record<string, unknown>
const isMap = (v: unknown): v is Rec => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype
const versions = (doc: Rec): Rec[] => (Array.isArray(doc.versionHistory) ? (doc.versionHistory as unknown[]).filter(isMap) : [])

/** Der Stand nach dem Speichern: wie „merge“ in der Datenbank (Gruppen zusammengeführt, Listen ersetzt, Fremdes bleibt). */
export function mergedDoc<T extends Rec>(stored: Rec | null | undefined, saved: T): T {
  const out: Rec = { ...(stored || {}) }
  for (const [k, v] of Object.entries(saved)) out[k] = isMap(v) && isMap(out[k]) ? mergedDoc(out[k] as Rec, v) : v
  return out as T
}

/** Die letzte abgeschlossene Fassung; null, wenn die Beurteilung noch nie abgeschlossen war (oder das nicht bekannt ist). */
export function completedBase(doc: AppraisalDoc | null | undefined): AppraisalDoc | null {
  if (!doc) return null
  if (doc.status === 'completed') return doc
  const v = versions(doc).find((x) => x.savedStatus === 'completed')
  if (!v) return null
  const base: AppraisalDoc = { ...doc, status: 'completed' }
  for (const k of ['goals', 'coreScores', 'coreComments', 'leaderScores', 'leaderComments', 'formData', 'careerChecks', 'devPlan', 'gpsScore']) if (v[k] !== undefined && v[k] !== null) base[k] = v[k]
  return base
}

/** inform: freigegeben, der Mitarbeiter wird informiert. choose: noch nicht freigegeben, die Führungskraft entscheidet. note: nur begründen. */
export type RecompletionMode = 'inform' | 'choose' | 'note'
export interface Recompletion { mode: RecompletionMode; changes: ReviewChange[]; shared: boolean }

/**
 * Wird mit diesem Abschließen eine schon einmal abgeschlossene Beurteilung geändert? Null heißt: abschließen wie bisher.
 * Die zuständige Führungskraft sieht bei einer freigegebenen Beurteilung den Unterschied zur Lese-Fassung des
 * Mitarbeiters (also auch, was andere inzwischen geändert haben), sonst den zur letzten abgeschlossenen Fassung.
 */
export function recompletion(stored: AppraisalDoc | null, next: AppraisalDoc, who: { supervisor: boolean; email: boolean }): Recompletion | null {
  const shared = isReleased(stored)
  const base = shared && who.supervisor ? (stored!.sharedSnapshot as Rec) : completedBase(stored)
  if (!base) return null
  const changes = reviewChanges(base, mergedDoc(stored, next))
  if (!changes.length) return null
  return { mode: !who.supervisor ? 'note' : shared ? 'inform' : who.email ? 'choose' : 'note', changes, shared }
}

export type ReleaseMode = 'inform' | 'first'

/**
 * Freigabe-Felder zum Abschließen, berechnet aus dem Stand auf dem Server (stored) und dem, was gerade gespeichert wird.
 * Null heißt: nichts freigeben. Wurde die Freigabe inzwischen zurückgenommen, gibt „informieren“ sie nicht heimlich
 * wieder; ist sie inzwischen da, wird aus der ersten Freigabe eine erneute (die bisherige Fassung bleibt lesbar).
 * Erste Freigabe: Der Eintrag in sharedHistory nennt Änderung und Begründung, aber nicht die nie freigegebene Fassung.
 */
export function releaseUpdate(stored: AppraisalDoc, saved: AppraisalDoc, mode: ReleaseMode, member: MemberDoc, by: { email: string; name: string }, reason: string, now = new Date()): Rec | null {
  const doc = mergedDoc(stored, saved)
  if (isReleased(stored)) return canReshare(doc) ? reshareUpdate(doc, by.email, by.name, reason, now) : null
  if (mode !== 'first' || doc.status !== 'completed' || !String(member.email || '').trim()) return null
  const base = completedBase(stored)
  const entry: SharedHistoryEntry = { at: now.toISOString(), by: by.email, byName: by.name, reason: reason.trim(), prevAt: '', prev: {}, changes: base ? reviewChanges(base, doc) : [] }
  const history = Array.isArray(doc.sharedHistory) ? (doc.sharedHistory as unknown[]) : []
  return { ...shareUpdate(member, doc, true, by.email, now), sharedSnapshot: readCopy(doc), sharedHistory: [...history, JSON.parse(JSON.stringify(entry))] }
}

/** Begründung einer Änderung seit der letzten Freigabe (von Mitbeurteilenden), als Vorschlag für „Änderung freigeben“. HR-Begründungen nie. */
export function pendingReason(doc: AppraisalDoc | null | undefined): string {
  if (!doc) return ''
  const since = String(doc.sharedChangedAt || doc.sharedWithEmployeeAt || '')
  const v = versions(doc).find((x) => isMap(x.changeNote) && String(x.savedAt || '') > since)
  return v ? String((v.changeNote as Rec).reason || '') : ''
}
