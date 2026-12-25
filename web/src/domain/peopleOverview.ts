// HR-Liste aller Personen (Januar-Paket, 24.12.2026, H6): je Person Stand und nächster Schritt eines Beurteilungsjahres.
// Rechnet nichts neu: Zuordnung aus memberStatus, nächster Schritt aus nextStep, Fristen und „überfällig“ wie in „Stand je
// Führungskraft“ (hrView.managerRows, 30.11., 31.01., Ende Februar), damit beide Seiten dieselben Zahlen zeigen. Nur Anzeige.
import { DUE_OF, docDone, dueDates, managerRows, type RegisteredUser } from './hrView.ts'
import { sortList, type ListSort, type SortCol } from './listSort.ts'
import { memberStatus, type AppraisalDoc, type MemberDoc, type MemberStatus } from './placement.ts'
import { nextStep, STEP_ORDER, type NextStep } from './teamView.ts'

/** Was überfällig ist. Das Gespräch zählt hier eigens, sobald die Beurteilung fertig ist (Frist 31.01. wie sie selbst). */
export type LateKind = 'self' | 'review' | 'meeting' | 'goals'
export interface PersonRow {
  id: string; name: string; position: string; managerUid: string; manager: string
  status: MemberStatus; step: NextStep
  /** Frist zum nächsten Schritt (JJJJ-MM-TT), null wenn alles erledigt ist */
  due: string | null
  late: LateKind[]
}

const pad = (n: number) => String(n).padStart(2, '0')

export function peopleRows(members: MemberDoc[], appraisals: AppraisalDoc[], users: RegisteredUser[], year: string, unassigned: string, now = new Date()): PersonRow[] {
  const due = dueDates(year), today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const managerOf = new Map(managerRows(members, appraisals, users, year, unassigned, now).map((r) => [r.uid, r.name]))
  const rows = members.map((m): PersonRow => {
    const status = memberStatus(m, year, appraisals), step = nextStep(status), of = DUE_OF[step]
    const late: LateKind[] = []
    if (today > due.self && !docDone(status.self)) late.push('self')
    if (today > due.review && !docDone(status.review)) late.push('review')
    else if (today > due.review && !status.meetingDone) late.push('meeting')
    if (today > due.goals && !docDone(status.goals)) late.push('goals')
    return { id: m.id, name: String(m.name || ''), position: String(m.position || ''), managerUid: String(m.userId || ''), manager: managerOf.get(String(m.userId || '')) || unassigned, status, step, due: of ? due[of] : null, late }
  })
  return sortPeople(rows, PEOPLE_SORT_START)
}

export type PeopleSortKey = 'person' | 'manager' | 'step'
export const PEOPLE_SORT: Record<PeopleSortKey, SortCol<PersonRow>> = {
  person: { first: 'asc' },
  // Ohne Führungskraft steht am Ende
  manager: { first: 'asc', value: (r) => (r.managerUid ? r.manager : '') },
  step: { first: 'asc', value: (r) => (r.step === 'done' ? STEP_ORDER.length : STEP_ORDER.indexOf(r.step)) },
}
export const PEOPLE_SORT_START: ListSort<PeopleSortKey> = { by: 'person', dir: 'asc' }
export const sortPeople = (rows: readonly PersonRow[], sort: ListSort<PeopleSortKey>) => sortList(rows, sort, PEOPLE_SORT, (r) => r.name)

const STEPS: NextStep[] = [...STEP_ORDER, 'done']
/** Wie viele Personen bei welchem Schritt stehen (für die Auswahl) */
export const stepCounts = (rows: readonly PersonRow[]): Record<NextStep, number> => Object.fromEntries(STEPS.map((s) => [s, rows.filter((r) => r.step === s).length])) as Record<NextStep, number>
export const PEOPLE_STEPS: readonly NextStep[] = STEPS

/** Auswahl der Seite, wie sie in der Adresse steht. fk: Kennung der Führungskraft, '' = alle, '-' = ohne Zuordnung. */
export interface PeopleView { jahr: string; fk: string; schritt: '' | NextStep; spaet: boolean }
export const NO_MANAGER = '-'

export function filterPeople(rows: readonly PersonRow[], v: PeopleView, query = ''): PersonRow[] {
  const q = query.trim().toLowerCase()
  return rows.filter((r) => (!v.fk || (v.fk === NO_MANAGER ? !r.managerUid : r.managerUid === v.fk)) && (!v.schritt || r.step === v.schritt) && (!v.spaet || r.late.length > 0)
    && (!q || [r.name, r.position, r.manager].some((x) => x.toLowerCase().includes(q))))
}

/** Unbekannte Werte zählen nicht. Die Suche kommt nie in die Adresse (Namen), wie bei /team. */
export function readPeopleView(params: { get(name: string): string | null }, years: string[], managers: string[], current: string): PeopleView {
  const jahr = params.get('jahr') || '', fk = params.get('fk') || '', schritt = params.get('schritt') || ''
  return {
    jahr: years.includes(jahr) ? jahr : current, fk: fk === NO_MANAGER || (fk && managers.includes(fk)) ? fk : '',
    schritt: (STEPS as string[]).includes(schritt) ? (schritt as NextStep) : '', spaet: params.get('nur') === 'ueberfaellig',
  }
}

export function peopleViewQuery(v: PeopleView, current: string): string {
  return [v.jahr !== current && `jahr=${v.jahr}`, v.fk && `fk=${encodeURIComponent(v.fk)}`, v.schritt && `schritt=${v.schritt}`, v.spaet && 'nur=ueberfaellig'].filter(Boolean).join('&')
}
