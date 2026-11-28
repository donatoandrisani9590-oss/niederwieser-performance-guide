# Auditbericht Niederwieser Performance Manager

Stand 28.11.2026 · Branch `claude/gifted-planck-ttiz4v` · geprüft wurde `index.html` (rund 30.400 Zeilen).

Alle Tests liefen gegen den Firebase-Emulator mit synthetischen Testdaten. Echte Daten, echte Konten und die
produktive Datenbank wurden nicht berührt. Aus der Sicherung vom 08.11.2026 wurden nur Zählungen verwendet.

## A. Gesamtübersicht

| Kennzahl | Wert |
|---|---|
| Funktionen in der Inventur (`FUNKTIONSINVENTUR.md`) | 35 |
| davon mit Browser-Test geprüft | 32 (HR-Analysen nur Aufruf ohne Fehler, Inhalte am Code) |
| davon nur per Code-Durchsicht, nicht ausgeführt | 3 (PDF hochladen/ersetzen/löschen, wartende Selbstreflexionen übernehmen, HR-Werkzeuge) |
| Automatische Browser-Tests | 119, alle bestanden (vor dem Audit 101) |
| Regel-Prüfungen (direkte Anfragen an die Datenbank) | 45, alle wie erwartet |
| Befunde gesamt (ohne Doppelnennungen) | 72 |
| davon behoben | 25 |
| davon teilweise behoben | 6 |
| davon offen, brauchen deine Freigabe oder Entscheidung (Schutzbereich) | 23 |
| davon offen aus anderen Gründen (fachliche Klärung, Regeln „Stufe 2“, noch nicht umgesetzt) | 18 |
| Schutzbereich (`fingerprint.mjs`) | unverändert |

Einzelheiten zu jedem Befund: `docs/audit/BEFUNDE.md`.

**Die drei wichtigsten Ergebnisse**

1. **Jeder kann sich registrieren und dann alles lesen und ändern (X1, kritisch, offen).** Die App prüft bei der
   Registrierung weder die Firmen-Domain noch die E-Mail-Adresse. Die Datenbankregeln lassen jedes Konto alle
   Mitarbeiter und Beurteilungen lesen und Beurteilungen ändern. Stand der Sicherung: 31 Konten mit E-Mail, davon
   6 ohne Firmen-Domain. Das braucht deine Entscheidung (Abschnitt F).
2. **Abgeschickte Selbstreflexionen fallen auf „Entwurf“ zurück (S2, kritisch, offen).** Öffnet ein Mitarbeiter
   seinen Link nach dem Abschicken erneut, schreibt das automatische Speichern nach 60 Sekunden den Status
   „Entwurf“. Im Browser nachgestellt. Das erklärt sehr wahrscheinlich die Fälle „nur Entwurf“ in der Team-Übersicht.
   Die Korrektur greift in Datenbankzugriffe ein und braucht deine Freigabe.
3. **Bögen konnten fremde Dokumente überschreiben (A2, B1, C3, C14, kritisch, behoben).** Über den HR-Copilot,
   „Im Formular bearbeiten“ und die Kartenansicht ließ sich ein Bogen mit einem Dokument anderen Typs öffnen;
   Speichern machte dann zum Beispiel aus einer Selbstreflexion eine Beurteilung mit Vorgabewerten.
   Beide Bögen prüfen jetzt Typ und Team und zeigen sonst einen Hinweis.

## B. Funktionsübersicht

„Browser-Test“ = automatischer Test in `tests/e2e/` (Playwright gegen Emulator). „Erkundung“ = von mir im Browser mit
Extremwerten durchgespielt, ohne festen Test. „Code“ = nur gelesen, nicht ausgeführt.

| Funktion | Nutzerrolle | Test durchgeführt | Ergebnis | Fehler gefunden | Korrektur |
|---|---|---|---|---|---|
| Seitenleiste, Handy-Menü, Zurück/Start, Sprache | alle | Browser-Test (critical, premium, handy), Erkundung 768/1280 px in DE/IT/EN | bestanden | „Zurück“ führte in leere Bögen (S9); italienischer Text für Englisch (S12) | behoben, Tests ergänzt |
| Offline-Hinweis, Fehlerseite, Meldungen, Dialoge | alle | Browser-Test (critical, screens) | bestanden | Speichern offline meldete nur „Fehler beim Speichern!“ (E5) | behoben |
| HR-Copilot | alle | Browser-Test (audit) | bestanden | öffnete den Zielbogen mit einer Beurteilung (A2); 9-Box-Reste, sichtbare Sternchen (B13) | behoben |
| Anmelden, Registrieren, Abmelden, Sitzung | FK, HR | Browser-Test (critical), Erkundung der Fehlermeldungen | bestanden | zwei Felder ohne Namen (A13); kein „Passwort vergessen“ (A14); Registrierung für jeden offen (X1) | Felder behoben; A14 und X1 offen (Freigabe) |
| Dashboard | alle | Browser-Test (critical, premium, first-run) | bestanden | italienischer Text für Englisch | behoben |
| Mitarbeiter anlegen | FK, HR | Browser-Test (critical, audit) | bestanden | ungültige E-Mail, Duplikat ohne Hinweis, Enter ohne Wirkung (E1) | behoben |
| Status-Matrix je Jahr, Jahreswähler | FK, HR | Browser-Test (critical) | bestanden | keine | – |
| Kartenansicht | FK, HR | Browser-Test (screens), Code | bestanden | Karte mit nur einem PDF öffnete den Bogen auf dem PDF (C3) | behoben |
| Selbstreflexion einladen (Link, Versand, Erinnern) | FK, HR | Browser-Test (premium, audit) | bestanden | „Link kopiert!“ auch bei Fehler (C16) | behoben |
| Selbstreflexion ansehen | FK, HR | Browser-Test (critical, screens), Code | bestanden | eigene Umrechnung Prozent → Stufe, Stufe 5 ab 130 % statt 131 % (S8) | offen (Freigabe, Paket 2) |
| Termin planen, Gespräch geführt je Jahr | FK, HR, geteilte FK | Browser-Test (critical, audit), Regel-Prüfung | bestanden | Speichern eines Bogens überschrieb den Termin (A4); Termin löschen nimmt „geführt“ zurück (C13) | A4 behoben; C13 offen (Freigabe, Paket 3) |
| Mit Führungskraft teilen | FK | Browser-Test (critical), Regel-Prüfung | bestanden | Teilen lässt sich nicht zurücknehmen (C11) | offen |
| PDF hochladen/ersetzen/löschen | FK, HR | Code (kein Storage-Emulator) | nicht ausführbar | „Ersetzen“ löscht vor dem Hochladen (C4) | offen (Freigabe, Paket 3) |
| E-Mail ergänzen | FK | Browser-Test (critical) | bestanden | keine | – |
| Mitarbeiter entfernen (Papierkorb) | FK, HR | Browser-Test (critical, audit) | bestanden | letzter Mitarbeiter blieb bis zum Neuladen sichtbar (C12) | behoben |
| Mit Mitarbeiter teilen (Schalter, aus) | FK | Browser-Test (critical) | bestanden | keine | – |
| Beurteilungsbogen: Ziele, Kompetenzen, GPS, Bonus | FK, HR | Browser-Test (critical, audit), Erkundung mit Extremwerten | bestanden | Zielerreichung mit Komma ergibt Stufe 1 (A1); keine Grenzen für Zahlen (E2); Summe 99.99999999999999 % (B11) | Anzeige behoben; A1, E2 offen (Freigabe, Paket 2) |
| Beurteilungsbogen: Ziele übernehmen, Selbstreflexion daneben | FK, HR | Browser-Test (critical, audit) | bestanden | zeigte die Selbstreflexion eines anderen Jahres (B5) | behoben |
| Entwurf, Abschließen, Abbrechen, Versionen, PDF | FK, HR | Browser-Test (critical, audit) | bestanden | „Entwurf speichern“ öffnete abgeschlossene Beurteilung still wieder (B9); Wechsel ohne Rückfrage (B2); „Wünsche“ nicht geladen (B8) | behoben |
| Zielvereinbarung | FK, HR | Browser-Test (critical, audit) | bestanden | Handy ohne Feld „Erfolgskriterium“ (A10); Versionskasten ohne Funktion (A8); PDF-Beschriftung (A11) | behoben |
| Meine Selbstreflexion (Führungskraft) | FK, HR | Browser-Test (screens, premium), Code | bestanden | Auto-Save erst nach 60 s Pause (S3) | offen (Freigabe, Paket 1) |
| Mitarbeiter-Link | Mitarbeiter | Browser-Test (critical, audit), Erkundung über 66 s | Fehler bestätigt | S1, S2, S3, S4, S6 (siehe oben und Befundliste) | Rückfrage bei „Zurück“ und Texte behoben; Rest offen (Freigabe, Paket 1) |
| Wartende Selbstreflexionen übernehmen | FK | Code | nicht ausgeführt | Mitarbeiter wird ggf. doppelt angelegt (C15) | offen |
| Kalibrierung (Team) | FK, HR | Browser-Test (critical), Code | bestanden | „Neues Review“ nutzte alten Bogen-Kontext (C14); Notizen werden nie gespeichert (D14) | C14 behoben; D14 offen |
| HR Dashboard Übersicht | HR | Browser-Test (critical, screens, audit, sicherheit) | bestanden | „Im Formular bearbeiten“ ohne Typprüfung (B1); Schadtext in Zahlenfeldern des PDF, Feedback unter falschen Fragen (C7, C8); endgültiges Löschen ohne Papierkorb (D5) | B1, C7, C8 behoben; D5 offen (Freigabe, Paket 3) |
| HR Analysen (Verteilung, Rater-Bias, Radar) | HR | Browser-Test nur Aufruf (screens), Code | Aufruf bestanden | ignorieren Jahresfilter, zählen Entwürfe (D10, D11) | offen (fachliche Entscheidung) |
| Versionen, Backup erstellen/laden/wiederherstellen | HR | Browser-Test (critical, audit) | bestanden | fremde JSON-Datei → stiller Fehler, nur 50 Einträge einzeln wählbar (D6); Backup unvollständig (D8) | D6 behoben; D8 offen (Freigabe, Paket 3) |
| Papierkorb | HR | Browser-Test (critical), Regel-Prüfung | bestanden | keine | – |
| Benutzerverwaltung (Schalter, aus) | HR | Browser-Test (critical), Regel-Prüfung | bestanden | keine | – |
| HR-Werkzeuge (GPS neu berechnen, Versionen initialisieren) | HR | Code | nicht ausgeführt | „GPS neu berechnen“ schreibt falsche Werte in Selbstreflexionen (C6) | offen (Freigabe, Paket 3) |
| Salary Review | HR, eingeladen | Browser-Test (audit, handy, screens), Regel-Prüfung | bestanden | „Import aus Reviews“ setzte alle Gehälter auf 0 (C1); Zugriff entfernen ohne Rückfrage; Speichern nach Ladefehler überschreibt (C2) | C1 und Rückfrage behoben; C2 offen (Freigabe, Paket 3) |
| Ziel-Dashboard | HR, eingeladen | Browser-Test (critical) | bestanden | keine | – |
| Wissen (Anleitung, Kompetenzen, GPS Formel) | alle | Browser-Test (screens, a11y, audit) | bestanden | italienischer Text für Englisch | behoben |
| Zyklus Juli–Juni, alte Daten laden unverändert | – | Browser-Test (critical) | bestanden | Selbstreflexion wird nach Kalenderjahr gesucht (S1) | offen (Freigabe, Paket 1) |
| Datenbankregeln, Maskierung in PDF/Druck | – | Regel-Prüfung (45), Browser-Test (sicherheit) | wie erwartet | X1, X2, X3 | offen (Entscheidung, Regeln „Stufe 2“) |

## C. Behobene Fehler

| Fehler | Ursache | Korrektur | Betroffene Stelle | Test | Nachweis |
|---|---|---|---|---|---|
| Bogen überschreibt Dokument anderen Typs (A2, B1, C3, C14) | Bögen übernahmen den gemerkten Kontext ungeprüft | `nwCtxFits` prüft Typ, Dokument und Team; sonst Hinweis „Zur Übersicht“ | `Zielvereinbarung`, `AppraisalForm`, HR-Zeilenmenü, Kartenansicht | „HR-Copilot: SMART Ziele …“, „HR Im Formular bearbeiten …“ | Dokument behält `type` und Besitzer |
| Geplanter Termin überschrieben (A4) | Speichern übertrug das Bogen-Datum immer auf den Termin | Übertragen nur im laufenden Zyklus und wenn kein Termin steht oder das Datum geändert wurde | `saveTeamAppraisal` | „Geplanter Termin bleibt stehen …“ | `scheduledAt` unverändert |
| Abgeschlossene Beurteilung still wieder Entwurf (B9) | „Entwurf speichern“ ohne Prüfung | Rückfrage „Abgeschlossenes Dokument wieder öffnen?“, Status im Bogenkopf | beide Bögen | „Abgeschlossene Beurteilung: …“ | Status bleibt `completed` bei „Abbrechen“ |
| Eingaben gehen beim Wechsel verloren (B2, S9) | Seitenleiste und Copilot wechselten ohne Rückfrage; Verlauf merkte sich Bögen | Rückfrage nur bei ungespeicherten Eingaben; Bögen nicht im Verlauf | `PerformanceApp` | „Seitenleiste: ungespeicherter Bogen fragt …“, „Mitarbeiter-Link: Zurück fragt …“ | Dialog erscheint; ohne Eingabe kein Dialog |
| Speichern ohne Anmeldung scheitert still (A9) | früher Abbruch ohne Meldung | Meldung, Bogen bleibt „ungespeichert“ | `saveTeamAppraisal`, beide Bögen | Code, Volltest | – |
| Falsche Selbstreflexion im Bogen (B5, B14) | neueste aller Jahre, jedes PDF zählte | Filter nach Beurteilungsjahr und Typ | `AppraisalForm` | „Beurteilungsbogen zeigt nur die Selbstreflexion …“ | Vorjahres-Text nicht sichtbar |
| „Wünsche für das kommende Jahr“ weg (B8) | Feld wurde gespeichert, aber nicht geladen | Feld in die Startwerte aufgenommen | `AppraisalForm` | Volltest | – |
| „Import aus Reviews“ löscht Gehälter (C1) | Liste wurde ersetzt | Zusammenführen: Bestehendes bleibt, nur GPS aktualisiert | Salary Review | „Salary Review: Import ergänzt …“ | 42.000 / 1.000 / 3 % bleiben |
| Schadtext und falsche Fragen im HR-PDF (C7, C8) | drei Felder unmaskiert, Fragen fest verdrahtet | `escapeHtml`, Fragen aus dem Bogen-Text | `exportHRAppraisalAsPDF`, `printHRAppraisal` | „HR: Export-PDF führt Schadtext …“ | kein Skript, richtige Frage |
| Mitarbeiter anlegen ohne Prüfung (E1) | keine Validierung | E-Mail-Prüfung, Hinweis bei Duplikat, Längen, Enter, Labels | Team-Übersicht | „Mitarbeiter anlegen: ungültige E-Mail …“ | kein Dokument bei ungültiger E-Mail |
| Speichern-Fehler ohne Erklärung (E5) | eine Sammelmeldung | Grund (Verbindung, Berechtigung) und Hinweis auf die Eingaben | `saveTeamAppraisal` | Code, Volltest | – |
| „Link kopiert!“ trotz Fehler (C16) | Erfolg ohne Prüfung | `nwCopyText` meldet Erfolg oder Fehler | fünf Stellen | „Link kopieren: meldet einen Fehler …“ | Fehlermeldung statt Erfolg |
| Letzter Mitarbeiter bleibt sichtbar (C12) | Listener ignoriert leere Ergebnisse | Zeile nach dem Entfernen gezielt aus der Anzeige | `removeTeamMember` | „Letzten Mitarbeiter entfernen …“ | Zeile weg ohne Neuladen |
| Backup laden: stiller Fehler (D6) | keine Prüfung der Datei, Auswahl nicht zurückgesetzt, nur 50 Einträge | Prüfung mit Erklärung, Zurücksetzen, Suche | `loadBackupFile`, Vorschau | „Backup laden: fremde JSON-Datei …“ | Meldung, Eintrag 58 erreichbar |
| Zielbogen: Handy, Versionen, PDF (A10, A8, A11) | Feld fehlte, Kasten ohne Funktion, alte Beschriftung | Feld ergänzt, Kasten nur bei Versionen, Beschriftung wie im Bogen | `Zielvereinbarung` | „Zielbogen am Handy …“ | `target` gespeichert |
| Italienisch für Englisch-Nutzer (S12, B15) | zweigliedrige Sprachwahl | englische Texte ergänzt | rund 30 Stellen | „Englisch: Dashboard-Grundlagen …“ | kein italienisches Wort |
| HR-Copilot veraltet (B13) | alte Texte und Ziele | 9-Box entfernt, Fettschrift, richtige Knöpfe | `HelpChat` | „HR-Copilot: erklärt das entfernte 9-Box-Grid …“ | – |
| Zugriff entfernen ohne Rückfrage (D15) | ein Klick löschte | Rückfrage und Bestätigung | Salary Review | „Salary Review: Zugriff entfernen fragt nach …“ | Dokument bleibt bei „Abbrechen“ |

## D. UX-Verbesserungen

- **Klarer Status im Bogen:** Im Kopf steht jetzt „Entwurf“ oder „Abgeschlossen“. Vorher war nicht zu sehen, dass
  man ein abgeschlossenes Dokument bearbeitet.
- **Rückfragen nur, wenn sie nötig sind:** Die Frage „Bogen verlassen?“ kommt nur noch bei ungespeicherten Eingaben,
  dafür an allen Wegen aus dem Bogen (Seitenleiste, Copilot, Zurück, Mitarbeiter-Link).
- **Meldungen sagen, was passiert ist und was zu tun ist:** Speichern ohne Verbindung, fehlende Berechtigung,
  Kopieren fehlgeschlagen, falsche Backup-Datei, Ergebnis des Gehalts-Imports („3 neu, 2 GPS aktualisiert“).
- **Mitarbeiter anlegen:** Enter legt an, Tippfehler in der E-Mail werden abgefangen, bei gleichem Namen wird gefragt.
- **Handy:** Entwicklungsziele haben das Feld „Erfolgskriterium“ wie am Desktop.
- **Sprache:** Englisch ist durchgehend Englisch (Ausnahme: HR-Reiter „Backup & Restore“).
- **Barrierefreiheit:** Papierkorb-Symbole, Registrierungsfelder und Felder beim Anlegen haben Namen für Screenreader.
- **Geprüft und unauffällig:** 390, 768, 1024, 1280 px ohne seitliches Scrollen; Dialoge mit Esc, Fokus bleibt im Dialog.

## E. Technischer Qualitätsbericht

**Stärken**
- Schutzbereich mit Prüfsumme (`fingerprint.mjs`) und 119 Browser-Tests, die nach jedem Schritt die gespeicherten
  Daten prüfen. Ansehen verändert nachweislich keine Daten (`screens.spec.mjs`).
- Datenbankregeln liegen als Dateien vor und werden mit 45 direkten Anfragen geprüft.
- Entfernen läuft über den Papierkorb mit Sicherungsdatei; Protokoll für sensible Aktionen.

**Risiken**
- **Sicherheit:** X1 bis X3 (siehe A und F). Dazu C9: Nach dem Abmelden bleiben Team-Daten im Browser
  (`nw_team_appraisals_cache`), an einem gemeinsam genutzten Rechner einsehbar.
- **Eine Datei mit 30.400 Zeilen:** Zwei Bögen und die Selbstreflexion enthalten jeweils eigene Kopien derselben
  Logik (Umrechnung Prozent → Stufe an drei Stellen, eine davon mit anderer Grenze). Jede Korrektur muss an
  mehreren Stellen erfolgen. Toter Code: `PrintLayout` mit Unterseiten wird nirgends aufgerufen.
- **Speichern ohne Schutz vor gleichzeitiger Bearbeitung:** Zwei Tabs oder zwei Personen überschreiben sich
  (Beurteilung B10, Salary Review C2). Salary Review speichert nach einem Ladefehler eine leere Liste.
- **Auto-Reparaturen beim Laden:** Die App schreibt beim Öffnen fehlende Zugangscodes und repariert Besitzer-Felder.
  Das ist getestet, aber Schreibzugriffe beim bloßen Laden sind grundsätzlich riskant.
- **Fremde Skripte zur Laufzeit:** React, Firebase, Tailwind und Icons kommen von CDNs (zum Teil esm.sh). Ist eines
  nicht erreichbar, bleibt die Seite weiß, ohne Meldung (S13). Die Inhaltsrichtlinie erlaubt `unsafe-inline` und
  `unsafe-eval`.
- **Leistung:** Jede Führungskraft lädt alle Beurteilungen des Unternehmens in den Browser (heute rund 400
  Dokumente, unkritisch; wächst jedes Jahr). Tailwind wird im Browser erzeugt (langsamer Erstaufruf).

**Empfehlungen in dieser Reihenfolge**
1. X1 entscheiden und schließen (Registrierung und Regeln).
2. Paket 1 (Selbstreflexion) freigeben: behebt den häufigsten Datenfehler im Alltag.
3. Regeln „Stufe 2“ (Lesen nur für Berechtigte), wie in `docs/konzept/ROLLEN-UND-FREIGABEN.md` geplant.
4. Gemeinsame Logik an eine Stelle ziehen (Umrechnung, Speichern), toten Code entfernen. Eigener Branch, nach Freigabe.

## F. Offene Punkte

### Brauchen deine Freigabe (Eingriff in den Schutzbereich)

| Paket | Inhalt | Warum nötig | Risiko |
|---|---|---|---|
| 1 · Selbstreflexion absichern | S1 Suche nach Zyklus statt Kalenderjahr, kein Überschreiben fremder Jahre · S2 Auto-Save setzt „abgeschickt“ nie zurück, Abgeschicktes ist schreibgeschützt bis „Bearbeiten“ · S3 Speichern nach 10 s Pause und beim Verlassen · S4 ehrliche Fehlermeldungen · S6 keine Doppel-Dokumente · S10 Abgabedatum | Abgeschickte Bögen erscheinen als Entwurf; Eingaben gehen verloren | ändert Datenbankzugriffe der Selbstreflexion; bestehende Dokumente bleiben unverändert |
| 2 · Eingaben und Umrechnung | A1/B6 Zielerreichung mit Komma · B11/E2/A7 Grenzen für Gewicht und Erreichung · A5 Bonus mit Komma · S7/S8 Selbstreflexion rechnet wie der Bogen | 110,5 % ergibt heute Stufe 1 statt 3; −50 % Gewicht wird gespeichert | ändert die Bewertung in Randfällen; in den echten Daten hat 1 von 218 Zielerreichungen Nachkommastellen, keine liegt in einer Lücke |
| 3 · HR-Daten absichern | D5 HR-Löschen über den Papierkorb · C2 Salary Review nicht nach Ladefehler speichern · C4 PDF erst hochladen, dann ersetzen · C6 „GPS neu berechnen“ nur für Beurteilungen · C13 Termin löschen lässt „geführt“ stehen · D7 CSV sicher für Excel · D8 Backup vollständig | Datenverlust bei Fehlern und Fehlbedienung | ändert Schreibzugriffe und Exportformat (CSV, Backup bekommt zusätzliche Bereiche) |
| 4 · Anmeldung und Browser-Daten | A14 „Passwort vergessen“ · C9 Abmelden leert gemerkte Bögen und Zwischenspeicher · S5 Mitarbeiter-Link bei angemeldeter Führungskraft | Passwort heute nur über dich zurücksetzbar; Daten bleiben im Browser | ändert Anmeldung und Speicher-Schlüssel |
| X1 · Registrierung | Wer darf ein Konto anlegen? | siehe A, Punkt 1 | fachliche Entscheidung, betrifft bestehende Konten |

### Offen ohne Freigabebedarf (noch nicht umgesetzt)

A12 Maßnahmen aus falschem Dokument · B7 „Kompetenz hinzufügen“ (berührt GPS, erst klären) · B10 zwei Bearbeiter ·
B12 Versionshistorie bei Textänderungen · C5 Dokumente bei gewähltem Vorjahr · C11 Teilen zurücknehmen ·
C15 doppelte Mitarbeiter bei Übernahme · D9 bis D12 Kennzahlen der Analysen (fachliche Entscheidung) ·
D14 Notizen der Kalibrierung · S13 weiße Seite bei blockiertem CDN · HR-Reiter „Backup & Restore“ nur deutsch.

### Nicht prüfbar in dieser Umgebung

- Hochladen in Firebase Storage (kein Storage-Emulator): PDF hochladen, ersetzen, löschen nur am Code geprüft.
- Versand von E-Mails: Die App erzeugt Links für das Mail-Programm; geprüft ist der erzeugte Link, nicht der Versand.
- Echte Geräte und Screenreader: geprüft mit Chromium bei 390 bis 1280 px und automatischen axe-Regeln.
- S5 (Führungskraft öffnet einen Mitarbeiter-Link im selben Browser) ließ sich im Test nicht nachstellen.
- Verhalten mit echten Daten: bewusst nicht geprüft; ob die Regeln „Stufe 1b“ live sind, weiß ich nicht.
