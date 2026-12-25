# Seite „Übergabe“: abgeschlossene Unterlagen für das Personalsystem vorbereiten (22.12.2026)

Freigegeben vom Auftraggeber am 22.12.2026 („Seite Übergabe bauen“). Nur neue App (`web/`), hinter dem Schalter
`NEXT_PUBLIC_NW_UEBERGABE` (Standard aus, in Production seit 22.12.2026 an). Stand der Umsetzung: `NEXT-APP-STAND.md`.

## Warum

Abgeschlossene Beurteilungen, Zielvereinbarungen und Selbstreflexionen sollen später zusätzlich im Personalsystem stehen.
Die App bleibt der Ort, an dem gearbeitet wird. Bevor etwas übertragen werden kann, muss klar sein, welche Unterlagen
vollständig und einer Person eindeutig zugeordnet sind und was genau übergeben würde. Das lässt sich heute schon klären.

## Was die Seite tut

- **Prüfen:** Liste aller abgeschlossenen Unterlagen mit „Bereit“ oder „Es fehlt etwas“ samt Grund. Nur als PDF vorhandene
  Unterlagen stehen getrennt, weil sich daraus keine Felder übergeben lassen. Entwürfe zählen nicht.
- **Vorschau:** je Unterlage genau die Angaben, die in die Datei kommen, nicht mehr und nicht weniger.
- **Datei:** alle bereiten Unterlagen der Auswahl als JSON (für die Technik) oder als Tabelle für Excel (zum Nachprüfen).
- **Nur lesen:** Die Seite ändert keine Unterlage, speichert keinen Stand und sendet nichts. Nur People & Culture (HR).

## Regeln

- **Freigabe (ergänzt am 22.12.2026, „Anzeige korrigieren“):** Eine Beurteilung ist erst bereit, wenn die beurteilte Person
  genau diese Fassung lesen kann. Nie freigegeben, Freigabe zurückgenommen oder nach der Freigabe geändert heißt: nicht
  bereit und nicht in der Datei. Zielvereinbarung und Selbstreflexion brauchen keine Freigabe.
- Eine Person wird über ihre Firmen-Adresse erkannt, nie über den Namen. Fehlt die Adresse, ist sie fremd oder steht sie
  in mehreren Einträgen, ist die Unterlage nicht bereit.
- Jede Unterlage trägt ihre Kennung und eine Version. Die Version ist ein Prüfwert über den Inhalt der Übergabe: gleicher
  Inhalt, gleiche Version; geänderter Inhalt, neue Version. Damit kann der Empfänger Doppeltes erkennen, wenn er Kennung
  und Version speichert und prüft. Ob er das tut, ist noch nicht geklärt.
- Der Gesamtwert (GPS) wird übergeben, wie er gespeichert ist. Weicht eine Neuberechnung ab, steht ein Hinweis dabei.
- **Nie in Vorschau und Datei:** geplanter Bonus, Auszahlung, Sonderaufstockung und ihre Begründung, das Feedback an die
  Führungskraft und die Antworten auf die Fragen zur Zusammenarbeit, interne Notizen, Versionsverlauf, Zugangscodes.
  Technisch über eine feste Liste erlaubter Felder: Was nicht darauf steht, kommt nicht mit, auch kein künftiges Feld.
- Steht das Wort Sonderaufstockung in einem Freitext, ist die Unterlage nicht bereit. Andere Wörter zu Geld (Bonus,
  Gehalt) sperren nicht, geben aber einen Hinweis: Freitexte kann nur ein Mensch beurteilen.

## Was fehlen kann (sperrt) und was nur auffällt (Hinweis)

| Sperrt | Hinweis |
|---|---|
| kein Eintrag zur Person | gespeicherter GPS weicht von der Neuberechnung ab |
| keine E-Mail, keine Firmen-Adresse, Adresse mehrfach | Wörter zu Geld im Freitext |
| mehrere abgeschlossene Unterlagen derselben Art und desselben Jahres | zusätzliche Kompetenz ohne Namen (ältere Unterlagen) |
| kein Gesamtwert, fehlende Kompetenzstufe | Gewichte der Selbstreflexion nicht 100 % |
| kein Ziel in der Zielvereinbarung, Gewichte nicht 100 %, Zielerreichung fehlt | Führungskraft ohne bekannte Adresse |
| Sonderaufstockung im Freitext | |
| Beurteilung nicht freigegeben oder nach der Freigabe geändert | |

## Verglichene Wege

1. **Eigene Prüf- und Übergabeseite, nur lesend, neutrales Dateiformat (gewählt).** Nützt sofort, kein Risiko für Daten.
2. Den vorhandenen Excel-Export der HR-Liste erweitern: Er ist geschützt (Import/Export-Formate) und enthält Felder, die
   nicht übergeben werden dürfen.
3. Gleich eine automatische Übertragung: Dafür fehlen die Feldlisten der Gegenseite und die Freigaben.

## Nicht Teil davon

Automatische Übertragung, Zuordnung zu Feldern des Personalsystems, gespeicherter Übergabe-Stand („übergeben“,
„angekommen“, „abgelehnt“), Personalnummern in der App, bisherige App, Datenbankregeln.

## Aufbau

- `web/src/domain/handover.ts`: Rechenkern ohne Datenbank (Bereitschaft, erlaubte Felder, Version, Datei), mit Tests.
- `web/src/data/handoverFlag.ts`: Schalter. `web/src/features/hr/HandoverScreen.tsx`, Adresse `/hr/uebergabe`.
- Keine neuen Felder, keine neue Sammlung.
