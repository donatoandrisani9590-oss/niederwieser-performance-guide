// Leere und gefilterte Listen (U05): Was zeigt eine Liste, wenn keine Zeile übrig bleibt? Reine Anzeige, keine Daten.
// Der Knopf „Alle anzeigen“ erscheint nur, wenn das Zurücksetzen auch wirklich Zeilen zurückbringt.

/**
 * rows: Es gibt Zeilen.
 * nomatch: Suche oder Auswahl blenden alle Zeilen aus; Zurücksetzen bringt sie zurück (Leerzustand mit Ausweg).
 * none: Die Liste ist auch ohne Suche und Auswahl leer; Zurücksetzen hilft nicht (Leerzustand ohne Knopf).
 */
export type ListState = 'rows' | 'nomatch' | 'none'

/** shown: Zeilen nach Suche und Auswahl · total: Zeilen ohne Suche und Auswahl · filtered: Suche oder Auswahl ist aktiv. */
export function listState(shown: number, total: number, filtered: boolean): ListState {
  if (shown > 0) return 'rows'
  return filtered && total > 0 ? 'nomatch' : 'none'
}
