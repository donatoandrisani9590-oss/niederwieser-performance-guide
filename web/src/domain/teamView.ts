// Was die Team-Übersicht je Mitarbeiter zeigt: Zustand je Spalte, nächster Schritt, Kennzahlen.
// Baut nur auf memberStatus auf (dieselbe Zuordnung wie die bisherige App) und rechnet nichts neu:
// Der GPS kommt so aus der Unterlage, wie er gespeichert wurde.
import type { AppraisalDoc, MemberStatus } from './placement'

export type CellState = 'open' | 'draft' | 'done' | 'pdf'
export type NextStep = 'self' | 'reviewStart' | 'reviewFinish' | 'meeting' | 'goalsStart' | 'goalsFinish' | 'done'

export function cellState(doc: AppraisalDoc | undefined): CellState {
  if (!doc) return 'open'
  if (doc.isPdfUpload) return 'pdf'
  return doc.status === 'draft' ? 'draft' : 'done'
}

export const isFinished = (doc: AppraisalDoc | undefined) => cellState(doc) === 'done' || cellState(doc) === 'pdf'

export function nextStep(s: MemberStatus): NextStep {
  // Liegt die Beurteilung schon vor, wird keine Selbstreflexion mehr nachgefordert
  if (!s.self && !isFinished(s.review)) return 'self'
  if (!s.review) return 'reviewStart'
  if (!isFinished(s.review)) return 'reviewFinish'
  if (!s.meetingDone) return 'meeting'
  if (!s.goals) return 'goalsStart'
  if (!isFinished(s.goals)) return 'goalsFinish'
  return 'done'
}

/** Gespeicherter GPS einer abgeschlossenen Beurteilung, sonst null. */
export function storedGps(doc: AppraisalDoc | undefined): number | null {
  if (!doc || doc.status !== 'completed') return null
  const g = Number(doc.gpsScore)
  return Number.isFinite(g) && g > 0 ? g : null
}

export function teamStats(list: MemberStatus[]) {
  const gps = list.map((s) => storedGps(s.review)).filter((g): g is number => g !== null)
  const tasks = list.length * 3
  // Fortschritt wie in der bisherigen App: je Mitarbeiter drei Unterlagen, vorhanden zählt
  const present = list.reduce((n, s) => n + (s.self ? 1 : 0) + (s.review ? 1 : 0) + (s.goals ? 1 : 0), 0)
  return {
    total: list.length,
    progress: tasks > 0 ? Math.round((present / tasks) * 100) : 0,
    reviewsDone: list.filter((s) => isFinished(s.review)).length,
    selfsDone: list.filter((s) => isFinished(s.self)).length,
    goalsDone: list.filter((s) => isFinished(s.goals)).length,
    avgGps: gps.length ? gps.reduce((a, b) => a + b, 0) / gps.length : null,
  }
}

export const STEP_ORDER: Exclude<NextStep, 'done'>[] = ['self', 'reviewStart', 'reviewFinish', 'meeting', 'goalsStart', 'goalsFinish']

/** „Jetzt dran“ für die Führungskraft: offene Schritte in der Reihenfolge des Jahres, je Schritt die Personen. */
export function openSteps<T>(rows: { who: T; status: MemberStatus }[]): { step: Exclude<NextStep, 'done'>; who: T[] }[] {
  return STEP_ORDER.map((step) => ({ step, who: rows.filter((r) => nextStep(r.status) === step).map((r) => r.who) })).filter((g) => g.who.length > 0)
}

/**
 * Sammel-Einladung: Mitarbeiter, deren Selbstreflexion für das Jahr noch aussteht (nichts begonnen, Beurteilung nicht
 * fertig) und die einen persönlichen Link haben. Geteilte Mitarbeiter lädt die eigene Führungskraft ein.
 */
export function inviteCandidates<M extends { name?: unknown; email?: unknown; accessCode?: unknown; shared?: boolean }>(rows: { m: M; s: MemberStatus }[]): M[] {
  return rows.filter(({ m, s }) => !m.shared && nextStep(s) === 'self' && !!m.accessCode && m.accessCode !== 'pending').map(({ m }) => m)
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'de'))
}
