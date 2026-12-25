'use client'
// Papierkorb (nur HR): entfernte Mitarbeiter und einzeln gelöschte Unterlagen ansehen, wiederherstellen, endgültig löschen.
// Wie in der bisherigen App: Wiederherstellen überschreibt nie etwas Vorhandenes.
import { addDoc, deleteDoc, setDoc, updateDoc } from '@/data/write'
import { useEffect, useState } from 'react'
import { collection, doc, getDoc, getDocs, onSnapshot } from 'firebase/firestore'
import { firebase } from './firebase'

export interface TrashEntry {
  docId: string; kind?: string; status?: string; memberId?: string; memberName?: string; member?: Record<string, unknown>
  appraisalCount?: number; deletedAt?: string; deletedBy?: string; restoredAt?: string | null; restoredBy?: string; docType?: string; docYear?: string
}
type Who = { uid: string; email?: string | null }
const audit = async (user: Who, entry: Record<string, unknown>) => {
  try { await addDoc(collection(firebase().db, 'auditLog'), { at: new Date().toISOString(), by: user.email || '', byUid: user.uid, ...entry }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}

export function useTrash(uid: string | undefined, enabled: boolean): { entries: TrashEntry[]; loading: boolean; error: boolean } {
  const key = enabled && uid ? uid : ''
  const [state, setState] = useState<{ key: string; entries?: TrashEntry[]; error?: boolean }>({ key: '' })
  useEffect(() => {
    if (!key) return
    return onSnapshot(collection(firebase().db, 'trash'),
      (s) => setState({ key, entries: s.docs.map((d) => ({ ...(d.data() as TrashEntry), docId: d.id })).sort((a, b) => String(b.deletedAt || '').localeCompare(String(a.deletedAt || ''))) }),
      () => setState({ key, error: true }))
  }, [key])
  const cur = state.key === key ? state : { key }
  return { entries: cur.entries || [], loading: !!key && !cur.error && !cur.entries, error: !!cur.error }
}

/** Stellt einen Eintrag wieder her. `exists`: Den Mitarbeiter gibt es schon, dann wird nichts angefasst. */
export async function restoreTrash(t: TrashEntry, user: Who): Promise<{ exists: boolean; restored: number; skipped: number }> {
  const { db } = firebase()
  const isMember = t.kind !== 'appraisal'
  if (isMember) {
    if (!t.memberId || !t.member) throw new Error('Eintrag unvollständig')
    if ((await getDoc(doc(db, 'teamMembers', t.memberId))).exists()) return { exists: true, restored: 0, skipped: 0 }
  }
  const items = await getDocs(collection(db, 'trash', t.docId, 'items'))
  let restored = 0, skipped = 0
  for (const it of items.docs) {
    const ref = doc(db, 'teamAppraisals', it.id)
    if ((await getDoc(ref)).exists()) { skipped++; continue } // nie etwas Vorhandenes überschreiben
    await setDoc(ref, it.data().data); restored++
  }
  if (isMember) await setDoc(doc(db, 'teamMembers', t.memberId!), t.member!)
  const now = new Date().toISOString()
  await updateDoc(doc(db, 'trash', t.docId), { restoredAt: now, restoredBy: user.email || '' })
  await audit(user, { action: isMember ? 'member_restored' : 'appraisal_restored', target: 'trash/' + t.docId, employeeId: t.memberId || '', count: restored, skipped })
  return { exists: false, restored, skipped }
}

/** Löscht einen Eintrag unwiderruflich aus dem Papierkorb. */
export async function purgeTrash(t: TrashEntry, user: Who): Promise<void> {
  const { db } = firebase()
  const items = await getDocs(collection(db, 'trash', t.docId, 'items'))
  for (const it of items.docs) await deleteDoc(it.ref)
  await deleteDoc(doc(db, 'trash', t.docId))
  await audit(user, { action: 'trash_purged', target: 'trash/' + t.docId, employeeId: t.memberId || '' })
}

/**
 * Eine einzelne Unterlage löschen (nur HR): erst vollständig in den Papierkorb, dann löschen. Form wie in der
 * bisherigen App (kind 'appraisal'). Strenger: Lässt sich der Papierkorb nicht schreiben, wird nichts gelöscht.
 */
export async function trashAppraisal(id: string, year: string, user: Who) {
  const { db } = firebase()
  const ref = doc(db, 'teamAppraisals', id)
  const snap = await getDoc(ref)
  if (!snap.exists()) throw new Error('Unterlage nicht gefunden')
  const data = snap.data(), now = new Date().toISOString()
  const head = await addDoc(collection(db, 'trash'), { kind: 'appraisal', status: 'pending', appraisalId: id, memberId: data.employeeId || '',
    memberName: data.employeeName || (data.formData && data.formData.employee) || 'Unterlage', docType: data.type || 'review', docYear: year || '',
    appraisalCount: 1, deletedAt: now, deletedBy: user.email || '', deletedByUid: user.uid, restoredAt: null })
  await setDoc(doc(db, 'trash', head.id, 'items', id), { data })
  await updateDoc(head, { status: 'complete' })
  await audit(user, { action: 'appraisal_trashed', target: 'trash/' + head.id, employeeId: data.employeeId || '', appraisalId: id })
  await deleteDoc(ref)
}
