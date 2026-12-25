'use client'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { firebase } from './firebase'
import type { AppraisalDoc } from '@/domain/placement'

/** Alle Unterlagen eines Mitarbeiters (einmalig, für Verknüpfungen im Bogen). */
export async function fetchMemberDocs(memberId: string): Promise<AppraisalDoc[]> {
  const snap = await getDocs(query(collection(firebase().db, 'teamAppraisals'), where('employeeId', '==', memberId)))
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as AppraisalDoc)
}
