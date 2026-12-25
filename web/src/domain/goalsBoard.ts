// Ziel-Dashboard: Kennzahlen und Liste aller Zielvereinbarungen (index.html: renderGoalsDashboardModule).
// Dieselbe Zählweise wie bisher. Unterschied: Jede Zielvereinbarung steht als eigener Eintrag in der Liste; bisher
// verdeckte bei „Alle Jahre“ die spätere Vereinbarung einer Person die frühere.
import { docYear, type AppraisalDoc } from './placement.ts'
import type { SalaryAccess } from './salary.ts'

export interface BoardGoal { id: string | number; title: string; target: string; weight: number; achievement: number }
export interface BoardEntry { id: string; employeeId: string; employeeName: string; position: string; status: string; year: string; updatedAt: string; goals: BoardGoal[] }
type Raw = Record<string, unknown>
const form = (a: AppraisalDoc) => (a.formData || {}) as Raw
const goalsOf = (a: AppraisalDoc): Raw[] => (Array.isArray(a.goals) ? a.goals : Array.isArray(form(a).goals) ? form(a).goals : []) as Raw[]
const num = (v: unknown) => parseFloat(String(v)) || 0

export function goalsBoard(appraisals: AppraisalDoc[], access: SalaryAccess, year: string, unknown = 'Unbekannt') {
  // Führungskraft mit Einladung: nur die zugewiesenen Mitarbeiter
  let source = access.role === 'manager' && access.allowedEmployeeIds ? appraisals.filter((a) => access.allowedEmployeeIds!.includes(a.employeeId || a.id)) : appraisals
  const years = [...new Set(source.filter((a) => a.type === 'goals').map((a) => docYear(a)))].sort((x, y) => y.localeCompare(x))
  if (year !== 'all') source = source.filter((a) => docYear(a) === year)
  const docs = source.filter((a) => a.type === 'goals')
  const entries: BoardEntry[] = docs.map((a) => ({
    id: a.id, employeeId: String(a.employeeId || a.id), employeeName: String(a.employeeName || form(a).employee || unknown), position: String(form(a).position || ''),
    status: String(a.status || ''), year: docYear(a), updatedAt: String(a.updatedAt || a.createdAt || ''),
    // nur Ziele mit Namen
    goals: goalsOf(a).filter((g) => g && (g.name || g.title)).map((g, idx) => ({ id: (g.id as string | number) || idx, title: String(g.name || g.title || ''), target: String(g.target || g.measurable || ''), weight: num(g.weight), achievement: num(g.achievement) })),
  })).sort((x, y) => x.employeeName.localeCompare(y.employeeName, 'de') || y.year.localeCompare(x.year))
  const all = entries.flatMap((e) => e.goals)
  const weighted = all.filter((g) => g.weight > 0), achieved = all.filter((g) => g.achievement > 0)
  const completed = docs.filter((a) => a.status === 'completed').length
  return {
    years, entries,
    kpis: {
      docs: docs.length, completed, drafts: docs.length - completed, goals: all.length,
      avgWeight: weighted.length ? weighted.reduce((s, g) => s + g.weight, 0) / weighted.length : 0,
      avgAchievement: achieved.length ? achieved.reduce((s, g) => s + g.achievement, 0) / achieved.length : null,
    },
  }
}
export function filterEntries(entries: BoardEntry[], search: string, status: 'all' | 'completed' | 'draft'): BoardEntry[] {
  const q = search.toLowerCase()
  return entries.filter((e) => (!q || e.employeeName.toLowerCase().includes(q)) && (status === 'all' || (status === 'completed') === (e.status === 'completed')))
}
