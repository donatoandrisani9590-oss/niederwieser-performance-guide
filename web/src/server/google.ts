// Zugriff des Servers auf Konten und Datenbank (nur hier). Mit echten Daten über den Dienst-Schlüssel
// (Geheimnis NW_SERVICE_ACCOUNT, nie im Browser); ohne NEXT_PUBLIC_NW_BACKEND=live nur der lokale Emulator.
import 'server-only'
import { parseServiceAccount, serviceAssertion, verifyIdToken, type Caller } from './token'
import { serverState } from './accountRules'

const LIVE = process.env.NEXT_PUBLIC_NW_BACKEND === 'live'
const PROJECT = 'performance-manager-b0967'
// Der Auth-Emulator führt alle Konten unter dem Projekt, mit dem er gestartet wurde (Teststand: demo-nw-test)
const AUTH_PROJECT = LIVE ? PROJECT : process.env.NW_EMULATOR_PROJECT || 'demo-nw-test'
const AUTH = LIVE ? 'https://identitytoolkit.googleapis.com/v1' : 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1'
const DOCS = (LIVE ? 'https://firestore.googleapis.com/v1' : 'http://127.0.0.1:8080/v1') + `/projects/${PROJECT}/databases/(default)/documents`
const CERTS = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
const account = () => parseServiceAccount(process.env.NW_SERVICE_ACCOUNT)

export const state = () => serverState(LIVE, !!account(), process.env.NEXT_PUBLIC_NW_WRITE === 'on')

let token: { value: string; until: number } | null = null
async function bearer(): Promise<string> {
  if (!LIVE) return 'owner' // der Emulator kennt nur dieses Wort
  if (token && token.until > Date.now() + 60_000) return token.value
  const sa = account()
  if (!sa) throw new Error('nw/no-key')
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: serviceAssertion(sa, ['https://www.googleapis.com/auth/identitytoolkit', 'https://www.googleapis.com/auth/datastore']) }) })
  if (!res.ok) throw new Error('nw/token ' + res.status)
  const data = await res.json()
  token = { value: String(data.access_token), until: Date.now() + Number(data.expires_in || 0) * 1000 }
  return token.value
}
async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { authorization: 'Bearer ' + (await bearer()), 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`nw/google ${res.status}`)
  return res.json()
}

let certs: { value: Record<string, string>; until: number } | null = null
/** Wer ruft? Mit echten Daten wird die Unterschrift des Tokens geprüft; der Emulator stellt unsignierte Tokens aus und prüft selbst. */
export async function callerOf(request: Request): Promise<Caller | null> {
  const idToken = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (!idToken) return null
  if (LIVE) {
    if (!certs || certs.until < Date.now()) {
      const res = await fetch(CERTS, { cache: 'no-store' })
      if (!res.ok) return null
      certs = { value: await res.json(), until: Date.now() + 3600_000 }
    }
    return verifyIdToken(idToken, certs.value, PROJECT)
  }
  const res = await fetch(`${AUTH}/accounts:lookup?key=emulator`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }), cache: 'no-store' })
  if (!res.ok) return null
  const u = (await res.json()).users?.[0]
  return u?.localId ? { uid: String(u.localId), email: String(u.email || '').toLowerCase() } : null
}

/** Das Konto zu einer Kennung, oder null. verified: Adresse bestätigt. */
export async function accountOf(uid: string): Promise<{ uid: string; email: string; verified: boolean } | null> {
  const data = await call(`${AUTH}/projects/${AUTH_PROJECT}/accounts:lookup`, 'POST', { localId: [uid] })
  const u = data?.users?.[0]
  return u?.localId ? { uid: String(u.localId), email: String(u.email || '').toLowerCase(), verified: u.emailVerified === true } : null
}
/** Alle Konten mit dem Stand „Adresse bestätigt“ (seitenweise, höchstens 5.000). */
export async function listAccounts(): Promise<{ uid: string; email: string; verified: boolean }[]> {
  const out: { uid: string; email: string; verified: boolean }[] = []
  let page = ''
  for (let i = 0; i < 5; i++) {
    const data = await call(`${AUTH}/projects/${AUTH_PROJECT}/accounts:batchGet?maxResults=1000${page ? '&nextPageToken=' + encodeURIComponent(page) : ''}`, 'GET')
    for (const u of data?.users || []) if (u?.localId) out.push({ uid: String(u.localId), email: String(u.email || '').toLowerCase(), verified: u.emailVerified === true })
    page = String(data?.nextPageToken || '')
    if (!page) break
  }
  return out
}
/** Trägt die Adresse des Kontos als bestätigt ein. Sonst ändert sich am Konto nichts. */
export const markEmailVerified = (uid: string) => call(`${AUTH}/projects/${AUTH_PROJECT}/accounts:update`, 'POST', { localId: uid, emailVerified: true })
/** Das Konto zu einer Adresse, oder null. */
export async function accountByEmail(email: string): Promise<{ uid: string; email: string; lastLoginAt: string } | null> {
  const data = await call(`${AUTH}/projects/${AUTH_PROJECT}/accounts:lookup`, 'POST', { email: [email.toLowerCase()] })
  const u = data?.users?.[0]
  return u?.localId ? { uid: String(u.localId), email: String(u.email || '').toLowerCase(), lastLoginAt: String(u.lastLoginAt || '') } : null
}
/** Setzt ein neues Passwort; die Adresse gilt als bestätigt (HR bürgt für die Firmen-Adresse). */
export const setAccountPassword = (uid: string, password: string) => call(`${AUTH}/projects/${AUTH_PROJECT}/accounts:update`, 'POST', { localId: uid, password, emailVerified: true })
/** Legt ein Konto mit Passwort an und gibt die Kennung zurück. */
export async function createAccount(email: string, password: string, displayName: string): Promise<string> {
  const data = await call(`${AUTH}/projects/${AUTH_PROJECT}/accounts`, 'POST', { email: email.toLowerCase(), password, emailVerified: true, ...(displayName ? { displayName } : {}) })
  if (!data?.localId) throw new Error('nw/google create')
  return String(data.localId)
}
/** Gibt es die Unterlage? */
export const docExists = async (path: string) => (await call(`${DOCS}/${path}`, 'GET')) !== null
/** Setzt nur die genannten Felder; legt die Unterlage an, wenn es sie nicht gibt. Andere Felder bleiben unberührt. */
export async function mergeFields(path: string, data: Record<string, string | boolean>): Promise<void> {
  const mask = Object.keys(data).map((k) => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&')
  const res = await call(`${DOCS}/${path}?${mask}`, 'PATCH', { fields: fieldsOf(data) })
  if (!res) throw new Error('nw/google merge')
}
export const deleteAccount = (uid: string) => call(`${AUTH}/projects/${AUTH_PROJECT}/accounts:delete`, 'POST', { localId: uid })

/** Anzahl der Mitarbeiter-Einträge, die diesem Konto gehören (höchstens `limit` werden gezählt). */
export async function ownedMembers(uid: string, limit = 50): Promise<number> {
  const rows = await call(`${DOCS}:runQuery`, 'POST', { structuredQuery: { from: [{ collectionId: 'teamMembers' }], where: { fieldFilter: { field: { fieldPath: 'userId' }, op: 'EQUAL', value: { stringValue: uid } } }, select: { fields: [{ fieldPath: '__name__' }] }, limit } })
  return Array.isArray(rows) ? rows.filter((r) => r.document).length : 0
}

type Plain = Record<string, string | boolean>
function fieldsOf(data: Plain) { return fields(data) }
const fields = (data: Plain) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v }]))
/** Ändert nur die genannten Felder einer vorhandenen Unterlage; legt nichts an. False, wenn es sie nicht gibt. */
export async function patchExisting(path: string, data: Plain): Promise<boolean> {
  const mask = Object.keys(data).map((k) => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&')
  try { return (await call(`${DOCS}/${path}?${mask}&currentDocument.exists=true`, 'PATCH', { fields: fields(data) })) !== null } catch { return false }
}
export const addEntry = (collection: string, data: Plain) => call(`${DOCS}/${collection}`, 'POST', { fields: fields(data) })
/** Text-Felder der Einträge einer Sammlung (höchstens `limit`). Nur für Sammlungen, die der Server selbst schreibt. */
export async function listEntries(collection: string, limit = 1000): Promise<Record<string, string>[]> {
  const rows = await call(`${DOCS}:runQuery`, 'POST', { structuredQuery: { from: [{ collectionId: collection }], limit } })
  if (!Array.isArray(rows)) return []
  return rows.filter((r) => r.document).map((r) => Object.fromEntries(Object.entries((r.document.fields || {}) as Record<string, { stringValue?: string }>).filter(([, v]) => typeof v?.stringValue === 'string').map(([k, v]) => [k, v.stringValue as string])))
}

// KI-Assistent: Tageszähler (neue Sammlung aiUsage, nur der Server schreibt). Sonst wird hier nichts gelesen oder geändert.
/** Zahlen-Felder einer Unterlage, oder {} wenn es sie nicht gibt. */
export async function readCounters(path: string): Promise<Record<string, number>> {
  const data = await call(`${DOCS}/${path}`, 'GET')
  const out: Record<string, number> = {}
  for (const [k, v] of Object.entries((data?.fields || {}) as Record<string, { integerValue?: string }>)) if (v?.integerValue !== undefined) out[k] = Number(v.integerValue)
  return out
}
/** Erhöht ein Zahlen-Feld um eins (legt die Unterlage bei Bedarf an) und setzt die genannten Text-Felder. */
export async function bumpCounter(path: string, field: string, set: Record<string, string>): Promise<void> {
  const name = `projects/${PROJECT}/databases/(default)/documents/${path}`
  const res = await call(`${DOCS}:commit`, 'POST', { writes: [
    { update: { name, fields: fields(set) }, updateMask: { fieldPaths: Object.keys(set) }, updateTransforms: [{ fieldPath: field, increment: { integerValue: '1' } }] },
  ] })
  if (!res) throw new Error('nw/google commit')
}

// Glocke (07.12.2026): Lesen für die Mitteilungen. Nur lesend auf vorhandene Sammlungen; geschrieben wird nur in die
// neuen Sammlungen notifications und notificationState (über addEntry und mergeFields).
type Val = { stringValue?: string; booleanValue?: boolean; integerValue?: string; doubleValue?: number; timestampValue?: string; nullValue?: null; arrayValue?: { values?: Val[] }; mapValue?: { fields?: Record<string, Val> } }
function decode(v: Val): unknown {
  if (v.stringValue !== undefined) return v.stringValue
  if (v.booleanValue !== undefined) return v.booleanValue
  if (v.integerValue !== undefined) return Number(v.integerValue)
  if (v.doubleValue !== undefined) return v.doubleValue
  if (v.timestampValue !== undefined) return v.timestampValue
  if (v.arrayValue) return (v.arrayValue.values || []).map(decode)
  if (v.mapValue) return decodeFields(v.mapValue.fields)
  return null
}
const decodeFields = (f: Record<string, Val> | undefined) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, decode(v)]))
/** Eine Unterlage als einfaches Objekt, oder null. */
export async function readDoc(path: string): Promise<Record<string, unknown> | null> {
  const data = await call(`${DOCS}/${path}`, 'GET')
  return data ? decodeFields(data.fields) : null
}
/** Unterlagen einer Sammlung mit einer Bedingung (gleich, enthält, in Liste), wahlweise nur ausgewählte Felder. */
export async function queryDocs(collection: string, where: { field: string; op: 'EQUAL' | 'ARRAY_CONTAINS' | 'IN' | 'GREATER_THAN_OR_EQUAL'; value: string | string[] }, opts: { limit: number; select?: string[] }): Promise<{ id: string; data: Record<string, unknown> }[]> {
  const value = Array.isArray(where.value) ? { arrayValue: { values: where.value.map((v) => ({ stringValue: v })) } } : { stringValue: where.value }
  const structuredQuery: Record<string, unknown> = { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: where.field }, op: where.op, value } }, limit: opts.limit }
  if (opts.select) structuredQuery.select = { fields: opts.select.map((f) => ({ fieldPath: f })) }
  const rows = await call(`${DOCS}:runQuery`, 'POST', { structuredQuery })
  if (!Array.isArray(rows)) return []
  return rows.filter((r) => r.document).map((r) => ({ id: String(r.document.name).split('/').pop() || '', data: decodeFields(r.document.fields) }))
}
