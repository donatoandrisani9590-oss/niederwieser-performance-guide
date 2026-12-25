// Kommentare zur Beurteilung (wie Kommentare in einem Word-Dokument): Führungskräfte, die sich eine Person teilen,
// schreiben an eine Stelle des Bogens, was sie anders sehen, antworten einander und erledigen den Kommentar.
//
// NEUE SAMMLUNG (Regel des Auftraggebers vom 30.11.2026: Ergänzungen ohne Rückfrage), nur von der neuen App geschrieben:
//   reviewComments/<auto>  ein Eintrag je Kommentar-Faden
//   { appraisalId, employeeId, anchor: { key, label }, valueAtCreate, kind, proposal?, status, resolvedAt?, resolvedBy?,
//     createdByUid, createdBy, createdByName, createdAt, updatedAt, posts: [{ id, uid, by, name, text, at }], readBy: { <uid>: Zeit } }
// Die Beurteilung selbst wird dafür nie angefasst; ein Vorschlag wird nie von selbst übernommen.

export const COMMENT_MAX = 2000
export type CommentKind = 'differ' | 'note'
export interface CommentPost { id: string; uid: string; by: string; name: string; text: string; at: string }
export interface CommentThread {
  id: string
  appraisalId: string
  employeeId: string
  anchor: { key: string; label: string }
  valueAtCreate: string
  kind: CommentKind
  proposal?: number
  status: 'open' | 'resolved'
  resolvedAt?: string
  resolvedBy?: string
  createdByUid: string
  createdBy: string
  createdByName: string
  createdAt: string
  updatedAt: string
  posts: CommentPost[]
  readBy: Record<string, string>
}
export interface Who { uid: string; email?: string | null; name?: string | null }

const clean = (text: string) => String(text || '').replace(/\s+$/, '').slice(0, COMMENT_MAX)
const postId = (who: Who, now: Date) => `${now.getTime().toString(36)}-${who.uid.slice(0, 6)}`
export const buildPost = (text: string, who: Who, now = new Date()): CommentPost =>
  ({ id: postId(who, now), uid: who.uid, by: String(who.email || '').toLowerCase(), name: String(who.name || ''), text: clean(text), at: now.toISOString() })

/** Neuer Faden. Ohne Begründung gibt es keinen Kommentar (null). Ein Vorschlag gilt nur bei „Sehe ich anders“ und nur als Stufe 1 bis 5. */
export function buildThread(v: { appraisalId: string; employeeId: string; anchor: { key: string; label: string }; valueAtCreate: string; kind: CommentKind; proposal?: number; text: string }, who: Who, now = new Date()): Omit<CommentThread, 'id'> | null {
  if (!clean(v.text).trim() || !v.appraisalId || !v.employeeId || !v.anchor.key) return null
  const iso = now.toISOString()
  const proposal = v.kind === 'differ' && Number.isInteger(v.proposal) && Number(v.proposal) >= 1 && Number(v.proposal) <= 5 ? Number(v.proposal) : undefined
  return {
    appraisalId: v.appraisalId, employeeId: v.employeeId, anchor: { key: v.anchor.key, label: String(v.anchor.label || '').slice(0, 200) },
    valueAtCreate: String(v.valueAtCreate || '').slice(0, 200), kind: v.kind === 'differ' ? 'differ' : 'note', ...(proposal ? { proposal } : {}),
    status: 'open', createdByUid: who.uid, createdBy: String(who.email || '').toLowerCase(), createdByName: String(who.name || ''), createdAt: iso, updatedAt: iso,
    posts: [buildPost(v.text, who, now)], readBy: { [who.uid]: iso },
  }
}
/** Erledigen oder wieder öffnen: wer und wann steht dabei. */
export function resolveUpdate(resolve: boolean, who: Who, now = new Date()): Record<string, unknown> {
  const iso = now.toISOString()
  return resolve ? { status: 'resolved', resolvedAt: iso, resolvedBy: String(who.email || '').toLowerCase(), updatedAt: iso, [`readBy.${who.uid}`]: iso }
    : { status: 'open', updatedAt: iso, [`readBy.${who.uid}`]: iso }
}
/** Ungelesen: seit dem letzten eigenen Blick hat jemand anderes geschrieben oder den Stand geändert. */
export function isUnread(t: Pick<CommentThread, 'updatedAt' | 'readBy' | 'posts'>, uid: string): boolean {
  const seen = String(t.readBy?.[uid] || '')
  const last = t.posts?.[t.posts.length - 1]
  if (seen && seen >= String(t.updatedAt || '')) return false
  return !last || last.uid !== uid || !seen
}
export const openThreads = (list: CommentThread[]) => list.filter((t) => t.status !== 'resolved')
/** Fäden einer Stelle: offene zuerst, dann nach Zeit. */
export const threadsAt = (list: CommentThread[], key: string) => list.filter((t) => t.anchor?.key === key)
export const sortThreads = (list: CommentThread[]) => [...list].sort((a, b) => (a.status === b.status ? String(a.createdAt).localeCompare(String(b.createdAt)) : a.status === 'resolved' ? 1 : -1))
/** Aus dem gespeicherten Eintrag einen sicheren Faden machen (fehlende Felder brechen die Ansicht nicht). */
export function toThread(id: string, d: Record<string, unknown>): CommentThread {
  const a = (d.anchor && typeof d.anchor === 'object' ? d.anchor : {}) as Record<string, unknown>
  return {
    id, appraisalId: String(d.appraisalId || ''), employeeId: String(d.employeeId || ''), anchor: { key: String(a.key || ''), label: String(a.label || '') },
    valueAtCreate: String(d.valueAtCreate || ''), kind: d.kind === 'differ' ? 'differ' : 'note', ...(Number(d.proposal) >= 1 && Number(d.proposal) <= 5 ? { proposal: Number(d.proposal) } : {}),
    status: d.status === 'resolved' ? 'resolved' : 'open', resolvedAt: d.resolvedAt ? String(d.resolvedAt) : undefined, resolvedBy: d.resolvedBy ? String(d.resolvedBy) : undefined,
    createdByUid: String(d.createdByUid || ''), createdBy: String(d.createdBy || ''), createdByName: String(d.createdByName || ''), createdAt: String(d.createdAt || ''), updatedAt: String(d.updatedAt || ''),
    posts: (Array.isArray(d.posts) ? d.posts : []).filter((p) => p && typeof p === 'object').map((p) => { const x = p as Record<string, unknown>; return { id: String(x.id || ''), uid: String(x.uid || ''), by: String(x.by || ''), name: String(x.name || ''), text: String(x.text || ''), at: String(x.at || '') } }),
    readBy: (d.readBy && typeof d.readBy === 'object' ? d.readBy : {}) as Record<string, string>,
  }
}
