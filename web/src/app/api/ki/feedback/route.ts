// KI-Assistent: Rückmeldung zu einer Antwort (Daumen). Schreibt in die neue Sammlung kiFeedback; nur der Server
// schreibt. Gespeichert werden Zeitpunkt, Funktion, Sprache, Daumen und Grund. Keine Inhalte, keine Person.
// GET (nur HR): Auswertung der letzten Rückmeldungen als Zahlen.
import { addEntry, callerOf, listEntries, state } from '@/server/google'
import { feedbackSummary, handleKiFeedback, kiEnabled } from '@/server/ki'
import { isCompanyEmail, isHrAdmin } from '@/domain/roles'

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const ID = /^[A-Za-z0-9_-]{1,128}$/

export async function POST(request: Request) {
  const enabled = kiEnabled(process.env.NW_KI)
  if (!enabled) return json(404, { code: 'nw/not-found' })
  const caller = await callerOf(request)
  const out = await handleKiFeedback(await request.json().catch(() => null), {
    enabled, pilot: process.env.NW_KI_PILOT, ready: state() === 'ready', caller: caller && ID.test(caller.uid) ? caller : null, isCompany: isCompanyEmail,
    add: (entry) => addEntry('kiFeedback', entry),
  })
  return json(out.status, out.body)
}

export async function GET(request: Request) {
  if (!kiEnabled(process.env.NW_KI)) return json(404, { code: 'nw/not-found' })
  const caller = await callerOf(request)
  if (!caller) return json(401, { code: 'nw/not-signed-in' })
  if (!isHrAdmin(caller.email)) return json(403, { code: 'nw/only-hr' })
  if (state() !== 'ready') return json(503, { code: 'nw/' + state() })
  try { return json(200, { summary: feedbackSummary(await listEntries('kiFeedback', 1000)) }) } catch { return json(502, { code: 'nw/failed' }) }
}
