// Wer darf welches Konto löschen? Reine Entscheidung, auf dem Server geprüft (die Oberfläche zeigt dasselbe nur an).
import { isCompanyEmail, isHrAdmin } from '../domain/roles.ts'

export type ServerState = 'ready' | 'no-key' | 'read-only'
/** Der Server-Teil arbeitet mit echten Daten nur, wenn der Dienst-Schlüssel hinterlegt UND das Schreiben eingeschaltet ist. */
export const serverState = (live: boolean, hasKey: boolean, writeOn: boolean): ServerState => (!live ? 'ready' : !writeOn ? 'read-only' : !hasKey ? 'no-key' : 'ready')

export type Verdict = { ok: true } | { ok: false; status: number; code: string }
const no = (status: number, code: string): Verdict => ({ ok: false, status, code })

/**
 * Löschen darf nur HR, nie das eigene und nie ein HR-Konto, und nur ein Konto ohne eigenes Team: Sonst hingen
 * dessen Mitarbeiter an einer Kennung, die es nicht mehr gibt. Erst neu zuordnen (/hr/zuordnung), dann löschen.
 */
export function deletionVerdict(caller: { uid: string; email: string } | null, target: { uid: string; email: string } | null, ownedMembers: number): Verdict {
  if (!caller) return no(401, 'nw/not-signed-in')
  if (!isHrAdmin(caller.email)) return no(403, 'nw/only-hr')
  if (!target) return no(404, 'nw/no-account')
  if (target.uid === caller.uid) return no(409, 'nw/own-account')
  if (isHrAdmin(target.email)) return no(409, 'nw/hr-account')
  if (ownedMembers > 0) return no(409, 'nw/has-team')
  return { ok: true }
}

/**
 * E-Mail-Adresse eines Kontos als bestätigt eintragen (Entscheidung des Auftraggebers vom 02.12.2026): nur HR, und
 * nur für Firmen-Adressen. HR bürgt damit dafür, dass die Adresse der Person gehört; die Bestätigungs-Mail entfällt.
 */
export function confirmVerdict(caller: { uid: string; email: string } | null, target: { uid: string; email: string } | null): Verdict {
  if (!caller) return no(401, 'nw/not-signed-in')
  if (!isHrAdmin(caller.email)) return no(403, 'nw/only-hr')
  if (!target) return no(404, 'nw/no-account')
  if (!isCompanyEmail(target.email)) return no(409, 'nw/not-company')
  return { ok: true }
}
