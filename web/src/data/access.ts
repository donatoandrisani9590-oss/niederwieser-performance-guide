'use client'
// „Zugänge vorbereiten“: Konto anlegen (Zufallspasswort, das niemand kennt), einladen (Link zum Festlegen des
// Passworts), Vermerke am Mitarbeiter-Eintrag. Ablauf und Felder wie in der bisherigen App.
import { addDoc, updateDoc, createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile } from '@/data/write'
import { collection, doc } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { firebase, secondaryAuth } from './firebase'
import { createdMark, foundMark, invitedMark, type AccessRow } from '@/domain/access'

type Who = { uid: string; email?: string | null }
async function mark(r: AccessRow, fields: Record<string, unknown>, action: string, user: Who) {
  const { db } = firebase()
  // ein Konto je Adresse: Gehört die Adresse zu mehreren Einträgen derselben Person, werden alle markiert
  for (const x of r.same) await updateDoc(doc(db, 'teamMembers', x.id), fields)
  try { await addDoc(collection(db, 'auditLog'), { at: new Date().toISOString(), by: user.email || '', byUid: user.uid, action, target: 'teamMembers/' + r.m.id, targetEmail: r.email }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}
export async function createAccount(r: AccessRow, user: Who): Promise<'created' | 'exists'> {
  const second = secondaryAuth()
  try {
    const bytes = new Uint8Array(24); crypto.getRandomValues(bytes)
    const cred = await createUserWithEmailAndPassword(second.auth, r.email, Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('') + 'aA1!')
    if (r.m.name) await updateProfile(cred.user, { displayName: String(r.m.name) })
    await signOut(second.auth)
  } catch (err) {
    if (String((err as { code?: string }).code || '') === 'auth/email-already-in-use') { await mark(r, foundMark(), 'account_found', user); return 'exists' }
    throw err
  } finally { second.close() }
  await mark(r, createdMark(user.email || ''), 'account_created', user)
  return 'created'
}
export async function inviteAccount(r: AccessRow, user: Who) {
  await sendPasswordResetEmail(firebase().auth, r.email)
  await mark(r, invitedMark(user.email || ''), 'account_invited', user)
}
/** Bei einer Sperre des Anbieters wird der Sammel-Lauf abgebrochen. */
export const isProviderStop = (err: unknown) => /too-many-requests|quota-exceeded|operation-not-allowed|network-request-failed/.test(String((err as { code?: string }).code || ''))
