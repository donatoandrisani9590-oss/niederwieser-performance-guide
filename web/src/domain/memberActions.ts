// Aktionen am Mitarbeiter-Eintrag: dieselben Felder, die die bisherige App schreibt
// (index.html: addTeamMember, saveScheduleDate, deleteScheduleDate, nwMeetingUpdate, nwSaveMemberEmail, nwShareWrite).
import { dateCycleYear, type AppraisalDoc, type MemberDoc } from './placement.ts'

/** Zugangscode für den Selbstreflexions-Link (wie bisher eine UUID). */
export function newAccessCode(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  const a = new Uint8Array(16)
  crypto.getRandomValues(a)
  const hex = Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

export function newMemberDoc(input: { name: string; position: string; email?: string; department?: string }, owner: { uid: string; email?: string | null }, accessCode: string, now = new Date()) {
  return {
    userId: owner.uid, ownerEmail: owner.email || '', name: input.name, position: input.position, email: input.email || '', department: input.department || '',
    accessCode, createdAt: now.toISOString(), invitedAt: null, lastReminderAt: null,
  }
}

export const scheduleUpdate = (date: Date, byName: string) => ({ scheduledAt: date.toISOString(), scheduledSource: 'manual', scheduledByName: byName || '' })
/** Termin löschen: „Gespräch geführt“ bleibt stehen. */
export const scheduleClear = () => ({ scheduledAt: null, scheduledSource: null, scheduledByName: null })

/**
 * „Gespräch geführt“ je Beurteilungsjahr. Schreibt die bisherigen Felder und zusätzlich meetingsByYear.<Jahr>.
 * Bevor die alten Felder für ein anderes Jahr überschrieben werden, wird ihr Stand unter seinem Jahr gesichert,
 * damit kein Jahr seinen Haken verliert.
 */
export function meetingUpdate(member: MemberDoc, kind: 'review' | 'goal', newValue: boolean, teamYear: string, byName: string, now = new Date()): Record<string, unknown> {
  const iso = now.toISOString()
  const doneKey = kind === 'goal' ? 'goalMeetingDone' : 'meetingDone'
  const atKey = kind === 'goal' ? 'goalMeetingDoneAt' : 'meetingDoneAt'
  const update: Record<string, unknown> = {
    [doneKey]: newValue, [atKey]: newValue ? iso : null, [doneKey + 'ByName']: newValue ? byName || '' : null,
    [`meetingsByYear.${teamYear}.${kind}Done`]: newValue, [`meetingsByYear.${teamYear}.${kind}DoneAt`]: newValue ? iso : null,
  }
  const prevYear = member[doneKey] === true && member[atKey] ? dateCycleYear(member[atKey]) : ''
  const prevBy = ((member.meetingsByYear || {})[prevYear] || {})[`${kind}Done` as 'reviewDone' | 'goalDone']
  if (prevYear && prevYear !== teamYear && typeof prevBy !== 'boolean') {
    update[`meetingsByYear.${prevYear}.${kind}Done`] = true
    update[`meetingsByYear.${prevYear}.${kind}DoneAt`] = member[atKey]
  }
  return update
}

export const emailUpdate = (email: string, by: string, now = new Date()) => ({ email, emailAddedAt: now.toISOString(), emailAddedBy: by })
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

/** Beurteilung für den Mitarbeiter freigeben: gespeichert wird eine Lese-Fassung des Stands von jetzt. */
export function shareUpdate(member: MemberDoc, doc: AppraisalDoc, share: boolean, by: string, now = new Date()): Record<string, unknown> {
  const iso = now.toISOString()
  if (!share) return { sharedWithEmployee: false, sharedRevokedAt: iso, sharedRevokedBy: by }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Verlauf, frühere Fassung und Kennung gehören nicht in die Lese-Fassung
  const { versionHistory, sharedSnapshot, id, ...rest } = doc
  return { sharedWithEmployee: true, sharedWithEmployeeAt: iso, sharedWithEmployeeBy: by, sharedEmployeeEmail: String(member.email).toLowerCase(), sharedSnapshot: JSON.parse(JSON.stringify(rest)) }
}

/** Mit einer zweiten Führungskraft teilen: Adresse an sharedWith anhängen; fehlt ownerEmail noch, jetzt setzen. Null, wenn schon geteilt. */
export function shareWithManagerUpdate(member: MemberDoc, email: string, ownerEmail: string | null | undefined): Record<string, unknown> | null {
  const list = (Array.isArray(member.sharedWith) ? member.sharedWith : []) as string[]
  if (list.map((e) => String(e).toLowerCase()).includes(email.toLowerCase())) return null
  const update: Record<string, unknown> = { sharedWith: [...list, email.toLowerCase()] }
  if (!member.ownerEmail && ownerEmail) update.ownerEmail = ownerEmail
  return update
}

/** Eine Adresse aus sharedWith nehmen (Teilen beenden, oder die geteilte Person aus der eigenen Ansicht entfernen). */
export function unshareManagerUpdate(member: MemberDoc, email: string): Record<string, unknown> {
  const list = (Array.isArray(member.sharedWith) ? member.sharedWith : []) as string[]
  return { sharedWith: list.filter((e) => String(e).toLowerCase() !== email.toLowerCase()) }
}

/** Kopf eines Papierkorb-Eintrags (trash/{id}); die Unterlagen liegen einzeln unter trash/{id}/items/{unterlage}. */
export function trashHead(memberId: string, memberData: Record<string, unknown>, count: number, by: { uid: string; email?: string | null }, now = new Date()) {
  return { kind: 'teamMember', status: 'pending', memberId, memberName: String(memberData.name || ''), member: memberData, appraisalCount: count,
    deletedAt: now.toISOString(), deletedBy: by.email || '', deletedByUid: by.uid, restoredAt: null }
}

/** Entfernen verlangt den eingetippten Namen (Groß/Klein egal); ohne Namen am Eintrag lässt sich nichts bestätigen. */
export const nameConfirmed = (typed: string, name: unknown) => String(name || '').trim() !== '' && typed.trim().toLowerCase() === String(name).trim().toLowerCase()
