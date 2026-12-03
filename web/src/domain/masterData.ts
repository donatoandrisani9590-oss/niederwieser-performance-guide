// HR-Stammdaten (hinter dem Schalter NEXT_PUBLIC_NW_STAMMDATEN): mehrere Mitarbeiter auf einmal neu zuordnen
// (Auswahl oder CSV-Datei), letzten Wechsel zurücknehmen, E-Mail, Stelle und Abteilung pflegen.
// Reine Regeln ohne Netz. Unterlagen werden nie angefasst: Sie hängen an der Person und wandern mit ihr.
import { isEmail, managerHistory, type Person } from './memberActions.ts'
import type { MemberDoc } from './placement.ts'

const low = (v: unknown) => String(v || '').trim().toLowerCase()
const nameKey = (v: unknown) => low(v).replace(/\s+/g, ' ')

export interface CsvRow { line: number; employee: string; manager: string }
/**
 * Liest die Zuordnungs-Datei: je Zeile „Mitarbeiter;Führungskraft“ (Semikolon, Komma oder Tabulator).
 * Mitarbeiter als E-Mail-Adresse oder Name, Führungskraft als E-Mail-Adresse. Eine Kopfzeile wird erkannt.
 */
export function parseLinesCsv(text: string): CsvRow[] {
  const lines = String(text || '').replace(/^﻿/, '').split(/\r?\n/)
  const out: CsvRow[] = []
  lines.forEach((raw, i) => {
    if (!raw.trim()) return
    const sep = raw.includes(';') ? ';' : raw.includes('\t') ? '\t' : ','
    const cells = raw.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, '$1').trim())
    const [employee = '', manager = ''] = cells
    // Kopfzeile: erste Zeile ohne E-Mail-Adresse in der zweiten Spalte
    if (out.length === 0 && i === lines.findIndex((l) => l.trim()) && !isEmail(manager)) return
    out.push({ line: i + 1, employee, manager })
  })
  return out
}

export type PlanStatus = 'ok' | 'same' | 'noEmployee' | 'ambiguous' | 'noManager' | 'badManager' | 'duplicate'
export interface PlanRow { line: number; employee: string; manager: string; status: PlanStatus; member?: MemberDoc; from?: Person; to?: Person }
/**
 * Vorschau für die Datei: Was würde je Zeile passieren? Ausgeführt wird nur „ok“.
 * Hat die Führungskraft noch kein Konto, wird die Zeile nicht ausgeführt (HR legt das Konto zuerst an).
 */
export function planReassign(rows: CsvRow[], members: MemberDoc[], accounts: Person[], ownerOf: (m: MemberDoc) => Person): PlanRow[] {
  // Steht eine Person mehrfach in der Datei, wird keine ihrer Zeilen ausgeführt: Welche gilt, entscheidet HR.
  const find = (r: CsvRow) => (isEmail(r.employee) ? members.filter((m) => low(m.email) === low(r.employee)) : members.filter((m) => nameKey(m.name) === nameKey(r.employee)))
  const count = new Map<string, number>()
  rows.forEach((r) => { const h = find(r); if (h.length === 1) count.set(h[0].id, (count.get(h[0].id) || 0) + 1) })
  return rows.map((r) => {
    const base = { line: r.line, employee: r.employee, manager: r.manager }
    const hits = find(r)
    if (hits.length === 0) return { ...base, status: 'noEmployee' as const }
    if (hits.length > 1) return { ...base, status: 'ambiguous' as const }
    const member = hits[0]
    if ((count.get(member.id) || 0) > 1) return { ...base, status: 'duplicate' as const, member }
    const from = ownerOf(member)
    if (!isEmail(r.manager)) return { ...base, status: 'badManager' as const, member, from }
    const to = accounts.find((p) => low(p.email) === low(r.manager))
    if (!to) return { ...base, status: 'noManager' as const, member, from }
    if (to.uid === String(member.userId || '')) return { ...base, status: 'same' as const, member, from, to }
    return { ...base, status: 'ok' as const, member, from, to }
  })
}

/** Wohin führt „Letzten Wechsel zurücknehmen“? Die vorherige Führungskraft, wenn es sie als Konto noch gibt. */
export function undoTarget(member: MemberDoc, accounts: Person[]): Person | null {
  const last = managerHistory(member).at(-1)
  if (!last || !last.fromUserId || last.toUserId !== String(member.userId || '')) return null
  return accounts.find((p) => p.uid === last.fromUserId) || null
}

export interface MasterInput { email: string; position: string; department: string }
export interface MasterChange { field: 'email' | 'position' | 'department'; from: string; to: string }
/**
 * Stammdaten ändern: geschrieben werden nur Felder, die sich wirklich ändern, dazu ein Vermerk (neu, optional:
 * masterChangedAt, masterChangedBy). `department` ist ein neues, optionales Feld. Null, wenn sich nichts ändert.
 */
export function masterUpdate(member: MemberDoc, input: MasterInput, by: string, now = new Date()): { update: Record<string, unknown>; changes: MasterChange[] } | null {
  const next = { email: low(input.email), position: input.position.trim(), department: input.department.trim() }
  const cur = { email: String(member.email || '').trim(), position: String(member.position || '').trim(), department: String(member.department || '').trim() }
  const changes: MasterChange[] = []
  const update: Record<string, unknown> = {}
  for (const field of ['email', 'position', 'department'] as const) {
    const same = field === 'email' ? low(cur.email) === next.email : cur[field] === next[field]
    if (same) continue
    changes.push({ field, from: cur[field], to: next[field] })
    update[field] = next[field]
  }
  if (changes.length === 0) return null
  return { update: { ...update, masterChangedAt: now.toISOString(), masterChangedBy: by }, changes }
}
/** Darf gespeichert werden? Die Adresse darf leer sein oder muss gültig sein; die Stelle darf nicht leer werden. */
export const masterValid = (input: MasterInput) => (!input.email.trim() || isEmail(input.email.trim())) && input.position.trim().length > 0 && input.position.length <= 120 && input.department.length <= 120
