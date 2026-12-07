// Mitteilungen beim Teilen (Auftrag des Auftraggebers vom 07.12.2026): Wer darf eine Mitteilung auslösen, und wer
// bekommt sie? Reine Entscheidung, auf dem Server geprüft. Das Teilen selbst schreibt die App wie bisher in sharedWith;
// der Server meldet nur, was in der Datenbank schon so steht (sonst gäbe es Mitteilungen über Dinge, die nicht passiert sind).
import { isHrAdmin } from '../domain/roles.ts'
import type { Verdict } from './accountRules.ts'

export type ShareKind = 'share_ended' | 'share_started'
export type NoticeRole = 'removed' | 'added' | 'owner'
export interface NoticeTarget { to: string; role: NoticeRole }
export interface SharedMember { userId: string; sharedWith: string[] }

const low = (v: unknown) => String(v || '').trim().toLowerCase()
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Teilen beendet: HR, der Besitzer (zuständige Führungskraft) oder die Person, mit der geteilt war, für sich selbst.
 * Teilen begonnen: HR oder der Besitzer. Die genannten Adressen müssen jetzt fehlen (beendet) bzw. eingetragen sein (begonnen).
 * Empfänger: jede genannte Adresse außer der eigenen, dazu der Besitzer, wenn er nicht selbst gehandelt hat.
 */
export function shareNoticeTargets(caller: { uid: string; email: string } | null, member: SharedMember | null, ownerEmail: string, kind: ShareKind, emails: unknown): (Verdict & { ok: false }) | { ok: true; targets: NoticeTarget[] } {
  if (!caller) return { ok: false, status: 401, code: 'nw/not-signed-in' }
  if (kind !== 'share_ended' && kind !== 'share_started') return { ok: false, status: 400, code: 'nw/bad-request' }
  const list = [...new Set((Array.isArray(emails) ? emails : []).map(low))]
  if (list.length === 0 || list.length > 20 || !list.every((e) => MAIL.test(e))) return { ok: false, status: 400, code: 'nw/bad-request' }
  if (!member) return { ok: false, status: 404, code: 'nw/no-member' }
  const me = low(caller.email), hr = isHrAdmin(me), owner = member.userId !== '' && member.userId === caller.uid
  const self = list.length === 1 && list[0] === me
  if (kind === 'share_ended' ? !(hr || owner || self) : !(hr || owner)) return { ok: false, status: 403, code: 'nw/not-allowed' }
  const now = new Set(member.sharedWith.map(low))
  if (kind === 'share_ended' && list.some((e) => now.has(e))) return { ok: false, status: 409, code: 'nw/still-shared' }
  if (kind === 'share_started' && list.some((e) => !now.has(e))) return { ok: false, status: 409, code: 'nw/not-shared' }
  const role: NoticeRole = kind === 'share_ended' ? 'removed' : 'added'
  const targets: NoticeTarget[] = list.filter((e) => e !== me).map((to) => ({ to, role }))
  const boss = low(ownerEmail)
  if (boss && MAIL.test(boss) && boss !== me && !list.includes(boss)) targets.push({ to: boss, role: 'owner' })
  return { ok: true, targets }
}
