'use client'
import { Icon } from './Icon'

// Spaltenkopf zum Sortieren (U09), gemeinsam für alle sortierbaren Tabellen. Nur Darstellung: Zustand und Reihenfolge
// hält der Aufrufer. Den Zustand meldet aria-sort am th; im th steht nur der sichtbare Text (keine Zusatztexte, Tests
// prüfen die Spaltenköpfe wörtlich). Der Knopf heißt wie die Spalte (U24): Screenreader sagen den Spaltenkopf bei jeder
// Zelle an, dort soll „Mitarbeiter“ stehen, nicht „Nach Mitarbeiter sortieren“. Der Hinweis zum Sortieren kommt vom
// Aufrufer und steht im title (Tooltip, zugleich Beschreibung des Knopfs). Ist der sichtbare Text gekürzt (short), trägt
// der Knopf den vollen Spaltennamen als aria-label; er beginnt mit dem sichtbaren Text (WCAG 2.5.3).
// Symbol: aktive Spalte Pfeil nach oben oder unten in NW-Blau, immer sichtbar. Inaktive Spalte Doppelpfeil in ink-40
// (nur als Grafik, 3,2:1); mit Maus erst bei Hover oder Tastaturfokus, auf Touch immer. Der Platz ist fest reserviert,
// damit beim Ein- und Ausblenden nichts springt. Eigene Gruppe group/sort, weil Zeilen-Links schon „group“ nutzen.
// Trefferfläche mindestens 24 px hoch (min-h-6, U15); -my-1 gleicht das aus, die Kopfzeile wird dadurch nicht höher.

export type SortDir = 'asc' | 'desc'

export function SortHeader({
  label,
  short = label,
  hint,
  active,
  dir,
  onSort,
  className,
}: {
  /** Name der Spalte */
  label: string
  /** sichtbarer Kurztext, Standard: label */
  short?: string
  /** Hinweis zum Sortieren im title des Knopfs, z. B. „Nach Mitarbeiter sortieren“ */
  hint: string
  active: boolean
  dir: SortDir
  onSort: () => void
  /** Klassen des th (Abstand, Ausrichtung, Breite) */
  className?: string
}) {
  return (
    <th scope="col" aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={className}>
      <button type="button" title={hint} aria-label={short !== label ? label : undefined} onClick={onSort}
        className="group/sort -my-1 inline-flex min-h-6 max-w-full items-center gap-0.5 rounded text-xs font-medium text-ink-60 hover:text-nw-blue focus-visible:outline-2 focus-visible:outline-nw-blue">
        <span className="truncate">{short}</span>
        {active
          ? <Icon name={dir === 'asc' ? 'chevron-up' : 'chevron-down'} size={14} className="text-nw-blue" />
          : <Icon name="chevrons-up-down" size={14} className="text-ink-40 pointer-fine:opacity-0 pointer-fine:group-hover/sort:opacity-100 pointer-fine:group-focus-visible/sort:opacity-100 motion-safe:transition-opacity motion-safe:duration-150" />}
      </button>
    </th>
  )
}
