'use client'
// Schreibende Aktionen am Mitarbeiter-Eintrag und die Freigabe einer Beurteilung. Die Felder kommen aus
// src/domain/memberActions.ts (dieselben wie in der bisherigen App).
import { addDoc, deleteDoc, setDoc, updateDoc, writeBatch } from '@/data/write'
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { firebase } from './firebase'
import { writeAccessLink } from './accessLinks'
import { displayNameOf } from '@/domain/documents'
import { hrShareUpdate, reassignUpdate, type Person, shareWithManagerUpdate, trashHead, unshareManagerUpdate, emailUpdate, meetingUpdate, newAccessCode, newMemberDoc, scheduleClear, scheduleUpdate, shareUpdate } from '@/domain/memberActions'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'

type Who = { uid: string; email?: string | null; displayName?: string | null }
const member = (id: string) => doc(firebase().db, 'teamMembers', id)
// Protokoll: Ein Fehler hier darf die eigentliche Aktion nicht als fehlgeschlagen melden
const audit = async (user: Who, entry: Record<string, unknown>) => {
  try { await addDoc(collection(firebase().db, 'auditLog'), { at: new Date().toISOString(), by: user.email || '', byUid: user.uid, ...entry }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}

export async function addMember(input: { name: string; position: string; email?: string }, user: Who): Promise<string> {
  const code = newAccessCode()
  const id = (await addDoc(collection(firebase().db, 'teamMembers'), newMemberDoc(input, user, code))).id
  await writeAccessLink(id, code, user.uid)
  await audit(user, { action: 'member_added', target: 'teamMembers/' + id, employeeId: id, memberName: input.name })
  return id
}
export const setSchedule = (m: MemberDoc, date: Date, user: Who) => updateDoc(member(m.id), scheduleUpdate(date, displayNameOf(user)))
export const clearSchedule = (m: MemberDoc) => updateDoc(member(m.id), scheduleClear())
export async function setMeeting(m: MemberDoc, kind: 'review' | 'goal', value: boolean, year: string, user: Who) {
  await updateDoc(member(m.id), meetingUpdate(m, kind, value, year, displayNameOf(user)))
  await audit(user, { action: value ? 'meeting_done' : 'meeting_undone', target: 'teamMembers/' + m.id, employeeId: m.id, memberName: String(m.name || ''), meetingKind: kind, year })
}
export async function saveMemberEmail(m: MemberDoc, email: string, user: Who) {
  await updateDoc(member(m.id), emailUpdate(email, user.email || ''))
  await audit(user, { action: 'member_email_added', target: 'teamMembers/' + m.id })
}
export async function shareReview(m: MemberDoc, review: AppraisalDoc, share: boolean, user: Who) {
  await updateDoc(doc(firebase().db, 'teamAppraisals', review.id), shareUpdate(m, review, share, user.email || ''))
  await audit(user, { action: share ? 'share_with_employee' : 'unshare_with_employee', target: review.id, employeeId: m.id, docType: review.type || 'review' })
}

/** Mit einer zweiten Führungskraft teilen. Gibt false zurück, wenn schon geteilt. */
export async function shareWithManager(m: MemberDoc, email: string, user: Who): Promise<boolean> {
  const update = shareWithManagerUpdate(m, email, user.email, user.uid)
  if (!update) return false
  await updateDoc(member(m.id), update)
  return true
}
/** HR: Mitarbeiter mit weiteren Führungskräften teilen. Schreibt nur die Teilen-Liste. Gibt die neu eingetragenen Adressen zurück. */
export async function hrShareMember(m: MemberDoc, emails: string[], ownerEmail: string, user: Who): Promise<string[]> {
  const update = hrShareUpdate(m, emails, ownerEmail)
  if (!update) return []
  const before = (Array.isArray(m.sharedWith) ? m.sharedWith : []).length
  await updateDoc(member(m.id), update)
  const added = update.sharedWith.slice(before)
  await audit(user, { action: 'member_shared_by_hr', target: 'teamMembers/' + m.id, employeeId: m.id, memberName: String(m.name || ''), sharedWith: added })
  return added
}
/** HR: Teilen mit einer Führungskraft beenden (nur die Teilen-Liste). */
export async function hrUnshareMember(m: MemberDoc, email: string, user: Who) {
  await updateDoc(member(m.id), unshareManagerUpdate(m, email))
  await audit(user, { action: 'member_unshared_by_hr', target: 'teamMembers/' + m.id, employeeId: m.id, memberName: String(m.name || ''), sharedWith: [email.toLowerCase()] })
}
export const unshareManager = (m: MemberDoc, email: string) => updateDoc(member(m.id), unshareManagerUpdate(m, email))

/**
 * Mitarbeiter entfernen: erst vollständig in den Papierkorb, dann löschen (HR kann wiederherstellen).
 * Strenger als die bisherige App: Lässt sich der Papierkorb nicht vollständig schreiben, wird NICHTS gelöscht.
 * Gibt die Sicherung (Eintrag und Unterlagen) zurück, damit die Oberfläche sie als Datei anbieten kann.
 */
export async function removeMember(m: MemberDoc, user: Who): Promise<{ count: number }> {
  const { db } = firebase()
  const snap = await getDoc(member(m.id))
  if (!snap.exists()) throw new Error('Mitarbeiter-Eintrag nicht gefunden')
  // Alle Unterlagen der Person, auch die einer früheren Führungskraft (nach einer neuen Zuordnung tragen sie weiter
  // deren Kennung). Sonst blieben sie ohne Mitarbeiter-Eintrag liegen, obwohl der Dialog den Papierkorb zusagt.
  const docs = (await getDocs(query(collection(db, 'teamAppraisals'), where('employeeId', '==', m.id)))).docs
  const trash = doc(collection(db, 'trash'))
  await setDoc(trash, trashHead(m.id, snap.data(), docs.length, user))
  for (const d of docs) await setDoc(doc(db, 'trash', trash.id, 'items', d.id), { data: d.data() })
  await updateDoc(trash, { status: 'complete' })
  await audit(user, { action: 'member_trashed', target: 'trash/' + trash.id, employeeId: m.id, count: docs.length })
  // erst jetzt löschen: zuerst die Unterlagen, dann den Eintrag (die strengeren Regeln prüfen das Löschen einer
  // Unterlage am Mitarbeiter-Eintrag; er muss dabei noch da sein)
  const batch = writeBatch(db)
  docs.forEach((d) => batch.delete(d.ref))
  await batch.commit()
  await deleteDoc(member(m.id))
  return { count: docs.length }
}

/** HR: Mitarbeiter einer anderen Führungskraft zuordnen. Schreibt nur den Mitarbeiter-Eintrag, keine Unterlage. False, wenn sich nichts ändert. */
export async function reassignMember(m: MemberDoc, from: Person, to: Person, opts: { reason?: string; keepAccess?: boolean }, user: Who): Promise<boolean> {
  const update = reassignUpdate(m, from, to, { ...opts, by: user.email || '' })
  if (!update) return false
  await updateDoc(member(m.id), update)
  await audit(user, { action: 'member_reassigned', target: 'teamMembers/' + m.id, employeeId: m.id, fromUserId: from.uid, toUserId: to.uid })
  return true
}
