// Nachträgliche Änderung einer freigegebenen Beurteilung (Wunsch der Führungskräfte, Entscheidungen des Auftraggebers
// vom 21.12.2026): Die Führungskraft gibt eine geänderte, abgeschlossene Beurteilung erneut frei. Der Mitarbeiter sieht
// danach, was sich gegenüber der bisher freigegebenen Fassung geändert hat (alt und neu), wann, von wem und warum, und kann
// frühere freigegebene Fassungen lesen. Reine Funktionen ohne DOM und ohne Speicherzugriff.
//
// Neue, optionale Felder an teamAppraisals (nur ergänzt, vorhandene Felder bleiben unverändert):
// - sharedChangedAt, sharedChangedBy, sharedChangedByName: letzte nachträgliche Freigabe
// - sharedHistory: Liste früherer freigegebener Fassungen { at, by, byName, reason, prevAt, prev, changes }
//   prev = die bis dahin freigegebene Lese-Fassung, changes = Unterschiede zur neuen Fassung (alt → neu)
//   prev ist leer, wenn die Änderung zusammen mit der ersten Freigabe kam (22.12.2026, domain/recompletion.ts)
// sharedWithEmployeeAt (erste Freigabe) und sharedSnapshot (jetzt die neue Fassung) behalten ihre Bedeutung.
import { topUpOf, topUpReasonOf } from './bonusTopUp.ts'
import type { AppraisalDoc } from './placement.ts'

type Rec = Record<string, unknown>
const obj = (v: unknown): Rec => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {})
const list = (v: unknown): Rec[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') as Rec[] : [])
/** Objekte unabhängig von der Reihenfolge ihrer Schlüssel vergleichen (die Datenbank sortiert sie, der Bogen nicht) */
const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v)
const s = (v: unknown) => (v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(sorted(v)))
const n = (v: unknown) => { const x = parseFloat(s(v)); return isNaN(x) ? 0 : x }

/** Mindestlänge der Begründung (wie bei der HR-Änderung und der Sonderaufstockung). */
export const CHANGE_REASON_MIN = 10
export const changeReasonOk = (reason: string) => reason.trim().length >= CHANGE_REASON_MIN

export type ChangeArea = 'goal' | 'gps' | 'core' | 'lead' | 'bonus' | 'topUp' | 'topUpReason' | 'text' | 'list' | 'other'
export interface ReviewChange {
  area: ChangeArea
  /** Ziel: Bezeichnung; Kompetenz: Kennung; Text und Liste: Feldname */
  key: string
  /** Bei Zielen: welche Angabe (achievement, weight, name, target, comment); bei Kompetenzen: rating oder comment */
  field?: string
  from: string
  to: string
}

/** Textfelder der Beurteilung (formData), die der Mitarbeiter in der Lese-Fassung sieht. */
export const TEXT_FIELDS = ['strengths1', 'strengths2', 'development1', 'development2', 'careerComment', 'wishesNextYear', 'feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6', 'feedbackQ7', 'feedbackManager'] as const
const LIST_FIELDS = ['devPlan', 'devGoals', 'careerChecks'] as const
/** Verwaltungsfelder, die keine inhaltliche Änderung sind */
const META = new Set(['id', 'updatedAt', 'lastModified', 'lastModifiedAt', 'lastModifiedBy', 'lastModifiedByName', 'versionHistory', 'sharedSnapshot', 'sharedHistory', 'sharedWithEmployee', 'sharedWithEmployeeAt', 'sharedWithEmployeeBy', 'sharedEmployeeEmail', 'sharedRevokedAt', 'sharedRevokedBy', 'sharedChangedAt', 'sharedChangedBy', 'sharedChangedByName', 'employeeAcknowledgedAt', 'employeeAcknowledgedBy', 'completedAt', 'completedBy', 'hrChangeReason', 'hrChangedAt', 'hrChangedBy', 'lastEditedAt', 'lastEditedBy', 'savedAt', 'createdAt', 'status', 'type', 'userId', 'managerId', 'ratedLevels'])

// Vorgabewerte des Bogens (22.12.2026): Fehlt in einer alten Unterlage ein Feld, trägt der Bogen beim Speichern seinen
// Vorgabewert ein (Bewertung 3, leere Maßnahme, „nein“, Name der Führungskraft). Das hat niemand geändert und zählt nicht.
const DEFAULT_RATING = 3
const AUTO_FILLED = new Set(['managerName', 'manager', 'date', 'period', 'employeeId'])
/** Name und Position kommen beim Speichern aus dem Mitarbeiter-Eintrag. Ändern sie sich dort, ist das keine Änderung der Beurteilung. */
const MASTER_DATA = ['employeeName', 'employee', 'position']
/** Aus Zielen und Kompetenzen berechnet: Die Änderung steht schon beim Ziel, bei der Kompetenz und beim GPS */
const DERIVED = ['wasScore', 'wieCoreScore', 'wieLeaderScore', 'finalGPS']
const blank = (v: unknown) => !v || (Array.isArray(v) && v.length === 0)
const textOf = (key: string, v: unknown) => (key === 'feedbackQ7' && !n(v) ? '' : s(v))
/** Listen ohne leere Zeilen; angekreuzte Zielvorstellungen als Nummern */
const listOf = (key: string, v: unknown) => (key === 'careerChecks' ? s((Array.isArray(v) ? v : []).flatMap((on, i) => (on ? [i] : []))) : s(list(v).filter((row) => Object.entries(row).some(([k, x]) => k !== 'id' && k !== 'category' && s(x)))))

function scoreChanges(area: 'core' | 'lead', a: Rec, b: Rec, ac: Rec, bc: Rec, out: ReviewChange[]) {
  for (const id of [...new Set([...Object.keys(a), ...Object.keys(b)])]) if (n(a[id]) !== n(b[id]) && !(a[id] === undefined && n(b[id]) === DEFAULT_RATING)) out.push({ area, key: id, field: 'rating', from: n(a[id]) ? String(n(a[id])) : '', to: n(b[id]) ? String(n(b[id])) : '' })
  for (const id of [...new Set([...Object.keys(ac), ...Object.keys(bc)])]) if (s(ac[id]) !== s(bc[id])) out.push({ area, key: id, field: 'comment', from: s(ac[id]), to: s(bc[id]) })
}

/**
 * Was hat sich zwischen der bisher freigegebenen Fassung (prev) und dem neuen Stand (next) geändert? Reihenfolge wie in der
 * Lese-Fassung: Ziele, GPS, Kompetenzen, Bonus und Sonderaufstockung, Texte, Listen. Eine Auszahlung wird nie verglichen
 * (der Mitarbeiter sieht keine Auszahlung, R3). Was sonst noch abweicht, steht als ein Eintrag „other“ am Ende.
 */
export function reviewChanges(prev: AppraisalDoc | Rec | null | undefined, next: AppraisalDoc | Rec | null | undefined): ReviewChange[] {
  const a = obj(prev), b = obj(next)
  const out: ReviewChange[] = []
  const ga = list(a.goals), gb = list(b.goals)
  for (let i = 0; i < Math.max(ga.length, gb.length); i++) {
    const x = ga[i] || {}, y = gb[i] || {}
    if (!s(x.name) && !s(y.name) && !n(x.achievement) && !n(y.achievement)) continue
    const key = s(y.name) || s(x.name) || `#${i + 1}`
    if (s(x.name) !== s(y.name)) out.push({ area: 'goal', key, field: 'name', from: s(x.name), to: s(y.name) })
    for (const f of ['weight', 'achievement'] as const) if (n(x[f]) !== n(y[f])) out.push({ area: 'goal', key, field: f, from: `${n(x[f])} %`, to: `${n(y[f])} %` })
    for (const f of ['target', 'comment'] as const) if (s(x[f]) !== s(y[f])) out.push({ area: 'goal', key, field: f, from: s(x[f]), to: s(y[f]) })
  }
  if (Math.abs(n(a.gpsScore) - n(b.gpsScore)) >= 0.005) out.push({ area: 'gps', key: 'gpsScore', from: n(a.gpsScore) ? n(a.gpsScore).toFixed(2) : '', to: n(b.gpsScore) ? n(b.gpsScore).toFixed(2) : '' })
  scoreChanges('core', obj(a.coreScores), obj(b.coreScores), obj(a.coreComments), obj(b.coreComments), out)
  // Führungskompetenzen zählen nur, wenn die Beurteilung (alt oder neu) mit Führungsverantwortung ist
  if (a.includeLeadership || b.includeLeadership) scoreChanges('lead', obj(a.leaderScores), obj(b.leaderScores), obj(a.leaderComments), obj(b.leaderComments), out)
  const fa = obj(a.formData), fb = obj(b.formData)
  if (n(fa.plannedBonus) !== n(fb.plannedBonus)) out.push({ area: 'bonus', key: 'plannedBonus', from: n(fa.plannedBonus) ? String(Math.round(n(fa.plannedBonus))) : '', to: n(fb.plannedBonus) ? String(Math.round(n(fb.plannedBonus))) : '' })
  if (topUpOf(fa) !== topUpOf(fb)) out.push({ area: 'topUp', key: 'bonusTopUp', from: topUpOf(fa) ? String(topUpOf(fa)) : '', to: topUpOf(fb) ? String(topUpOf(fb)) : '' })
  if (topUpReasonOf(fa).trim() !== topUpReasonOf(fb).trim()) out.push({ area: 'topUpReason', key: 'bonusTopUpReason', from: topUpReasonOf(fa).trim(), to: topUpReasonOf(fb).trim() })
  for (const k of TEXT_FIELDS) if (textOf(k, fa[k]) !== textOf(k, fb[k])) out.push({ area: 'text', key: k, from: textOf(k, fa[k]), to: textOf(k, fb[k]) })
  for (const k of LIST_FIELDS) if (listOf(k, a[k]) !== listOf(k, b[k])) out.push({ area: 'list', key: k, from: '', to: '' })
  // Alles andere: nur ein Hinweis, damit keine Änderung unsichtbar bleibt
  const covered = new Set(['goals', 'gpsScore', 'coreScores', 'coreComments', 'leaderScores', 'leaderComments', 'formData', ...DERIVED, ...MASTER_DATA, ...LIST_FIELDS])
  const coveredFd = new Set(['plannedBonus', 'bonusTopUp', 'bonusTopUpReason', ...MASTER_DATA, ...TEXT_FIELDS])
  const differs = (x: Rec, y: Rec, skip: Set<string>) => [...new Set([...Object.keys(x), ...Object.keys(y)])].some((k) => !skip.has(k) && !META.has(k)
    && (blank(x[k]) ? '' : s(x[k])) !== (blank(y[k]) ? '' : s(y[k])) && !(AUTO_FILLED.has(k) && blank(x[k])))
  if (differs(a, b, covered) || differs(fa, fb, coveredFd)) out.push({ area: 'other', key: 'other', from: '', to: '' })
  return out
}

/** Hat der Mitarbeiter die aktuelle Fassung schon bestätigt? (Kenntnisnahme nach der letzten Freigabe) */
export function acknowledgedCurrent(doc: AppraisalDoc | Rec | null | undefined): boolean {
  const d = obj(doc), ack = s(d.employeeAcknowledgedAt)
  return !!ack && ack >= (s(d.sharedChangedAt) || s(d.sharedWithEmployeeAt))
}

/** Die Lese-Fassung eines Stands (wie bei der ersten Freigabe): ohne Verlauf, frühere Fassungen und Kennung. */
export function readCopy(doc: AppraisalDoc | Rec): Rec {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- gehören nicht in die Lese-Fassung
  const { versionHistory, sharedSnapshot, sharedHistory, id, ratedLevels, ...rest } = doc as Rec
  return JSON.parse(JSON.stringify(rest))
}

export interface SharedHistoryEntry { at: string; by: string; byName: string; reason: string; prevAt: string; prev: Rec; changes: ReviewChange[]
  /** Kenntnisnahme der bisherigen Fassung durch den Mitarbeiter (falls schon bestätigt), damit sie nicht verloren geht */
  prevAcknowledgedAt?: string }

/** Frühere freigegebene Fassungen, älteste zuerst; ungültige Einträge fallen weg. */
export function sharedHistoryOf(doc: AppraisalDoc | Rec | null | undefined): SharedHistoryEntry[] {
  return list(obj(doc).sharedHistory).map((e) => ({
    at: s(e.at), by: s(e.by), byName: s(e.byName), reason: s(e.reason), prevAt: s(e.prevAt), prev: obj(e.prev), prevAcknowledgedAt: s(e.prevAcknowledgedAt) || undefined,
    changes: list(e.changes).map((c) => ({ area: s(c.area) as ChangeArea, key: s(c.key), field: s(c.field) || undefined, from: s(c.from), to: s(c.to) })),
  })).filter((e) => e.at)
}

/** Sieht der Mitarbeiter eine Lese-Fassung? „Freigegeben“ ohne Lese-Fassung zeigt ihm nichts (data/myArea.ts). */
export const isReleased = (doc: AppraisalDoc | Rec | null | undefined): boolean => obj(doc).sharedWithEmployee === true && Object.keys(obj(obj(doc).sharedSnapshot)).length > 0

/** Darf die Führungskraft die Änderung erneut freigeben? Abgeschlossen, schon freigegeben, Lese-Fassung vorhanden, etwas geändert. */
export function canReshare(doc: AppraisalDoc | Rec | null | undefined): boolean {
  const d = obj(doc)
  if (s(d.type) !== 'review' || d.status !== 'completed' || !isReleased(d)) return false
  return reviewChanges(obj(d.sharedSnapshot), d).length > 0
}

/**
 * Felder für „Änderung freigeben“. sharedWithEmployee und sharedWithEmployeeAt (erste Freigabe) bleiben, wie sie sind.
 * Die bisherige Lese-Fassung wandert mit den Unterschieden in sharedHistory (angehängt, nie überschrieben).
 */
export function reshareUpdate(doc: AppraisalDoc | Rec, by: string, byName: string, reason: string, now = new Date()): Rec {
  const d = obj(doc)
  const prev = obj(d.sharedSnapshot)
  const next = readCopy(d)
  const iso = now.toISOString()
  const prevAt = s(d.sharedChangedAt) || s(d.sharedWithEmployeeAt)
  const entry: SharedHistoryEntry = { at: iso, by, byName, reason: reason.trim(), prevAt, prev, changes: reviewChanges(prev, next) }
  // Kenntnisnahme nur festhalten, wenn sie zur bisherigen Fassung gehört (nach deren Freigabe bestätigt)
  const ack = s(d.employeeAcknowledgedAt)
  if (ack && ack >= prevAt) entry.prevAcknowledgedAt = ack
  const history = list(d.sharedHistory)
  return { sharedSnapshot: next, sharedChangedAt: iso, sharedChangedBy: by, sharedChangedByName: byName, sharedHistory: [...history, JSON.parse(JSON.stringify(entry))] }
}
