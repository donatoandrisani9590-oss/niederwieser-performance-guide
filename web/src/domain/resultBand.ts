// Einordnung eines GPS in die fünf Ergebnis-Bänder (U25, Wunsch des Auftraggebers vom 04.12.2026). Nur Anzeige:
// Unter der GPS-Zahl im Bogen und in der Lese-Ansicht steht dezent, wo man liegt (z. B. 2,70 → Stufe 3). Bänder und
// Grenzen kommen unverändert aus RESULT_BANDS (wie in Wissen › Die fünf Stufen); gerechnet und gespeichert wird nichts.
import { RESULT_BANDS } from './gps.ts'
import { gpsShown } from './gpsText.ts'

export type ResultLevel = 1 | 2 | 3 | 4 | 5

// Grundlage ist die angezeigte Zahl mit derselben Rundung wie die Anzeige (gpsShown aus gpsText, N3; FlowNumber und
// die Lese-Ansicht formatieren noch selbst, mit derselben Formel): Zahlenformat des Browsers mit genau zwei Nachkommastellen. Die Sprache ändert nur das Trennzeichen, nicht die Rundung. Bewusst nicht
// toFixed: Das rundet z. B. 1,505 auf 1,50, die Anzeige zeigt aber 1,51. So laufen Zahl und Einordnung nie auseinander.

/** Band des angezeigten GPS (auf zwei Stellen gerundet). Ohne Bewertung (0, negativ, keine Zahl) gibt es keine Einordnung. */
export function resultBand(gps: number): { level: ResultLevel } | null {
  if (typeof gps !== 'number' || !Number.isFinite(gps)) return null
  const r = gpsShown(gps)
  if (!(r > 0)) return null
  const band = RESULT_BANDS.find((b) => r >= b.min && r <= b.max)
  return band ? { level: band.level } : null
}
