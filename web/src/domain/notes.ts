// Interne Notiz zur Beurteilung und abgeschlossene Beurteilungsjahre.
//
// NEUE SAMMLUNGEN (Freigabe des Auftraggebers vom 30.11.2026), nur von der neuen App geschrieben:
//   managerNotes/<Beurteilung>_<uid>  { appraisalId, employeeId, userId, by, note, createdAt, updatedAt }
//   cycleLocks/<Jahr>                 { year, closed, closedAt, closedBy, reopenedAt, reopenedBy }
// Keine vorhandene Unterlage wird dafür angefasst.

export const NOTE_MAX = 4000
export const noteId = (appraisalId: string, uid: string) => `${appraisalId}_${uid}`
export interface NoteDoc { appraisalId: string; employeeId: string; userId: string; by: string; note: string; createdAt: string; updatedAt: string }
export function buildNote(prev: Partial<NoteDoc> | null, v: { appraisalId: string; employeeId: string; note: string }, who: { uid: string; email?: string | null }, now = new Date()): NoteDoc {
  const iso = now.toISOString()
  return { appraisalId: v.appraisalId, employeeId: v.employeeId, userId: who.uid, by: who.email || '', note: v.note.replace(/\s+$/, '').slice(0, NOTE_MAX), createdAt: String(prev?.createdAt || iso), updatedAt: iso }
}

export interface LockDoc { year: string; closed: boolean; closedAt?: string; closedBy?: string; reopenedAt?: string; reopenedBy?: string }
/** Jahre, die HR abgeschlossen hat (und nicht wieder geöffnet). */
export const closedYears = (locks: Partial<LockDoc>[]): string[] => locks.filter((l) => l && l.closed === true && /^\d{4}$/.test(String(l.year || ''))).map((l) => String(l.year)).sort()
export function lockUpdate(year: string, close: boolean, by: string, now = new Date()): Partial<LockDoc> {
  const iso = now.toISOString()
  return close ? { year, closed: true, closedAt: iso, closedBy: by } : { year, closed: false, reopenedAt: iso, reopenedBy: by }
}
/** Darf in einem Bogen dieses Beurteilungsjahres noch geschrieben werden? HR immer (HR kann das Jahr auch wieder öffnen). */
export const canWriteYear = (year: string, closed: string[], isHr: boolean) => isHr || !closed.includes(String(year))
