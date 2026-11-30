// „Zugänge vorbereiten“ (nur HR): Mitarbeiter-Einträge und Konten abgleichen, fehlende Adressen vorschlagen,
// Konten anlegen und einladen. Regeln und Felder wie in der bisherigen App (index.html: nwSuggestEmail, hrAccessRows,
// hrAccessMark). Geschrieben werden nur accountExists, accountCreatedAt/By, accountInvitedAt/By und eine fehlende
// E-Mail-Adresse; eine vorhandene Adresse wird nie überschrieben.
import { ALLOWED_EMAIL_DOMAINS, isCompanyEmail } from './roles.ts'
import { nameKey } from './myArea.ts'
import type { RegisteredUser } from './hrView.ts'
import type { MemberDoc } from './placement.ts'

/** Vorschlag nach dem Firmenmuster „v.nachname@…“. Leer, wenn nur ein Namensteil vorliegt. */
export function suggestEmail(name: unknown): string {
  const raw = String(name || '').trim()
  const fold = (x: string) => String(x || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z-]/g, '')
  let first = '', last = ''
  if (raw.includes(',')) { const parts = raw.split(','); last = parts[0]; first = parts.slice(1).join(' ').trim().split(/\s+/)[0] }
  else { const parts = raw.split(/\s+/).filter(Boolean); if (parts.length < 2) return ''; first = parts[0]; last = parts.slice(1).join('') }
  const f = fold(first), l = fold(last)
  return f && l ? f[0] + '.' + l + '@' + ALLOWED_EMAIL_DOMAINS[0] : ''
}

export type AccessStatus = 'missing' | 'conflict' | 'foreign' | 'account' | 'ready'
export interface AccessRow { m: MemberDoc; email: string; suggestion: string; status: AccessStatus; invitedAt: string; createdHere: boolean; same: MemberDoc[] }
export type AccessFilter = 'all' | 'ready' | 'missing' | 'conflict' | 'account'

export function accessRows(members: MemberDoc[], users: RegisteredUser[]): AccessRow[] {
  const accounts = new Set(users.map((u) => String(u.email || '').toLowerCase()).filter(Boolean))
  const byEmail = new Map<string, MemberDoc[]>()
  for (const m of members) { const em = String(m.email || '').trim().toLowerCase(); if (em) byEmail.set(em, [...(byEmail.get(em) || []), m]) }
  return members.map((m) => {
    const email = String(m.email || '').trim().toLowerCase()
    const same = email ? byEmail.get(email) || [] : []
    const status: AccessStatus = !email ? 'missing' : new Set(same.map((x) => nameKey(x.name))).size > 1 ? 'conflict' : !isCompanyEmail(email) ? 'foreign'
      : accounts.has(email) || same.some((x) => x.accountExists === true) ? 'account' : 'ready'
    const invitedAt = same.map((x) => String(x.accountInvitedAt || '')).filter(Boolean).sort().pop() || ''
    return { m, email, suggestion: suggestEmail(m.name), status, invitedAt, createdHere: same.some((x) => !!x.accountCreatedAt), same }
  })
}
export const accessMatches = (r: AccessRow, f: AccessFilter) => f === 'all' || (f === 'ready' && r.status === 'ready') || (f === 'missing' && r.status === 'missing') || (f === 'conflict' && (r.status === 'conflict' || r.status === 'foreign')) || (f === 'account' && r.status === 'account')
/** Je Adresse nur einmal (eine Person kann mehrere Einträge haben). */
export function uniqueByEmail(rows: AccessRow[]): AccessRow[] { const seen = new Set<string>(); return rows.filter((r) => !seen.has(r.email) && !!seen.add(r.email)) }
export const toCreate = (rows: AccessRow[]) => uniqueByEmail(rows.filter((r) => r.status === 'ready'))
/** Einladen: Konten, die hier angelegt und noch nicht eingeladen wurden. */
export const toInvite = (rows: AccessRow[]) => uniqueByEmail(rows.filter((r) => r.status === 'account' && !r.invitedAt && r.createdHere))
/** Gehört die Adresse schon zu jemand anderem? Dann wird nichts gespeichert. */
export const emailTakenBy = (members: MemberDoc[], m: MemberDoc, email: string) => members.find((x) => x.id !== m.id && String(x.email || '').trim().toLowerCase() === email && nameKey(x.name) !== nameKey(m.name))
export const createdMark = (by: string, now = new Date()) => ({ accountExists: true, accountCreatedAt: now.toISOString(), accountCreatedBy: by })
export const foundMark = () => ({ accountExists: true })
export const invitedMark = (by: string, now = new Date()) => ({ accountInvitedAt: now.toISOString(), accountInvitedBy: by })
