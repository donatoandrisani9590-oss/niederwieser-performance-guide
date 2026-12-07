// Zwischenstand je Ziel, messbare Ziele und Status der Entwicklungsmaßnahmen.
//
// NEUE, OPTIONALE FELDER (Freigabe des Auftraggebers vom 30.11.2026), alle auf oberster Ebene der Unterlage:
//   Zielvereinbarung: goalMeasures  { [Ziel-Kennung]: { unit, start, target } }
//                     goalCheckins  [ { goalId, at, by, byUid, light, value?, note } ]   (nur anhängen)
//   Beurteilung:      measureStatus { [Maßnahmen-Kennung]: { state, followUp, note, at, by } }
// Vorhandene Felder werden nicht angefasst (Ziele, Gewichtung, Status, Versionen, updatedAt bleiben, wie sie sind).
// Fehlen die Felder, verhält sich alles wie vorher. Die bisherige App liest sie nicht und lässt sie beim Speichern stehen.
import type { AppraisalDoc } from './placement.ts'

export type Light = 'green' | 'amber' | 'red'
export const LIGHTS: Light[] = ['green', 'amber', 'red']
export interface GoalMeasure { unit: string; start: number; target: number }
export interface Checkin { goalId: string; at: string; by: string; byUid: string; light: Light; value?: number; note: string }
export interface GoalRow { id: string; name: string; weight: number; target: string; measure: GoalMeasure | null; last: Checkin | null; history: Checkin[]; pct: number | null }

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** Zahl aus einer Eingabe („12,5“ oder „12.5“). Null bei leer oder Unsinn. */
export function parseNumber(input: string): number | null {
  const s = String(input ?? '').trim().replace(/\s/g, '').replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export function goalMeasuresOf(doc: AppraisalDoc | null | undefined): Record<string, GoalMeasure> {
  const out: Record<string, GoalMeasure> = {}
  for (const [k, raw] of Object.entries(obj(doc?.goalMeasures))) {
    const m = obj(raw), start = num(m.start), target = num(m.target)
    if (start !== null && target !== null && start !== target) out[k] = { unit: String(m.unit || ''), start, target }
  }
  return out
}
/** Alle Zwischenstände, die neuesten zuerst. Kaputte Einträge werden übergangen, nie verändert. */
export function checkinsOf(doc: AppraisalDoc | null | undefined): Checkin[] {
  const list = Array.isArray(doc?.goalCheckins) ? (doc.goalCheckins as unknown[]) : []
  return list.map(obj).filter((c) => c.goalId !== undefined && typeof c.at === 'string' && LIGHTS.includes(c.light as Light))
    .map((c) => ({ goalId: String(c.goalId), at: String(c.at), by: String(c.by || ''), byUid: String(c.byUid || ''), light: c.light as Light, ...(num(c.value) !== null ? { value: num(c.value)! } : {}), note: String(c.note || '') }))
    .sort((a, b) => b.at.localeCompare(a.at))
}

/** Wie weit ist ein messbares Ziel? 0 % am Startwert, 100 % am Zielwert; auch bei Zielen, die sinken sollen. */
export function progressPct(m: GoalMeasure, value: number): number {
  return Math.round(Math.max(0, Math.min(200, ((value - m.start) / (m.target - m.start)) * 100)))
}

/** Die Ziele einer Zielvereinbarung mit Messgröße, letztem Zwischenstand und Verlauf. Nur benannte Ziele. */
export function goalRows(doc: AppraisalDoc | null | undefined): GoalRow[] {
  const goals = Array.isArray(doc?.goals) ? (doc.goals as Record<string, unknown>[]) : []
  const measures = goalMeasuresOf(doc), all = checkinsOf(doc)
  return goals.filter((g) => g && String(g.name || '').trim()).map((g, i) => {
    const id = String(g.id ?? i)
    const history = all.filter((c) => c.goalId === id)
    const measure = measures[id] || null
    const withValue = history.find((c) => c.value !== undefined)
    return { id, name: String(g.name), weight: parseFloat(String(g.weight)) || 0, target: String(g.target || ''), measure, last: history[0] || null, history, pct: measure && withValue ? progressPct(measure, withValue.value!) : null }
  })
}

/** Vorschlag für die Zielerreichung in der Beurteilung: der letzte gemessene Stand eines messbaren Ziels. */
export function suggestedAchievement(doc: AppraisalDoc | null | undefined, goalId: string | number): { pct: number; at: string; value: number } | null {
  const row = goalRows(doc).find((r) => r.id === String(goalId))
  const c = row?.history.find((x) => x.value !== undefined)
  return row && row.measure && c ? { pct: row.pct!, at: c.at, value: c.value! } : null
}

/** Änderung: Messgröße eines Ziels setzen oder (null) entfernen. Schreibt nur goalMeasures. */
export function measureUpdate(doc: AppraisalDoc, goalId: string, m: GoalMeasure | null): { goalMeasures: Record<string, unknown> } {
  const next = { ...obj(doc.goalMeasures) }
  if (m) next[goalId] = { unit: m.unit.trim().slice(0, 20), start: m.start, target: m.target }; else delete next[goalId]
  return { goalMeasures: next }
}
/** Änderung: einen Zwischenstand anhängen. Frühere Einträge bleiben unverändert stehen. */
export function checkinUpdate(doc: AppraisalDoc, entry: { goalId: string; light: Light; value?: number | null; note: string }, who: { uid: string; email?: string | null }, now = new Date()): { goalCheckins: unknown[] } {
  const old = Array.isArray(doc.goalCheckins) ? (doc.goalCheckins as unknown[]) : []
  const c: Checkin = { goalId: entry.goalId, at: now.toISOString(), by: who.email || '', byUid: who.uid, light: entry.light, note: entry.note.trim().slice(0, 1000) }
  if (typeof entry.value === 'number' && Number.isFinite(entry.value)) c.value = entry.value
  return { goalCheckins: [...old, c] }
}

// ---------- Entwicklungsmaßnahmen (aus der Beurteilung) ----------

export type MeasureState = 'open' | 'in_progress' | 'done' | 'dropped'
export const MEASURE_STATES: MeasureState[] = ['open', 'in_progress', 'done', 'dropped']
export interface MeasureInfo { state: MeasureState; followUp: string; note: string; at: string; by: string }
export interface MeasureRow { key: string; measure: string; responsible: string; deadline: string; info: MeasureInfo; due: boolean }

const DAY = /^\d{4}-\d{2}-\d{2}$/
export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Maßnahmen einer Beurteilung mit Status. Ohne Eintrag gilt „offen“. Wiedervorlage fällig: Datum erreicht und nicht erledigt/verworfen. */
export function measureRows(review: AppraisalDoc | null | undefined, now = new Date()): MeasureRow[] {
  const plan = Array.isArray(review?.devPlan) ? (review.devPlan as Record<string, unknown>[]) : []
  const stored = obj(review?.measureStatus), today = dayOf(now)
  return plan.map((d, i) => ({ d, i })).filter(({ d }) => d && String(d.measure || '').trim()).map(({ d, i }) => {
    const key = String(d.id ?? i), s = obj(stored[key])
    const state = MEASURE_STATES.includes(s.state as MeasureState) ? (s.state as MeasureState) : 'open'
    const followUp = DAY.test(String(s.followUp || '')) ? String(s.followUp) : ''
    return { key, measure: String(d.measure), responsible: String(d.responsible || ''), deadline: String(d.deadline || ''), info: { state, followUp, note: String(s.note || ''), at: String(s.at || ''), by: String(s.by || '') }, due: !!followUp && followUp <= today && (state === 'open' || state === 'in_progress') }
  })
}
/** Änderung: Status, Wiedervorlage und Notiz einer Maßnahme. Schreibt nur measureStatus. */
export function measureStatusUpdate(review: AppraisalDoc, key: string, v: { state: MeasureState; followUp: string; note: string }, by: string, now = new Date()): { measureStatus: Record<string, unknown> } {
  return { measureStatus: { ...obj(review.measureStatus), [key]: { state: v.state, followUp: DAY.test(v.followUp) ? v.followUp : '', note: v.note.trim().slice(0, 1000), at: now.toISOString(), by } } }
}

/** Fällige Wiedervorlagen je Mitarbeiter (aus der jeweils letzten abgeschlossenen Beurteilung). */
export function dueFollowUps<M extends { id: string }>(members: M[], docs: AppraisalDoc[], now = new Date()): { member: M; measures: string[] }[] {
  return members.map((member) => {
    const review = docs.filter((d) => d.employeeId === member.id && d.type === 'review' && d.status === 'completed').sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0]
    return { member, measures: measureRows(review, now).filter((r) => r.due).map((r) => r.measure) }
  }).filter((x) => x.measures.length > 0)
}
