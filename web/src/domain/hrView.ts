// HR-Übersicht: Stand je Führungskraft und die Liste aller Unterlagen eines Beurteilungsjahres.
// Baut auf memberStatus auf (dieselbe Zuordnung wie Team-Übersicht und bisherige App).
import { cycleYear, docCycle, docYear, isGoalDoc, memberStatus, type AppraisalDoc, type MemberDoc } from './placement.ts'
import type { NextStep } from './teamView.ts'

export interface RegisteredUser { uid?: string; id?: string; name?: string; fullName?: string; email?: string; [key: string]: unknown }
export type DueStep = 'self' | 'review' | 'goals'
export interface Overdue { step: DueStep; due: string; names: string[] }
export interface ManagerRow { uid: string; name: string; email: string; n: number; self: number; review: number; goals: number; open: string[]; overdue: Overdue[] }

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
/**
 * Fristen eines Beurteilungsjahres Y (Ablauf im Jahr): Selbstreflexion bis 30.11.Y, Beurteilung mit Gespräch bis
 * 31.01.Y+1, Zielvereinbarung für Y+1 bis Ende Februar Y+1. Reine Anzeige; an den Unterlagen ändert das nichts.
 */
export function dueDates(year: string): Record<DueStep, string> {
  const y = Number(year)
  return { self: iso(y, 11, 30), review: iso(y + 1, 1, 31), goals: iso(y + 1, 2, new Date(y + 1, 2, 0).getDate()) }
}

/** Welche Frist zum nächsten Schritt einer Person gehört. Das Gespräch zählt zur Beurteilung (siehe dueDates). */
export const DUE_OF: Record<NextStep, DueStep | null> = { self: 'self', reviewStart: 'review', reviewFinish: 'review', meeting: 'review', goalsStart: 'goals', goalsFinish: 'goals', done: null }
export interface DueInfo { due: string; days: number; overdue: boolean }
/** So viele Kalendertage vor dem eingetragenen Gesprächstermin ist die Selbstreflexion fällig (wie in den Einladungs-Mails). */
const SELF_BEFORE_MEETING = 2
/** Frist der Selbstreflexion: Kalendertag des Termins in lokaler Zeit minus 2 Tage (JJJJ-MM-TT); ohne gültigen Termin ''. */
function selfDueFromMeeting(scheduledAt: string | null | undefined): string {
  if (!scheduledAt) return ''
  const t = new Date(scheduledAt)
  if (isNaN(t.getTime())) return ''
  const f = new Date(t.getFullYear(), t.getMonth(), t.getDate() - SELF_BEFORE_MEETING)
  return iso(f.getFullYear(), f.getMonth() + 1, f.getDate())
}
/**
 * Frist zum nächsten Schritt (Team-Übersicht und „Jetzt dran“). `days` ist der Abstand in ganzen Tagen bis zur Frist
 * oder, wenn sie vorbei ist, seit der Frist. Überfällig wie in managerRows erst am Tag nach der Frist. Die Tage
 * kommen über Date.UTC aus den Datumsteilen, damit die Zeitumstellung nicht stört. Reine Anzeige; bei done null.
 * Selbstreflexion (Anweisung des Auftraggebers vom 04.12.2026, U07b): Frist ist 2 Tage vor dem eingetragenen
 * Gesprächstermin (`scheduledAt` aus memberStatus) und erscheint erst ab diesem Tag; ohne Termin oder davor null.
 * dueDates und managerRows (HR-Überfällig-Liste, Erinnerung) behalten den 30.11.
 */
export function dueInfo(step: NextStep, year: string, now = new Date(), scheduledAt?: string | null): DueInfo | null {
  const k = DUE_OF[step]
  if (!k) return null
  const due = k === 'self' ? selfDueFromMeeting(scheduledAt) : dueDates(year)[k]
  if (!due) return null
  const [y, m, d] = due.split('-').map(Number)
  const diff = (Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000
  if (k === 'self' && diff > 0) return null
  return { due, days: Math.abs(diff), overdue: iso(now.getFullYear(), now.getMonth() + 1, now.getDate()) > due }
}

/** Gezeigte Frist mit Kennung, zu welcher Frist sie gehört (`of`), siehe shownDue. */
export interface ShownDue extends DueInfo { of: DueStep }
/**
 * Fristzeile zum nächsten Schritt, wie sie Team-Übersicht und „Jetzt dran“ zeigen (U07c, Entscheidung des Auftraggebers
 * vom 04.12.2026). Grundsätzlich dueInfo, mit `of` = Frist des Schritts. Nur beim Schritt Selbstreflexion: Ergibt der
 * Gesprächstermin keine Fristzeile (kein Termin oder Termin weiter als 2 Tage entfernt), steht ab dem Tag nach der
 * Beurteilungsfrist (dueDates(year).review, 31.01.; dieselbe Grenze wie in dueInfo) diese Frist als überfällig da, mit
 * `of` = 'review'. Vorher und am 31.01. selbst: null wie bisher. Reine Anzeige; dueInfo, dueDates, managerRows, nextStep
 * und openSteps bleiben unverändert, mostUrgentSelfDue zählt weiter nur Fristen aus dem Termin.
 */
export function shownDue(step: NextStep, year: string, now = new Date(), scheduledAt?: string | null): ShownDue | null {
  const k = DUE_OF[step]
  if (!k) return null
  const info = dueInfo(step, year, now, scheduledAt)
  if (info) return { ...info, of: k }
  if (k !== 'self') return null
  const review = dueInfo('reviewStart', year, now)
  return review && review.overdue ? { ...review, of: 'review' } : null
}

/**
 * „Jetzt dran“, Gruppe Selbstreflexion (U07b): je Person die Frist aus ihrem Termin. Es zählt nur, wer eine Fristzeile
 * bekäme; davon die dringendste (früheste Frist, bei Gleichstand die erste in der Liste). Sonst null. Die abgelaufene
 * Beurteilungsfrist aus shownDue (U07c) zählt hier nicht: Sie gilt für die ganze Gruppe gleich und steht ohne Namen.
 */
export function mostUrgentSelfDue<T>(rows: { who: T; scheduledAt?: string | null }[], year: string, now = new Date()): { who: T; scheduledAt: string; info: DueInfo } | null {
  let best: { who: T; scheduledAt: string; info: DueInfo } | null = null
  for (const r of rows) {
    const info = dueInfo('self', year, now, r.scheduledAt)
    if (info && r.scheduledAt && (!best || info.due < best.info.due)) best = { who: r.who, scheduledAt: r.scheduledAt, info }
  }
  return best
}

/** Unterlage liegt vor (abgeschlossen, abgeschickt oder als PDF); dieselbe Zählung für „Stand je Führungskraft“ und „Alle Personen“. */
export const docDone = (d: AppraisalDoc | undefined) => !!d && (d.status === 'completed' || d.isPdfUpload === true || /_pdf$/.test(String(d.type || '')))

/** Je Führungskraft: Teamgröße, wie viele Selbstreflexionen, Beurteilungen und Zielvereinbarungen vorliegen. Wo am meisten offen ist, steht oben. */
export function managerRows(members: MemberDoc[], appraisals: AppraisalDoc[], users: RegisteredUser[], year: string, unassigned: string, now = new Date()): ManagerRow[] {
  const due = dueDates(year)
  const today = iso(now.getFullYear(), now.getMonth() + 1, now.getDate())
  const names = (list: { m: MemberDoc }[]) => list.map((x) => String(x.m.name || '')).filter(Boolean).sort((a, b) => a.localeCompare(b, 'de'))
  const groups = new Map<string, MemberDoc[]>()
  for (const m of members) { const k = String(m.userId || ''); groups.set(k, [...(groups.get(k) || []), m]) }
  // Name: zuerst das Konto, dann der Name aus einer ihrer Unterlagen, zuletzt die Adresse am Mitarbeiter-Eintrag
  const nameOf = (uid: string, ms: MemberDoc[]) => {
    const reg = users.find((u) => (u.uid || u.id) === uid)
    const a = appraisals.find((x) => x.userId === uid && x.managerName)
    return String((reg && (reg.name || reg.fullName)) || (a && a.managerName) || ms[0]?.ownerEmail || unassigned)
  }
  return [...groups.entries()].map(([uid, ms]) => {
    const st = ms.map((m) => ({ m, s: memberStatus(m, year, appraisals) }))
    const reg = users.find((u) => (u.uid || u.id) === uid)
    // Überfällig: Frist vorbei und der Schritt liegt nicht abgeschlossen vor
    const overdue = (['self', 'review', 'goals'] as const).filter((k) => today > due[k])
      .map((k) => ({ step: k, due: due[k], names: names(st.filter((x) => !docDone(x.s[k]))) })).filter((o) => o.names.length > 0)
    return {
      uid, name: nameOf(uid, ms), email: String((reg && reg.email) || ms[0]?.ownerEmail || '').toLowerCase(), n: ms.length, overdue,
      self: st.filter((x) => docDone(x.s.self)).length, review: st.filter((x) => docDone(x.s.review)).length, goals: st.filter((x) => docDone(x.s.goals)).length,
      open: names(st.filter((x) => !docDone(x.s.review))),
    }
  }).sort((a, b) => a.review / a.n - b.review / b.n || a.name.localeCompare(b.name, 'de'))
}

/**
 * Startseite für HR (U12): nur die Führungskräfte mit Überfälligem aus managerRows, die mit den meisten überfälligen
 * Namen zuerst (Summe über alle Schritte), bei Gleichstand nach Name. Reine Anzeige; managerRows bleibt unverändert.
 */
export function overdueLeaders(rows: ManagerRow[]): ManagerRow[] {
  const sum = (r: ManagerRow) => r.overdue.reduce((n, o) => n + o.names.length, 0)
  return rows.filter((r) => r.overdue.length > 0).sort((a, b) => sum(b) - sum(a) || a.name.localeCompare(b.name, 'de'))
}

export interface ReminderTexts { hello: (first: string) => string; intro: string; line: (step: string, due: string, names: string) => string; steps: Record<DueStep, string>; bye: string }
/** Fertiger Text für eine Erinnerung an die Führungskraft (die App verschickt nichts selbst). */
export function reminderText(name: string, overdue: Overdue[], t: ReminderTexts, day: (iso: string) => string): string {
  return [t.hello(name.split(' ')[0] || name), '', t.intro, ...overdue.map((o) => t.line(t.steps[o.step], day(o.due), o.names.join(', '))), '', t.bye].join('\n')
}

export type DocKind = 'review' | 'goals' | 'self' | 'pdf'
export const docKind = (d: AppraisalDoc): DocKind => (d.isPdfUpload || /_pdf$/.test(String(d.type || '')) ? 'pdf' : isGoalDoc(d) ? 'goals' : /^self/.test(String(d.type || '')) ? 'self' : 'review')

export interface DocRow { doc: AppraisalDoc; kind: DocKind; employee: string; manager: string; year: string; gps: number | null }

/** Alle Unterlagen eines Beurteilungsjahres (Zielvereinbarungen stehen beim Jahr, in dem sie vereinbart werden). */
export function docRows(members: MemberDoc[], appraisals: AppraisalDoc[], managers: ManagerRow[], year: string): DocRow[] {
  const byId = new Map(members.map((m) => [m.id, m]))
  const managerOf = new Map(managers.map((r) => [r.uid, r.name]))
  return appraisals.filter((d) => docCycle(d) === year).map((d) => {
    const kind = docKind(d)
    const m = byId.get(String(d.employeeId || ''))
    const g = Number(kind === 'self' ? d.finalGPS : d.gpsScore)
    return {
      doc: d, kind, employee: String(d.employeeName || m?.name || ''), manager: String(managerOf.get(String(d.userId || m?.userId || '')) || d.managerName || ''),
      year: isGoalDoc(d) ? docYear(d) : year, gps: kind === 'review' && d.status === 'completed' && Number.isFinite(g) && g > 0 ? g : null,
    }
  }).sort((a, b) => a.employee.localeCompare(b.employee, 'de') || a.kind.localeCompare(b.kind))
}

/** Eine frühere Fassung einer Beurteilung (teamAppraisals.versionHistory, die neueste zuerst). */
export interface DocVersion { changeNote?: { reason?: string; by?: string; byName?: string }; savedAt?: string; savedStatus?: string; gpsScore?: number; wasScore?: number; wieCoreScore?: number; wieLeaderScore?: number; goals?: Record<string, unknown>[]; coreScores?: Record<string, unknown>; coreComments?: Record<string, unknown>; leaderScores?: Record<string, unknown>; leaderComments?: Record<string, unknown>; formData?: Record<string, unknown>; changedBy?: string; changeReason?: string; [key: string]: unknown }
export const versionsOf = (d: AppraisalDoc): DocVersion[] => (Array.isArray(d.versionHistory) ? (d.versionHistory as DocVersion[]) : [])
/** Versionen-Übersicht: alle Beurteilungen (zuletzt geänderte zuerst) mit ihren früheren Fassungen; nur lesen. */
export function versionOverview(appraisals: AppraisalDoc[]) {
  const reviews = appraisals.filter((a) => a.type === 'review' || !a.type).sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))
  return { reviews, withVersions: appraisals.filter((a) => versionsOf(a).length > 0).length, total: appraisals.reduce((sum, a) => sum + versionsOf(a).length, 0) }
}

/**
 * Sammel-Freigabe: abgeschlossene Beurteilungen eines Jahres. Entwürfe, bereits freigegebene und ausdrücklich
 * zurückgenommene Freigaben bleiben unberührt; ohne E-Mail-Adresse am Mitarbeiter ist keine Freigabe möglich.
 */
export function shareCandidates(appraisals: AppraisalDoc[], members: MemberDoc[], year: string) {
  const out = { ready: [] as { a: AppraisalDoc; m: MemberDoc }[], noEmail: 0, revoked: 0, shared: 0 }
  for (const a of appraisals) {
    if (a.type !== 'review' || a.status !== 'completed' || cycleYear(a) !== year) continue
    if (a.sharedWithEmployee === true) { out.shared++; continue }
    if (a.sharedRevokedAt) { out.revoked++; continue }
    const m = members.find((x) => x.id === a.employeeId)
    if (m && String(m.email || '').trim()) out.ready.push({ a, m }); else out.noEmail++
  }
  return out
}
