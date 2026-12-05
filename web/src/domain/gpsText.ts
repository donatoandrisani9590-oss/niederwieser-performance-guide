// GPS auf dem Bildschirm (U23, Entscheidung des Auftraggebers vom 04.12.2026): überall genau zwei Nachkommastellen im
// Zahlenformat der Sprache (de/it 3,75 · en 3.75). So zeigt dieselbe Unterlage in Team, Akte, HR, Kalibrierung, Suche
// und Mein Bereich dieselbe Zahl (vorher mal 3,8, mal 3,75). Nur Anzeige: Gerechnet und gespeichert wird wie bisher;
// CSV-Export, Druckfassungen und KI-Texte haben ihre eigenen Formate und bleiben unverändert.

/** Ein GPS-Wert als Text mit genau zwei Nachkommastellen, z. B. gpsText(3.8, 'de-DE') → „3,80“. */
export const gpsText = (n: number, locale: string): string => n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Die angezeigte Zahl als Wert (N3): dieselbe Rundung wie gpsText, unabhängig von der Sprache, z. B. 1,505 → 1.51.
 *  Grundlage der Einordnung (resultBand), damit Einordnung und gpsText gleich runden. Gebildet aus dem en-US-Text
 *  (Punkt als Dezimalzeichen, Tausender-Komma entfernt). FlowNumber (Bögen) und num in der Lese-Ansicht formatieren
 *  noch selbst, mit derselben Formel (toLocaleString, zwei Nachkommastellen). */
export const gpsShown = (n: number): number => Number(gpsText(n, 'en-US').replace(/,/g, ''))
