'use client'
// Team laden: eigene und mit mir geteilte Mitarbeiter, dazu ihre Unterlagen. NUR LESEN.
// Dieselben Abfragen wie die bisherige App, aber ohne deren stille Korrekturen (Zugangscodes erzeugen, Zuordnung
// reparieren): Die neue App schreibt in dieser Etappe nichts.
import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where, type QuerySnapshot } from 'firebase/firestore'
import { firebase } from './firebase'
import { ensureAccessLinks } from './accessLinks'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'

export interface TeamMember extends MemberDoc { shared: boolean }
export interface TeamData { members: TeamMember[]; appraisals: AppraisalDoc[]; loading: boolean; error: boolean }

const rows = <T extends { id: string }>(snap: QuerySnapshot): T[] => snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T)

export function useTeam(uid: string | undefined, email: string | null | undefined): TeamData {
  // Jeder Stand merkt sich, für welches Konto er geladen wurde: Nach einem Kontowechsel zählt nichts Altes.
  const key = uid ? `${uid}|${(email || '').toLowerCase()}` : ''
  const [state, setState] = useState<{ key: string; owned?: TeamMember[]; shared?: TeamMember[]; byOwner?: AppraisalDoc[]; error?: boolean }>({ key: '' })
  const [byMember, setByMember] = useState<Record<string, AppraisalDoc[]>>({})
  const cur = state.key === key ? state : { key }

  useEffect(() => {
    if (!uid) return
    const { db } = firebase()
    const mail = (email || '').toLowerCase()
    const put = (patch: Partial<typeof state>) => setState((s) => ({ ...(s.key === key ? s : { key }), ...patch }))
    const stops = [
      onSnapshot(query(collection(db, 'teamMembers'), where('userId', '==', uid)), (s) => { const owned = rows<TeamMember>(s).map((m) => ({ ...m, shared: false })); put({ owned }); void ensureAccessLinks(owned, uid) }, () => put({ error: true })),
      onSnapshot(query(collection(db, 'teamAppraisals'), where('userId', '==', uid)), (s) => put({ byOwner: rows<AppraisalDoc>(s) }), () => put({ error: true })),
      mail
        ? onSnapshot(query(collection(db, 'teamMembers'), where('sharedWith', 'array-contains', mail)), (s) => put({ shared: rows<TeamMember>(s).map((m) => ({ ...m, shared: true })) }), () => put({ shared: [] }))
        : () => {},
    ]
    return () => stops.forEach((stop) => stop())
  }, [uid, email, key])

  const owned = cur.owned, shared = cur.shared ?? (email ? undefined : []), byOwner = cur.byOwner

  // Unterlagen je Mitarbeiter: zeigt auch, was eine andere Führungskraft angelegt hat (geteilte Mitarbeiter, Wechsel)
  const ids = [...(owned || []), ...(shared || [])].map((m) => m.id).sort().join('|')
  useEffect(() => {
    if (!ids) return
    const { db } = firebase()
    const stops = ids.split('|').map((id) =>
      onSnapshot(query(collection(db, 'teamAppraisals'), where('employeeId', '==', id)), (s) => setByMember((all) => ({ ...all, [id]: rows<AppraisalDoc>(s) })), () => setByMember((all) => ({ ...all, [id]: all[id] || [] }))))
    return () => stops.forEach((stop) => stop())
  }, [ids])

  const memberMap = new Map<string, TeamMember>()
  for (const m of [...(owned || []), ...(shared || [])]) if (!memberMap.has(m.id)) memberMap.set(m.id, m)
  const members = [...memberMap.values()].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'de'))
  const docMap = new Map<string, AppraisalDoc>()
  for (const a of [...(byOwner || []), ...(ids ? ids.split('|') : []).flatMap((id) => byMember[id] || [])]) if (!docMap.has(a.id)) docMap.set(a.id, a)

  const error = !!cur.error
  // Fertig erst, wenn auch die Unterlagen jedes Mitarbeiters da sind: sonst stünde kurz „Offen“, wo etwas vorliegt
  const waiting = !owned || !shared || !byOwner || (ids ? ids.split('|') : []).some((id) => !(id in byMember))
  return { members, appraisals: [...docMap.values()], loading: !!uid && !error && waiting, error }
}
