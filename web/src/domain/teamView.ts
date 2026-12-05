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

/**
 * Adresse eines Bogens (U06): Beurteilung oder Zielvereinbarung einer Person für ein Jahr, mit der Kennung, wenn es die
 * Unterlage schon gibt. Eine Quelle für Team-Liste und Akte. `jahr` wird bei einem neuen Bogen zur period
 * (useFormContext): Die Beurteilung des Beurteilungsjahres Y trägt Y, die Zielvereinbarung dazu Y+1, siehe nextTarget.
 */
export function formHref(kind: 'ziele' | 'beurteilung', memberId: string, year: string, docId?: string): string {
  return `/team/${kind}?m=${encodeURIComponent(memberId)}&jahr=${year}${docId ? `&id=${encodeURIComponent(docId)}` : ''}`
}

/** Ziel des nächsten Schritts (U06): wohin der Knopf führt und ob die Beurteilung schon vorab begonnen werden kann. */
export interface NextTarget {
  step: NextStep
  /** Nur bei Beurteilung beginnen/abschließen und Zielvereinbarung beginnen/abschließen, sonst null */
  href: string | null
  /** Nur bei fehlender Selbstreflexion: Die Beurteilung lässt sich schon beginnen (resume: es gibt schon einen Entwurf) */
  early: { href: string; resume: boolean } | null
}

/**
 * Nächster Schritt im Beurteilungsjahr `year` mit seinem Ziel (U06), genau wie bisher in der Team-Liste: Die Beurteilung
 * führt auf jahr=year (digitale Fassung, ein PDF wird nicht im Bogen geöffnet), die Zielvereinbarung auf jahr=year+1.
 * „Vorab beginnen“ gibt es nur, solange die Selbstreflexion fehlt, kein reines PDF der Beurteilung vorliegt und die
 * digitale Beurteilung nicht abgeschlossen ist. Nur Anzeige; rechnet den Schritt mit nextStep wie bisher.
 */
export function nextTarget(memberId: string, year: string, s: MemberStatus): NextTarget {
  const step = nextStep(s)
  const reviewHref = formHref('beurteilung', memberId, year, s.reviewDigital?.id)
  const goalsHref = formHref('ziele', memberId, String(Number(year) + 1), s.goalsDigital?.id)
  const href = step === 'goalsStart' || step === 'goalsFinish' ? goalsHref : step === 'reviewStart' || step === 'reviewFinish' ? reviewHref : null
  const canStartEarly = step === 'self' && !(s.reviewPdf && !s.reviewDigital) && s.reviewDigital?.status !== 'completed'
  return { step, href, early: canStartEarly ? { href: reviewHref, resume: !!s.reviewDigital } : null }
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

/** Sortierung der Team-Tabelle (U09), nur Anzeige und nur im Arbeitsspeicher. */
export type TeamSort = { by: 'name' | 'next'; dir: 'asc' | 'desc' }

const byName = (a: { name?: unknown }, b: { name?: unknown }) => String(a.name || '').localeCompare(String(b.name || ''), 'de')
const stepRank = (s: MemberStatus) => { const n = nextStep(s); return n === 'done' ? STEP_ORDER.length : STEP_ORDER.indexOf(n) }

/**
 * Reihenfolge der Team-Tabelle und der Karten (U09). Sortiert eine Kopie, die Zeilen selbst bleiben unverändert.
 * Nach Name: derselbe Vergleich wie in useTeam (localeCompare 'de'); aufsteigend ist damit genau die bisherige Reihenfolge.
 * Nach nächstem Schritt: Reihenfolge des Jahres (STEP_ORDER), „erledigt“ danach; aufsteigend steht der früheste offene
 * Schritt vorn. Bei gleichem Schritt nach Name aufsteigend, in beiden Richtungen.
 */
export function sortTeamRows<T extends { m: { name?: unknown }; s: MemberStatus }>(rows: T[], sort: TeamSort): T[] {
  const sign = sort.dir === 'asc' ? 1 : -1
  return [...rows].sort((x, y) => (sort.by === 'name' ? sign * byName(x.m, y.m) : sign * (stepRank(x.s) - stepRank(y.s)) || byName(x.m, y.m)))
}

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

/**
 * Filter der Team-Übersicht in der Reihenfolge der Knöpfe (nur Anzeige): „Bei mir offen“ = der nächste Schritt liegt
 * bei der Führungskraft, „Wartet auf Mitarbeiter“ = die Selbstreflexion fehlt noch, „Fertig“ = alles erledigt.
 */
export const TEAM_FILTERS = ['all', 'mine', 'waiting', 'done'] as const
export type TeamFilter = (typeof TEAM_FILTERS)[number]
/** Jahr und Filter der Team-Übersicht, wie sie in der Adresse stehen (U02) */
export type TeamView = { jahr: string; filter: TeamFilter }

const isTeamFilter = (v: unknown): v is TeamFilter => (TEAM_FILTERS as readonly unknown[]).includes(v)

/**
 * Jahr und Filter aus der Adresse von /team (U02, optionale Parameter `jahr` und `filter`). Ein unbekannter Filter gilt
 * als „Alle“. Das Jahr wird geprüft wie vorher die Auswahl: nur ein Jahr mit Unterlagen, sonst das laufende Jahr.
 */
export function readTeamView(params: { get(name: string): string | null }, years: string[], current: string): TeamView {
  const jahr = params.get('jahr')
  const filter = params.get('filter')
  return { jahr: jahr && years.includes(jahr) ? jahr : current, filter: isTeamFilter(filter) ? filter : 'all' }
}

/**
 * Query für /team (ohne „?“): Standardwerte (laufendes Jahr, „Alle“) und ungültige Werte entfallen, die Reihenfolge ist
 * fest (erst `jahr`, dann `filter`). Leer heißt: /team wie bisher. Die Suche kommt bewusst nie in die Adresse.
 */
export function teamViewQuery(view: { jahr?: string | null; filter?: string | null }, current: string): string {
  const parts: string[] = []
  if (view.jahr && /^\d{4}$/.test(view.jahr) && view.jahr !== current) parts.push(`jahr=${view.jahr}`)
  if (isTeamFilter(view.filter) && view.filter !== 'all') parts.push(`filter=${view.filter}`)
  return parts.join('&')
}

/**
 * „Jetzt dran“ auf der Startseite (U10) und „Das steht bei dir an“ im KI-Assistenten (N2b): Ziel in der Team-Liste für
 * einen offenen Schritt oder, beim Knopf im Kopf der Startseite, für alle offenen Schritte zusammen. Die Selbstreflexion führt auf „Wartet auf Mitarbeiter“: genau dieselben
 * Personen, weil beide nach nextStep === 'self' gehen. Jeder andere Schritt führt auf „Bei mir offen“, eine Obermenge,
 * die jede gemeinte Person enthält. Liegt mindestens ein Schritt bei der Führungskraft, gilt „Bei mir offen“, sonst
 * „Wartet auf Mitarbeiter“; so landet niemand in einer leeren Auswahl. Ohne offenen Schritt /team wie bisher. Ein Jahr
 * steht nie darin: Die Startseite zeigt das laufende Jahr, und das ist die Vorgabe der Team-Liste.
 */
export function teamHrefForSteps(steps: readonly Exclude<NextStep, 'done'>[]): string {
  if (steps.length === 0) return '/team'
  const filter: TeamFilter = steps.some((s) => s !== 'self') ? 'mine' : 'waiting'
  return `/team?filter=${filter}`
}

/** Rückweg in die Team-Liste (U02): mit der gemerkten Query nur für dasselbe Konto, sonst /team wie bisher. */
export function teamHrefFor(saved: { uid: string; query: string }, uid: string | null | undefined): string {
  return uid && saved.uid === uid && saved.query ? `/team?${saved.query}` : '/team'
}
