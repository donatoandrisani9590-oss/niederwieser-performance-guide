// Akte je Person: alles zu einem Mitarbeiter, Jahr für Jahr. Nur lesen; baut auf memberStatus auf
// (dieselbe Zuordnung wie Team-Übersicht und bisherige App) und rechnet nichts neu.
import { memberStatus, reviewYears, type AppraisalDoc, type MemberDoc, type MemberStatus } from './placement.ts'
import { cellState, storedGps, type CellState } from './teamView.ts'
import { goalRows, measureRows, type GoalRow } from './progress.ts'
import { managesMember } from './roles.ts'

export interface FileYear {
  year: string; nextYear: string; status: MemberStatus
  self: CellState; review: CellState; goalsThis: CellState; goalsNext: CellState
  gps: number | null; shared: boolean; acknowledgedAt: string
  /** Ziele, die in diesem Jahr gelten (Zielvereinbarung dieses Jahres), mit Zwischenstand */
  goals: GoalRow[]
  /** Fällige Wiedervorlagen aus der Beurteilung dieses Jahres */
  followUpsDue: number
}

/** Je Beurteilungsjahr (neuestes zuerst): Stand von Selbstreflexion, Beurteilung und Zielvereinbarungen. Jahre ohne jede Unterlage entfallen, außer dem laufenden. */
export function personFile(member: MemberDoc, docs: AppraisalDoc[], now = new Date()): FileYear[] {
  const mine = docs.filter((d) => d.employeeId === member.id)
  return reviewYears(mine).map((year) => {
    const s = memberStatus(member, year, mine)
    const review = s.reviewDigital
    return {
      year, nextYear: String(Number(year) + 1), status: s,
      self: cellState(s.self), review: cellState(s.review), goalsThis: cellState(s.goalsForReview), goalsNext: cellState(s.goals),
      gps: storedGps(s.review), shared: review?.sharedWithEmployee === true, acknowledgedAt: String(review?.employeeAcknowledgedAt || ''),
      goals: goalRows(s.goalsForReview), followUpsDue: review?.status === 'completed' ? measureRows(review, now).filter((r) => r.due).length : 0,
    }
  })
}

/**
 * Aktionen im Kopf der Akte (U21): nur für das Konto, das die Person selbst führt, mit denselben Rechten wie in der
 * Team-Liste (data/team). Eigenes Team: shared=false. Mit mir geteilt: shared=true (Eigentum geht vor). Kein eigenes
 * Team-Verhältnis, etwa HR in einem fremden Team: null, dann gibt es kein Menü (HR hat dafür eigene Wege mit Protokoll).
 */
export function fileActor(member: { userId?: unknown; sharedWith?: unknown }, user: { uid: string; email?: string | null } | null | undefined): { shared: boolean } | null {
  if (!user) return null
  if (member.userId === user.uid) return { shared: false }
  return managesMember(member, user, false) ? { shared: true } : null
}
