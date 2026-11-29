// Platz einer Unterlage: Jahr, Art und was die Team-Übersicht je Mitarbeiter und Jahr zeigt.
// Reine Funktionen. Sie müssen dieselben Ergebnisse liefern wie die bisherige App (index.html: nwDocYear,
// nwDateCycleYear, nwIsGoalDoc, nwCycleYear, nwMemberStatus); das prüft placement.test.ts mit den Originalen.
//
// Beurteilungsjahr: Der Zyklus läuft Juli bis Juni. Beurteilungen und Selbstreflexionen, die Januar bis Juni
// angelegt wurden, gehören zum Vorjahr. Zielvereinbarungen behalten ihr gespeichertes Jahr.

export interface AppraisalDoc {
  id: string
  employeeId?: string
  type?: string
  status?: string
  period?: string | number
  createdAt?: string
  updatedAt?: string
  submittedAt?: string
  isPdfUpload?: boolean
  [key: string]: unknown
}

export interface MemberDoc {
  id: string
  name?: string
  position?: string
  email?: string
  userId?: string
  scheduledAt?: string
  meetingDone?: boolean
  meetingDoneAt?: string
  goalMeetingDone?: boolean
  goalMeetingDoneAt?: string
  meetingsByYear?: Record<string, { reviewDone?: boolean; reviewDoneAt?: string; goalDone?: boolean; goalDoneAt?: string }>
  [key: string]: unknown
}

export function docYear(a: AppraisalDoc | null | undefined): string {
  const p = String((a && a.period) || '').trim()
  const m = p.match(/(\d{4})/)
  if (m) return m[1]
  const d = a && (a.submittedAt || a.createdAt || a.updatedAt)
  const y = d ? new Date(d).getFullYear() : NaN
  return Number.isFinite(y) ? String(y) : String(new Date().getFullYear())
}

export function dateCycleYear(raw: unknown): string {
  if (!raw) return ''
  const withToDate = raw as { toDate?: () => Date }
  const d = new Date(typeof withToDate.toDate === 'function' ? withToDate.toDate() : (raw as string))
  if (isNaN(d.getTime())) return ''
  return String(d.getMonth() < 6 ? d.getFullYear() - 1 : d.getFullYear())
}

export const isGoalDoc = (a: AppraisalDoc | null | undefined) => /^goal/.test(String((a && a.type) || ''))

export function cycleYear(a: AppraisalDoc | null | undefined): string {
  if (!a) return ''
  if (isGoalDoc(a)) return docYear(a)
  return dateCycleYear(a.createdAt || a.submittedAt) || docYear(a)
}

export const currentCycleYear = () => dateCycleYear(new Date().toISOString())

/** Beurteilungsjahr, unter dem eine Unterlage in der Team-Übersicht steht (Zielvereinbarung für Y+1 steht unter Y). */
export const docCycle = (a: AppraisalDoc | null | undefined) => (isGoalDoc(a) ? String(Number(docYear(a)) - 1) : cycleYear(a))

/** Jahre, die die Team-Übersicht anbietet: das laufende und jedes, zu dem es Unterlagen gibt. Neuestes zuerst. */
export function reviewYears(docs: AppraisalDoc[]): string[] {
  const ys = new Set([currentCycleYear()])
  for (const a of docs) { const y = docCycle(a); if (/^\d{4}$/.test(y)) ys.add(y) }
  return [...ys].sort((x, y) => y.localeCompare(x))
}

const isSelfType = (a: AppraisalDoc) => a.type === 'self' || a.type === 'self-reflection' || a.type === 'self_assessment' || a.type === 'self_assessment_standalone'

// Bei mehreren Treffern: abgeschlossen vor Entwurf, dann das zuletzt bearbeitete
function pick(list: AppraisalDoc[]): AppraisalDoc | undefined {
  return list.slice().sort((x, y) =>
    ((y.status === 'completed' ? 1 : 0) - (x.status === 'completed' ? 1 : 0)) ||
    String(y.updatedAt || y.createdAt || '').localeCompare(String(x.updatedAt || x.createdAt || '')))[0]
}

export interface MemberStatus {
  self?: AppraisalDoc; selfDigital?: AppraisalDoc; selfPdf?: AppraisalDoc
  review?: AppraisalDoc; reviewDigital?: AppraisalDoc; reviewPdf?: AppraisalDoc
  goals?: AppraisalDoc; goalsDigital?: AppraisalDoc; goalsPdf?: AppraisalDoc
  goalsForReview?: AppraisalDoc; goalsForReviewCount: number
  meetingDone: boolean; meetingDoneAt: string | null
  goalMeetingDone: boolean; goalMeetingDoneAt: string | null
  scheduledAt: string | null
}

/** Beurteilungsjahr Y: Selbstreflexion und Beurteilung für Y, Zielvereinbarung für Y+1. */
export function memberStatus(member: MemberDoc, teamYear: string, source: AppraisalDoc[]): MemberStatus {
  const nextYear = String(Number(teamYear) + 1)
  const mine = source.filter((a) => a.employeeId === member.id)
  const appraisals = mine.filter((a) => (isGoalDoc(a) ? docYear(a) === nextYear : cycleYear(a) === teamYear))
  const digitalSelf = pick(appraisals.filter((a) => isSelfType(a) && !a.isPdfUpload))
  const pdfSelf = pick(appraisals.filter((a) => a.type === 'self_pdf' || (a.isPdfUpload === true && !a.type?.includes('review') && !a.type?.includes('goal'))))
  const digitalReview = pick(appraisals.filter((a) =>
    (a.type === 'review' || (!a.type && !a.isPdfUpload)) &&
    !isSelfType(a) && a.type !== 'self_pdf' && a.type !== 'review_pdf' && a.type !== 'goals_pdf' && !a.isPdfUpload))
  const pdfReview = pick(appraisals.filter((a) => a.type === 'review_pdf'))
  const digitalGoals = pick(appraisals.filter((a) => (a.type === 'goal' || a.type === 'goals') && !a.isPdfUpload))
  const pdfGoals = pick(appraisals.filter((a) => a.type === 'goals_pdf'))
  const goalsForReview = pick(mine.filter((a) => (a.type === 'goal' || a.type === 'goals') && !a.isPdfUpload && docYear(a) === teamYear))

  const by = (member.meetingsByYear || {})[teamYear] || {}
  const legacyReview = member.meetingDone === true && (!member.meetingDoneAt || dateCycleYear(member.meetingDoneAt) === teamYear)
  const legacyGoal = member.goalMeetingDone === true && (!member.goalMeetingDoneAt || dateCycleYear(member.goalMeetingDoneAt) === teamYear)
  const hasR = typeof by.reviewDone === 'boolean', hasG = typeof by.goalDone === 'boolean'
  const goalList = (goalsForReview?.goals as { name?: string }[] | undefined) || []

  return {
    self: digitalSelf || pdfSelf, selfDigital: digitalSelf, selfPdf: pdfSelf,
    review: digitalReview || pdfReview, reviewDigital: digitalReview, reviewPdf: pdfReview,
    goals: digitalGoals || pdfGoals, goalsDigital: digitalGoals, goalsPdf: pdfGoals,
    goalsForReview,
    goalsForReviewCount: goalsForReview ? goalList.filter((g) => g && String(g.name || '').trim()).length : 0,
    meetingDone: hasR ? !!by.reviewDone : legacyReview,
    meetingDoneAt: hasR ? (by.reviewDone ? by.reviewDoneAt || null : null) : (legacyReview ? member.meetingDoneAt || null : null),
    goalMeetingDone: hasG ? !!by.goalDone : legacyGoal,
    goalMeetingDoneAt: hasG ? (by.goalDone ? by.goalDoneAt || null : null) : (legacyGoal ? member.goalMeetingDoneAt || null : null),
    scheduledAt: member.scheduledAt && dateCycleYear(member.scheduledAt) === teamYear ? member.scheduledAt : null,
  }
}
