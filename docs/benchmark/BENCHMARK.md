# Vergleich mit drei Open-Source-Projekten (29.11.2026)

Auftrag: unsere App verstehen, drei GitHub-Projekte untersuchen, das Beste davon in unsere bestehende App übernehmen,
ohne Architektur, Datenmodell, Rollen oder Abläufe umzuwerfen. Untersucht wurde der Quellcode, nicht nur die
README-Dateien. Jedes Projekt wurde nur gelesen, nichts davon wurde ausgeführt oder übernommen.

## 1. Ausgangszustand unserer App

| Bereich | Stand |
|---|---|
| Zweck | Jahresgespräch für rund 110 Beschäftigte: Zielerreichung (WAS) und Kompetenzen (WIE) auf einer Skala 1–5 mit Verhaltensankern, daraus der GPS. |
| Technik | Eine Datei `index.html` (React 18 ohne Build), Firebase Auth und Firestore, kein eigener Server. 170 Browser-Tests gegen den Emulator, Schutzbereich-Prüfung vor jedem Commit. |
| Rollen | HR-Admin, Führungskraft (Konto mit Team), Mitarbeiter über persönlichen Link; „Mein Bereich“ für Mitarbeiter mit Konto ist gebaut und ausgeschaltet. |
| Jahreskreis | Juli–Juni. Je Mitarbeiter und Jahr: Selbstreflexion → Beurteilung mit Gespräch → Zielvereinbarung fürs Folgejahr. |
| Ziele | Zielvereinbarung durch die Führungskraft, Gewichte müssen 100 % ergeben, Messgröße je Ziel, Bonus. Ziele werden per Knopf in Beurteilung und Selbstreflexion übernommen. |
| Beurteilung | Zielerreichung in % → Stufe 1–5, fünf Kern- und fünf Führungskompetenzen mit Ankern, Stärken, Entwicklungsplan, Karriere-Check. Abschluss-Prüfung nennt fehlende Angaben. |
| Selbstreflexion | Mitarbeiter schätzt sich selbst ein, automatisches Speichern, nach dem Abschicken geschützt. Führungskraft sieht sie neben ihrer Beurteilung. |
| HR | Übersicht, Normalverteilung, Rater-Bias, Kompetenz-Radar, Ziel-Dashboard, Versionen, Backup, Papierkorb, Benutzer, Salary Review, Excel-Export. |
| Nachvollziehbarkeit | Versionsverlauf je Unterlage, Protokoll (auditLog) für Teilen, Löschen, Wiederherstellen, Konten. |
| Führung durch den Prozess | Dashboard mit offenen Punkten, Status-Matrix je Mitarbeiter mit dem nächsten Schritt als Knopf, „Jetzt dran“ in „Mein Bereich“. |

## 2. Die drei Projekte

### 2.1 ildrm/human-resource-performance-evaluation

- **Was es ist:** Mandantenfähiges Bewertungssystem. NestJS-API, Next.js-Oberfläche, PostgreSQL mit 23 Migrationen,
  eigener Rechenkern. Ein einziger Commit. Lizenz GPL-2.0.
- **Tatsächlich umgesetzt:** Zustände Berechnet → Eingereicht → Veröffentlicht → Bestätigt (mit Einspruch),
  durchgesetzt auf dem Server. Vier-Augen-Regeln (wer einreicht, kalibriert und veröffentlicht, muss jeweils jemand
  anderes sein). Kalibrierung als unveränderlicher Eintrag mit Begründung; der berechnete Wert bleibt neben dem
  Endwert stehen. Verlaufstabellen, die die Datenbank gegen Ändern sperrt. 360°-Feedback mit Mindestzahl an
  Antwortenden. Entwicklungsmaßnahmen mit Status, Ziel-Check-ins, Verbesserungspläne. 16 Testdateien, CI.
- **Nur angekündigt:** Auswertung von Beurteiler-Verzerrung, KI, Karriere- und Führungs-Module.
- **Fehlt gegenüber uns:** Kombination WAS/WIE, Selbsteinschätzung im Gespräch, Rater-Bias, Salary Review,
  Papierkorb. Die Oberfläche ist ein einziges Bauteil mit 13 Reitern, ohne Aufgabenliste und ohne „was kommt als
  Nächstes“.

### 2.2 steedos/okr-management-app

- **Was es ist:** Beschreibung von vier Datenobjekten (Periode, Ziel, Schlüsselergebnis, Zwischenstand) für die
  Low-Code-Plattform Steedos. Ein Commit von 2021. Pakete MIT, Plattform AGPL v3.
- **Tatsächlich umgesetzt:** Ziele mit Besitzart (Firma, Team, Person) und Verweis auf ein übergeordnetes Ziel.
  Schlüsselergebnisse mit Startwert, Zielwert, Richtung (steigern oder senken) und Gewicht. Zwischenstände mit
  Datum, Wert, Zuversicht und Notiz. Gefilterte Listen (meine, Team, Firma).
- **Fehlerhaft:** Der Auslöser, der den Fortschritt berechnet, hört auf ein Objekt, das es nicht gibt, und feuert
  vermutlich nie. Die Richtung „senken“ wird durch einen Tippfehler nie ausgewertet. Gewichte werden nicht auf
  100 % geprüft. Ein „Aktualisieren“-Knopf leert als Notlösung ein Textfeld.
- **Nur angekündigt:** One-on-One-Gespräche, Dashboards, Berichte, Ausrichtung der Ziele, Prognose.
- **Wichtig:** Die Zielhierarchie ist nur ein Verweis. Der Fortschritt eines Unterziels fließt nicht ins Oberziel.

### 2.3 Akansha-Ojha/Goal-Setting-and-Tracking-Portal (GoalTrack Pro)

- **Was es ist:** React-Oberfläche, Express-Server, SQLite. Ein Commit. **Keine Lizenzdatei** (die README nennt
  MIT, eine Lizenz liegt aber nicht bei), also rechtlich nichts übernehmbar.
- **Tatsächlich umgesetzt:** Mitarbeiter legt Ziele an und reicht sie ein, Führungskraft genehmigt oder gibt mit
  Kommentar zurück, danach gesperrt. Regeln auf dem Server: höchstens 8 Ziele, mindestens 10 % je Ziel, genau
  100 % zum Einreichen. Je Quartal Ist-Wert und Status; die Zielerreichung wird je Messart berechnet (höher ist
  besser, niedriger ist besser, Termin, Null-Fehler). Excel-Export, Diagramme, Liste überfälliger Schritte.
- **Schwächen:** Keine Tests. Jede Führungskraft kann jeden Zielbogen ändern und genehmigen (die Berichtslinie wird
  nicht geprüft). Führungskräfte erreichen die Admin-Funktionen. Fest eingebauter Geheimschlüssel. Speichern bei
  jedem Tastendruck. Die Prüfung der Quartalsfenster ist auskommentiert, obwohl die README sie als fertig nennt.
  Zielerreichung ist bei 100 % gedeckelt, Übererfüllung gibt es nicht.

## 3. Wichtigste Erkenntnisse

1. **Nachvollziehbare Kalibrierung** (Projekt 1): Wer hat wann warum welchen Wert geändert, und was war der Wert
   davor. Das ist die stärkste Idee für Gespräche mit Betriebsrat und Beschäftigten.
2. **Ziele messbar machen** (Projekte 2 und 3): Startwert, Zielwert und Richtung statt freiem Text. Daraus lässt
   sich die Zielerreichung als Vorschlag berechnen.
3. **Zwischenstand im Jahr** (Projekte 2 und 3): Ein kurzer Stand je Ziel mit Datum und Notiz. Das füllt die Lücke
   zwischen Zielvereinbarung im Januar und Beurteilung im Dezember.
4. **HR sieht, wer hängt** (Projekt 3): Eine Liste der überfälligen Schritte je Führungskraft statt nur einer Quote.
5. **Regeln sichtbar beim Eingeben** (Projekt 3): Laufende Gewichtssumme mit Rest, grün bei 100 %.
6. **Entwicklungsmaßnahmen nachverfolgen** (Projekt 1): Status je Maßnahme statt nur einer Liste im Gespräch.

## 4. Was wir bereits besser gelöst haben

| Thema | Bei uns | In den Projekten |
|---|---|---|
| Führung durch den Prozess | Status-Matrix mit nächstem Schritt, offene Punkte, „Jetzt dran“ | Projekt 1 hat keine Aufgabenliste, Projekt 2 nur Listen, Projekt 3 eine einfache Liste je Rolle |
| Rechte | Eigenes Team, geteilte Mitarbeiter, HR; Regeln in der Datenbank mit 66 Prüfungen | Projekt 3 prüft die Berichtslinie gar nicht, Projekt 2 kennt nur „eigene Datensätze“ |
| Selbsteinschätzung | Eigener Bogen, neben der Beurteilung sichtbar, Ziele per Knopf übernommen | In keinem der drei Teil des Gesprächs |
| Gewichte | Summe 100 % wird beim Abschluss geprüft und angezeigt | Projekt 2 prüft nicht, Projekt 3 prüft |
| Übererfüllung | Bis 300 % erlaubt, lückenlose Umrechnung in Stufen | Projekt 3 deckelt bei 100 % |
| Rater-Bias | Auswertung je Führungskraft vorhanden | In Projekt 1 offen, in 2 und 3 nicht vorhanden |
| Datensicherheit | Papierkorb, Versionen, Backup, Schutzbereich-Prüfung, kein Speichern bei jedem Tastendruck | Projekt 3 speichert je Tastendruck und verschluckt Ladefehler |
| Tests | 170 Browser-Tests im Emulator | Projekt 2 und 3 haben keine |
| Mitarbeiter bestätigt | „Gelesen und besprochen“ in „Mein Bereich“ | Projekt 1 ebenfalls, 2 und 3 nicht |

## 5. Verbessert und neu in diesem Schritt

| Nr. | Verbesserung | Herkunft | Bereich | Mehrwert | Eingriff | Priorität |
|---|---|---|---|---|---|---|
| B1 | **HR: „Stand je Führungskraft“** – je Führungskraft, wie viele Selbstreflexionen, Beurteilungen und Zielvereinbarungen fertig sind, und wer noch offen ist | Projekt 3 (Liste überfälliger Schritte) | HR Dashboard, Übersicht | HR erkennt auf einen Blick, wo der Prozess hängt, statt nur eine Quote zu sehen | Nur Anzeige aus vorhandenen Daten | P1 |
| B2 | **Gewichtungs-Balken mit Rest** in der Zielvereinbarung | Projekt 3 | Zielbogen | Fehler bei der Gewichtung fallen sofort auf, nicht erst beim Abschluss | Nur Anzeige | P1 |

Dazu aus dem UI/UX-Audit (eigener Bericht `docs/audit/UX-AUDIT.md`): Wegweiser, durchgehende Menü-Markierung,
einheitliche Seitenköpfe, Tastatur-Bedienung, Dialog-Verhalten.

## 6. Vorschläge, die eine Entscheidung brauchen

Diese Punkte ändern das Datenmodell oder die Fachlogik. Sie sind bewusst **nicht** umgesetzt; jeder braucht eine
Freigabe, weil neue Felder dazukommen. Alle sind rückwärtskompatibel planbar (neue Felder optional, alte Unterlagen
unverändert) und kämen hinter einen Schalter.

| Nr. | Vorschlag | Herkunft | Was sich ändert | Nutzen | Aufwand | Priorität |
|---|---|---|---|---|---|---|
| V1 | **Zwischenstand je Ziel** (ein- bis zweimal im Jahr: Stand in %, Ampel, Notiz, Datum) | Projekte 2 und 3 | Neue optionale Liste `checkIns` an der Zielvereinbarung | Keine Überraschung im Jahresgespräch, Führungskraft und Mitarbeiter sehen denselben Stand | mittel | P2 |
| V2 | **Messbare Ziele**: Startwert, Zielwert, Richtung; Zielerreichung als Vorschlag, den die Führungskraft übernimmt oder ändert | Projekte 2 und 3 | Neue optionale Felder je Ziel; die bestehende Eingabe in % bleibt | Weniger Diskussion über die Zahl, gleiche Maßstäbe | mittel | P2 |
| V3 | **Begründung bei HR-Änderungen** an abgeschlossenen Beurteilungen (Pflichtfeld, Vorher/Nachher im Verlauf). **Gebaut am 29.11.2026 hinter dem Schalter `changeReason` (aus), Freigabe erteilt; gilt nur für HR.** | Projekt 1 | Drei optionale Felder am Verlaufs-Eintrag, ein Protokoll-Eintrag | Nachvollziehbar gegenüber Betriebsrat und Beschäftigten | klein | P1 |
| V4 | **Status je Entwicklungsmaßnahme** (offen, läuft, erledigt) mit Wiedervorlage im nächsten Gespräch | Projekt 1 | Neues optionales Feld je Maßnahme | Entwicklungspläne versanden nicht | klein | P2 |
| V5 | **Jahr abschließen**: HR sperrt ein Beurteilungsjahr, Änderungen danach nur mit Begründung | Projekte 1 und 2 | Neuer Eintrag je Jahr, Prüfung beim Speichern | Abgeschlossene Jahre bleiben stabil, Salary Review rechnet auf festem Stand | mittel | P2 |
| V6 | **Interne Notiz**, die beim Teilen mit dem Mitarbeiter nicht mitgeht | Projekt 1 | Neues optionales Feld, wird aus der geteilten Fassung herausgelassen | HR und Führungskraft können sich abstimmen, ohne dass es der Mitarbeiter liest | klein | P3 |

## 7. Bewusst nicht übernommen

| Konzept | Projekt | Warum nicht |
|---|---|---|
| Zielhierarchie Firma → Team → Person mit OKR | 2 | Im Projekt selbst ohne Wirkung (kein Hochrechnen). Für ein Jahresgespräch mit 3–6 Zielen je Person bringt es Pflegeaufwand ohne Nutzen. Die Strategie-Zuordnung je Ziel gibt es bei uns schon. |
| Mitarbeiter schreibt Ziele, Führungskraft genehmigt | 3 | Bei uns vereinbart die Führungskraft die Ziele im Gespräch. Ein zweiter Weg wäre ein konkurrierender Ablauf. |
| Quartalsweise Pflicht-Eingaben | 3 | Zu schwer für Nutzer, die das Werkzeug ein- bis zweimal im Jahr öffnen. V1 ist die leichte Form davon. |
| Drei getrennte Rollen je Beurteilung (einreichen, kalibrieren, veröffentlichen) | 1 | Für 110 Beschäftigte und eine HR-Person nicht tragfähig. V3 nimmt den Kern (Nachvollziehbarkeit). |
| Skala 0–120 mit Interpolation | 1 | Passt nicht zu unseren Verhaltensankern 1–5. |
| 360°-Feedback | 1 | Eigenes Thema mit Anonymitäts- und Betriebsrats-Fragen, kein Teil dieses Auftrags. |
| Deckel der Zielerreichung bei 100 % | 3 | Wir bilden Übererfüllung bewusst ab. |
| Verkettetes Prüfprotokoll (Hash-Kette) | 1 | Bremst jeden Schreibvorgang, bringt bei uns keinen zusätzlichen Schutz. |
| Quellcode | alle | GPL-2.0 (Projekt 1), AGPL-Plattform (Projekt 2), keine Lizenz (Projekt 3). Übernommen wurden nur Ideen. |

## 8. Technische Änderungen

Keine Änderung an Datenmodell, Datenbank, Anmeldung oder Berechnungen. Keine Migration nötig. B1 und B2 lesen
vorhandene Daten und zeigen sie an. Die Schutzbereich-Prüfung meldet nach diesem Schritt „unverändert“.

## 9. Führung je Rolle (geprüft im Browser)

| Frage | Mitarbeiter | Führungskraft | HR |
|---|---|---|---|
| Wo bin ich? | Menüpunkt bleibt markiert, Wegweiser ab der zweiten Ebene | wie links | wie links, Reiter als zweite Ebene |
| Was ist jetzt dran? | „Jetzt dran“ in „Mein Bereich“ | Offene Punkte am Dashboard, nächster Schritt als Knopf je Zeile | Neu: Stand je Führungskraft mit den offenen Personen |
| Was ist erledigt? | Je Jahr: Ziele, Selbstreflexion, Beurteilung mit Datum | Status-Chips je Spalte | Zähler je Führungskraft |
| Auf wen warte ich? | „Noch nicht freigegeben“ | „Entwurf, nicht abgeschickt“ mit „Ans Abschicken erinnern“ | Offene Personen je Führungskraft |
| Wo finde ich Früheres? | Jahre untereinander in „Mein Bereich“ | Jahreswähler in der Team-Übersicht | Jahresfilter, Versionen |

## 10. Tests

Siehe `docs/audit/UX-AUDIT.md`, Abschnitt F. Alle Browser-Tests laufen gegen den Emulator mit Testdaten.

## 11. Offene Punkte und Risiken

- Die Vorschläge V1–V6 sind nicht gebaut.
- „Mein Bereich“ und „Zugänge vorbereiten“ bleiben ausgeschaltet, bis die Regeln Stufe 2 stehen.
- Ohne Zwischenstand (V1) bleibt die Zeit zwischen Zielvereinbarung und Beurteilung im Werkzeug unsichtbar.

## 12. Empfehlung für die nächste Phase

1. V3 (Begründung bei HR-Änderungen): gebaut, wartet aufs Einschalten.
2. V1 (Zwischenstand je Ziel): die fachlich größte Lücke.
3. V4 (Status der Entwicklungsmaßnahmen).
4. V2 (messbare Ziele), danach V5 (Jahr abschließen).
