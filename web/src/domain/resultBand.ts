// Einordnung eines GPS in die fünf Ergebnis-Bänder (U25, Wunsch des Auftraggebers vom 04.12.2026). Nur Anzeige:
// Unter der GPS-Zahl im Bogen und in der Lese-Ansicht steht dezent, wo man liegt (z. B. 2,70 → Stufe 3). Gerechnet
// und gespeichert wird nichts.
import { gpsToGrade } from './analytics.ts'

export type ResultLevel = 1 | 2 | 3 | 4 | 5

// Grundlage ist die verbindliche Note (U32, Entscheidung des Auftraggebers vom 07.12.2026): gpsToGrade aus analytics,
// ungerundet und lückenlos mit den Schwellen 4,51 / 3,51 / 2,51 / 1,51. So ordnen auch die HR-Einzelauswahl und der
// Druck der bisherigen App ein (gpsToNote). Bewusst nicht die auf zwei Stellen gerundete Anzeige: Im seltenen Bereich
// x,505 bis x,5099 zeigt die Zahl schon den nächsten Hundertstel-Wert, die Einordnung folgt aber dem ungerundeten
// Wert, z. B. „1,51 · Stufe 1“ bei 1,505. Die Bänder sind dieselben wie in RESULT_BANDS (Wissen › Die fünf Stufen).

/** Band des GPS nach der verbindlichen Note (gpsToGrade). Ohne Bewertung (0, negativ, keine Zahl, unendlich) gibt es keine Einordnung. */
export function resultBand(gps: number): { level: ResultLevel } | null {
  if (typeof gps !== 'number' || !Number.isFinite(gps) || !(gps > 0)) return null
  return { level: gpsToGrade(gps) }
}
