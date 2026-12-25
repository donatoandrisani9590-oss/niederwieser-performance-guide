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
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Verlauf, frühere Fassung, Kennung und gewählte Stufen (domain/ratedLevels) gehören nicht in die Lese-Fassung
  const { versionHistory, sharedSnapshot, id, ratedLevels, ...rest } = doc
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

/** Lesbarer Name aus einer Firmen-Adresse, nur für die Anzeige: aus „s.muster@…“ wird „S. Muster“. */
export const mailName = (mail: string): string => {
  const parts = String(mail || '').split('@')[0].split(/[._-]+/).filter(Boolean)
  return parts.length ? parts.map((p) => (p.length === 1 ? p.toUpperCase() + '.' : p[0].toUpperCase() + p.slice(1))).join(' ') : String(mail || '')
}

/** Der Name, den die Oberfläche für ein Konto zeigt: der hinterlegte Name, sonst lesbar aus der Adresse
 *  („d.muster@…“ wird „D. Muster“). Eine Quelle für Kopfzeile, Begrüßung und Konto. Nur für die Anzeige:
 *  Gespeichert wird weiterhin, was im Konto steht. */
export const shownName = (name: string | null | undefined, mail: string | null | undefined): string => String(name || '').trim() || mailName(String(mail || ''))

/** Initialen für den Kreis neben einem Namen (Kontokarte, Kopf der Akte, U06): die ersten Buchstaben der ersten beiden
 *  Namensteile (getrennt an Leerzeichen und Punkt), groß; ohne verwertbaren Namen „?“. Dieselbe Regel wie bisher in der
 *  Kontokarte. Nur Anzeige. */
export const initials = (name: string): string => name.split(/[\s.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?'

/** Eine Korrektur der Stammdaten (teamMembers.masterChanges, neu und optional): was vorher stand und was jetzt steht. */
export interface MasterChange { at: string; by: string; changes: Record<string, { from: string; to: string }> }
export type MasterInput = { name: string; position: string; email: string }
/**
 * HR korrigiert Name, Position oder E-Mail-Adresse eines Mitarbeiter-Eintrags. Geschrieben werden nur die Felder, die
 * sich ändern; der bisherige Wert steht danach im Verlauf (masterChanges). Null, wenn sich nichts ändert oder der Name leer ist.
 */
export function masterUpdate(member: MemberDoc, input: MasterInput, by: string, now = new Date()): Record<string, unknown> | null {
  const next: MasterInput = { name: input.name.trim(), position: input.position.trim(), email: input.email.trim().toLowerCase() }
  if (!next.name || (next.email && !isEmail(next.email))) return null
  const changes: MasterChange['changes'] = {}
  for (const k of ['name', 'position', 'email'] as const) {
    const from = String(member[k] ?? '')
    if (from !== next[k]) changes[k] = { from, to: next[k] }
  }
  if (Object.keys(changes).length === 0) return null
  const update: Record<string, unknown> = {}
  for (const [k, c] of Object.entries(changes)) update[k] = c.to
  const history = Array.isArray(member.masterChanges) ? (member.masterChanges as MasterChange[]) : []
  update.masterChanges = [...history, { at: now.toISOString(), by, changes }]
  return update
}
/**
 * Name und Position in einer Unterlage nachziehen: nur dort, wo genau der bisherige Wert steht (wer im Bogen etwas
 * anderes eingetragen hat, behält es). Frühere Fassungen und die Lese-Fassung für den Mitarbeiter bleiben, wie sie sind.
 */
export function docNameUpdate(doc: AppraisalDoc, changes: MasterChange['changes']): Record<string, unknown> | null {
  const update: Record<string, unknown> = {}
  const fd = (doc.formData && typeof doc.formData === 'object' ? doc.formData : {}) as Record<string, unknown>
  if (changes.name) {
    if (String(doc.employeeName ?? '') === changes.name.from && doc.employeeName !== undefined) update.employeeName = changes.name.to
    if (fd.employee !== undefined && String(fd.employee) === changes.name.from) update['formData.employee'] = changes.name.to
  }
  if (changes.position && fd.position !== undefined && String(fd.position) === changes.position.from) update['formData.position'] = changes.position.to
  return Object.keys(update).length ? update : null
}

/**
 * Zwei Einträge derselben Person zusammenführen: Die Unterlagen des doppelten Eintrags wandern zum bleibenden Eintrag.
 * Nichts wird überschrieben: Gibt es am bleibenden Eintrag schon eine Unterlage derselben Art im selben Jahr, oder
 * hängt am doppelten Eintrag ein hochgeladenes PDF (dessen Kennung den Eintrag enthält), wird nicht zusammengeführt.
 */
export function mergePlan(source: MemberDoc, target: MemberDoc, sourceDocs: AppraisalDoc[], targetDocs: AppraisalDoc[]):
  { ok: true; docIds: string[]; sharedWith: string[] | null } | { ok: false; reason: 'same' | 'conflict' | 'pdf'; docs: AppraisalDoc[] } {
  if (source.id === target.id) return { ok: false, reason: 'same', docs: [] }
  const pdf = sourceDocs.filter((d) => String(d.type || '').endsWith('_pdf') || d.isPdfUpload === true)
  if (pdf.length) return { ok: false, reason: 'pdf', docs: pdf }
  const key = (d: AppraisalDoc) => `${String(d.type || 'review')}|${String(d.period || '')}`
  const taken = new Set(targetDocs.map(key))
  const conflict = sourceDocs.filter((d) => taken.has(key(d)))
  if (conflict.length) return { ok: false, reason: 'conflict', docs: conflict }
  const low = (v: unknown) => String(v || '').trim().toLowerCase()
  const have = (Array.isArray(target.sharedWith) ? target.sharedWith : []) as string[]
  const skip = new Set([...have.map(low), low(target.ownerEmail)])
  const add = ((Array.isArray(source.sharedWith) ? source.sharedWith : []) as string[]).map(low).filter((e) => e && !skip.has(e))
  return { ok: true, docIds: sourceDocs.map((d) => d.id), sharedWith: add.length ? [...have, ...new Set(add)] : null }
}
/** Was an einer Unterlage beim Zusammenführen geschrieben wird: der neue Eintrag und woher sie kam (neu und optional). */
export const mergeDocUpdate = (source: MemberDoc, target: MemberDoc, by: string, now = new Date()) => ({ employeeId: target.id, mergedFromEmployeeId: source.id, mergedAt: now.toISOString(), mergedBy: by })
