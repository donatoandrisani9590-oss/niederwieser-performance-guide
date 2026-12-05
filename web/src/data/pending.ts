'use client'
// Wartende Selbstreflexionen: Mitarbeiter ohne Eintrag schicken ihre Selbstreflexion an die Adresse der Führungskraft.
// Die Führungskraft übernimmt sie; Ablauf und Felder wie in der bisherigen App (claimPendingSelfAssessments).
import { addDoc, updateDoc } from '@/data/write'
import { useEffect, useState } from 'react'
import { collection, doc, getDocs, limit, onSnapshot, query, where } from 'firebase/firestore'
import { firebase } from './firebase'
import { newAccessCode, newMemberDoc } from '@/domain/memberActions'
import type { AppraisalDoc } from '@/domain/placement'

type Who = { uid: string; email?: string | null }
export function usePendingSelf(uid: string | undefined, email: string | null | undefined): AppraisalDoc[] {
  const mail = (email || '').toLowerCase()
  const key = uid && mail ? `${uid}|${mail}` : ''
  const [state, setState] = useState<{ key: string; docs: AppraisalDoc[] }>({ key: '', docs: [] })
  useEffect(() => {
    if (!key) return
    return onSnapshot(query(collection(firebase().db, 'teamAppraisals'), where('pendingForEmail', '==', mail), where('pendingStatus', '==', 'pending_claim')),
      (s) => setState({ key, docs: s.docs.map((d) => ({ ...d.data(), id: d.id }) as AppraisalDoc) }), () => setState({ key, docs: [] }))
  }, [key, mail])
  return state.key === key ? state.docs : []
}
export const pendingName = (d: AppraisalDoc) => String(d.employeeName || (d.formData as Record<string, unknown> | undefined)?.employee || '')

/** Übernehmen: vorhandenen Mitarbeiter-Eintrag (gleiche Adresse im eigenen Team) nutzen, sonst anlegen; dann die Unterlage zuordnen. */
export async function claimPending(list: AppraisalDoc[], user: Who): Promise<{ ok: number; failed: number }> {
  const { db } = firebase()
  let ok = 0, failed = 0
  for (const p of list) {
    try {
      const email = String(p.employeeEmail || '')
      let memberId = ''
      if (email) {
        const found = await getDocs(query(collection(db, 'teamMembers'), where('userId', '==', user.uid), where('email', '==', email), limit(1)))
        if (!found.empty) memberId = found.docs[0].id
      }
      if (!memberId) memberId = (await addDoc(collection(db, 'teamMembers'), newMemberDoc({ name: pendingName(p) || 'Unbekannt', position: String((p.formData as Record<string, unknown> | undefined)?.position || ''), email }, user, newAccessCode()))).id
      await updateDoc(doc(db, 'teamAppraisals', p.id), { userId: user.uid, employeeId: memberId, pendingStatus: 'claimed', claimedAt: new Date().toISOString(), claimedByEmail: user.email || '' })
      ok++
    } catch (err) { console.warn('Selbstreflexion nicht übernommen:', err); failed++ }
  }
  return { ok, failed }
}
