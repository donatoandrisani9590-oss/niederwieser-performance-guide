import type { Texts } from '@/i18n/de'

// Rundgänge als Daten: je Seite eine Liste von Stellen (CSS-Auswahl) mit Überschrift und Erklärung.
// Eine Stelle, die es für das Konto oder die Bildschirmbreite nicht gibt, wird übersprungen.
import type { Role } from '@/domain/roles'

// Jede Seite der App hat einen Rundgang. Er beginnt mit einer Einleitung (was ist das für eine Seite; wo nötig je Rolle
// anders formuliert) und zeigt danach die Stellen der Seite.
const tid = (...ids: string[]) => ids.map((i) => `[data-testid="${i}"]`).join(', ')
const TOURS = {
  start: { path: '/', targets: ['[data-tour="nav"]', tid('search-open'), '[data-tour="now"]', tid('year-cycle'), '[data-tour="areas"]', tid('tour-replay')] },
  me: { path: '/ich', targets: [tid('my-next'), tid('year-bar'), '[data-testid^="my-year-"]', '[data-tour="my-account"]', tid('verify-action')] },
  self: { path: '/ich/selbstreflexion', targets: [tid('self-who'), tid('step-flow'), tid('form-bar')] },
  team: { path: '/team', targets: [tid('year-bar'), tid('team-stats'), tid('team-table', 'team-cards'), tid('next-step', 'next-early'), tid('shared-with'), tid('team-tools')] },
  review: { path: '/team/beurteilung', targets: [tid('context-bar'), tid('step-flow'), tid('section-tools'), tid('authors-bar'), tid('form-bar')] },
  goals: { path: '/team/ziele', targets: [tid('step-flow'), tid('goal-rows'), tid('weight-sum'), tid('form-bar')] },
  selfRead: { path: '/team/selbst', targets: [] },
  file: { path: '/team/akte', targets: ['[data-testid^="file-year-"]', tid('file-gps'), tid('file-line')] },
  progress: { path: '/team/zwischenstand', targets: [tid('progress-goals'), tid('progress-measures')] },
  cal: { path: '/team/kalibrierung', targets: [tid('cal-stats'), tid('cal-dist'), tid('cal-peers'), tid('cal-heat'), tid('cal-warnings', 'cal-ok')] },
  hr: { path: '/hr', targets: [tid('hr-tools'), tid('hr-kpis'), tid('hr-process'), tid('year-lock'), tid('hr-bulk'), tid('hr-docs')] },
  users: { path: '/hr/benutzer', targets: [tid('users-table'), tid('verify-all')] },
  access: { path: '/hr/zugaenge', targets: [tid('access-bulk'), tid('access-table')] },
  lines: { path: '/hr/zuordnung', targets: [tid('lines-table')] },
  trash: { path: '/hr/papierkorb', targets: [tid('trash-table')] },
  audit: { path: '/hr/protokoll', targets: ['[data-tour="audit-filter"]', tid('audit-table')] },
  stats: { path: '/hr/auswertungen', targets: ['[data-tour="stats-tabs"]', tid('stats-dist'), tid('stats-bias'), tid('stats-radar')] },
  backup: { path: '/hr/sicherung', targets: ['[data-tour="backup-file"]', tid('backup-counts'), tid('backup-compare'), tid('backup-table')] },
  versions: { path: '/hr/versionen', targets: [tid('versions-kpis'), tid('versions-list')] },
  salary: { path: '/gehalt', targets: [tid('salary-budget'), tid('salary-kpis'), tid('salary-table'), tid('salary-access'), tid('salary-history')] },
  board: { path: '/ziele', targets: [tid('board-kpis'), tid('board-list')] },
  know: { path: '/wissen', targets: [] },
  gps: { path: '/wissen/gps', targets: [tid('gps-goals'), tid('gps-result'), tid('gps-formula')] },
  levels: { path: '/wissen/stufen', targets: [tid('levels-comp'), tid('levels-goals'), tid('levels-result')] },
  comp: { path: '/wissen/kompetenzen', targets: [tid('comp-nav'), tid('comp-detail')] },
  cycle: { path: '/wissen/ablauf', targets: [tid('cycle-table')] },
  glossary: { path: '/wissen/glossar', targets: [tid('glossary')] },
  guest: { path: '/s', targets: [tid('self-who'), tid('step-flow'), tid('form-bar')] },
} as const satisfies Record<string, { path: string; targets: readonly string[] }>

export type TourId = keyof typeof TOURS
/** target leer: Einleitung ohne hervorgehobene Stelle (Karte in der Mitte). */
export interface TourStep { target: string; title: string; text: string }
export const TOUR_IDS = Object.keys(TOURS) as TourId[]

export const tourIdFor = (pathname: string): TourId | null => TOUR_IDS.find((id) => TOURS[id].path === pathname) ?? null

interface PageTexts { intro: readonly string[]; byRole?: Partial<Record<Role, string>>; steps: readonly (readonly string[])[] }
export function tourFor(id: TourId, t: Texts, role?: Role): TourStep[] {
  const p: PageTexts = t.tour.pages[id]
  return [
    { target: '', title: p.intro[0], text: (role && p.byRole?.[role]) || p.intro[1] },
    ...TOURS[id].targets.map((target, i) => ({ target, title: p.steps[i]?.[0] ?? '', text: p.steps[i]?.[1] ?? '' })),
  ]
}

/** Die erste sichtbare Stelle zu einer Auswahl (die Seitenleiste gibt es am Handy zum Beispiel doppelt, aber verborgen). */
export function visibleTarget(selector: string): HTMLElement | null {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') return el
  }
  return null
}

// Gesehene Rundgänge merkt sich der Browser (eigener Schlüssel der neuen App, nichts in der Datenbank).
const KEY = 'nw_web_tour_seen'
export function seenTours(): string[] {
  try { const v = JSON.parse(window.localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.map(String) : [] } catch { return [] }
}
export function markSeen(id: TourId) {
  try { const s = seenTours(); if (!s.includes(id)) window.localStorage.setItem(KEY, JSON.stringify([...s, id])) } catch { /* ohne Speicher erscheint der Rundgang beim nächsten Besuch noch einmal */ }
}
