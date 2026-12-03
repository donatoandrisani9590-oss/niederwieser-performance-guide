'use client'
// KI-Assistent: die Unterlagen, die mit einer Frage mitgehen dürfen. NUR LESEN, mit den Rechten der angemeldeten
// Person (dieselben Abfragen wie „Mein Bereich“ und wie der geöffnete Bogen). Was jemand nicht sehen darf, kann
// auch die KI nicht sehen.
import type { User } from 'firebase/auth'
import { isSubmitted } from '@/domain/myArea'
import type { AppraisalDoc } from '@/domain/placement'
import { fetchMemberDocs } from './memberDocs'
import { loadMyArea } from './myArea'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { firebase } from './firebase'
import type { KiMember } from '@/domain/kiText'

const KEEP_MS = 60_000
let kept: { key: string; at: number; docs: Promise<AppraisalDoc[]> } | null = null

/**
 * Ohne memberId: die eigenen Unterlagen (wie „Mein Bereich“). Mit memberId: die Unterlagen der Person im geöffneten
 * Bogen; eine Selbstreflexion, die noch Entwurf ist, bleibt dabei verborgen (wie in der Oberfläche).
 */
export function kiRecords(user: User, memberId?: string): Promise<AppraisalDoc[]> {
  const key = `${user.uid}|${memberId || ''}`
  if (kept && kept.key === key && Date.now() - kept.at < KEEP_MS) return kept.docs
  const docs = memberId
    ? fetchMemberDocs(memberId).then((list) => list.filter((d) => !d.deletedAt && !(/^self/.test(String(d.type || '')) && !isSubmitted(d))))
    : loadMyArea(user).then((d) => d.docs)
  kept = { key, at: Date.now(), docs }
  docs.catch(() => { if (kept?.key === key) kept = null })
  return docs
}

/** Unterlagen einer Person aus dem eigenen Team; eine Selbstreflexion im Entwurf bleibt verborgen (wie in der Oberfläche). */
export const kiMemberDocs = (memberId: string): Promise<AppraisalDoc[]> =>
  fetchMemberDocs(memberId).then((list) => list.filter((d) => !d.deletedAt && !(/^self/.test(String(d.type || '')) && !isSubmitted(d))))

let keptTeam: { key: string; at: number; team: Promise<KiMember[]> } | null = null
/**
 * Das Team der angemeldeten Person, mit ihren Rechten gelesen: eigene Mitarbeiter und mit ihr geteilte; HR sieht alle.
 * Eigene stehen vorn. NUR LESEN.
 */
export function kiTeam(user: User, isHr: boolean): Promise<KiMember[]> {
  const key = `${user.uid}|${isHr}`
  if (keptTeam && keptTeam.key === key && Date.now() - keptTeam.at < KEEP_MS) return keptTeam.team
  const { db } = firebase()
  const mail = String(user.email || '').toLowerCase()
  const col = collection(db, 'teamMembers')
  const team = Promise.all([
    getDocs(query(col, where('userId', '==', user.uid))),
    mail ? getDocs(query(col, where('sharedWith', 'array-contains', mail))).catch(() => null) : null,
    isHr ? getDocs(col).catch(() => null) : null,
  ]).then((snaps) => {
    const seen = new Map<string, KiMember>()
    for (const s of snaps) if (s) for (const d of s.docs) { const v = d.data() as Record<string, unknown>; const name = String(v.name || '').trim(); if (name && !seen.has(d.id)) seen.set(d.id, { id: d.id, name, position: String(v.position || '').trim() }) }
    return [...seen.values()]
  })
  keptTeam = { key, at: Date.now(), team }
  team.catch(() => { if (keptTeam?.key === key) keptTeam = null })
  return team
}
