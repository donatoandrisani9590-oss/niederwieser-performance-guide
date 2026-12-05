// Sicherung laden und wiederherstellen (nur HR), wie in der bisherigen App (index.html: loadBackupFile,
// restoreAppraisalFromBackup, Vergleich „restore-compare“). Strenger als bisher: „Alle wiederherstellen“ überspringt
// Unterlagen, die aktuell neuer sind als in der Sicherung, solange das nicht ausdrücklich gewählt wird.
import type { AppraisalDoc } from './placement.ts'

export interface LoadedBackup { exportedAt?: string; exportedBy?: string; data: { teamAppraisals: AppraisalDoc[]; teamMembers?: unknown[]; salaryReviewData?: unknown[]; salaryReviewAccess?: unknown[]; [key: string]: unknown } }
/** Prüft eine geladene Datei. 'json': nicht lesbar · 'shape': keine vollständige Sicherung dieser App. */
export function parseBackup(text: string): { ok: true; backup: LoadedBackup } | { ok: false; reason: 'json' | 'shape' } {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { return { ok: false, reason: 'json' } }
  const b = raw as LoadedBackup | null
  if (!b || typeof b !== 'object' || !b.data || !Array.isArray(b.data.teamAppraisals)) return { ok: false, reason: 'shape' }
  return { ok: true, backup: b }
}
const ts = (a: AppraisalDoc | undefined) => { const d = new Date(String((a && (a.updatedAt || a.createdAt)) || 0)); return isNaN(d.getTime()) ? 0 : d.getTime() }
export type RestoreKind = 'new' | 'replace' | 'newer'
/** new: gibt es aktuell nicht · replace: Sicherung gleich alt oder neuer · newer: der aktuelle Stand ist NEUER als die Sicherung. */
export function restoreKind(a: AppraisalDoc, current: Map<string, AppraisalDoc>): RestoreKind {
  const cur = current.get(a.id)
  return !cur ? 'new' : ts(cur) > ts(a) ? 'newer' : 'replace'
}
export function compareBackup(list: AppraisalDoc[], currentDocs: AppraisalDoc[]) {
  const current = new Map(currentDocs.map((a) => [a.id, a]))
  const kinds = list.map((a) => restoreKind(a, current))
  return { total: list.length, neu: kinds.filter((k) => k === 'new').length, replaced: kinds.filter((k) => k === 'replace').length, newer: kinds.filter((k) => k === 'newer').length, kindOf: (a: AppraisalDoc) => restoreKind(a, current) }
}
/** Was geschrieben wird: die Unterlage aus der Sicherung, vollständig (nicht zusammengeführt), mit Vermerk. */
export function restoreData(a: AppraisalDoc, by: string, now = new Date()): Record<string, unknown> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- die Kennung steht im Pfad, nicht in den Daten
  const { id, ...rest } = a
  return { ...rest, restoredAt: now.toISOString(), restoredBy: by }
}
export const backupName = (a: AppraisalDoc) => String(a.employeeName || (a.formData as Record<string, unknown> | undefined)?.employee || '')
