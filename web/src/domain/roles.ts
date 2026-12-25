// Rollen (wie in der bisherigen App): HR über eine feste Liste, Führungskraft über ein eigenes Team.
export const HR_ADMIN_EMAILS = ['d.andrisani@niederwiesergroup.com']
export const ALLOWED_EMAIL_DOMAINS = ['niederwiesergroup.com']

export const isHrAdmin = (email: string | null | undefined) => !!email && HR_ADMIN_EMAILS.includes(email.toLowerCase())
export const isCompanyEmail = (email: string | null | undefined) =>
  ALLOWED_EMAIL_DOMAINS.includes((String(email || '').trim().toLowerCase().split('@')[1] || ''))

export type Role = 'hr' | 'manager' | 'employee'

/** Darf dieses Konto die Unterlagen des Mitarbeiters führen? Eigene Mitarbeiter, mit mir geteilte und, als HR, alle. */
export function managesMember(member: { userId?: unknown; sharedWith?: unknown }, user: { uid: string; email?: string | null }, isHr: boolean): boolean {
  if (isHr || member.userId === user.uid) return true
  const mail = String(user.email || '').toLowerCase()
  return !!mail && Array.isArray(member.sharedWith) && (member.sharedWith as unknown[]).map((x) => String(x).toLowerCase()).includes(mail)
}

/**
 * Sonderaufstockung P1: Ist dieses Konto die Führungskraft des Mitarbeiters, also Besitzer des Team-Eintrags
 * (teamMembers.userId, dieselbe Zuordnung wie oben und in team.ts)? Geteilte Führungskräfte (sharedWith) und HR allein
 * zählen nicht. Ohne uid nie.
 */
export const isSupervisorOf = (member: { userId?: unknown } | null | undefined, uid: string | null | undefined): boolean =>
  !!uid && String(member?.userId || '') === uid
