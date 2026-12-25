// Wer hat was eingetragen (neu, 02.12.2026): Bei geteilten Mitarbeitern arbeiten mehrere Führungskräfte am selben
// Beurteilungsbogen. Je Feld wird festgehalten, wer es zuletzt geändert hat. Das liegt in einer eigenen Sammlung
// (appraisalAuthors/<Kennung der Beurteilung>), nicht in der Beurteilung selbst: Die beurteilte Person liest ihre
// freigegebene Beurteilung, aber nie, wer was eingetragen hat. An der Beurteilung ändert sich dadurch nichts.
import type { ReviewState } from './documents'

export interface FieldAuthor { by: string; name: string; at: string }
export type FieldAuthors = Record<string, FieldAuthor>

// bonusTopUp und bonusTopUpReason: Sonderaufstockung (07.12.2026), damit festgehalten ist, wer sie eingetragen hat
const TEXT_FIELDS = ['strengths1', 'strengths2', 'careerComment', 'wishesNextYear', 'feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6', 'feedbackQ7', 'bonusTopUp', 'bonusTopUpReason'] as const
// Leerwerte zählen nicht als Unterschied ('' / 0 / false / fehlend), Leerzeichen am Rand auch nicht
const clean = (v: unknown): unknown => {
  if (v == null || v === '' || v === 0 || v === false) return null
  if (typeof v === 'string') { const t = v.trim(); return t === '' ? null : /^-?\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) || null : t }
  if (Array.isArray(v)) { const a = v.map(clean); return a.every((x) => x === null) ? null : a }
  if (typeof v === 'object') { const o: Record<string, unknown> = {}; for (const k of Object.keys(v as object).sort()) { if (k === 'id') continue; const c = clean((v as Record<string, unknown>)[k]); if (c !== null) o[k] = c } return Object.keys(o).length ? o : null }
  return v
}

/** Die Felder des Bogens als flache Liste Schlüssel → Wert (nur das, was eine Führungskraft einträgt). */
export function trackedValues(s: ReviewState): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  const fd = s.formData as unknown as Record<string, unknown>
  for (const k of TEXT_FIELDS) out['fd:' + k] = clean(fd[k])
  for (const c of s.core) { out['core:' + c.id] = clean(c.rating); out['coreNote:' + c.id] = clean(c.comment) }
  if (s.isLeader) for (const c of s.lead) { out['lead:' + c.id] = clean(c.rating); out['leadNote:' + c.id] = clean(c.comment) }
  for (const g of s.goals) out['goal:' + String(g.id)] = clean({ name: g.name, weight: g.weight, achievement: g.achievement, comment: g.comment })
  out.devPlan = clean(s.devPlan.map((d) => ({ measure: d.measure, responsible: d.responsible, deadline: d.deadline })))
  out.career = clean(s.careerChecks)
  return out
}

/** Schlüssel der Felder, die sich zwischen dem geöffneten und dem gespeicherten Stand geändert haben. */
export function changedKeys(before: ReviewState, after: ReviewState): string[] {
  const a = trackedValues(before), b = trackedValues(after)
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k] ?? null) !== JSON.stringify(b[k] ?? null)).sort()
}

/** Trägt für die geänderten Felder die speichernde Person ein; alle anderen Einträge bleiben stehen. */
export function nextAuthors(prev: FieldAuthors, keys: string[], who: { email?: string | null; name?: string | null }, now = new Date()): FieldAuthors {
  if (keys.length === 0) return prev
  const entry: FieldAuthor = { by: String(who.email || '').toLowerCase(), name: String(who.name || '').trim() || String(who.email || ''), at: now.toISOString() }
  const out = { ...prev }
  for (const k of keys) out[k] = entry
  return out
}

/** Wer hat mitgewirkt: je Person die Zahl der Felder und der letzte Zeitpunkt, die meisten Felder zuerst. */
export function contributors(authors: FieldAuthors): { by: string; name: string; fields: number; last: string }[] {
  const map = new Map<string, { by: string; name: string; fields: number; last: string }>()
  for (const a of Object.values(authors)) {
    if (!a || !a.by) continue
    const c = map.get(a.by) || { by: a.by, name: a.name || a.by, fields: 0, last: '' }
    c.fields++; if (a.at > c.last) { c.last = a.at; c.name = a.name || c.name }
    map.set(a.by, c)
  }
  return [...map.values()].sort((x, y) => y.fields - x.fields || x.name.localeCompare(y.name))
}
