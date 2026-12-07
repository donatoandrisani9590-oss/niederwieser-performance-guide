// Sortieren von HR-Listen für die Anzeige (U15): HR-Unterlagen und Benutzer. Reine Funktionen ohne Zustand. Sortiert
// wird immer eine Kopie; Daten, Export (CSV) und Zähler bleiben bei der unsortierten Liste. Die Wahl lebt nur im
// Arbeitsspeicher der Seite (kein Browser-Speicher-Schlüssel).
import type { DocKind, DocRow } from './hrView.ts'
import type { UserRole, UserRow } from './users.ts'

export type SortDir = 'asc' | 'desc'
export type SortValue = string | number | null | undefined
export interface ListSort<K extends string> { by: K; dir: SortDir }
/** Eine sortierbare Spalte. first: Richtung beim ersten Klick (Text und Datum aufsteigend, Zahlen absteigend).
 *  value: Wert der Zeile; ohne value ist es die Namensspalte. */
export interface SortCol<T> { first: SortDir; value?: (row: T) => SortValue }

const isEmpty = (v: SortValue): v is null | undefined | '' => v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v))
/** Zahlen als Zahl, sonst Text mit localeCompare 'de'. */
export function compareValues(a: string | number, b: string | number): number {
  return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'de')
}

/**
 * Sortiert eine Kopie von rows nach der Spalte sort.by. Leere Werte stehen in beiden Richtungen am Ende; bei
 * Gleichstand entscheidet der Name (aufsteigend), danach die Eingangsreihenfolge (sort ist stabil).
 * Die Namensspalte vergleicht genau wie die festen Sortierungen der Listen (localeCompare 'de'): Aufsteigend nach Name
 * ist damit die heutige Reihenfolge, auch für eine Zeile ohne Namen.
 */
export function sortList<T, K extends string>(rows: readonly T[], sort: ListSort<K>, cols: Record<K, SortCol<T>>, name: (row: T) => string): T[] {
  const sign = sort.dir === 'asc' ? 1 : -1
  const byName = (x: T, y: T) => name(x).localeCompare(name(y), 'de')
  const value = cols[sort.by].value
  return [...rows].sort((x, y) => {
    if (!value) return sign * byName(x, y)
    const a = value(x), b = value(y)
    if (isEmpty(a) || isEmpty(b)) return isEmpty(a) === isEmpty(b) ? byName(x, y) : isEmpty(a) ? 1 : -1
    return sign * compareValues(a, b) || byName(x, y)
  })
}

/** Klick auf einen Spaltenkopf: die aktive Spalte dreht die Richtung um, eine andere Spalte beginnt mit ihrer ersten Richtung. */
export function nextSort<T, K extends string>(sort: ListSort<K>, by: K, cols: Record<K, SortCol<T>>): ListSort<K> {
  return sort.by === by ? { by, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { by, dir: cols[by].first }
}

/** Zeitpunkt aus einem gespeicherten Datum (ISO-Text); nicht lesbar heißt leer (die Zelle zeigt dann auch nichts). */
const time = (raw: unknown): number | null => { const n = Date.parse(String(raw || '')); return Number.isNaN(n) ? null : n }

// HR-Unterlagen: alle Datenspalten. Art in der festen Reihenfolge der Auswahl (KINDS), Stand in der Reihenfolge der
// Zelle: Entwurf (bei der Selbstreflexion „Begonnen“), Abgeschlossen („Eingereicht“), Als PDF. Nur Anzeige; die
// Statuslogik bleibt unberührt.
export type DocSortKey = 'employee' | 'kind' | 'status' | 'gps' | 'manager' | 'updated'
const KIND_ORDER: DocKind[] = ['review', 'goals', 'self', 'pdf']
export const docStatusRank = (r: DocRow) => (r.doc.status === 'draft' ? 0 : r.kind === 'pdf' ? 2 : 1)
export const DOC_SORT: Record<DocSortKey, SortCol<DocRow>> = {
  employee: { first: 'asc' },
  kind: { first: 'asc', value: (r) => KIND_ORDER.indexOf(r.kind) },
  status: { first: 'asc', value: docStatusRank },
  gps: { first: 'desc', value: (r) => r.gps },
  manager: { first: 'asc', value: (r) => r.manager },
  updated: { first: 'asc', value: (r) => time(r.doc.updatedAt || r.doc.createdAt) },
}
/** Start: die heutige Reihenfolge (docRows sortiert nach Mitarbeiter), ehrlich als aufsteigend nach Mitarbeiter angezeigt. */
export const DOC_SORT_START: ListSort<DocSortKey> = { by: 'employee', dir: 'asc' }
export const sortDocRows = (rows: readonly DocRow[], sort: ListSort<DocSortKey>) => sortList(rows, sort, DOC_SORT, (r) => r.employee)

// Benutzer: Name, Rolle (hr, manager, none), Team (Zahl) und Registriert (createdAt; ohne Eintrag am Ende).
export type UserSortKey = 'name' | 'role' | 'team' | 'registered'
const ROLE_ORDER: UserRole[] = ['hr', 'manager', 'none']
export const USER_SORT: Record<UserSortKey, SortCol<UserRow>> = {
  name: { first: 'asc' },
  role: { first: 'asc', value: (r) => ROLE_ORDER.indexOf(r.role) },
  team: { first: 'desc', value: (r) => r.team },
  registered: { first: 'asc', value: (r) => time(r.u.createdAt) },
}
/** Start: die heutige Reihenfolge (userRows sortiert nach Name), ehrlich als aufsteigend nach Name angezeigt. */
export const USER_SORT_START: ListSort<UserSortKey> = { by: 'name', dir: 'asc' }
export const sortUserRows = (rows: readonly UserRow[], sort: ListSort<UserSortKey>) => sortList(rows, sort, USER_SORT, (r) => r.name)
