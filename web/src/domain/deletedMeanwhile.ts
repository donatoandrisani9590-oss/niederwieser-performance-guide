// Inzwischen gelöscht G1 (Entscheidung des Auftraggebers vom 08.12.2026, Antwort 2 „ja“): Wird eine offene Beurteilung
// oder Zielvereinbarung währenddessen gelöscht, legt Speichern sie nicht mehr still mit derselben ID neu an. Reine
// Entscheidungen ohne Firebase; gelesen und geschrieben wird in data/documents.ts (saveDocument).

/**
 * Schalter NEXT_PUBLIC_NW_GELOESCHT: Mit echten Daten (live) nur mit „on“, standardmäßig aus. Im Teststand ohne echte
 * Daten immer an. Es gibt keinen Browser-Schlüssel.
 */
export function deletedCheckOn(o: { env?: string; live: boolean }): boolean {
  return o.env === 'on' || !o.live
}

/**
 * Wie saveDocument schreibt:
 * - 'merge': Die Unterlage ist da, es wird wie bisher mit merge geschrieben.
 * - 'create': Neue Unterlage (der Bogen hatte keine geöffnet) oder andere ID, oder der Schalter ist aus: wie bisher
 *   ohne merge anlegen (ohne Schalter auch eine inzwischen gelöschte Unterlage).
 * - 'check': Der Bogen hatte genau diese Unterlage geöffnet, und der Stand kommt nicht sicher vom Server (sie fehlt, oder
 *   der Stand stammt ohne Netz aus dem Zwischenspeicher, `cached`). Erst beim Server nachfragen; fehlt sie dort, wird
 *   nichts geschrieben. Ohne Netz schlägt die Nachfrage fehl („keine Verbindung“), statt ein Schreiben in die
 *   Warteschlange zu legen, das eine inzwischen gelöschte Unterlage beim Wiederverbinden neu anlegen würde.
 */
export function saveMode(o: { stored: boolean; cached?: boolean; openedId?: string | null; builtId: string; check: boolean }): 'merge' | 'create' | 'check' {
  const opened = o.check && !!o.openedId && o.openedId === o.builtId
  if (o.stored) return opened && o.cached ? 'check' : 'merge'
  return opened ? 'check' : 'create'
}
