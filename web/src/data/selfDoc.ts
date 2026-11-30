'use client'
// Selbstreflexion laden und speichern. Wie in der bisherigen App: Gehört die bestätigte Adresse des Kontos zu genau
// einem Mitarbeiter-Eintrag, hängt die Selbstreflexion direkt daran. Sonst gehört sie dem Konto.
import { setDoc, updateDoc, signInAnonymously } from '@/data/write'
import { signOut, type User } from 'firebase/auth'
import { collection, doc, getDocsFromServer, limit, query, where, type QueryConstraint } from 'firebase/firestore'
import { firebase } from './firebase'
import { nameKey } from '@/domain/myArea'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'
import { agreedGoals, currentSelfDoc } from '@/domain/selfDoc'

export interface SelfContext { mode: 'member' | 'standalone'; member: MemberDoc | null; existing: AppraisalDoc | null; agreed: { name: string; weight: number; target: string }[] }

export async function loadSelfContext(user: User): Promise<SelfContext> {
  const { db } = firebase()
  // nur vom Server: Ein veralteter Stand aus dem Zwischenspeicher würde beim Speichern ein Doppel erzeugen
  const get = async (name: string, ...parts: QueryConstraint[]) => (await getDocsFromServer(query(collection(db, name), ...parts))).docs.map((d) => ({ ...d.data(), id: d.id }) as AppraisalDoc)
  const email = String(user.email || '').trim().toLowerCase()
  if (email && user.emailVerified) {
    const members = (await get('teamMembers', where('email', '==', email))) as MemberDoc[]
    if (members.length > 0 && new Set(members.map((m) => nameKey(m.name))).size === 1 && members.length === 1) {
      const member = members[0]
      const mine = where('employeeId', '==', member.id)
      const [self, goals] = await Promise.all([
        get('teamAppraisals', mine, where('type', 'in', ['self_assessment', 'self'])),
        get('teamAppraisals', mine, where('type', '==', 'goals'), where('status', '==', 'completed')),
      ])
      return { mode: 'member', member, existing: currentSelfDoc(self, ['self_assessment', 'self']), agreed: agreedGoals(goals) }
    }
  }
  const own = await get('teamAppraisals', where('createdByUid', '==', user.uid))
  return { mode: 'standalone', member: null, existing: currentSelfDoc(own, ['self', 'self_assessment', 'self_assessment_standalone']), agreed: [] }
}

/**
 * Mitarbeiter-Link: Der Zugangscode aus der Einladung führt ohne Konto zur eigenen Selbstreflexion (wie in der
 * bisherigen App mit anonymer Anmeldung). Ein unbekannter Code öffnet nichts.
 */
export async function loadGuestContext(code: string): Promise<{ user: User; ctx: SelfContext } | null> {
  const { auth, db } = firebase()
  await auth.authStateReady()
  const user = auth.currentUser || (await signInAnonymously(auth)).user
  const get = async (name: string, ...parts: QueryConstraint[]) => (await getDocsFromServer(query(collection(db, name), ...parts))).docs.map((d) => ({ ...d.data(), id: d.id }) as AppraisalDoc)
  const members = (await get('teamMembers', where('accessCode', '==', code), limit(1))) as MemberDoc[]
  if (members.length === 0) { if (user.isAnonymous) await signOut(auth); return null }
  const member = members[0]
  const self = await get('teamAppraisals', where('employeeId', '==', member.id), where('type', 'in', ['self_assessment', 'self']))
  // Die vereinbarten Ziele sind über den Link nur lesbar, wenn die Regeln es erlauben; sonst gibt es schlicht keinen Knopf
  let agreed: SelfContext['agreed'] = []
  try { agreed = agreedGoals(await get('teamAppraisals', where('employeeId', '==', member.id), where('type', '==', 'goals'), where('status', '==', 'completed'))) } catch { /* nicht lesbar */ }
  return { user, ctx: { mode: 'member', member, existing: currentSelfDoc(self, ['self_assessment', 'self']), agreed } }
}

/** Schreibt die Selbstreflexion: bestehende Unterlage aktualisieren, sonst neu anlegen. Gibt die Kennung zurück. */
export async function saveSelf(docId: string | null, data: Record<string, unknown>): Promise<string> {
  const { db } = firebase()
  if (docId) { await updateDoc(doc(db, 'teamAppraisals', docId), data); return docId }
  const ref = doc(collection(db, 'teamAppraisals'))
  await setDoc(ref, { ...data, createdAt: new Date().toISOString() })
  return ref.id
}
