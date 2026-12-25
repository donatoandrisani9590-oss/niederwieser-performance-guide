'use client'
// Selbstreflexion laden und speichern. Wie in der bisherigen App: Gehört die bestätigte Adresse des Kontos zu genau
// einem Mitarbeiter-Eintrag, hängt die Selbstreflexion direkt daran. Sonst gehört sie dem Konto.
import { setDoc, updateDoc, signInAnonymously } from '@/data/write'
import { signOut, type User } from 'firebase/auth'
import { collection, doc, getDocFromServer, getDocsFromServer, limit, query, where, type QueryConstraint } from 'firebase/firestore'
import { firebase } from './firebase'
import { memberIdForCode } from './accessLinks'
import { nameKey } from '@/domain/myArea'
import { currentCycleYear, docYear, selfCycleYear, type AppraisalDoc, type MemberDoc } from '@/domain/placement'
import { agreedGoals, currentSelfDoc, isSelfSubmitted } from '@/domain/selfDoc'
import { otherSelfInYear, selfDeletedVerdict } from '@/domain/deletedMeanwhile'

export interface SelfContext { mode: 'member' | 'standalone'; member: MemberDoc | null; existing: AppraisalDoc | null; agreed: { name: string; weight: number; target: string }[]; /** Name der Führungskraft aus der letzten Zielvereinbarung (nur zum Vorbelegen eines neuen Bogens) */ managerName?: string; /** Selbstreflexion des Vorjahres (nur zum Nachlesen) */ previous?: AppraisalDoc | null; /** Entwicklungsziele aus der Zielvereinbarung dieses Jahres (nur zum Nachlesen) */ devGoals?: { name: string; target: string; deadline: string }[] }

/** Die abgeschickte Selbstreflexion des Vorjahres (die zuletzt geänderte, falls es mehrere gibt). Nur zum Nachlesen. */
const previousSelf = (docs: AppraisalDoc[], lastYear: string) => docs.filter((d) => isSelfSubmitted(d) && selfCycleYear(d) === lastYear).sort((x, y) => String(y.updatedAt || y.createdAt || '').localeCompare(String(x.updatedAt || x.createdAt || '')))[0] || null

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
      const year = currentCycleYear(), lastYear = String(Number(year) - 1)
      const previous = previousSelf(self, lastYear)
      const agreement = goals.filter((d) => docYear(d) === year).sort((x, y) => String(y.updatedAt || y.createdAt || '').localeCompare(String(x.updatedAt || x.createdAt || '')))[0]
      // Führungskraft nur aus der Vereinbarung dieses Jahres (nach einem Wechsel stünde sonst die frühere im Bogen)
      const managerName = String(((agreement?.formData || {}) as Record<string, unknown>).manager || agreement?.managerName || '').trim()
      const devGoals = ((agreement && Array.isArray(agreement.devGoals) ? agreement.devGoals : []) as Record<string, unknown>[]).filter((d) => d && String(d.name || '').trim()).map((d) => ({ name: String(d.name).trim(), target: String(d.target || '').trim(), deadline: String(d.deadline || '') }))
      return { mode: 'member', member, existing: currentSelfDoc(self, ['self_assessment', 'self']), agreed: agreedGoals(goals), managerName, previous, devGoals }
    }
  }
  const own = await get('teamAppraisals', where('createdByUid', '==', user.uid))
  const kinds = ['self', 'self_assessment', 'self_assessment_standalone']
  return { mode: 'standalone', member: null, existing: currentSelfDoc(own, kinds), agreed: [], previous: previousSelf(own.filter((d) => kinds.includes(String(d.type))), String(Number(currentCycleYear()) - 1)) }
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
  // Neuer Weg (Regeln Stufe 2b): Das Dokument zum Zugangscode nennt den Eintrag; die Sitzung meldet sich dafür an
  // (linkSessions), danach ist genau dieser Eintrag lesbar. Gibt es das Dokument noch nicht, gilt der bisherige Weg
  // über die Suche in der Mitarbeiterliste.
  let member: MemberDoc | null = null
  const linked = await memberIdForCode(code)
  if (linked) {
    try {
      await setDoc(doc(db, 'linkSessions', user.uid), { code, memberId: linked, at: new Date().toISOString() })
      const snap = await getDocFromServer(doc(db, 'teamMembers', linked))
      if (snap.exists() && snap.data().accessCode === code) member = { ...snap.data(), id: snap.id } as MemberDoc
    } catch { /* weiter mit dem bisherigen Weg */ }
  }
  if (!member) {
    let members: MemberDoc[] = []
    try { members = (await get('teamMembers', where('accessCode', '==', code), limit(1))) as MemberDoc[] } catch { /* unter Stufe 2b nicht mehr erlaubt */ }
    if (members.length === 0) { if (user.isAnonymous) await signOut(auth); return null }
    member = members[0]
  }
  const self = await get('teamAppraisals', where('employeeId', '==', member.id), where('type', 'in', ['self_assessment', 'self']))
  // Die vereinbarten Ziele sind über den Link nur lesbar, wenn die Regeln es erlauben; sonst gibt es schlicht keinen Knopf
  let agreed: SelfContext['agreed'] = []
  try { agreed = agreedGoals(await get('teamAppraisals', where('employeeId', '==', member.id), where('type', '==', 'goals'), where('status', '==', 'completed'))) } catch { /* nicht lesbar */ }
  return { user, ctx: { mode: 'member', member, existing: currentSelfDoc(self, ['self_assessment', 'self']), agreed, previous: previousSelf(self, String(Number(currentCycleYear()) - 1)) } }
}

/** Schreibt die Selbstreflexion: bestehende Unterlage aktualisieren, sonst neu anlegen. Gibt die Kennung zurück. */
export async function saveSelf(docId: string | null, data: Record<string, unknown>): Promise<string> {
  const { db } = firebase()
  if (docId) { await updateDoc(doc(db, 'teamAppraisals', docId), data); return docId }
  const ref = doc(collection(db, 'teamAppraisals'))
  await setDoc(ref, { ...data, createdAt: new Date().toISOString() })
  return ref.id
}

/**
 * Inzwischen gelöscht G3: Gibt es die Selbstreflexion noch? Nur nach einem fehlgeschlagenen Schreiben (SelfForm.write),
 * nur lesen, nur vom Server (der Zwischenspeicher kann alt sein). Fehlt sie, wird wie beim Laden gesucht, ob es für das
 * Jahr inzwischen eine andere gibt. Das Urteil (there, gone, replaced, unknown) fällt in domain/deletedMeanwhile.ts.
 */
export async function selfDocState(docId: string, o: { ctx: SelfContext; user: User }): Promise<'there' | 'gone' | 'replaced' | 'unknown'> {
  const { db } = firebase()
  let byId: 'exists' | 'missing' | 'denied' | 'error'
  try {
    byId = (await getDocFromServer(doc(db, 'teamAppraisals', docId))).exists() ? 'exists' : 'missing'
  } catch (err) {
    byId = (err as { code?: string }).code === 'permission-denied' ? 'denied' : 'error'
  }
  let other = false
  if (byId === 'missing') {
    // dieselbe Abfrage wie beim Laden: mit Mitarbeiter-Eintrag nach Eintrag und Art, sonst nach dem Konto
    const member = o.ctx.mode === 'member' ? o.ctx.member : null
    const kinds = member ? ['self_assessment', 'self'] : ['self', 'self_assessment', 'self_assessment_standalone']
    const parts = member ? [where('employeeId', '==', member.id), where('type', 'in', ['self_assessment', 'self'])] : [where('createdByUid', '==', o.user.uid)]
    try {
      const docs = (await getDocsFromServer(query(collection(db, 'teamAppraisals'), ...parts))).docs.map((d) => ({ ...d.data(), id: d.id }) as AppraisalDoc)
      other = otherSelfInYear(docs, docId, currentCycleYear(), kinds)
    } catch { other = false }
  }
  return selfDeletedVerdict({ byId, account: !o.user.isAnonymous, other })
}
