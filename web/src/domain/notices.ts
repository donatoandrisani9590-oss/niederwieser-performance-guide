// Glocke „Neu seit deinem letzten Besuch“ (Auftrag des Auftraggebers vom 07.12.2026). Reine Funktionen: Einträge aus
// vorhandenen Unterlagen ableiten (nichts wird dafür an Unterlagen geschrieben), gespeicherte Mitteilungen lesen, Links.
import { cycleYear, selfCycleYear, type AppraisalDoc } from './placement.ts'
import { isSelfSubmitted } from './selfDoc.ts'

export type NoticeKind = 'share_ended' | 'share_started' | 'self_submitted' | 'review_shared' | 'review_changed' | 'review_changed_hr'
export interface Notice {
  id: string
  kind: NoticeKind
  at: string
  memberId: string
  memberName: string
  /** Wer gehandelt hat (Teilen); bei abgeleiteten Einträgen leer */
  byName?: string
  byEmail?: string
  /** Bei Teilen: removed = mit dir beendet, added = mit dir geteilt, owner = deine Mitarbeiterin/dein Mitarbeiter */
  role?: 'removed' | 'added' | 'owner'
  /** Bei Teilen: die betroffenen Adressen und, soweit bekannt, ihre Namen (für die Anzeige) */
  others?: string
  othersNames?: string
  /** Die Person ist nicht (mehr) im eigenen Team: kein Link */
  gone?: boolean
  year?: string
  /** Nachträgliche Änderung (HR): die Unterlage, die geöffnet wird */
  docId?: string
}

/** So weit reicht die Glocke zurück. */
export const NOTICE_DAYS = 60
/** Ohne gespeicherten Besuch gilt als neu, was in den letzten 7 Tagen kam. */
export const FIRST_VISIT_DAYS = 7
const SELF_TYPES = new Set(['self', 'self_assessment', 'self-reflection', 'self_assessment_standalone'])
const str = (v: unknown) => (typeof v === 'string' ? v : '')

/** Führungskraft: abgegebene Selbstreflexionen der eigenen und geteilten Mitarbeiter. Zeitpunkt ist die (letzte) Abgabe. */
export function selfNotices(members: { id: string; name?: unknown }[], docs: AppraisalDoc[], since: string): Notice[] {
  const names = new Map(members.map((m) => [m.id, String(m.name || '')]))
  const out: Notice[] = []
  for (const d of docs) {
    const memberId = str(d.employeeId)
    if (!names.has(memberId) || !SELF_TYPES.has(str(d.type)) || !isSelfSubmitted(d)) continue
    const at = str(d.submittedAt) || str(d.createdAt)
    if (!at || at < since) continue
    out.push({ id: `self:${d.id}:${at}`, kind: 'self_submitted', at, memberId, memberName: names.get(memberId) || '', year: selfCycleYear(d) })
  }
  return out
}

/** Mitarbeiter: eine für dich freigegebene Beurteilung. Zeitpunkt ist die Freigabe. */
export function reviewNotices(members: { id: string; name?: unknown }[], docs: AppraisalDoc[], since: string): Notice[] {
  const names = new Map(members.map((m) => [m.id, String(m.name || '')]))
  const out: Notice[] = []
  for (const d of docs) {
    const memberId = str(d.employeeId)
    if (!names.has(memberId) || str(d.type) !== 'review' || d.sharedWithEmployee !== true) continue
    const at = str(d.sharedWithEmployeeAt)
    if (!at || at < since) continue
    out.push({ id: `review:${d.id}:${at}`, kind: 'review_shared', at, memberId, memberName: names.get(memberId) || '', year: cycleYear(d) })
    // Nachträgliche Änderung (21.12.2026): eigener Eintrag zur letzten erneuten Freigabe, mit wer
    const changed = str(d.sharedChangedAt)
    if (changed && changed >= since) out.push({ id: `review-changed:${d.id}:${changed}`, kind: 'review_changed', at: changed, memberId, memberName: names.get(memberId) || '', byName: str(d.sharedChangedByName), byEmail: str(d.sharedChangedBy), year: cycleYear(d) })
  }
  return out
}

/** HR: jede nachträglich geänderte und erneut freigegebene Beurteilung (Bonus kann betroffen sein). */
export function changedReviewNotices(docs: AppraisalDoc[], names: Map<string, string>, since: string): Notice[] {
  const out: Notice[] = []
  for (const d of docs) {
    const at = str(d.sharedChangedAt)
    if (str(d.type) !== 'review' || d.sharedWithEmployee !== true || !at || at < since) continue
    const memberId = str(d.employeeId)
    out.push({ id: `review-changed-hr:${d.id}:${at}`, kind: 'review_changed_hr', at, memberId, memberName: names.get(memberId) || '', byName: str(d.sharedChangedByName), byEmail: str(d.sharedChangedBy), year: cycleYear(d), docId: d.id })
  }
  return out
}

/** Eine gespeicherte Mitteilung (Sammlung notifications) als Eintrag. */
export function storedNotice(id: string, data: Record<string, unknown>): Notice | null {
  const kind = str(data.kind), at = str(data.at), role = str(data.role)
  if ((kind !== 'share_ended' && kind !== 'share_started') || !at) return null
  return { id: `n:${id}`, kind, at, memberId: str(data.memberId), memberName: str(data.memberName), byName: str(data.byName), byEmail: str(data.byEmail), role: role === 'removed' || role === 'added' || role === 'owner' ? role : undefined, others: str(data.others), othersNames: str(data.othersNames) }
}

/** Neueste zuerst, jeder Eintrag einmal, höchstens `limit`. */
export function mergeNotices(lists: Notice[][], limit = 40): Notice[] {
  const seen = new Set<string>()
  return lists.flat().sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).filter((n) => (seen.has(n.id) ? false : (seen.add(n.id), true))).slice(0, limit)
}

export const isNewNotice = (n: Notice, seenAt: string) => !seenAt || n.at > seenAt
export const newCount = (items: Notice[], seenAt: string) => items.filter((n) => isNewNotice(n, seenAt)).length

/** Wohin führt ein Eintrag? Leer, wenn es nichts mehr zu öffnen gibt (Teilen mit dir beendet, Person nicht mehr im Team). */
export function noticeHref(n: Notice): string {
  const m = encodeURIComponent(n.memberId)
  if (n.gone) return ''
  if (n.kind === 'self_submitted') return `/team/selbst?m=${m}${n.year ? `&jahr=${encodeURIComponent(n.year)}` : ''}`
  // Rollen-Durchgang M1: gleich die Beurteilung dieses Jahres; gibt es sie nicht mehr, steht „Mein Bereich“ wie immer da
  if (n.kind === 'review_shared' || n.kind === 'review_changed') return n.year ? `/ich?beurteilung=${encodeURIComponent(n.year)}` : '/ich'
  if (n.kind === 'review_changed_hr') return n.memberId && n.year ? `/team/beurteilung?m=${m}&jahr=${encodeURIComponent(n.year)}${n.docId ? `&id=${encodeURIComponent(n.docId)}` : ''}` : ''
  if (n.kind === 'share_ended' && n.role === 'removed') return ''
  return n.memberId ? `/team/akte?m=${m}` : ''
}
