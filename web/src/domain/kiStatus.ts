// KI-Assistent: der Stand der angemeldeten Person als Text (was ist erledigt, was ist offen, was ist der nächste
// Schritt). Baut nur auf memberStatus und nextStep auf, also auf derselben Zuordnung wie „Mein Team“ und die
// Startseite, und rechnet nichts neu. NUR LESEN: Der Text geht als Kontext mit der Frage mit.
import type { MemberStatus } from './placement.ts'
import { cellState, nextStep, type CellState, type NextStep } from './teamView.ts'

export type OwnSelf = 'open' | 'draft' | 'done'
export interface KiStatusLabels {
  title: (year: string) => string
  ownSelf: Record<OwnSelf, string>
  team: (n: number, open: number) => string
  cols: { self: string; review: string; meeting: string; goals: (y: string) => string }
  cell: Record<CellState, string>
  meeting: { open: string; planned: (when: string) => string; done: string }
  next: string
  steps: Record<NextStep, string>
  more: (n: number) => string
  guide: string
}
export interface KiStatusInput { year: string; ownSelf: OwnSelf | null; rows: { name: string; status: MemberStatus }[]; day: (iso: string) => string }

/** Personen mit offenen Schritten zuerst, in der Reihenfolge des Ablaufs; fertige am Ende. */
export function statusText({ year, ownSelf, rows, day }: KiStatusInput, L: KiStatusLabels, max = 25): string {
  const nextYear = String(Number(year) + 1)
  const lines: string[] = [L.title(year)]
  if (ownSelf) lines.push(`- ${L.ownSelf[ownSelf]}`)
  const open = rows.filter((r) => nextStep(r.status) !== 'done')
  if (rows.length > 0) {
    lines.push(`- ${L.team(rows.length, open.length)}`)
    const sorted = [...open, ...rows.filter((r) => nextStep(r.status) === 'done')]
    for (const { name, status: s } of sorted.slice(0, max)) {
      const meeting = s.meetingDone ? L.meeting.done : s.scheduledAt ? L.meeting.planned(day(s.scheduledAt)) : L.meeting.open
      lines.push(`  - ${name}: ${L.cols.self} ${L.cell[cellState(s.self)]}; ${L.cols.review} ${L.cell[cellState(s.review)]}; ${L.cols.meeting} ${meeting}; ${L.cols.goals(nextYear)} ${L.cell[cellState(s.goals)]}. ${L.next}: ${L.steps[nextStep(s)]}`)
    }
    if (sorted.length > max) lines.push(`  - ${L.more(sorted.length - max)}`)
  }
  if (lines.length === 1) return ''
  lines.push(L.guide)
  return lines.join('\n')
}
