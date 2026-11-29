'use client'
// Schreibende Aktionen am Mitarbeiter-Eintrag und die Freigabe einer Beurteilung. Die Felder kommen aus
// src/domain/memberActions.ts (dieselben wie in der bisherigen App).
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore'
import { firebase } from './firebase'
import { displayNameOf } from '@/domain/documents'
import { emailUpdate, meetingUpdate, newAccessCode, newMemberDoc, scheduleClear, scheduleUpdate, shareUpdate } from '@/domain/memberActions'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'

type Who = { uid: string; email?: string | null; displayName?: string | null }
const member = (id: string) => doc(firebase().db, 'teamMembers', id)
// Protokoll: Ein Fehler hier darf die eigentliche Aktion nicht als fehlgeschlagen melden
const audit = async (user: Who, entry: Record<string, unknown>) => {
  try { await addDoc(collection(firebase().db, 'auditLog'), { at: new Date().toISOString(), by: user.email || '', byUid: user.uid, ...entry }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}

export async function addMember(input: { name: string; position: string; email?: string }, user: Who): Promise<string> {
  return (await addDoc(collection(firebase().db, 'teamMembers'), newMemberDoc(input, user, newAccessCode()))).id
}
export const setSchedule = (m: MemberDoc, date: Date, user: Who) => updateDoc(member(m.id), scheduleUpdate(date, displayNameOf(user)))
export const clearSchedule = (m: MemberDoc) => updateDoc(member(m.id), scheduleClear())
export const setMeeting = (m: MemberDoc, kind: 'review' | 'goal', value: boolean, year: string, user: Who) => updateDoc(member(m.id), meetingUpdate(m, kind, value, year, displayNameOf(user)))
export async function saveMemberEmail(m: MemberDoc, email: string, user: Who) {
  await updateDoc(member(m.id), emailUpdate(email, user.email || ''))
  await audit(user, { action: 'member_email_added', target: 'teamMembers/' + m.id })
}
export async function shareReview(m: MemberDoc, review: AppraisalDoc, share: boolean, user: Who) {
  await updateDoc(doc(firebase().db, 'teamAppraisals', review.id), shareUpdate(m, review, share, user.email || ''))
  await audit(user, { action: share ? 'share_with_employee' : 'unshare_with_employee', target: review.id, employeeId: m.id, docType: review.type || 'review' })
}
