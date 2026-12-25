'use client'
// KI-Assistent: die Unterlagen, die mit einer Frage mitgehen dürfen. NUR LESEN, mit den Rechten der angemeldeten
// Person (dieselben Abfragen wie „Mein Bereich“ und wie der geöffnete Bogen). Was jemand nicht sehen darf, kann
// auch die KI nicht sehen.
import type { User } from 'firebase/auth'
import { isSubmitted } from '@/domain/myArea'
import type { AppraisalDoc } from '@/domain/placement'
import { managesMember } from '@/domain/roles'
import { fetchMember } from './documents'
import { fetchMemberDocs } from './memberDocs'
import { loadMyArea } from './myArea'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { firebase } from './firebase'
import { recordNames, type KiMember } from '@/domain/kiText'

const KEEP_MS = 60_000
let kept: { key: string; at: number; docs: Promise<AppraisalDoc[]> } | null = null

/** Die eigenen Unterlagen, dieselben wie in „Mein Bereich“ (Beurteilungen nur freigegeben, in der freigegebenen Fassung). */
export function kiRecords(user: User): Promise<AppraisalDoc[]> {
  const key = user.uid
  if (kept && kept.key === key && Date.now() - kept.at < KEEP_MS) return kept.docs
  const docs = loadMyArea(user).then((d) => d.docs)
  kept = { key, at: Date.now(), docs }
  docs.catch(() => { if (kept?.key === key) kept = null })
  return docs
}

/** Gehört diese Person zum eigenen Team (eigene, mit mir geteilte, für HR alle)? Dieselbe Regel wie beim Öffnen eines
 *  Bogens, jedes Mal frisch gelesen: Eine zurückgenommene Freigabe wirkt sofort. */
export async function kiInTeam(user: User, isHr: boolean, memberId: string): Promise<boolean> {
  const member = memberId ? await fetchMember(memberId) : null
  return !!member && managesMember(member, user, isHr)
}

/**
 * Unterlagen einer Person aus dem eigenen Team. Eine Selbstreflexion im Entwurf bleibt verborgen, auch für HR.
 * Die Zugehörigkeit wird hier noch einmal geprüft und nicht nur beim Öffnen des Bogens oder durch die Regeln der
 * Datenbank: Für alle anderen kommt nichts zurück (Datenschutz-Prüfung vom 21.12.2026).
 */
export async function kiMemberDocs(user: User, isHr: boolean, memberId: string): Promise<AppraisalDoc[]> {
  if (!(await kiInTeam(user, isHr, memberId))) return []
  return (await fetchMemberDocs(memberId)).filter((d) => d.employeeId === memberId && !d.deletedAt && !(/^self/.test(String(d.type || '')) && !isSubmitted(d)))
}

/** Alle Namen, die diese Person kennt: das eigene Team und die Namen in den eigenen Unterlagen. Nur zum Ersetzen vor dem
 *  Aufruf. Lässt sich das nicht laden, gibt es einen Fehler und keine Anfrage: kein Name geht ungeprüft hinaus. */
export async function kiKnownNames(user: User, isHr: boolean): Promise<string[]> {
  const [team, own] = await Promise.all([kiTeam(user, isHr), kiRecords(user)])
  return [...team.map((m) => m.name), ...recordNames(own)]
}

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
    isHr ? getDocs(col) : null,
  ]).then((snaps) => {
    const seen = new Map<string, KiMember>()
    for (const s of snaps) if (s) for (const d of s.docs) { const v = d.data() as Record<string, unknown>; const name = String(v.name || '').trim(); if (name && !seen.has(d.id)) seen.set(d.id, { id: d.id, name, position: String(v.position || '').trim() }) }
    return [...seen.values()]
  })
  keptTeam = { key, at: Date.now(), team }
  team.catch(() => { if (keptTeam?.key === key) keptTeam = null })
  return team
}
