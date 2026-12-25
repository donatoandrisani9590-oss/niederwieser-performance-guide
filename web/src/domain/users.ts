// Benutzerverwaltung (nur HR): Konten aus registeredUsers, wie in der bisherigen App (index.html: renderHRUsers,
// hrToggleDisabled, hrRenameUser, hrExportUser). Geschrieben werden nur die dort schon vorhandenen Felder.
import { isHrAdmin } from './roles.ts'
import type { RegisteredUser } from './hrView.ts'
import type { AppraisalDoc, MemberDoc } from './placement.ts'

export const userName = (u: RegisteredUser) => String(u.fullName || u.name || String(u.email || '').split('@')[0] || '–')
export const userUid = (u: RegisteredUser) => String(u.uid || u.id || '')
export type UserRole = 'hr' | 'manager' | 'none'
export interface UserRow { u: RegisteredUser; uid: string; name: string; team: number; role: UserRole; disabled: boolean }
export type UserFilter = 'all' | 'team' | 'noteam' | 'disabled'

export function userRows(users: RegisteredUser[], members: MemberDoc[]): UserRow[] {
  return users.map((u) => {
    const uid = userUid(u)
    const team = members.filter((m) => m.userId === uid).length
    return { u, uid, name: userName(u), team, role: (isHrAdmin(String(u.email || '')) ? 'hr' : team > 0 ? 'manager' : 'none') as UserRole, disabled: u.disabled === true }
  }).sort((a, b) => a.name.localeCompare(b.name, 'de'))
}
export const userCounts = (rows: UserRow[]) => ({ all: rows.length, team: rows.filter((r) => r.team > 0).length, noteam: rows.filter((r) => r.team === 0).length, disabled: rows.filter((r) => r.disabled).length })
export function filterUsers(rows: UserRow[], filter: UserFilter, search: string): UserRow[] {
  const q = search.trim().toLowerCase()
  return rows.filter((r) => filter === 'all' || (filter === 'team' && r.team > 0) || (filter === 'noteam' && r.team === 0) || (filter === 'disabled' && r.disabled))
    .filter((r) => !q || r.name.toLowerCase().includes(q) || String(r.u.email || '').toLowerCase().includes(q))
}
/** HR-Konten und das eigene Konto lassen sich nicht sperren (niemand sperrt sich aus der Verwaltung aus). */
export const canLock = (r: UserRow, ownUid: string) => r.role !== 'hr' && r.uid !== ownUid
export const lockUpdate = (lock: boolean, by: string, now = new Date()) => (lock ? { disabled: true, disabledAt: now.toISOString(), disabledBy: by } : { disabled: false, enabledAt: now.toISOString(), enabledBy: by })
/** Vor- und Nachname, Leerzeichen bereinigt. Null, wenn der Name nicht reicht. */
export function cleanFullName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, ' ')
  return name.length < 3 || !name.includes(' ') ? null : name
}
export const renameUpdate = (name: string, by: string, now = new Date()) => ({ fullName: name, fullNameChangedAt: now.toISOString(), fullNameChangedBy: by })
/** Export eines Kontos: der Eintrag, das eigene Team und dessen Unterlagen (Datei, ändert nichts). */
export function userExport(r: UserRow, members: MemberDoc[], appraisals: AppraisalDoc[], by: string, now = new Date()) {
  return { exportedAt: now.toISOString(), exportedBy: by, account: r.u, teamMembers: members.filter((m) => m.userId === r.uid), teamAppraisals: appraisals.filter((a) => a.userId === r.uid || a.managerId === r.uid) }
}
/** Eintrag, den die Anmeldung nachträgt, wenn ein Konto noch keinen hat (wie bisher). */
export const registeredEntry = (uid: string, email: string, now = new Date()) => ({ email: email.toLowerCase(), createdAt: now.toISOString(), uid })
/** Eintrag eines neu registrierten Kontos: Neue Konten bestätigen ihre E-Mail-Adresse (verifyRequired), wie bisher. */
export const newAccountEntry = (uid: string, email: string, fullName: string, now = new Date()) => ({ email: email.toLowerCase(), fullName: fullName.trim(), createdAt: now.toISOString(), uid, verifyRequired: true })
