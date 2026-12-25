// Server-Teil: E-Mail-Adressen durch HR als bestätigt eintragen (Entscheidung des Auftraggebers vom 02.12.2026).
// GET: Stand je Konto (mit Adresse, damit HR auch Konten ohne Eintrag in registeredUsers sieht). POST { uids: [...] }: trägt „bestätigt“ ein. Rechte werden HIER geprüft: nur HR, nur
// Firmen-Adressen. Am Konto ändert sich sonst nichts; Unterlagen werden nicht berührt.
import { confirmVerdict } from '@/server/accountRules'
import { accountOf, addEntry, callerOf, listAccounts, markEmailVerified, state } from '@/server/google'
import { isHrAdmin } from '@/domain/roles'

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const ID = /^[A-Za-z0-9_-]{1,128}$/

export async function GET(request: Request) {
  const caller = await callerOf(request)
  if (!caller) return json(401, { code: 'nw/not-signed-in' })
  if (!isHrAdmin(caller.email)) return json(403, { code: 'nw/only-hr' })
  if (state() !== 'ready') return json(200, { state: state(), accounts: [] })
  try { return json(200, { state: 'ready', accounts: (await listAccounts()).map((a) => ({ uid: a.uid, email: a.email, verified: a.verified })) }) }
  catch (err) { console.error('Konten lesen fehlgeschlagen:', err); return json(502, { code: 'nw/failed' }) }
}

export async function POST(request: Request) {
  const caller = await callerOf(request)
  if (!caller) return json(401, { code: 'nw/not-signed-in' })
  if (!isHrAdmin(caller.email)) return json(403, { code: 'nw/only-hr' })
  if (state() !== 'ready') return json(503, { code: 'nw/' + state() })
  const body = await request.json().catch(() => null)
  const uids: string[] = Array.isArray(body?.uids) ? [...new Set((body.uids as unknown[]).map(String))] : []
  if (uids.length === 0 || uids.length > 300 || uids.some((u) => !ID.test(u))) return json(400, { code: 'nw/bad-request' })
  const confirmed: string[] = [], skipped: { uid: string; code: string }[] = []
  for (const uid of uids) {
    try {
      const target = await accountOf(uid)
      const verdict = confirmVerdict(caller, target)
      if (!verdict.ok) { skipped.push({ uid, code: verdict.code }); continue }
      await markEmailVerified(uid)
      confirmed.push(uid)
      try { await addEntry('auditLog', { at: new Date().toISOString(), by: caller.email, byUid: caller.uid, action: 'email_confirmed_by_hr', target: 'registeredUsers/' + uid, targetEmail: target!.email }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
    } catch (err) { console.error('Adresse bestätigen fehlgeschlagen:', err); skipped.push({ uid, code: 'nw/failed' }) }
  }
  return json(200, { ok: true, confirmed, skipped })
}
