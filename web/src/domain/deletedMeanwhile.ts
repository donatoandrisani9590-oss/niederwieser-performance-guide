// Inzwischen gelöscht G1 (Entscheidung des Auftraggebers vom 08.12.2026, Antwort 2 „ja“): Wird eine offene Beurteilung
// oder Zielvereinbarung währenddessen gelöscht, legt Speichern sie nicht mehr still mit derselben ID neu an. Reine
// Entscheidungen ohne Firebase; gelesen und geschrieben wird in data/documents.ts (saveDocument).
// Inzwischen gelöscht G3: Selbstreflexion. Nachgesehen wird erst, wenn das Schreiben fehlschlägt; gelesen wird in
// data/selfDoc.ts (selfDocState), entschieden hier.
import { selfCycleYear, type AppraisalDoc } from './placement.ts'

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

/** Inzwischen gelöscht G3: Nur nach diesen Fehlern beim Schreiben der Selbstreflexion wird nachgesehen, ob es sie noch gibt
 *  (je nach Regel-Stufe kommt bei einer fehlenden Unterlage das eine oder das andere). Ohne Netz, in der Leseprobe und
 *  bei anderen Fehlern bleibt es bei der bisherigen Meldung. */
export function mayBeDeleted(code: string | undefined): boolean {
  return code === 'not-found' || code === 'permission-denied'
}

/** Inzwischen gelöscht (Nachbesserung nach der Gesamtprüfung): Sieht SelfForm.write nach einem fehlgeschlagenen Schreiben
 *  beim Server nach? Nur mit Schalter (`on`), nur bei einer vorhandenen Unterlage (`docId`) und nur nach den Codes oben.
 *  Sonst bleibt alles wie vor der Reihe: bisherige Meldungen, beim automatischen Speichern jedes Mal die bisherige. */
export function selfCheckNeeded(o: { on: boolean; docId?: string | null; code: string | undefined }): o is { on: true; docId: string; code: string } {
  return o.on && !!o.docId && mayBeDeleted(o.code)
}

/** Inzwischen gelöscht G3: Gibt es für das Jahr inzwischen eine andere Selbstreflexion (z. B. neu angelegt über den Link
 *  der bisherigen App)? `kinds`: die Arten, die auch beim Laden zählen. */
export function otherSelfInYear(docs: AppraisalDoc[], docId: string, year: string, kinds: string[]): boolean {
  return docs.some((d) => d.id !== docId && kinds.includes(String(d.type || '')) && selfCycleYear(d) === year)
}

/**
 * Inzwischen gelöscht G3: Urteil nach dem Nachsehen beim Server.
 * - 'there': Die Unterlage ist da (dann gilt die bisherige Meldung, z. B. fehlende Berechtigung, und die stimmt dann).
 *   Auch „abgelehnt“ für ein Konto: Eine fehlende Kennung dürfen Konten unter allen Regel-Stufen lesen, abgelehnt heißt
 *   also vorhanden ohne Rechte.
 * - 'gone': gelöscht, für das Jahr gibt es keine andere. 'replaced': gelöscht, es gibt inzwischen eine andere.
 * - 'unknown': Über den Link abgelehnt (unter künftigen Regel-Stufen mehrdeutig) oder ein anderer Fehler: bisherige Meldung.
 */
export function selfDeletedVerdict(o: { byId: 'exists' | 'missing' | 'denied' | 'error'; account: boolean; other: boolean }): 'there' | 'gone' | 'replaced' | 'unknown' {
  if (o.byId === 'exists') return 'there'
  if (o.byId === 'missing') return o.other ? 'replaced' : 'gone'
  if (o.byId === 'denied') return o.account ? 'there' : 'unknown'
  return 'unknown'
}
