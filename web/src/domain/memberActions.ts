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

/** Mit einer zweiten Führungskraft teilen: Adresse an sharedWith anhängen; fehlt ownerEmail noch, setzt der Besitzer sie jetzt. Null, wenn schon geteilt. */
export function shareWithManagerUpdate(member: MemberDoc, email: string, ownerEmail: string | null | undefined, actorUid?: string): Record<string, unknown> | null {
  const list = (Array.isArray(member.sharedWith) ? member.sharedWith : []) as string[]
  if (list.map((e) => String(e).toLowerCase()).includes(email.toLowerCase())) return null
  const update: Record<string, unknown> = { sharedWith: [...list, email.toLowerCase()] }
  // die eigene Adresse nur am eigenen Mitarbeiter nachtragen (HR oder eine geteilte Führungskraft ist nicht der Besitzer)
  if (!member.ownerEmail && ownerEmail && (actorUid === undefined || String(member.userId || '') === actorUid)) update.ownerEmail = ownerEmail
  return update
}

/** Adressen aus einer Eingabe lesen (Komma, Strichpunkt, Leerzeichen oder Zeilen), klein geschrieben, ohne Doppelte. */
export const parseEmails = (raw: string): string[] => [...new Set(raw.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))]
/**
 * HR teilt einen Mitarbeiter mit weiteren Führungskräften: Adressen an sharedWith anhängen. Besitzer (userId, ownerEmail)
 * und Unterlagen bleiben unberührt. Die Adresse des Besitzers und schon eingetragene Adressen werden übersprungen.
 * Null, wenn nichts dazukommt.
 */
export function hrShareUpdate(member: MemberDoc, emails: string[], ownerEmail = ''): { sharedWith: string[] } | null {
  const low = (v: unknown) => String(v || '').trim().toLowerCase()
  const list = (Array.isArray(member.sharedWith) ? member.sharedWith : []) as string[]
  const have = new Set([...list.map(low), low(member.ownerEmail), low(ownerEmail)].filter(Boolean))
  const add = [...new Set(emails.map(low))].filter((e) => e && !have.has(e))
  return add.length ? { sharedWith: [...list, ...add] } : null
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

/** Ein Eintrag im Verlauf der Zuordnung (teamMembers.managerHistory, neu und optional). */
export interface ManagerChange { at: string; fromUserId: string; fromEmail: string; fromName: string; toUserId: string; toEmail: string; toName: string; by: string; reason: string; keptAccess: boolean }
export type Person = { uid: string; email: string; name: string }
export const managerHistory = (member: MemberDoc): ManagerChange[] => (Array.isArray(member.managerHistory) ? (member.managerHistory as ManagerChange[]) : [])
/**
 * HR ordnet einen Mitarbeiter einer anderen Führungskraft zu (Berichtslinie ändert sich).
 * Geändert werden nur der Besitzer (userId, ownerEmail) und die Teilen-Liste; der Wechsel wird an managerHistory angehängt.
 * Keine Unterlage wird angefasst: Jede bleibt bei Person, Jahr und Art, samt der Führungskraft, die sie geführt hat.
 * keepAccess: Die bisherige Führungskraft behält Einblick (steht dann in der Teilen-Liste). Null, wenn sich nichts ändert.
 */
export function reassignUpdate(member: MemberDoc, from: Person, to: Person, opts: { by: string; reason?: string; keepAccess?: boolean }, now = new Date()): Record<string, unknown> | null {
  if (!to.uid || to.uid === String(member.userId || '')) return null
  const low = (v: unknown) => String(v || '').toLowerCase()
  let shared = ((Array.isArray(member.sharedWith) ? member.sharedWith : []) as string[]).filter((e) => low(e) !== low(to.email))
  if (opts.keepAccess && from.email && !shared.map(low).includes(low(from.email))) shared = [...shared, low(from.email)]
  const entry: ManagerChange = { at: now.toISOString(), fromUserId: from.uid, fromEmail: low(from.email), fromName: from.name, toUserId: to.uid, toEmail: low(to.email), toName: to.name, by: opts.by, reason: (opts.reason || '').trim(), keptAccess: !!opts.keepAccess }
  const update: Record<string, unknown> = { userId: to.uid, ownerEmail: low(to.email), managerHistory: [...managerHistory(member), entry] }
  // die Teilen-Liste nur schreiben, wenn sie sich ändert (ein Eintrag ohne Liste bleibt ohne Liste)
  if (JSON.stringify(shared) !== JSON.stringify(Array.isArray(member.sharedWith) ? member.sharedWith : [])) update.sharedWith = shared
  return update
}
