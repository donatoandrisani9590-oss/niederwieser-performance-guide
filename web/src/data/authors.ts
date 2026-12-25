'use client'
// „Wer hat was eingetragen“ lesen und schreiben (Sammlung appraisalAuthors, siehe src/domain/authors.ts).
// Fehler stören das Speichern der Beurteilung nie: Kennen die Regeln die Sammlung noch nicht, fehlen nur die Vermerke.
import { setDoc } from '@/data/write'
import { doc, getDoc } from 'firebase/firestore'
import { firebase } from './firebase'
import type { FieldAuthors } from '@/domain/authors'

const ref = (appraisalId: string) => doc(firebase().db, 'appraisalAuthors', appraisalId)

export async function loadAuthors(appraisalId: string): Promise<FieldAuthors> {
  try { const snap = await getDoc(ref(appraisalId)); const f = snap.exists() ? snap.data().fields : null; return f && typeof f === 'object' ? (f as FieldAuthors) : {} } catch { return {} }
}
export async function saveAuthors(appraisalId: string, employeeId: string, fields: FieldAuthors): Promise<boolean> {
  try { await setDoc(ref(appraisalId), { employeeId, fields, updatedAt: new Date().toISOString() }); return true } catch (err) { console.warn('Vermerke „eingetragen von“ nicht gespeichert:', (err as { code?: string }).code || err); return false }
}
