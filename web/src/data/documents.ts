'use client'
// Unterlagen lesen und speichern. Geschrieben wird wie in der bisherigen App: bestehende Unterlagen mit „merge“
// (Felder, die dieser Bogen nicht kennt, bleiben stehen), der Eigentümer bleibt, das Gesprächsdatum wird als
// Termin am Mitarbeiter-Eintrag nachgezogen.
import { addDoc, setDoc, updateDoc } from '@/data/write'
import { collection, doc, getDoc } from 'firebase/firestore'
import { firebase } from './firebase'
import { displayNameOf, scheduleFromForm, withSaveMeta } from '@/domain/documents'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'

export async function fetchMember(id: string): Promise<MemberDoc | null> {
  const snap = await getDoc(doc(firebase().db, 'teamMembers', id))
  return snap.exists() ? ({ ...snap.data(), id: snap.id } as MemberDoc) : null
}

export async function fetchDocument(id: string): Promise<AppraisalDoc | null> {
  const snap = await getDoc(doc(firebase().db, 'teamAppraisals', id))
  return snap.exists() ? ({ ...snap.data(), id: snap.id } as AppraisalDoc) : null
}

export async function saveDocument(built: AppraisalDoc, user: { uid: string; email?: string | null; displayName?: string | null }): Promise<AppraisalDoc> {
  const { db } = firebase()
  const ref = doc(db, 'teamAppraisals', built.id)
  const snap = await getDoc(ref)
  const stored = snap.exists() ? ({ ...snap.data(), id: snap.id } as AppraisalDoc) : null
  const saved = withSaveMeta(built, stored, user)
  if (stored) await setDoc(ref, saved, { merge: true })
  else await setDoc(ref, saved)

  // Termin nachziehen: Ein Fehler hier macht das Speichern der Unterlage nicht ungeschehen
  if (saved.employeeId) {
    try {
      const member = await fetchMember(saved.employeeId)
      const scheduledAt = scheduleFromForm(saved, stored, member || undefined)
      if (scheduledAt) await updateDoc(doc(db, 'teamMembers', saved.employeeId), { scheduledAt, scheduledSource: 'form', scheduledByName: displayNameOf(user) || '' })
    } catch (err) { console.warn('Termin konnte nicht übernommen werden:', err) }
  }
  return saved
}

/** „Gelesen und besprochen“: Die beurteilte Person bestätigt ihre freigegebene Beurteilung (Felder wie in der bisherigen App). */
export async function acknowledgeReview(id: string, email: string): Promise<string> {
  const at = new Date().toISOString()
  await updateDoc(doc(firebase().db, 'teamAppraisals', id), { employeeAcknowledgedAt: at, employeeAcknowledgedBy: email })
  return at
}

/** Protokoll: HR hat eine abgeschlossene Beurteilung mit Begründung geändert (wie in der bisherigen App). Fehler stören nicht. */
export async function logHrChange(user: { uid: string; email?: string | null }, saved: AppraisalDoc, reason: string, before: AppraisalDoc | null) {
  try { await addDoc(collection(firebase().db, 'auditLog'), { at: new Date().toISOString(), by: user.email || '', byUid: user.uid, action: 'review_changed_by_hr', target: saved.id, employeeId: saved.employeeId || '', reason, gpsBefore: before?.gpsScore ?? null, gpsAfter: saved.gpsScore ?? null }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}
