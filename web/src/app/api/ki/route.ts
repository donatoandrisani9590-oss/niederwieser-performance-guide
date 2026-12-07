// KI-Assistent (Phase 1): einzige Stelle, die Anthropic aufruft. Der Browser spricht nur mit dieser Route.
// Aus, solange NW_KI nicht genau „on“ ist. Der Schlüssel liegt nur als Geheimnis ANTHROPIC_API_KEY beim Server.
// Ablauf und Grenzen: src/server/ki.ts, Konzept: docs/konzept/KI-ASSISTENT.md.
import Anthropic from '@anthropic-ai/sdk'
import { bumpCounter, callerOf, state } from '@/server/google'
import { answerKi, kiEnabled, kiStatus, prepareKi, streamKi, type KiDeps } from '@/server/ki'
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
  const api = () => (client ??= new Anthropic({ maxRetries: 1, timeout: 120_000 }))
  const deps: KiDeps = {
    enabled,
    pilot: process.env.NW_KI_PILOT,
    ready: ready(),
    caller: caller && ID.test(caller.uid) ? caller : null,
    isCompany: isCompanyEmail,
    usage: { bump: (uid, day, mode) => bumpCounter(`aiUsage/${uid}_${day}`, mode, { uid, date: day, updatedAt: new Date().toISOString() }) },
    call: async (req) => (req.beta ? api().beta.messages.create(req.params) : api().messages.create(req.params)),
    stream: async function* (req) {
      const run = req.beta ? api().beta.messages.stream(req.params) : api().messages.stream(req.params)
      for await (const ev of run) if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') yield { text: ev.delta.text }
      const done = await run.finalMessage()
      yield { final: { stop_reason: done.stop_reason, usage: done.usage } }
    },
    wissen: kiHandbook,
    log: (entry) => console.info('ki', JSON.stringify(entry)),
  }
  const prep = await prepareKi(body, deps)
  if (!prep.ok) return json(prep.outcome.status, prep.outcome.body)
  if (!prep.ready.input.stream) { const out = await answerKi(prep.ready, deps); return json(out.status, out.body) }
  // Mitlaufende Antwort: eine Zeile JSON je Stück, am Ende genau eine Zeile mit „done“ oder „error“
  const enc = new TextEncoder()
  const events = streamKi(prep.ready, deps)
  const lines = new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      const next = await events.next()
      if (next.done) ctrl.close(); else ctrl.enqueue(enc.encode(JSON.stringify(next.value) + '\n'))
    },
    async cancel() { await events.return(undefined) },
  })
  return new Response(lines, { status: 200, headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' } })
}
