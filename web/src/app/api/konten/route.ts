// Server-Teil (Etappe 4): Konto löschen durch HR. Rechte werden HIER geprüft, nicht nur in der Oberfläche.
// GET: Ist der Server-Teil bereit? POST { uid, entryId }: löscht das Anmelde-Konto. Unterlagen bleiben unberührt.
import { deletionVerdict } from '@/server/accountRules'
import { accountOf, addEntry, callerOf, deleteAccount, ownedMembers, patchExisting, state } from '@/server/google'
import { isHrAdmin } from '@/domain/roles'

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const ID = /^[A-Za-z0-9_-]{1,128}$/

export async function GET(request: Request) {
  const caller = await callerOf(request)
  if (!caller) return json(401, { code: 'nw/not-signed-in' })
  if (!isHrAdmin(caller.email)) return json(403, { code: 'nw/only-hr' })
  return json(200, { state: state() })
}

export async function POST(request: Request) {
  const caller = await callerOf(request)
  if (!caller) return json(401, { code: 'nw/not-signed-in' })
  if (!isHrAdmin(caller.email)) return json(403, { code: 'nw/only-hr' })
  if (state() !== 'ready') return json(503, { code: 'nw/' + state() })
  const body = await request.json().catch(() => null)
  const uid = String(body?.uid || ''), entryId = String(body?.entryId || '')
  if (!ID.test(uid) || !ID.test(entryId)) return json(400, { code: 'nw/bad-request' })
  try {
    const target = await accountOf(uid)
    const verdict = deletionVerdict(caller, target, target ? await ownedMembers(uid) : 0)
    if (!verdict.ok) return json(verdict.status, { code: verdict.code })
    // Reihenfolge: erst sperren (vorhandene Felder, wie „Konto sperren“). Scheitert danach das Löschen, ist das Konto
    // nur gesperrt und nichts ist verloren.
    await patchExisting('registeredUsers/' + entryId, { disabled: true, disabledAt: new Date().toISOString(), disabledBy: caller.email })
    await deleteAccount(uid)
    try { await addEntry('auditLog', { at: new Date().toISOString(), by: caller.email, byUid: caller.uid, action: 'user_deleted', target: 'registeredUsers/' + entryId, targetEmail: target!.email }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
    return json(200, { ok: true })
  } catch (err) {
    console.error('Konto löschen fehlgeschlagen:', err)
    return json(502, { code: 'nw/failed' })
  }
}
