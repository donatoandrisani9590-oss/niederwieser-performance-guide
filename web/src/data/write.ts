'use client'
// EINZIGE Stelle, über die die neue App schreibt (Datenbank, Konten, Dateispeicher).
//
// Leseprobe: Mit echten Daten (NEXT_PUBLIC_NW_BACKEND=live) schreibt die App NUR, wenn zusätzlich
// NEXT_PUBLIC_NW_WRITE=on gesetzt ist. Ohne diesen zweiten Schalter ist jede schreibende Aktion gesperrt:
// So lässt sich die neue App gefahrlos gegen die echten Daten ansehen, bevor umgeschaltet wird.
// eslint.config.mjs verbietet, die schreibenden Funktionen an dieser Datei vorbei zu importieren.
import * as fs from 'firebase/firestore'
import * as au from 'firebase/auth'
import * as st from 'firebase/storage'
import { IS_LIVE, firebase } from './firebase'

export class ReadOnlyError extends Error {
  code = 'nw/read-only'
  constructor() { super('Leseprobe: Es wird nichts gespeichert.') }
}
/** Im Teststand lässt sich die Leseprobe für Prüfungen einschalten (nur einschalten: Mit echten Daten entscheidet allein der Schalter). */
const testFlag = () => { try { return typeof window !== 'undefined' && window.sessionStorage.getItem('nw_web_readonly') === '1' } catch { return false } }
export const isReadOnly = () => (IS_LIVE ? process.env.NEXT_PUBLIC_NW_WRITE !== 'on' : testFlag())
const guard = <A extends unknown[], R>(fn: (...args: A) => R) => (...args: A): R => { if (isReadOnly()) throw new ReadOnlyError(); return fn(...args) }
const guardAsync = <A extends unknown[], R>(fn: (...args: A) => Promise<R>) => (...args: A): Promise<R> => (isReadOnly() ? Promise.reject(new ReadOnlyError()) : fn(...args))

// Datenbank
export const addDoc = guardAsync(fs.addDoc) as typeof fs.addDoc
export const setDoc = guardAsync(fs.setDoc) as typeof fs.setDoc
export const updateDoc = guardAsync(fs.updateDoc) as typeof fs.updateDoc
export const deleteDoc = guardAsync(fs.deleteDoc) as typeof fs.deleteDoc
export const writeBatch = guard(fs.writeBatch) as typeof fs.writeBatch
// Konten (alles, was ein Konto anlegt, ändert oder eine E-Mail auslöst)
export const createUserWithEmailAndPassword = guardAsync(au.createUserWithEmailAndPassword) as typeof au.createUserWithEmailAndPassword
export const sendEmailVerification = guardAsync(au.sendEmailVerification) as typeof au.sendEmailVerification
export const sendPasswordResetEmail = guardAsync(au.sendPasswordResetEmail) as typeof au.sendPasswordResetEmail
export const updateProfile = guardAsync(au.updateProfile) as typeof au.updateProfile
export const updatePassword = guardAsync(au.updatePassword) as typeof au.updatePassword
export const signInAnonymously = guardAsync(au.signInAnonymously) as typeof au.signInAnonymously
// Dateispeicher
export const uploadBytes = guardAsync(st.uploadBytes) as typeof st.uploadBytes
export const deleteObject = guardAsync(st.deleteObject) as typeof st.deleteObject

// Server-Teil: Aktionen, die der Server prüft und ausführt (z. B. Konto löschen). Gleiche Sperre wie oben.
export class ServerError extends Error { constructor(public code: string, public status: number) { super(code) } }
const withToken = async (path: string, init: RequestInit) => {
  const user = firebase().auth.currentUser
  if (!user) throw new ServerError('nw/not-signed-in', 401)
  const res = await fetch(path, { ...init, cache: 'no-store', headers: { ...(init.headers || {}), authorization: 'Bearer ' + (await user.getIdToken()) } })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ServerError(String(data.code || 'nw/failed'), res.status)
  return data as Record<string, unknown>
}
export const serverGet = (path: string) => withToken(path, { method: 'GET' })
export const serverPost = guardAsync((path: string, body: unknown) => withToken(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }))
