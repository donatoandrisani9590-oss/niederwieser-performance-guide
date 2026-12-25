// Zentrales Protokoll (nur HR, nur lesen): Einträge aus auditLog lesbar machen. Die Einträge selbst werden nie
// geändert oder gelöscht (Regeln); unbekannte Aktionen werden mit ihrer Kennung angezeigt, nichts fällt weg.
export const AUDIT_ACTIONS = [
  'review_changed_by_hr', 'share_with_employee', 'unshare_with_employee', 'member_reassigned', 'member_email_added', 'member_trashed', 'member_restored',
  'appraisal_trashed', 'appraisal_restored', 'appraisal_restored_from_backup', 'trash_purged', 'user_disabled', 'user_enabled', 'user_renamed', 'own_name_changed', 'own_password_changed', 'user_exported', 'user_deleted', 'email_confirmed_by_hr',
  'password_reset_sent', 'account_created', 'account_found', 'account_invited', 'year_closed', 'year_reopened',
  'appraisal_completed', 'appraisal_reopened', 'appraisal_changed_after_completion', 'member_added', 'meeting_done', 'meeting_undone',
  'member_shared', 'member_unshared', 'bonus_topup_changed', 'review_reshared',
] as const
export type AuditAction = (typeof AUDIT_ACTIONS)[number]
export type AuditGroup = 'docs' | 'people' | 'accounts' | 'other'
const GROUP: Record<AuditAction, AuditGroup> = {
  review_changed_by_hr: 'docs', share_with_employee: 'docs', unshare_with_employee: 'docs', appraisal_trashed: 'docs', appraisal_restored: 'docs', appraisal_restored_from_backup: 'docs', trash_purged: 'docs', year_closed: 'docs', year_reopened: 'docs',
  appraisal_completed: 'docs', appraisal_reopened: 'docs', appraisal_changed_after_completion: 'docs', bonus_topup_changed: 'docs', review_reshared: 'docs', member_added: 'people', meeting_done: 'people', meeting_undone: 'people',
  member_reassigned: 'people', member_email_added: 'people', member_trashed: 'people', member_restored: 'people', member_shared: 'people', member_unshared: 'people',
  user_disabled: 'accounts', user_enabled: 'accounts', user_renamed: 'accounts', own_name_changed: 'accounts', own_password_changed: 'accounts', user_exported: 'accounts', user_deleted: 'accounts', email_confirmed_by_hr: 'accounts', password_reset_sent: 'accounts', account_created: 'accounts', account_found: 'accounts', account_invited: 'accounts',
}
export interface AuditRow { id: string; at: string; by: string; action: string; known: boolean; group: AuditGroup; target: string; detail: string }

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v))
/** Einträge, die neuesten zuerst. Ziel: Adresse oder Name, sonst die Kennung; Detail: Grund, vorher/nachher. */
export function auditRows(entries: Record<string, unknown>[]): AuditRow[] {
  return entries.map((e) => {
    const action = str(e.action), known = (AUDIT_ACTIONS as readonly string[]).includes(action)
    const what = [str(e.docType) === 'goals' || str(e.docType) === 'goal' ? 'Zielvereinbarung' : str(e.docType) === 'review' ? 'Beurteilung' : '', str(e.meetingKind) === 'goal' ? 'Zielgespräch' : str(e.meetingKind) === 'review' ? 'Beurteilungsgespräch' : '', str(e.year)].filter(Boolean).join(' ')
    const change = e.from !== undefined || e.to !== undefined ? `${str(e.from) || '–'} → ${str(e.to) || '–'}` : e.gpsBefore !== undefined && e.gpsBefore !== null ? `GPS ${str(e.gpsBefore)} → ${str(e.gpsAfter)}` : ''
    return {
      id: str(e.id), at: str(e.at), by: str(e.by), action, known, group: known ? GROUP[action as AuditAction] : ('other' as AuditGroup),
      target: str(e.targetEmail) || str(e.memberName) || str(e.employeeName) || str(e.target) || str(e.employeeId),
      detail: [what, str(e.reason), change, str(e.emails)].filter(Boolean).join(' · '),
    }
  }).sort((a, b) => b.at.localeCompare(a.at))
}
export function filterAudit(rows: AuditRow[], group: 'all' | AuditGroup, search: string): AuditRow[] {
  const q = search.trim().toLowerCase()
  return rows.filter((r) => (group === 'all' || r.group === group) && (!q || [r.by, r.target, r.detail, r.action].some((x) => x.toLowerCase().includes(q))))
}
