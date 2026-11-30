// Kalibrierung: Kennzahlen, Verteilung, Stufen je Kompetenz und Hinweise für die Beurteilungen eines Jahres.
// Dieselben Regeln wie in der bisherigen App (index.html: renderTeamCalibration). Rechnet nichts um:
// GPS, WAS und WIE kommen so aus der Unterlage, wie sie gespeichert sind.
import { achievementToLevel, CORE_IDS, LEAD_IDS, RESULT_BANDS } from './gps.ts'
import { cycleYear, type AppraisalDoc } from './placement.ts'

export interface CalibrationRow { id: string; employeeId: string; name: string; gps: number; was: number | null; wie: number; status: string; leader: boolean; scores: Record<string, number> }
export type Warning =
  | { kind: 'killer'; name: string; gps: number; competency: 'komm' | 'lead' }
  | { kind: 'distribution'; percent: number; top: number; total: number }
  | { kind: 'level1'; name: string; gps: number }

const num = (v: unknown) => (typeof v === 'number' && v > 0 ? v : 0)
const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})

function wasOf(r: AppraisalDoc): number | null {
  if (num(r.wasScore)) return num(r.wasScore)
  const goals = (Array.isArray(r.goals) ? r.goals : []) as { weight?: number; achievement?: number }[]
  const valid = goals.filter((g) => Number(g.weight) > 0)
  if (valid.length === 0) return null
  let sum = 0, weight = 0
  for (const g of valid) { sum += achievementToLevel(g.achievement || 0) * (Number(g.weight) / 100); weight += Number(g.weight) / 100 }
  return weight > 0 ? sum / weight : null
}

export function calibration(appraisals: AppraisalDoc[], year: string) {
  const all = appraisals.filter((a) => (a.type === 'review' || !a.type) && cycleYear(a) === year)
  const withGps = all.filter((a) => num(a.gpsScore))
  const rows: CalibrationRow[] = withGps.map((r) => {
    const core = obj(r.coreScores), lead = obj(r.leaderScores)
    const scores: Record<string, number> = {}
    for (const id of CORE_IDS) if (num(core[id])) scores[id] = num(core[id])
    if (r.includeLeadership) for (const id of LEAD_IDS) if (num(lead[id])) scores[id] = num(lead[id])
    const wieCore = num(r.wieCoreScore), wieLead = num(r.wieLeaderScore)
    const wie = wieCore ? (r.includeLeadership && wieLead ? (wieCore + wieLead) / 2 : wieCore) : 0
    return { id: r.id, employeeId: String(r.employeeId || ''), name: String(r.employeeName || ''), gps: num(r.gpsScore), was: wasOf(r), wie, status: String(r.status || ''), leader: !!r.includeLeadership, scores }
  }).sort((a, b) => b.gps - a.gps || a.name.localeCompare(b.name, 'de'))

  const avg = (list: number[]) => (list.length ? list.reduce((s, v) => s + v, 0) / list.length : 0)
  const gps = rows.map((r) => r.gps)
  const mean = avg(gps)
  const stdDev = gps.length > 1 ? Math.sqrt(avg(gps.map((v) => (v - mean) ** 2))) : 0
  const stats = {
    reviews: all.length,
    completed: all.filter((a) => a.status === 'completed' && num(a.gpsScore)).length,
    drafts: all.filter((a) => a.status === 'draft' || !num(a.gpsScore)).length,
    avgGps: mean, stdDev,
    avgWas: avg(rows.map((r) => r.was).filter((v): v is number => v !== null && v > 0)),
    avgWie: avg(rows.map((r) => r.wie).filter((v) => v > 0)),
  }
  const distribution = RESULT_BANDS.map((b) => ({ level: b.level, count: rows.filter((r) => r.gps >= b.min && r.gps <= b.max + 0.0049).length })).reverse()

  const warnings: Warning[] = []
  // Stufe 1 bei Kommunikation oder Mitarbeiterführung verträgt sich nicht mit einem GPS über 2,5
  for (const r of rows) {
    if (r.gps <= 2.5) continue
    if (r.scores.komm === 1) warnings.push({ kind: 'killer', name: r.name, gps: r.gps, competency: 'komm' })
    if (r.leader && r.scores.lead === 1) warnings.push({ kind: 'killer', name: r.name, gps: r.gps, competency: 'lead' })
  }
  // Verteilung: erst ab fünf Beurteilungen aussagekräftig
  if (rows.length >= 5) {
    const top = rows.filter((r) => r.gps >= 4.5).length
    const percent = (top / rows.length) * 100
    if (percent > 25) warnings.push({ kind: 'distribution', percent, top, total: rows.length })
    for (const r of rows) if (r.gps >= 3.5 && Object.values(r.scores).some((s) => s === 1)) warnings.push({ kind: 'level1', name: r.name, gps: r.gps })
  }
  return { rows, stats, distribution, warnings }
}

export interface PeerMatch { compId: string; leadership: boolean; mentor: { name: string; score: number }; mentee: { name: string; score: number }; diff: number }
/**
 * Peer-Learning (wie in der bisherigen App): je Kompetenz die stärkste Person (Stufe 4 oder 5) und die mit dem
 * größten Bedarf (Stufe 1 oder 2); die drei Paare mit dem größten Abstand. Ab zwei Beurteilungen.
 */
export function peerMatches(rows: CalibrationRow[]): PeerMatch[] {
  if (rows.length < 2) return []
  const ids = [...CORE_IDS, ...(rows.some((r) => r.leader) ? LEAD_IDS : [])]
  const all: (PeerMatch & { a: string; b: string })[] = []
  for (const compId of ids) {
    const leadership = (LEAD_IDS as readonly string[]).includes(compId)
    const mentors: { name: string; score: number; employeeId: string }[] = [], mentees: typeof mentors = []
    for (const r of rows) {
      const score = leadership ? (r.leader ? r.scores[compId] || 0 : 0) : r.scores[compId] || 0
      if (score >= 4) mentors.push({ name: r.name, score, employeeId: r.employeeId })
      else if (score > 0 && score <= 2) mentees.push({ name: r.name, score, employeeId: r.employeeId })
    }
    if (!mentors.length || !mentees.length) continue
    mentors.sort((x, y) => y.score - x.score); mentees.sort((x, y) => x.score - y.score)
    const mentor = mentors[0], mentee = mentees[0]
    if (mentor.employeeId !== mentee.employeeId) all.push({ compId, leadership, mentor: { name: mentor.name, score: mentor.score }, mentee: { name: mentee.name, score: mentee.score }, diff: mentor.score - mentee.score, a: mentor.employeeId, b: mentee.employeeId })
  }
  return all.sort((x, y) => y.diff - x.diff).slice(0, 3).map(({ a: _a, b: _b, ...m }) => { void _a; void _b; return m })
}
export type CalSort = { by: 'gps' | 'name' | string; dir: 'asc' | 'desc' }
/** Reihenfolge der Tabelle: nach Name, GPS oder der Stufe einer Kompetenz (ohne Stufe ans Ende). */
export function sortRows(rows: CalibrationRow[], sort: CalSort): CalibrationRow[] {
  const sign = sort.dir === 'asc' ? 1 : -1
  return [...rows].sort((x, y) => {
    if (sort.by === 'name') return sign * x.name.localeCompare(y.name, 'de')
    const a = sort.by === 'gps' ? x.gps : x.scores[sort.by] || 0, b = sort.by === 'gps' ? y.gps : y.scores[sort.by] || 0
    if (sort.by !== 'gps' && (!a || !b) && a !== b) return a ? -1 : 1
    return sign * (a - b) || x.name.localeCompare(y.name, 'de')
  })
}
