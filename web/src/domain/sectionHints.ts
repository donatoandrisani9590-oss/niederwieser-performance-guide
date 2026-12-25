// Kompetenz-Karte K1: Anzeige-Zustand je Kompetenz (nur Darstellung, nie gespeichert). Eine Einzelwahl gibt es nur, solange
// sie gemischt ist: Stehen alle Kompetenzen eines Abschnitts gleich, gilt wieder der Abschnitt und die Einzelwahl entfällt.
// Reine Funktionen ohne Zustand; die Eingaben werden nie verändert.

/** Kennung der Kompetenz (z. B. „core:fach“) -> aufgeklappt */
export type ItemMap = Record<string, boolean>
/** Stand eines Abschnitts: alle zu, alle offen oder gemischt */
export type HintState = boolean | 'mixed'

/** Ist der Hinweis an dieser Kompetenz aufgeklappt? Ohne eigene Wahl gilt der Abschnitt. */
export function itemOpen(section: boolean, items: ItemMap | undefined, id: string): boolean {
  return items?.[id] ?? section
}

/** Stand des Abschnitts. Ausgewertet werden nur die übergebenen Kennungen (veraltete zählen nicht, etwa nach Abschalten der
 *  Führung). Ohne Einzelwahl oder ohne Kennungen gilt der Abschnitt. */
export function sectionState(section: boolean, items: ItemMap | undefined, ids: string[]): HintState {
  if (!items || ids.length === 0) return section
  const open = ids.map((id) => itemOpen(section, items, id))
  if (open.every(Boolean)) return true
  if (!open.some(Boolean)) return false
  return 'mixed'
}

/** Klappt eine Kompetenz um. Stehen danach alle gleich, kommt nur der Abschnitt zurück (Angleichung, ohne Einzelwahl),
 *  sonst der bisherige Grundwert des Abschnitts mit dem Stand jeder Kompetenz. */
export function toggleItem(section: boolean, items: ItemMap | undefined, id: string, ids: string[]): { section: boolean; items?: ItemMap } {
  const list = ids.includes(id) ? ids : [...ids, id]
  const next: ItemMap = Object.fromEntries(list.map((k) => [k, itemOpen(section, items, k)]))
  next[id] = !next[id]
  const values = list.map((k) => next[k])
  if (values.every((v) => v === values[0])) return { section: values[0] }
  return { section, items: next }
}
