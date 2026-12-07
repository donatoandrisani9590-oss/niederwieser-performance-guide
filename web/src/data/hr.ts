'use client'
// HR: alle Mitarbeiter-Einträge, alle Unterlagen und die Konten (für die Namen der Führungskräfte). NUR LESEN.
import { useEffect, useState } from 'react'
import { collection, onSnapshot, type QuerySnapshot } from 'firebase/firestore'
import { firebase } from './firebase'
import { ensureAccessLinks } from './accessLinks'
import type { RegisteredUser } from '@/domain/hrView'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'

export interface HrData { members: MemberDoc[]; appraisals: AppraisalDoc[]; users: RegisteredUser[]; loading: boolean; error: boolean }
const rows = <T,>(snap: QuerySnapshot): T[] => snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T)

export function useHrData(uid: string | undefined, enabled: boolean): HrData {
  const key = enabled && uid ? uid : ''
  const [state, setState] = useState<{ key: string; members?: MemberDoc[]; appraisals?: AppraisalDoc[]; users?: RegisteredUser[]; error?: boolean }>({ key: '' })
  useEffect(() => {
    if (!key) return
    const { db } = firebase()
    const put = (patch: Partial<typeof state>) => setState((s) => ({ ...(s.key === key ? s : { key }), ...patch }))
    const stops = [
      onSnapshot(collection(db, 'teamMembers'), (s) => { const members = rows<MemberDoc>(s); put({ members }); void ensureAccessLinks(members, key) }, () => put({ error: true })),
      onSnapshot(collection(db, 'teamAppraisals'), (s) => put({ appraisals: rows<AppraisalDoc>(s) }), () => put({ error: true })),
      // Ohne Konten-Liste gibt es trotzdem eine Übersicht: Namen kommen dann aus den Unterlagen
      onSnapshot(collection(db, 'registeredUsers'), (s) => put({ users: rows<RegisteredUser>(s).map((u) => ({ ...u, uid: String(u.uid || u.id || '') })) }), () => put({ users: [] })),
    ]
    return () => stops.forEach((stop) => stop())
  }, [key])
  const cur = state.key === key ? state : { key }
  const error = !!cur.error
  return { members: cur.members || [], appraisals: cur.appraisals || [], users: cur.users || [], loading: !!key && !error && (!cur.members || !cur.appraisals || !cur.users), error }
}

/** Alle Unterlagen (für das Ziel-Dashboard; lesen dürfen nach den Regeln alle Konten). NUR LESEN. */
export function useAllAppraisals(uid: string | undefined, enabled: boolean): { appraisals: AppraisalDoc[]; loading: boolean; error: boolean } {
  const key = enabled && uid ? uid : ''
  const [state, setState] = useState<{ key: string; appraisals?: AppraisalDoc[]; error?: boolean }>({ key: '' })
  useEffect(() => {
    if (!key) return
    return onSnapshot(collection(firebase().db, 'teamAppraisals'), (s) => setState({ key, appraisals: rows<AppraisalDoc>(s) }), () => setState({ key, error: true }))
  }, [key])
  const cur = state.key === key ? state : { key }
  return { appraisals: cur.appraisals || [], loading: !!key && !cur.error && !cur.appraisals, error: !!cur.error }
}
