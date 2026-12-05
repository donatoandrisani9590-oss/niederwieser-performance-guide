'use client'
// Interne Notiz (managerNotes) und abgeschlossene Jahre (cycleLocks). Eigene Sammlungen; keine vorhandene Unterlage wird angefasst.
import { useEffect, useState } from 'react'
import { addDoc, setDoc } from '@/data/write'
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore'
import { firebase } from './firebase'
import { buildNote, closedYears, lockUpdate, noteId, type LockDoc, type NoteDoc } from '@/domain/notes'

type Who = { uid: string; email?: string | null }
export async function loadNote(appraisalId: string, uid: string): Promise<NoteDoc | null> {
  const snap = await getDoc(doc(firebase().db, 'managerNotes', noteId(appraisalId, uid)))
  return snap.exists() ? (snap.data() as NoteDoc) : null
}
export async function saveNote(prev: NoteDoc | null, v: { appraisalId: string; employeeId: string; note: string }, who: Who): Promise<NoteDoc> {
  const built = buildNote(prev, v, who)
  await setDoc(doc(firebase().db, 'managerNotes', noteId(v.appraisalId, who.uid)), built)
  return built
}

/** Abgeschlossene Jahre, laufend aktuell. Lässt sich die Sammlung nicht lesen (Regeln noch nicht eingespielt), gilt kein Jahr als abgeschlossen. */
export function useClosedYears(uid: string | undefined): { years: string[]; ready: boolean } {
  const [state, setState] = useState<{ years: string[]; ready: boolean }>({ years: [], ready: false })
  useEffect(() => {
    if (!uid) return
    return onSnapshot(collection(firebase().db, 'cycleLocks'), (s) => setState({ years: closedYears(s.docs.map((d) => d.data() as LockDoc)), ready: true }), () => setState({ years: [], ready: true }))
  }, [uid])
  return state
}
export async function setYearClosed(year: string, close: boolean, who: Who) {
  await setDoc(doc(firebase().db, 'cycleLocks', year), lockUpdate(year, close, who.email || ''), { merge: true })
  try { await addDoc(collection(firebase().db, 'auditLog'), { at: new Date().toISOString(), by: who.email || '', byUid: who.uid, action: close ? 'year_closed' : 'year_reopened', target: 'cycleLocks/' + year }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}
