// Server-Teil: Zugang mit Initialpasswort durch HR (Auftrag des Auftraggebers vom 03.12.2026).
// POST { email, name?, password? }: Gibt es das Konto, bekommt es ein neues Passwort; sonst wird es angelegt.
// password (optional, Auftrag vom 07.12.2026): von HR selbst festgelegt; fehlt es, entsteht ein Zufallspasswort wie bisher. Im Konto-Eintrag
// (registeredUsers) steht danach mustChangePassword (neues, optionales Feld): Die App verlangt bei der nächsten
// Anmeldung ein eigenes Passwort. Das Initialpasswort entsteht hier, wird nur in der Antwort an HR genannt und nirgends gespeichert.
import { randomInt } from 'node:crypto'
import { accessVerdict, initialPassword } from '@/server/accountRules'
import { chosenPasswordProblem } from '@/domain/passwords'
import { accountByEmail, addEntry, callerOf, createAccount, docExists, mergeFields, setAccountPassword, state } from '@/server/google'

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function POST(request: Request) {
  const caller = await callerOf(request)
  const body = await request.json().catch(() => null)
  const email = String(body?.email || '').trim().toLowerCase(), name = String(body?.name || '').trim().slice(0, 120)
  const verdict = accessVerdict(caller, email)
  if (!verdict.ok) return json(verdict.status, { code: verdict.code })
  const chosen = typeof body?.password === 'string' ? body.password : ''
  if (chosen) { const problem = chosenPasswordProblem(chosen, email); if (problem) return json(400, { code: 'nw/weak-password', reason: problem }) }
  if (state() !== 'ready') return json(503, { code: 'nw/' + state() })
  try {
    const password = chosen || initialPassword((max) => randomInt(max))
    const existing = await accountByEmail(email)
    const now = new Date().toISOString()
    let uid: string
    if (existing) { uid = existing.uid; await setAccountPassword(uid, password) } else uid = await createAccount(email, password, name)
    const path = 'registeredUsers/' + uid
    const fresh = !(await docExists(path))
    await mergeFields(path, { mustChangePassword: true, initialPasswordAt: now, initialPasswordBy: caller!.email, ...(fresh ? { uid, email, createdAt: now, ...(name ? { fullName: name } : {}) } : {}) })
    try { await addEntry('auditLog', { at: now, by: caller!.email, byUid: caller!.uid, action: existing ? 'initial_password_set' : 'account_created_by_hr', target: path, targetEmail: email, ...(chosen ? { chosenByHr: true } : {}) }) } catch (err) { console.warn('Protokoll nicht geschrieben:', err) }
    return json(200, { ok: true, uid, created: !existing, hadLogin: !!existing?.lastLoginAt, password })
  } catch (err) {
    console.error('Zugang anlegen fehlgeschlagen:', err)
    return json(502, { code: 'nw/failed' })
  }
}
