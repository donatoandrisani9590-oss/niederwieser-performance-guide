// Gehaltsrunde: Rechnung, Zugriff und gespeicherte Form wie in der bisherigen App (index.html: renderSalaryReviewModule,
// checkSalaryReviewAccess, saveSalaryReviewData, addSalaryReviewAccess). Keine neuen Felder.
import type { AppraisalDoc } from './placement.ts'

export interface SalaryRow { id: number | string; name?: string; position?: string; baseSalary?: number; currentBonus?: number; gpsScore?: number; increasePercent?: number; newBonus?: number | null; [key: string]: unknown }
export interface SalaryDoc { budget?: number; employees?: SalaryRow[]; lastModifiedBy?: string; lastModifiedAt?: string }
export interface SalaryAccessDoc { id?: string; email?: string; role?: string; teamMemberIds?: unknown[]; accessSalary?: boolean; accessGoals?: boolean; grantedBy?: string; grantedAt?: string }
export interface SalaryAccess { role: 'hr_admin' | 'executive' | 'manager'; canViewAll: boolean; canEditAll: boolean; canInvite: boolean; accessSalary: boolean; accessGoals: boolean; allowedEmployeeIds?: unknown[] }

/** Wer darf was: HR immer alles; sonst der Eintrag in salaryReviewAccess (fehlende Schalter gelten als „ja“). */
export function accessFor(email: string | null | undefined, list: SalaryAccessDoc[], isHr: boolean): SalaryAccess | null {
  if (!email) return null
  if (isHr) return { role: 'hr_admin', canViewAll: true, canEditAll: true, canInvite: true, accessSalary: true, accessGoals: true }
  const a = list.find((x) => String(x.email || '').toLowerCase() === email.toLowerCase())
  if (!a) return null
  const accessSalary = a.accessSalary !== false, accessGoals = a.accessGoals !== false
  if (a.role === 'executive') return { role: 'executive', canViewAll: true, canEditAll: true, canInvite: false, accessSalary, accessGoals }
  if (a.role === 'manager') return { role: 'manager', canViewAll: false, canEditAll: false, canInvite: false, allowedEmployeeIds: a.teamMemberIds || [], accessSalary, accessGoals }
  return null
}
export const canEditSalary = (a: SalaryAccess) => a.canEditAll || a.role === 'manager'

export type Band = 5 | 4 | 3 | 2 | 1
/** Empfohlene Erhöhung nach GPS (Orientierung). */
export function recommendation(gps: number): { label: string; band: Band } {
  if (gps >= 4.51) return { label: '5-7%', band: 5 }
  if (gps >= 3.51) return { label: '3-5%', band: 4 }
  if (gps >= 2.51) return { label: '2-3%', band: 3 }
  if (gps >= 1.51) return { label: '0-1%', band: 2 }
  return { label: '0%', band: 1 }
}

export function increase(emp: SalaryRow) {
  const baseSalary = emp.baseSalary || 0
  const currentBonus = emp.currentBonus || 0
  const totalCurrent = baseSalary + currentBonus
  const increasePercent = emp.increasePercent || 0
  // Neuer Bonus: ausdrücklich gesetzt, sonst der aktuelle
  const newBonusAmount = emp.newBonus !== undefined && emp.newBonus !== null ? emp.newBonus : currentBonus
  const salaryIncrease = baseSalary * (increasePercent / 100)
  const newBaseSalary = baseSalary + salaryIncrease
  const totalIncrease = salaryIncrease + (newBonusAmount - currentBonus)
  const totalNew = newBaseSalary + newBonusAmount
  return { baseSalary, currentBonus, totalCurrent, salaryIncrease, newBaseSalary, newBonusAmount, totalIncrease, totalNew }
}

/** Kennzahlen über ALLE Zeilen (nicht nur die sichtbaren), wie bisher. */
export function totals(rows: SalaryRow[], budget: number) {
  let totalCosts = 0, totalNewSalaries = 0, withIncrease = 0, highPerformers = 0
  for (const emp of rows) {
    const c = increase(emp)
    totalCosts += c.totalIncrease
    totalNewSalaries += c.totalNew
    if ((emp.increasePercent || 0) > 0) withIncrease++
    if ((emp.gpsScore || 0) >= 3.51) highPerformers++
  }
  const remaining = budget - totalCosts
  const usedPct = budget > 0 ? (totalCosts / budget) * 100 : 0
  const remainingPct = budget > 0 ? (remaining / budget) * 100 : 100
  const avgIncrease = rows.length > 0 ? rows.reduce((s, e) => s + (e.increasePercent || 0), 0) / rows.length : 0
  const avgGps = rows.length > 0 ? rows.reduce((s, e) => s + (e.gpsScore || 0), 0) / rows.length : 0
  const status: 'over' | 'warning' | 'ok' = remaining < 0 ? 'over' : remainingPct < 10 ? 'warning' : 'ok'
  return { count: rows.length, totalCosts, totalNewSalaries, withIncrease, highPerformers, remaining, usedPct, remainingPct, avgIncrease, avgGps, status }
}

export type SortField = 'name' | 'gpsScore' | 'baseSalary' | 'increasePercent' | 'newBaseSalary' | 'totalNew'
export interface Sort { field: SortField; direction: 'asc' | 'desc' }
/** Sichtbare Zeilen: nach Zugriff, Suche (Name, Position) und Sortierung. */
export function visibleRows(rows: SalaryRow[], access: SalaryAccess, filter: string, sort: Sort): SalaryRow[] {
  let out = access.canViewAll ? [...rows] : rows.filter((e) => (access.allowedEmployeeIds || []).includes(e.id))
  const q = filter.toLowerCase()
  if (q) out = out.filter((e) => (e.name || '').toLowerCase().includes(q) || (e.position || '').toLowerCase().includes(q))
  const val = (e: SalaryRow): string | number => sort.field === 'name' ? (e.name || '').toLowerCase() : sort.field === 'newBaseSalary' ? increase(e).newBaseSalary : sort.field === 'totalNew' ? increase(e).totalNew : (e[sort.field] as number) || 0
  return out.sort((a, b) => {
    const x = val(a), y = val(b)
    const d = typeof x === 'string' ? x.localeCompare(String(y)) : x - (y as number)
    return sort.direction === 'asc' ? d : -d
  })
}

/** Ein Feld einer Zeile ändern. Wird der aktuelle Bonus geändert und ist noch kein neuer gesetzt, zieht der neue mit. */
export function updateRow(rows: SalaryRow[], id: SalaryRow['id'], field: 'baseSalary' | 'currentBonus' | 'increasePercent' | 'newBonus', value: number): SalaryRow[] {
  const emp = rows.find((e) => e.id === id)
  if (!emp) return rows
  const next: SalaryRow = { ...emp, [field]: value }
  if (field === 'currentBonus' && (emp.newBonus === undefined || emp.newBonus === null)) next.newBonus = value
  return rows.map((e) => (e.id === id ? next : e))
}

/**
 * „Aus Beurteilungen übernehmen“: zusammenführen, nie ersetzen. Bestehende Zeilen behalten Gehalt, Bonus und Erhöhung;
 * nur der GPS wird aktualisiert. Neu kommen nur Personen dazu, die noch nicht in der Liste stehen.
 * Je Person zählt die jüngste Beurteilung, abgeschlossene vor Entwürfen.
 */
export function importFromReviews(rows: SalaryRow[], appraisals: AppraisalDoc[], now = Date.now()): { rows: SalaryRow[]; added: number; updated: number } {
  const norm = (n: unknown) => String(n || '').trim().toLowerCase().replace(/\s+/g, ' ')
  const nameOf = (a: AppraisalDoc) => String(a.employeeName || (a.formData ? (a.formData as Record<string, unknown>).employee : '') || '')
  const done = (a: AppraisalDoc) => (a.status === 'completed' ? 1 : 0)
  const stamp = (a: AppraisalDoc) => String(a.updatedAt || a.createdAt || '')
  const latest = new Map<string, AppraisalDoc>()
  for (const a of appraisals) {
    if (!((a.type === 'review' || !a.type) && Number(a.gpsScore) > 0)) continue
    const key = norm(nameOf(a))
    if (!key) continue
    const prev = latest.get(key)
    if (!prev || done(a) - done(prev) > 0 || (done(a) === done(prev) && stamp(a) > stamp(prev))) latest.set(key, a)
  }
  let added = 0, updated = 0
  const merged = rows.map((emp) => {
    const a = latest.get(norm(emp.name))
    if (!a) return emp
    latest.delete(norm(emp.name))
    if (emp.gpsScore === a.gpsScore) return emp
    updated++
    return { ...emp, gpsScore: (a.gpsScore as number) || 0 }
  })
  let j = 0
  latest.forEach((a) => {
    added++
    merged.push({ id: now + j++, name: nameOf(a) || 'N/A', position: String((a.formData ? (a.formData as Record<string, unknown>).position : '') || ''), baseSalary: 0, currentBonus: 0, gpsScore: (a.gpsScore as number) || 0, increasePercent: 0, newBonus: 0 })
  })
  return { rows: merged, added, updated }
}

const NUMERIC = ['baseSalary', 'currentBonus', 'gpsScore', 'increasePercent', 'newBonus', 'id']
/** Die Datenbank nimmt kein „undefined“: Zahlenfelder werden 0, alles andere leer. Sonst bleibt die Zeile, wie sie ist. */
export function sanitizeRow(emp: SalaryRow): SalaryRow {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(emp)) out[key] = emp[key] === undefined ? (NUMERIC.includes(key) ? 0 : '') : emp[key]
  return out as SalaryRow
}
/** salaryReviewData/current: wird als Ganzes geschrieben, wie bisher. */
export const buildSalaryDoc = (budget: number, rows: SalaryRow[], by: string, now = new Date()) => ({ budget: budget || 0, employees: rows.map(sanitizeRow), lastModifiedBy: by, lastModifiedAt: now.toISOString() })

/** Schlüssel eines Zugriffs: Adresse klein, alles außer a–z und 0–9 wird „_“. */
export const accessKey = (email: string) => email.toLowerCase().replace(/[^a-z0-9]/g, '_')
export const accessEntry = (email: string, role: 'manager' | 'executive', teamMemberIds: unknown[], flags: { accessSalary?: boolean; accessGoals?: boolean }, by: string, now = new Date()) => ({
  email: email.toLowerCase(), role, teamMemberIds, accessSalary: flags.accessSalary !== false, accessGoals: flags.accessGoals !== false, grantedBy: by, grantedAt: now.toISOString(),
})
