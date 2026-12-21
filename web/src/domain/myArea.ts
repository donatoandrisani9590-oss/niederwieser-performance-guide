// „Mein Bereich“: die eigenen Unterlagen je Jahr ordnen. Dieselbe Auswahl wie in der bisherigen App (renderMyArea):
// Zielvereinbarungen stehen unter ihrem eigenen Jahr, Selbstreflexion und Beurteilung unter dem Beurteilungsjahr.
import { cycleYear, docYear, isGoalDoc, selfCycleYear, type AppraisalDoc } from './placement.ts'
import { acknowledgedCurrent } from './reviewChanges.ts'

export interface MyAreaYear {
  year: string
  goals: AppraisalDoc | null
  self: AppraisalDoc | null
  /** weitere digitale Fassungen der Selbstreflexion im selben Jahr (werden nicht still zusammengelegt) */
  selfOthers: number
  selfPdf: AppraisalDoc | null
  review: AppraisalDoc | null
}

const isSelf = (x: AppraisalDoc) => /^self/.test(String(x.type || '')) && x.type !== 'self_pdf'
export const isSubmitted = (x: AppraisalDoc) => x.status === 'completed' || x.status === 'submitted_self'
const newest = (a: AppraisalDoc, b: AppraisalDoc) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''))

export function myAreaYears(docs: AppraisalDoc[], current: string): MyAreaYear[] {
  const years: Record<string, { goals: AppraisalDoc[]; self: AppraisalDoc[]; review: AppraisalDoc[] }> = {}
  const yr = (y: string) => (years[y] = years[y] || { goals: [], self: [], review: [] })
  yr(current)
  for (const x of docs) {
    const y = isGoalDoc(x) ? docYear(x) : isSelf(x) || x.type === 'self_pdf' ? selfCycleYear(x) : cycleYear(x)
    if (!y) continue
    if (isGoalDoc(x)) yr(y).goals.push(x)
    else if (x.type === 'review') yr(y).review.push(x)
    else if (isSelf(x) || x.type === 'self_pdf') yr(y).self.push(x)
  }
  return Object.keys(years)
    .filter((y) => y === current || years[y].goals.length || years[y].self.length || years[y].review.length)
    .sort((a, b) => Number(b) - Number(a))
    .map((year) => {
      const g = years[year]
      const self = g.self.filter(isSelf).slice().sort((a, b) => (Number(isSubmitted(b)) - Number(isSubmitted(a))) || newest(a, b))[0] || null
      return {
        year,
        goals: g.goals.slice().sort((a, b) => (Number(b.type === 'goals') - Number(a.type === 'goals')) || newest(a, b))[0] || null,
        self,
        selfOthers: self ? g.self.filter((x) => isSelf(x) && x.id !== self.id).length : 0,
        selfPdf: g.self.find((x) => x.type === 'self_pdf') || null,
        review: g.review.slice().sort(newest)[0] || null,
      }
    })
}

/**
 * „So geht es weiter“ (Rollen-Durchgang M1): der eigene Weg nach der Selbstreflexion. Gerechnet wird nur aus dem, was die
 * Person ohnehin sehen darf: Ein Entwurf oder eine nicht freigegebene Beurteilung wird nie geladen, also auch nie verraten.
 * Liegt die Beurteilung schon freigegeben vor, gelten Beurteilung und Gespräch als erledigt.
 */
export type PathStep = 'self' | 'review' | 'share' | 'read'
export type PathState = 'done' | 'now' | 'later'
export function myPath(y: MyAreaYear | null): Record<PathStep, PathState> {
  const self = !!y && ((!!y.self && isSubmitted(y.self)) || (!y.self && !!y.selfPdf))
  const shared = !!y?.review, read = shared && acknowledgedCurrent(y!.review)
  return {
    self: self || shared ? 'done' : 'now',
    review: shared ? 'done' : self ? 'now' : 'later',
    share: shared ? 'done' : 'later',
    read: read ? 'done' : shared ? 'now' : 'later',
  }
}

/** Freigegebene Beurteilungen, die noch nicht (oder nach einer Änderung noch nicht wieder) bestätigt sind: nur das laufende
 *  Jahr und das davor, damit alte Freigaben die Startseite nicht füllen. Neueste zuerst. */
export function reviewsToRead(years: MyAreaYear[], current: string): { year: string; changed: boolean }[] {
  return years.filter((y) => y.review && Number(y.year) >= Number(current) - 1 && !acknowledgedCurrent(y.review))
    .map((y) => ({ year: y.year, changed: !!y.review!.sharedChangedAt && !!y.review!.employeeAcknowledgedAt }))
}

/** Benannte Ziele einer Zielvereinbarung (leere Zeilen zählen nicht). */
export function namedGoals(doc: AppraisalDoc | null): { name: string; weight: number }[] {
  const list = (doc && Array.isArray(doc.goals) ? doc.goals : []) as { name?: unknown; weight?: unknown }[]
  return list.filter((g) => g && String(g.name || '').trim()).map((g) => ({ name: String(g.name).trim(), weight: parseFloat(String(g.weight)) || 0 }))
}

/** Für den Abgleich mehrerer Mitarbeiter-Einträge zur selben Adresse: Name ohne Reihenfolge, Groß/Klein und Akzente. */
export const nameKey = (name: unknown) => String(name || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).sort().join(' ')
