// KI-Assistent (Phase 1): einzige Stelle, die Anthropic aufruft. Der Browser spricht nur mit dieser Route.
// Aus, solange NW_KI nicht genau „on“ ist. Der Schlüssel liegt nur als Geheimnis ANTHROPIC_API_KEY beim Server.
// Ablauf und Grenzen: src/server/ki.ts, Konzept: docs/konzept/KI-ASSISTENT.md.
import Anthropic from '@anthropic-ai/sdk'
import { bumpCounter, callerOf, readCounters, state } from '@/server/google'
import { handleKi, kiEnabled, kiStatus, type KiMode } from '@/server/ki'
import { kiHandbook } from '@/server/kiWissen'
import { isCompanyEmail } from '@/domain/roles'

const json = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const ID = /^[A-Za-z0-9_-]{1,128}$/
let client: Anthropic | null = null
// Der Coach denkt nach und darf länger brauchen als eine gewöhnliche Anfrage
export const maxDuration = 150

const ready = () => state() === 'ready' && !!process.env.ANTHROPIC_API_KEY

/** Auskunft für die Oberfläche (zeigt die Knöpfe nur, wenn diese Person die KI nutzen darf). Liest und zählt nichts. */
export async function GET(request: Request) {
  const enabled = kiEnabled(process.env.NW_KI)
  if (!enabled) return json(404, { code: 'nw/not-found' })
  const caller = await callerOf(request)
  const out = kiStatus({ enabled, pilot: process.env.NW_KI_PILOT, ready: ready(), caller: caller && ID.test(caller.uid) ? caller : null, isCompany: isCompanyEmail })
  return json(out.status, out.body)
}

export async function POST(request: Request) {
  const enabled = kiEnabled(process.env.NW_KI)
  // ausgeschaltet: wie eine Adresse, die es nicht gibt (ohne Token zu prüfen oder etwas zu lesen)
  if (!enabled) return json(404, { code: 'nw/not-found' })
  const caller = await callerOf(request)
  const body = await request.json().catch(() => null)
  const out = await handleKi(body, {
    enabled,
    pilot: process.env.NW_KI_PILOT,
    ready: ready(),
    caller: caller && ID.test(caller.uid) ? caller : null,
    isCompany: isCompanyEmail,
    usage: {
      get: (uid, day) => readCounters(`aiUsage/${uid}_${day}`) as Promise<Partial<Record<KiMode, number>>>,
      bump: (uid, day, mode) => bumpCounter(`aiUsage/${uid}_${day}`, mode, { uid, date: day, updatedAt: new Date().toISOString() }),
    },
    call: async (req) => {
      client ??= new Anthropic({ maxRetries: 1, timeout: 60_000 })
      return req.beta ? client.beta.messages.create(req.params) : client.messages.create(req.params)
    },
    wissen: kiHandbook,
    log: (entry) => console.info('ki', JSON.stringify(entry)),
  })
  return json(out.status, out.body)
}
