# Januar-Paket (24.12.2026)

Freigegeben vom Auftraggeber am 24.12.2026 („Januar-Paket bauen“). Nur neue App (`web/`). Drei Teile, jeder hinter einem
eigenen Schalter (Standard aus, in Production seit 25.12.2026 an). Anlass: Die Frist für Beurteilung und Gespräch ist der 31.01. Grundlage sind die Punkte
F11, M7 und H6 aus `ANALYSE-ROLLEN-2026-12.md`. Stand der Umsetzung: `NEXT-APP-STAND.md`.

## 1. „Noch nicht bewertet“ in der Beurteilung (`NEXT_PUBLIC_NW_NICHT_BEWERTET`)

**Warum:** Alle Kompetenzen stehen von Anfang an auf Stufe 3. Ob eine 3 gewählt oder nur vorbelegt war, erkannte niemand.

- Eine neue Beurteilung markiert keine Stufe. An der Karte steht „Noch nicht bewertet. Zählt bis dahin als Stufe 3.“
- Ein Klick auf eine Stufe, auch auf die 3, gilt als bewertet. Eine Begründung allein nicht.
- Ergebnis und Fenster „Beurteilung abschließen?“ nennen die Zahl der offenen Kompetenzen. **Nichts wird gesperrt.**
- **Die Rechnung bleibt gleich.** Gespeicherte Stufen und Kennzahlen sind dieselben wie bisher, offene zählen als 3.
- **Bestehende Unterlagen bleiben, wie sie sind.** Entwürfe und abgeschlossene Beurteilungen von vorher haben das neue Feld
  nicht. Die App behauptet dort nichts und zeigt sie wie bisher.
- Der Mitarbeiter sieht davon nichts: Das Feld gehört nicht zur freigegebenen Fassung.

## 2. Gesprächstermin für den Mitarbeiter (`NEXT_PUBLIC_NW_GESPRAECHSTERMIN`)

**Warum:** Der Termin ist gespeichert, der Mitarbeiter sah ihn aber nicht.

- „Mein Bereich“, laufendes Jahr: Zeile „Gespräch“ mit Wochentag, Datum, Uhrzeit und wer ihn eingetragen hat.
- Startseite: Karte „Dein Gespräch zum Jahr …“, nur solange der Termin noch kommt. Er zählt nicht als offene Aufgabe.
- Ist der Tag vorbei und das Gespräch nicht vermerkt, steht in „Mein Bereich“ „War für … eingetragen“.
- **Nur bewusst geplante Termine** („Termin planen“). Das Datum aus dem Bogen ist oft nur der Tag, an dem die Beurteilung
  angelegt wurde. Es wird deshalb nicht als Termin gezeigt.
- Nach dem Vermerk „Gespräch geführt“ verschwindet die Zeile. Die App verschickt keine Einladung.

## 3. HR-Liste „Alle Personen“ (`/hr/personen`, `NEXT_PUBLIC_NW_ALLE_PERSONEN`)

**Warum:** HR sah den Stand nur je Führungskraft.

- Je Person: Führungskraft, Selbstreflexion, Beurteilung mit Freigabe, Gespräch, Ziele für das Folgejahr, nächster Schritt mit
  Frist und was überfällig ist. Keine Punktzahlen.
- Auswahl nach Führungskraft, nächstem Schritt und „Nur Überfällige“, dazu Suche und Sortierung. Jahr und Auswahl stehen in
  der Adresse (`jahr`, `fk`, `schritt`, `nur=ueberfaellig`), Namen aus der Suche nie.
- Fristen und nächster Schritt kommen aus denselben Regeln wie „Mein Team“ und „Stand je Führungskraft“. Zusätzlich zählt
  hier ein Gespräch als überfällig, wenn die Beurteilung fertig, der 31.01. vorbei und kein Gespräch vermerkt ist.
- **Nur lesen, nur HR.** Verweise führen zur Akte und zum Team der Führungskraft, nie in einen neuen Bogen.
- Einstieg: HR, „Personen und Zugänge“, und der Knopf „Alle Personen ansehen“ bei „Stand je Führungskraft“.

## Ein- und ausschalten

Schalter auf `on` setzen und neu veröffentlichen. Ausschalten geht genauso und lässt alle Daten unberührt: Das Feld
`ratedLevels` bleibt in der Unterlage stehen und wird nur nicht mehr gelesen.
