// Prüfen und Ausstellen von Tokens für den Server-Teil. Reine Funktionen (Schlüssel und Uhrzeit kommen von außen),
// damit sie ohne Netz geprüft werden können. Kein zusätzliches Paket: Node bringt alles Nötige mit.
import { createSign, createVerify } from 'node:crypto'

const b64url = (input: Buffer | string) => Buffer.from(input).toString('base64url')
const parse = (part: string): Record<string, unknown> | null => { try { const v = JSON.parse(Buffer.from(part, 'base64url').toString('utf8')); return v && typeof v === 'object' ? v : null } catch { return null } }

export interface Caller { uid: string; email: string }

/**
 * Prüft das Anmelde-Token einer Person (Firebase ID-Token): Unterschrift mit einem der öffentlichen Schlüssel von
 * Google, richtiges Projekt, nicht abgelaufen. Gibt bei jedem Zweifel null zurück.
 */
export function verifyIdToken(token: string, certs: Record<string, string>, projectId: string, now = Date.now()): Caller | null {
  const parts = String(token || '').split('.')
  if (parts.length !== 3) return null
  const header = parse(parts[0]), body = parse(parts[1])
  if (!header || !body || header.alg !== 'RS256') return null
  const cert = certs[String(header.kid || '')]
  if (!cert) return null
  let ok = false
  try { ok = createVerify('RSA-SHA256').update(parts[0] + '.' + parts[1]).verify(cert, parts[2], 'base64url') } catch { return null }
  if (!ok) return null
  const sec = Math.floor(now / 1000)
  if (body.aud !== projectId || body.iss !== 'https://securetoken.google.com/' + projectId) return null
  if (typeof body.exp !== 'number' || body.exp <= sec) return null
  if (typeof body.iat !== 'number' || body.iat > sec + 300) return null
  if (typeof body.sub !== 'string' || !body.sub) return null
  return { uid: body.sub, email: typeof body.email === 'string' ? body.email.toLowerCase() : '' }
}

export interface ServiceAccount { client_email: string; private_key: string }

/** Liest den Dienst-Schlüssel (JSON) aus dem Geheimnis. Null, wenn er fehlt oder nicht brauchbar ist. */
export function parseServiceAccount(raw: string | undefined): ServiceAccount | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw)
    return v && typeof v.client_email === 'string' && typeof v.private_key === 'string' && v.private_key.includes('PRIVATE KEY') ? { client_email: v.client_email, private_key: v.private_key } : null
  } catch { return null }
}

/** Unterschriebene Anfrage, mit der sich der Server bei Google ein kurzlebiges Zugriffs-Token holt. */
export function serviceAssertion(sa: ServiceAccount, scopes: string[], now = Date.now()): string {
  const iat = Math.floor(now / 1000)
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const body = b64url(JSON.stringify({ iss: sa.client_email, scope: scopes.join(' '), aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 }))
  return head + '.' + body + '.' + createSign('RSA-SHA256').update(head + '.' + body).sign(sa.private_key).toString('base64url')
}
