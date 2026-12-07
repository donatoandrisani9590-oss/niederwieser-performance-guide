'use client'
// Benutzerverwaltung (nur HR) und der eigene Konto-Eintrag. Felder wie in der bisherigen App.
import { addDoc, setDoc, updateDoc, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, updatePassword, updateProfile, serverGet, serverPost, isReadOnly, ReadOnlyError } from '@/data/write'
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore'
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import { firebase } from './firebase'
import { lockUpdate, newAccountEntry, registeredEntry, renameUpdate, type UserRow } from '@/domain/users'

type Who = { uid: string; email?: string | null }
const audit = async (user: Who, action: string, r: UserRow, extra: Record<string, unknown> = {}) => {
  try { await addDoc(collection(firebase().db, 'auditLog'), { at: new Date().toISOString(), by: user.email || '', byUid: user.uid, action, target: 'registeredUsers/' + String(r.u.id || r.uid), targetEmail: r.u.email || '', ...extra }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}
const entry = (r: UserRow) => doc(firebase().db, 'registeredUsers', String(r.u.id || r.uid))

export async function setUserLocked(r: UserRow, lock: boolean, user: Who) {
  await updateDoc(entry(r), lockUpdate(lock, user.email || ''))
  await audit(user, lock ? 'user_disabled' : 'user_enabled', r)
}
export async function renameUser(r: UserRow, name: string, user: Who) {
  const from = String(r.u.fullName || r.u.name || '')
  await updateDoc(entry(r), renameUpdate(name, user.email || ''))
  await audit(user, 'user_renamed', r, { from, to: name })
}
export async function sendReset(r: UserRow, user: Who) {
  await sendPasswordResetEmail(firebase().auth, String(r.u.email))
  await audit(user, 'password_reset_sent', r)
}
/** Kann der Server Konten löschen? (Dienst-Schlüssel hinterlegt und Schreiben eingeschaltet; im Teststand immer.) */
export const canDeleteAccounts = async () => { try { return (await serverGet('/api/konten')).state === 'ready' } catch { return false } }
/** Löscht das Anmelde-Konto über den Server (prüft dort: nur HR, kein eigenes, kein HR-Konto, kein Konto mit Team). */
export const deleteUserAccount = (r: UserRow) => serverPost('/api/konten', { uid: r.uid, entryId: String(r.u.id || r.uid) })
/** Alle Anmelde-Konten mit Adresse und Stand „Adresse bestätigt“ (über den Server; null, wenn er nicht bereit ist). */
export type AccountState = { uid: string; email: string; verified: boolean }
export async function loadAccounts(): Promise<AccountState[] | null> {
  try { const r = await serverGet('/api/konten/bestaetigen'); return r.state === 'ready' ? (r.accounts as { uid: string; email?: string; verified: boolean }[]).map((a) => ({ uid: a.uid, email: String(a.email || ''), verified: a.verified === true })) : null } catch { return null }
}
/** HR trägt die Adressen als bestätigt ein (der Server prüft: nur HR, nur Firmen-Adressen). In Päckchen, damit auch viele Konten sicher durchlaufen. */
export async function confirmEmails(uids: string[]): Promise<{ confirmed: string[]; skipped: { uid: string; code: string }[] }> {
  const out = { confirmed: [] as string[], skipped: [] as { uid: string; code: string }[] }
  for (let i = 0; i < uids.length; i += 20) {
    const r = await serverPost('/api/konten/bestaetigen', { uids: uids.slice(i, i + 20) }) as unknown as { confirmed?: string[]; skipped?: { uid: string; code: string }[] }
    out.confirmed.push(...(r.confirmed || [])); out.skipped.push(...(r.skipped || []))
  }
  return out
}
export const logExport = (r: UserRow, user: Who, members: number, appraisals: number) => audit(user, 'user_exported', r, { members, appraisals })

/** Nach der Anmeldung: Hat das Konto noch keinen Eintrag, wird er nachgetragen (wie bisher). Fehler stören die Anmeldung nicht. */
export async function ensureRegistered(uid: string, email: string) {
  try {
    const ref = doc(firebase().db, 'registeredUsers', uid)
    if (!(await getDoc(ref)).exists()) await setDoc(ref, registeredEntry(uid, email))
  } catch (err) { console.warn('Konto-Eintrag nicht nachgetragen:', err) }
}
/** Meldet, sobald HR das eigene Konto sperrt. */
export const watchLocked = (uid: string, onLocked: () => void) => onSnapshot(doc(firebase().db, 'registeredUsers', uid), (d) => { if (d.exists() && d.data().disabled === true) onLocked() }, () => {})

/** Registrieren wie bisher: Konto, Anzeigename, eigener Eintrag (mit verifyRequired) und Bestätigungs-Mail. */
export async function registerAccount(email: string, password: string, fullName: string) {
  const { auth, db } = firebase()
  const cred = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(cred.user, { displayName: fullName.trim() })
  try { await setDoc(doc(db, 'registeredUsers', cred.user.uid), newAccountEntry(cred.user.uid, email, fullName)) } catch (err) { console.warn('Konto-Eintrag nicht gespeichert:', err) }
  try { await sendEmailVerification(cred.user) } catch (err) { console.warn('Bestätigungs-Mail nicht gesendet:', err) }
  return cred.user
}
/** Muss dieses (unbestätigte) Konto seine Adresse erst bestätigen? Neue Konten ja; alle, sobald HR es einschaltet. */
export async function verifyRequired(uid: string): Promise<boolean> {
  const { db } = firebase()
  try { const reg = await getDoc(doc(db, 'registeredUsers', uid)); if (reg.exists() && reg.data().verifyRequired === true) return true } catch { /* nicht lesbar: nicht verlangen */ }
  try { const cfg = await getDoc(doc(db, 'appConfig', 'access')); return cfg.exists() && cfg.data().requireVerifiedEmail === true } catch { return false }
}

// Mein Konto: Jede Person ändert ihren eigenen Namen und ihr eigenes Passwort. Die E-Mail-Adresse bleibt, wie sie ist:
// An ihr hängt die Zuordnung der Unterlagen.
const me = () => { const u = firebase().auth.currentUser; if (!u || u.isAnonymous || !u.email) throw new Error('nw/no-account'); return u }
const ownAudit = async (action: string, extra: Record<string, unknown> = {}) => {
  const u = me()
  try { await addDoc(collection(firebase().db, 'auditLog'), { at: new Date().toISOString(), by: u.email || '', byUid: u.uid, action, target: 'registeredUsers/' + u.uid, targetEmail: u.email || '', ...extra }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}
/** Eigener Name: Anzeigename des Kontos und `fullName` im eigenen Konto-Eintrag (dieselben Felder wie bei der Änderung durch HR). */
export async function renameSelf(name: string) {
  const u = me()
  const from = u.displayName || ''
  await updateProfile(u, { displayName: name })
  await setDoc(doc(firebase().db, 'registeredUsers', u.uid), renameUpdate(name, u.email || ''), { merge: true })
  await ownAudit('own_name_changed', { from, to: name })
}
/** Eigenes Passwort: erst das bisherige prüfen, dann das neue setzen. Die Sitzung in diesem Browser bleibt bestehen. */
export async function changeOwnPassword(current: string, next: string) {
  const u = me()
  if (isReadOnly()) throw new ReadOnlyError()
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email || '', current))
  await updatePassword(u, next)
  await ownAudit('own_password_changed')
}
/** Link zum Zurücksetzen an die eigene Adresse (wenn das bisherige Passwort nicht mehr bekannt ist). */
export const sendOwnReset = () => sendPasswordResetEmail(firebase().auth, me().email || '')

// Zugang mit Initialpasswort (03.12.2026): HR lässt den Server ein Konto anlegen oder das Passwort neu setzen.
/** Antwort des Servers: das Initialpasswort (nur hier, wird nirgends gespeichert) und ob das Konto neu ist. */
export type InitialAccess = { password: string; created: boolean; hadLogin: boolean }
/** Startpasswort setzen: ohne password erzeugt der Server eins, mit password gilt das von HR festgelegte. */
export async function setInitialAccess(email: string, name: string, password?: string): Promise<InitialAccess> {
  const r = await serverPost('/api/konten/zugang', password ? { email, name, password } : { email, name }) as unknown as InitialAccess
  return { password: String(r.password || ''), created: r.created === true, hadLogin: r.hadLogin === true }
}
/** Meldet, ob das Konto erst ein eigenes Passwort festlegen muss (Feld mustChangePassword im eigenen Konto-Eintrag). */
export const watchMustChange = (uid: string, on: (must: boolean) => void) => onSnapshot(doc(firebase().db, 'registeredUsers', uid), (d) => on(d.exists() && d.data().mustChangePassword === true), () => on(false))
/** Eigenes Passwort nach der ersten Anmeldung festlegen; danach entfällt die Pflicht. */
export async function finishInitialPassword(next: string) {
  const u = me()
  if (isReadOnly()) throw new ReadOnlyError()
  await updatePassword(u, next)
  await setDoc(doc(firebase().db, 'registeredUsers', u.uid), { mustChangePassword: false, passwordChangedAt: new Date().toISOString() }, { merge: true })
  await ownAudit('initial_password_changed')
}
