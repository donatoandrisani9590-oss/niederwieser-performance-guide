'use client'
// „Mein Bereich“ laden: die Unterlagen der angemeldeten Person. NUR LESEN.
// Dieselben Abfragen und dieselben Grenzen wie in der bisherigen App:
//  - Selbstreflexionen, die dieses Konto selbst angelegt hat (createdByUid).
//  - Unterlagen des Mitarbeiter-Eintrags mit derselben, BESTÄTIGTEN E-Mail-Adresse. Steht die Adresse bei Einträgen
//    mit verschiedenen Namen, wird nichts davon gezeigt.
//  - Zielvereinbarungen nur abgeschlossen; Beurteilungen nur abgeschlossen UND freigegeben, und zwar die freigegebene
//    Fassung. Entwürfe und nicht Freigegebenes werden gar nicht erst abgefragt.
import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import { collection, getDocsFromServer, query, where, type QueryConstraint } from 'firebase/firestore'
import { firebase } from './firebase'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'
import { nameKey } from '@/domain/myArea'

export interface MyAreaData {
  status: 'loading' | 'ready' | 'error'
  docs: AppraisalDoc[]
  members: MemberDoc[]
  /** Die Adresse steht bei Einträgen mit verschiedenen Namen: nichts davon wird gezeigt */
  conflict: boolean
  /** Die Adresse des Kontos ist nicht bestätigt: nur selbst Angelegtes wird gezeigt */
  unverified: boolean
}

const SELF_TYPES = ['self', 'self_assessment', 'self-reflection', 'self_assessment_standalone', 'self_pdf']

export async function loadMyArea(user: User): Promise<Omit<MyAreaData, 'status'>> {
  const { db } = firebase()
  const get = async (name: string, ...parts: QueryConstraint[]) =>
    (await getDocsFromServer(query(collection(db, name), ...parts))).docs.map((d) => ({ ...d.data(), id: d.id }) as AppraisalDoc)
  const found = new Map<string, AppraisalDoc>()
  for (const x of await get('teamAppraisals', where('createdByUid', '==', user.uid))) if (/^self/.test(String(x.type || ''))) found.set(x.id, x)

  const email = String(user.email || '').trim().toLowerCase()
  const unverified = !user.emailVerified
  let members: MemberDoc[] = [], conflict = false
  if (email && !unverified) {
    members = (await get('teamMembers', where('email', '==', email))) as MemberDoc[]
    conflict = new Set(members.map((m) => nameKey(m.name))).size > 1
    if (conflict) members = []
    for (const m of members) {
      const mine = where('employeeId', '==', m.id)
      const [self, goals, goalsPdf, reviews] = await Promise.all([
        get('teamAppraisals', mine, where('type', 'in', SELF_TYPES)),
        get('teamAppraisals', mine, where('type', '==', 'goals'), where('status', '==', 'completed')),
        get('teamAppraisals', mine, where('type', '==', 'goals_pdf')),
        get('teamAppraisals', mine, where('type', '==', 'review'), where('sharedWithEmployee', '==', true)),
      ])
      for (const x of [...self, ...goals, ...goalsPdf]) found.set(x.id, x)
      for (const x of reviews) {
        const snap = x.sharedSnapshot && typeof x.sharedSnapshot === 'object' ? (x.sharedSnapshot as AppraisalDoc) : null
        // gezeigt wird ausschließlich die freigegebene, abgeschlossene Fassung
        if (!snap || snap.status !== 'completed') continue
        // Nachträgliche Änderungen (21.12.2026): Zeitpunkt, wer und frühere Fassungen mit den Unterschieden (nur lesen)
        found.set(x.id, { ...snap, id: x.id, type: 'review', sharedWithEmployeeAt: x.sharedWithEmployeeAt || '', employeeAcknowledgedAt: x.employeeAcknowledgedAt || '', sharedChangedAt: x.sharedChangedAt || '', sharedChangedByName: x.sharedChangedByName || '', sharedHistory: Array.isArray(x.sharedHistory) ? x.sharedHistory : [] })
      }
    }
  }
  return { docs: [...found.values()], members, conflict, unverified }
}

export function useMyArea(user: User | null | undefined): MyAreaData {
  const [state, setState] = useState<{ uid: string; data: Omit<MyAreaData, 'status'> | null; error: boolean }>({ uid: '', data: null, error: false })
  useEffect(() => {
    if (!user) return
    let alive = true
    loadMyArea(user).then((data) => { if (alive) setState({ uid: user.uid, data, error: false }) })
      .catch(() => { if (alive) setState({ uid: user.uid, data: null, error: true }) })
    return () => { alive = false }
  }, [user])
  const mine = user && state.uid === user.uid ? state : null
  const empty = { docs: [], members: [], conflict: false, unverified: false }
  if (mine?.data) return { status: 'ready', ...mine.data }
  return { status: mine?.error ? 'error' : 'loading', ...empty }
}
