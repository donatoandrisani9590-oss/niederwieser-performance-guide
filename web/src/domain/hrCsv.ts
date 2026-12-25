// CSV-Export der HR-Liste: dieselben Spalten, dieselbe Reihenfolge und dieselbe Absicherung für Excel wie in der
// bisherigen App (index.html, HR-Dashboard „Export“). Zahlen mit Dezimalkomma (Englisch: Punkt), auf zwei Stellen;
// Texte, die mit = + - @ beginnen, bekommen ein Hochkomma davor, damit Excel sie nicht als Formel ausführt.
import type { AppraisalDoc } from './placement.ts'

export interface CsvLabels { headers: string[]; self: string; selfPdf: string; goals: string; done: string; pdf: string; draft: string }
type Rec = Record<string, unknown>
const rec = (v: unknown): Rec => (v && typeof v === 'object' ? (v as Rec) : {})
const filled = (o: unknown) => !!o && typeof o === 'object' && Object.keys(o as object).length > 0
const flat = (v: unknown) => String(v || '').replace(/[\n\r]+/g, ' ')
const day = (v: unknown) => (v ? new Date(String(v)).toLocaleDateString('de-DE') : '')
const r2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100

export function csvRow(a: AppraisalDoc, l: CsvLabels): unknown[] {
  const selfRow = /^self/.test(String(a.type || ''))
  const core = rec(filled(a.coreScores) ? a.coreScores : selfRow && filled(a.selfCoreScores) ? a.selfCoreScores : a.coreScores)
  const lead = rec(filled(a.leaderScores) ? a.leaderScores : selfRow && filled(a.selfLeaderScores) ? a.selfLeaderScores : a.leaderScores)
  const fd = rec(a.formData), t = a.type
  return [
    a.employeeName || fd.employee || '', fd.position || a.position || '', fd.manager || '',
    t === 'self' || t === 'self_assessment' || t === 'self-reflection' || t === 'self_assessment_standalone' ? l.self : t === 'self_pdf' ? l.selfPdf : t === 'goals' ? l.goals : 'Review',
    a.status === 'completed' ? l.done : a.status === 'pdf_uploaded' ? l.pdf : l.draft,
    a.gpsScore || (selfRow ? a.finalGPS : '') || '', a.wasScore || '', a.wieCoreScore || '', a.wieLeaderScore || a.wieLeadScore || '',
    core.fach || core.c1 || '', core.komm || core.c2 || '', core.prob || core.c3 || '', core.adapt || core.c4 || '', core.orga || core.c5 || '',
    lead.lead || lead.l1 || '', lead.strat || lead.l2 || '', lead.decide || lead.l3 || '', lead.exec || lead.l4 || '', lead.stake || lead.l5 || '',
    flat(fd.strengths1), flat(fd.strengths2), flat(fd.careerComment), flat(fd.wishesNextYear), flat(fd.feedbackManager), day(a.createdAt), day(a.updatedAt),
  ]
}
export function csvCell(val: unknown, english: boolean): string {
  if (val === null || val === undefined) return ''
  if (typeof val === 'number') return Number.isFinite(val) ? String(r2(val)).replace('.', english ? '.' : ',') : ''
  let str = String(val)
  if (/^[=+\-@\t\r]/.test(str)) str = "'" + str
  return str.includes(';') || str.includes('"') || str.includes('\n') ? '"' + str.replace(/"/g, '""') + '"' : str
}
export const hrCsv = (docs: AppraisalDoc[], l: CsvLabels, english: boolean) => '﻿' + l.headers.map((h) => csvCell(h, english)).join(';') + '\n' + docs.map((a) => csvRow(a, l).map((c) => csvCell(c, english)).join(';')).join('\n')

/** Kennzahlen über der Liste. */
export function hrKpis(docs: AppraisalDoc[]) {
  const reviews = docs.filter((a) => a.type === 'review' || !a.type)
  const done = reviews.filter((a) => a.status === 'completed'), scored = done.filter((a) => Number(a.gpsScore) > 0)
  return { docs: docs.length, reviewsDone: done.length, drafts: docs.filter((a) => a.status === 'draft').length, avgGps: scored.length ? scored.reduce((s, a) => s + Number(a.gpsScore), 0) / scored.length : null }
}
