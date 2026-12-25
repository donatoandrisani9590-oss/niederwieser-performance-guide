# Auditbericht Niederwieser Performance Manager

Stand 29.11.2026 · Branch `claude/gifted-planck-ttiz4v` · geprüft wurde `index.html` (rund 30.900 Zeilen).

Alle Tests liefen gegen den Firebase-Emulator mit synthetischen Testdaten. Echte Daten, echte Konten und die
produktive Datenbank wurden nicht berührt, es wurde keine echte E-Mail versendet. Aus der Sicherung vom 08.11.2026
wurden nur Zählungen verwendet.

## A. Gesamtübersicht

| Kennzahl | Wert |
|---|---|
| Funktionen in der Inventur (`FUNKTIONSINVENTUR.md`) | 35 |
| davon mit Browser-Test geprüft | 32 (HR-Analysen nur Aufruf ohne Fehler, Inhalte am Code) |
| davon nur per Code-Durchsicht, nicht ausgeführt | 3 (PDF hochladen/ersetzen/löschen, wartende Selbstreflexionen übernehmen, „Versionshistorie initialisieren“) |
| Automatische Browser-Tests | 142, alle bestanden (vor dem Audit 101) |
| Regel-Prüfungen (direkte Anfragen an die Datenbank) | 48 unter Stufe 1b, 66 unter Stufe 1c, alle wie erwartet |
| App-Tests unter den strengeren Regeln (Stufe 1c) | 141 bestanden, 1 bewusst übersprungen |
| Befunde gesamt (ohne Doppelnennungen) | 72 |
| davon behoben | 49 |
| davon teilweise behoben | 6 |
| davon offen | 17 |
| Schutzbereich (`fingerprint.mjs`) | geändert nur in den vier am 28.11.2026 freigegebenen Paketen; Baseline fortgeschrieben |

Einzelheiten zu jedem Befund: `docs/audit/BEFUNDE.md`.

**Was du wissen musst**

1. **Lesen ohne Konto ist weiter möglich (X2, kritisch, offen).** Für die Mitarbeiter-Links ist in Firebase die
   anonyme Anmeldung eingeschaltet. Damit kann jede Person, die die Web-Adresse der App kennt, über direkte Anfragen
   die Mitarbeiterliste (Namen, E-Mail-Adressen, Zugangscodes der Links) und alle Unterlagen lesen, ohne Konto und
   ohne Link. Mit einem Zugangscode lässt sich die Selbstreflexion dieser Person öffnen und ändern. Die neue
   Regel-Stufe 1c nimmt Beurteilungen und Zielvereinbarungen heraus. Mitarbeiterliste und Selbstreflexionen schließt
   erst der Umbau „Stufe 2“ (eigener Auftrag, Konzept liegt in `docs/konzept/ROLLEN-UND-FREIGABEN.md`, Abschnitt 9).
2. **Registrierung nur noch mit Firmen-Adresse (X1): App fertig, Regeln musst du einspielen.** Die App lässt neue
   Konten nur mit `@niederwiesergroup.com` zu und verlangt die Bestätigung der Adresse. Konten ohne Firmen-Adresse
   sehen nach dem Live-Gang die Seite „Dieses Konto ist nicht freigeschaltet“ (Stand der Sicherung: 6 Konten, davon
   3 mit `example.com`). Verbindlich gegen direkte Anfragen wird das erst mit `tests/rules/vorschlag-1c.rules`.
   Die Reihenfolge steht in `docs/konzept/FIRESTORE-REGELN.md`, Abschnitt „Stufe 1c einspielen“.
3. **Abgeschickte Selbstreflexionen bleiben abgeschickt (S2, behoben).** Vorher fiel eine abgeschickte
   Selbstreflexion 60 Sekunden nach dem erneuten Öffnen still auf „Entwurf“ zurück. Das erklärt sehr wahrscheinlich
   die Fälle „nur Entwurf“ in der Team-Übersicht. Bereits zurückgefallene Dokumente werden dadurch nicht automatisch
   wieder „abgeschickt“; die betroffenen Mitarbeiter schicken einmal neu ab.
4. **Bögen konnten fremde Dokumente überschreiben (A2, B1, C3, C14, behoben).** Speichern machte zum Beispiel aus
   einer Selbstreflexion eine Beurteilung mit Vorgabewerten. Beide Bögen prüfen jetzt Typ und Team.

## B. Funktionsübersicht

„Browser-Test“ = automatischer Test in `tests/e2e/` (Playwright gegen Emulator). „Erkundung“ = im Browser mit
Extremwerten durchgespielt, ohne festen Test. „Code“ = nur gelesen, nicht ausgeführt.

| Funktion | Nutzerrolle | Test durchgeführt | Ergebnis | Fehler gefunden | Korrektur |
|---|---|---|---|---|---|
| Seitenleiste, Handy-Menü, Zurück/Start, Sprache | alle | Browser-Test (critical, premium, handy), Erkundung 768/1280 px in DE/IT/EN | bestanden | „Zurück“ führte in leere Bögen (S9); italienischer Text für Englisch (S12) | behoben |
| Offline-Hinweis, Fehlerseite, Meldungen, Dialoge | alle | Browser-Test (critical, screens, audit) | bestanden | Speichern offline meldete nur „Fehler beim Speichern!“ (E5) | behoben |
| HR-Copilot | alle | Browser-Test (audit) | bestanden | öffnete den Zielbogen mit einer Beurteilung (A2); veraltete Antworten (B13) | behoben |
| Anmelden, Abmelden, Sitzung | FK, HR | Browser-Test (critical, audit) | bestanden | Team-Daten blieben nach dem Abmelden im Browser (C9); kein „Passwort vergessen“ (A14) | behoben |
| Registrieren | neue FK | Browser-Test (critical, first-run, audit), Regel-Prüfung 1c | bestanden | für jede Adresse offen, ohne Bestätigung (X1, A3) | App behoben; Regeln 1c einzuspielen |
| Dashboard | alle | Browser-Test (critical, premium, first-run, audit) | bestanden | italienischer Text für Englisch | behoben |
| Mitarbeiter anlegen | FK, HR | Browser-Test (critical, audit) | bestanden | ungültige E-Mail, Duplikat ohne Hinweis, Enter ohne Wirkung (E1) | behoben |
| Status-Matrix je Jahr, Jahreswähler | FK, HR | Browser-Test (critical) | bestanden | keine | – |
| Kartenansicht | FK, HR | Browser-Test (screens, audit) | bestanden | Karte mit nur einem PDF öffnete den Bogen auf dem PDF (C3) | behoben |
| Selbstreflexion einladen (Link, Versand, Erinnern) | FK, HR | Browser-Test (premium, audit) | bestanden | „Link kopiert!“ auch bei Fehler (C16) | behoben |
| Selbstreflexion ansehen | FK, HR | Browser-Test (critical, screens, audit) | bestanden | eigene Umrechnung, WAS 40,00 bei 0 %/100 % (S8) | behoben |
| Termin planen, Gespräch geführt je Jahr | FK, HR, geteilte FK | Browser-Test (critical, audit), Regel-Prüfung | bestanden | Bogen überschrieb den Termin (A4); Termin löschen nahm „geführt“ zurück (C13) | behoben |
| Mit Führungskraft teilen | FK | Browser-Test (critical), Regel-Prüfung | bestanden | Teilen lässt sich nicht zurücknehmen (C11) | offen |
| PDF hochladen/ersetzen/löschen | FK, HR | Code (kein Storage-Emulator) | nicht ausführbar | „Ersetzen“ löschte vor dem Hochladen (C4) | am Code behoben, nicht ausgeführt |
| E-Mail ergänzen | FK | Browser-Test (critical) | bestanden | keine | – |
| Mitarbeiter entfernen (Papierkorb) | FK, HR | Browser-Test (critical, audit) | bestanden | letzter Mitarbeiter blieb sichtbar (C12) | behoben |
| Mit Mitarbeiter teilen (Schalter, aus) | FK | Browser-Test (critical) | bestanden | keine | – |
| Beurteilungsbogen: Ziele, Kompetenzen, GPS, Bonus | FK, HR | Browser-Test (critical, audit), Erkundung | bestanden | 110,5 % ergab Stufe 1 (A1); keine Zahlengrenzen (E2); Bonus „1500,50“ → 150.050 (A5); Speichern scheiterte bei Alt-Dokumenten ohne bestimmte Felder | behoben |
| Beurteilungsbogen: Ziele übernehmen, Selbstreflexion daneben | FK, HR | Browser-Test (critical, audit) | bestanden | zeigte die Selbstreflexion eines anderen Jahres (B5) | behoben |
| Entwurf, Abschließen, Abbrechen, Versionen, PDF | FK, HR | Browser-Test (critical, audit) | bestanden | abgeschlossene Beurteilung still wieder Entwurf (B9); Wechsel ohne Rückfrage (B2); „Wünsche“ nicht geladen (B8) | behoben |
| Zielvereinbarung | FK, HR | Browser-Test (critical, audit) | bestanden | Handy ohne „Erfolgskriterium“ (A10); Versionskasten ohne Funktion (A8); PDF-Beschriftung (A11); keine Summe am Desktop (A7) | behoben |
| Meine Selbstreflexion (Führungskraft) | FK, HR | Browser-Test (screens, premium), Code | bestanden | wie Mitarbeiter-Link (gleicher Bogen) | behoben (Paket 1) |
| Mitarbeiter-Link | Mitarbeiter | Browser-Test (critical, audit, first-run, handy) | bestanden | abgeschickt fiel auf Entwurf zurück (S2); Vorjahr wurde überschrieben (S1); Auto-Save erst nach 60 s (S3); falsche Erfolgsmeldungen (S4); Doppel-Dokumente (S6); Platzhalter-Ziele drückten den GPS (S7) | behoben |
| Wartende Selbstreflexionen übernehmen | FK | Code | nicht ausgeführt | Mitarbeiter wird ggf. doppelt angelegt (C15) | offen |
| Kalibrierung (Team) | FK, HR | Browser-Test (critical), Code | bestanden | „Neues Review“ nutzte alten Bogen-Kontext (C14); Notizen werden nie gespeichert (D14) | C14 behoben; D14 offen |
| HR Dashboard Übersicht | HR | Browser-Test (critical, screens, audit, sicherheit) | bestanden | „Im Formular bearbeiten“ ohne Typprüfung (B1); Schadtext im PDF, Feedback unter falschen Fragen (C7, C8); endgültiges Löschen (D5); Export mit Formeln und Dezimalpunkt (D7) | behoben |
| HR Analysen (Verteilung, Rater-Bias, Radar) | HR | Browser-Test nur Aufruf (screens), Code | Aufruf bestanden | ignorieren Jahresfilter, zählen Entwürfe (D10, D11) | offen (fachliche Entscheidung) |
| Versionen, Backup erstellen/laden/wiederherstellen | HR | Browser-Test (critical, audit) | bestanden | fremde JSON-Datei → stiller Fehler (D6); Backup unvollständig (D8) | behoben |
| Papierkorb | HR | Browser-Test (critical, audit), Regel-Prüfung | bestanden | keine | erweitert um einzelne Unterlagen |
| Benutzerverwaltung (Schalter, aus) | HR | Browser-Test (critical), Regel-Prüfung | bestanden | keine | – |
| „GPS für alle neu berechnen“ | HR | Browser-Test (audit) | bestanden | schrieb falsche Werte, auch in Selbstreflexionen (C6) | behoben |
| „Versionshistorie initialisieren“ | HR | Code | nicht ausgeführt | scheitert ggf. an fehlenden Feldern (D15) | offen |
| Salary Review | HR, eingeladen | Browser-Test (audit, handy, screens), Regel-Prüfung | bestanden | Import setzte Gehälter auf 0 (C1); Speichern überschrieb fremde Änderungen (C2); Zugriff entfernen ohne Rückfrage | behoben |
| Ziel-Dashboard | HR, eingeladen | Browser-Test (critical) | bestanden | keine | – |
| Wissen (Anleitung, Kompetenzen, GPS Formel) | alle | Browser-Test (screens, a11y, audit) | bestanden | italienischer Text für Englisch | behoben |
| Zyklus Juli–Juni, alte Daten laden unverändert | – | Browser-Test (critical, audit) | bestanden | Selbstreflexion wurde nach Kalenderjahr gesucht (S1) | behoben |
| Datenbankregeln, Maskierung in PDF/Druck | – | Regel-Prüfung (48 und 66), Browser-Test (sicherheit) | wie erwartet | X1, X2, X3 | Stufe 1c vorbereitet; X2/X3 offen bis Stufe 2 |

## C. Behobene Fehler

Jede Zeile ist mit mindestens einem festen Test belegt (`tests/e2e/audit.spec.mjs`, wenn nicht anders genannt).

| Fehler | Ursache | Korrektur | Nachweis |
|---|---|---|---|
| Bogen überschreibt Dokument anderen Typs (A2, B1, C3, C14) | Bögen übernahmen den gemerkten Kontext ungeprüft | Prüfung von Typ, Dokument und Team; sonst Hinweis | Dokument behält Typ und Besitzer |
| Geplanter Termin überschrieben (A4) | Speichern übertrug das Bogen-Datum immer | nur im laufenden Zyklus und bei geändertem Datum | `scheduledAt` unverändert |
| Abgeschlossene Beurteilung still wieder Entwurf (B9) | „Entwurf speichern“ ohne Prüfung | Rückfrage, Status im Bogenkopf | Status bleibt bei „Abbrechen“ |
| Eingaben gehen beim Wechsel verloren (B2, S9) | Wechsel ohne Rückfrage, Bögen im Verlauf | Rückfrage nur bei ungespeicherten Eingaben, an allen Wegen | Dialog erscheint; ohne Eingabe keiner |
| Falsche Selbstreflexion im Bogen (B5, B14) | neueste aller Jahre | Filter nach Beurteilungsjahr und Typ | Vorjahres-Text nicht sichtbar |
| „Import aus Reviews“ löscht Gehälter (C1) | Liste wurde ersetzt | Zusammenführen | Gehalt, Bonus, Erhöhung bleiben |
| Schadtext und falsche Fragen im HR-PDF (C7, C8) | drei Felder unmaskiert | maskiert, Fragen aus dem Bogen-Text | `sicherheit.spec.mjs` |
| Mitarbeiter anlegen ohne Prüfung (E1) | keine Validierung | E-Mail-Prüfung, Duplikat-Hinweis, Enter | kein Dokument bei ungültiger E-Mail |
| Meldungen ohne Aussage (E5, C16) | Sammelmeldungen, Erfolg ohne Prüfung | Grund und nächster Schritt; Erfolg nur bei Erfolg | Fehlermeldung statt „Link kopiert!“ |
| Letzter Mitarbeiter bleibt sichtbar (C12) | Listener ignoriert leere Ergebnisse | Zeile gezielt entfernen | Zeile weg ohne Neuladen |
| Backup laden: stiller Fehler (D6) | keine Prüfung, nur 50 Einträge | Prüfung mit Erklärung, Suche | Eintrag 58 erreichbar |
| Zielbogen: Handy, Versionen, PDF (A10, A8, A11, A7) | Feld fehlte, Kasten ohne Funktion | ergänzt bzw. nur bei Versionen | `target` gespeichert, Summe sichtbar |
| Italienisch für Englisch-Nutzer (S12, B15) | zweigliedrige Sprachwahl | englische Texte | kein italienisches Wort |
| **Paket 1** Abgeschickte Selbstreflexion fällt auf Entwurf (S2) | Auto-Save schrieb immer `status: 'draft'` | Abgeschicktes wird nur durch erneutes Abschicken geändert | Dokument nach 13 s unverändert |
| **Paket 1** Vorjahr geöffnet und überschrieben (S1) | Suche nach Kalenderjahr | Suche nach Zyklus, gespeichertes Jahr bleibt | altes Dokument unverändert, neues eigenes |
| **Paket 1** Auto-Save spät, Doppel-Dokumente (S3, S6) | 60-s-Takt, zwei Speicherwege | 10 s, eine ID, ein Speichern zur Zeit; Ladefehler-Seite | ein Dokument; Hinweis offline |
| **Paket 1** Falsche Erfolgsmeldung (S4), Abgabedatum (S10) | Fehler als „lokal gespeichert“ gemeldet | „Nicht gespeichert/abgeschickt“; `submittedAt` bei jedem Abschicken | `submittedAt` neuer |
| **Paket 2** 110,5 % ergibt Stufe 1 (A1, B6) | Tabelle nur für ganze Zahlen | untere Grenze entscheidet, eine Funktion für alle Stellen | 12 Werte geprüft |
| **Paket 2** Keine Zahlengrenzen (B11, E2), Bonus mit Komma (A5) | ungeprüfte Eingaben | 0–100 % bzw. 0–300 %; ganze Euro | 99999 → 300; „1500,50“ → 1.500 |
| **Paket 2** Selbstreflexion: Platzhalter-Ziele, falsche Anzeige (S7, S8) | leere Zeilen zählten als 0 %; Skala geraten | nur benannte Ziele; Rechnung wie im Bogen | GPS = Kompetenzen; WAS 2,00 |
| **Paket 3** HR löscht endgültig (D5) | kein Papierkorb | Papierkorb mit Wiederherstellen und Protokoll | Dokument nach Wiederherstellen identisch |
| **Paket 3** Salary Review überschreibt (C2) | Speichern ohne Prüfung des Stands | nur nach geladenem Stand; Rückfrage bei fremder Änderung | fremder Stand bleibt |
| **Paket 3** „GPS neu berechnen“ falsch (C6) | WAS als Prozent gelesen, alle Typen | nur Beurteilungen, Skala 1–5 | 3,5 statt 2,5; Selbstreflexion unberührt |
| **Paket 3** Termin löschen nimmt „geführt“ zurück (C13) | Feld wurde mit gelöscht | bleibt stehen | `meetingDone` bleibt |
| **Paket 3** Excel-Export, Backup (D7, D8) | Formeln, Dezimalpunkt, fehlende Bereiche | entschärft, Dezimalkomma, vier weitere Bereiche | Datei geprüft |
| **Paket 3** PDF ersetzen (C4) | löschte vor dem Hochladen | erst hochladen, dann aufräumen | nur am Code |
| **Paket 4** Kein „Passwort vergessen“ (A14) | fehlte | Link per E-Mail, neutrale Meldung | Reset-Link im Emulator |
| **Paket 4** Daten nach dem Abmelden im Browser (C9) | gemerkte Bögen blieben | Abmelden räumt fünf Schlüssel | Speicher leer |
| **Paket 4** Mitarbeiter-Link ersetzt Anmeldung (S5) | feste Wartezeit von 100 ms | wartet auf den Anmeldestatus | Führungskraft bleibt angemeldet |
| **X1** Registrierung für jede Adresse (App-Teil) | keine Prüfung | Firmen-Adresse, Bestätigung, Sperrseite, Hinweis für Bestandskonten | vier Tests, 66 Regel-Prüfungen |

## D. UX-Verbesserungen

- **Klarer Status:** Bögen zeigen „Entwurf“ oder „Abgeschlossen“, die Selbstreflexion „Abgeschickt am …“.
- **Rückfragen nur, wenn nötig:** „Bogen verlassen?“ nur bei ungespeicherten Eingaben, dafür an allen Wegen.
- **Meldungen sagen, was passiert ist und was zu tun ist:** Speichern ohne Verbindung, Kopieren fehlgeschlagen,
  falsche Backup-Datei, Ergebnis des Gehalts-Imports, Grenzen bei Zahlen, Bonus in ganzen Euro.
- **Selbstreflexion:** Auto-Save nach 10 Sekunden; nach dem Abschicken gibt es nur noch „Änderungen abschicken“;
  lässt sich der Stand nicht laden, erscheint „Erneut laden“ statt eines leeren Bogens.
- **Anmeldung:** „Passwort vergessen?“, Hinweis zur Firmen-Adresse, verständliche Sperrseiten mit „Abmelden“.
- **Löschen ist umkehrbar:** HR-Löschen und Entfernen laufen über den Papierkorb.
- **Mitarbeiter anlegen:** Enter legt an, Tippfehler in der E-Mail werden abgefangen, Doppelte werden nachgefragt.
- **Handy und Sprache:** Feld „Erfolgskriterium“ am Handy; Englisch durchgehend Englisch (Ausnahme: HR-Reiter „Backup & Restore“).
- **Barrierefreiheit:** Namen für Papierkorb-Symbole, Registrierungs- und Anlege-Felder.
- **Geprüft und unauffällig:** 390, 768, 1024, 1280 px ohne seitliches Scrollen; Dialoge mit Esc, Fokus bleibt im Dialog.

## E. Technischer Qualitätsbericht

| Prüfung | Ergebnis |
|---|---|
| End-to-End-Tests (Playwright, Emulator) | 142 von 142 bestanden unter den Regeln Stufe 1b |
| Dieselben Tests unter Stufe 1c | 141 bestanden, 1 übersprungen (Bestandskonto ohne Bestätigung, das es unter 1c nicht gibt) |
| Regel-Prüfungen | 48 (Stufe 1b) und 66 (Stufe 1c), alle wie erwartet |
| Barrierefreiheit (axe, 4 Tests) | bestanden |
| Sicherheitstests (Schadtext in PDF/Druck, 5 Tests) | bestanden |
| Schutzbereich-Prüfsumme | stimmt mit der fortgeschriebenen Baseline überein |
| Build, Type-Check, Linter, Unit-Tests | gibt es in diesem Projekt nicht (eine HTML-Datei ohne Build); nicht nachgerüstet |
| Konsolenfehler | keine in den Tests (wird in den Tests geprüft) |

**Bekannter Wackler:** Der Test „Seitenwechsel mit Übergang … ⋯-Menü am Knopf“ schlug in einem von sechs
Gesamtläufen fehl und lief einzeln drei von drei Mal durch (Zeitverhalten der Animation, kein Fehler der Funktion).

**Risiken, die bleiben**
- **Sicherheit:** X2 und X3 (siehe A und F).
- **Eine Datei mit 30.900 Zeilen:** Zwei Bögen und die Selbstreflexion enthalten eigene Kopien derselben Logik.
  Die Umrechnung liegt jetzt an einer Stelle, Speichern und Rechnen noch nicht. Toter Code: `PrintLayout`.
- **Gleichzeitige Bearbeitung von Beurteilungen (B10):** Zwei Tabs oder zwei Personen überschreiben sich weiter.
  (Für die Salary Review ist das behoben.)
- **Schreibzugriffe beim bloßen Laden:** Die App ergänzt beim Öffnen fehlende Zugangscodes und repariert
  Besitzer-Felder. Getestet, aber grundsätzlich riskant.
- **Fremde Skripte zur Laufzeit:** React, Firebase, Tailwind und Icons kommen von CDNs. Ist eines nicht erreichbar,
  bleibt die Seite weiß, ohne Meldung (S13).
- **Altlasten in den Daten:** 70 Selbstreflexionen der Sicherung tragen einen `gpsScore` aus früheren
  „GPS neu berechnen“-Läufen (vermutlich falsch). Selbstreflexionen, die vor der Korrektur auf „Entwurf“
  zurückgefallen sind, stehen weiter auf „Entwurf“. Die Daten wurden nicht angefasst.

**Empfehlungen in dieser Reihenfolge**
1. Diesen Stand prüfen und live nehmen, dann Regeln Stufe 1b bzw. 1c nach Anleitung einspielen.
2. Stufe 2 der Regeln beauftragen (schließt X2 und X3).
3. Mitarbeiter mit „nur Entwurf“ bitten, ihre Selbstreflexion einmal neu abzuschicken.
4. Gemeinsame Logik an eine Stelle ziehen, toten Code entfernen (eigener Branch).

## F. Offene Punkte

### Fehler, die nicht behoben sind

| Befund | Warum offen |
|---|---|
| X2 Lesen ohne Konto, X3 Führungskraft ändert fremde Teams | braucht den Umbau „Stufe 2“ (Abfragen und Regeln), eigener Auftrag |
| B10 zwei Bearbeiter überschreiben sich (Beurteilung) | braucht eine Entscheidung zum Verhalten bei Konflikten |
| B7 „Kompetenz hinzufügen“ erzeugt namenlose Kompetenz, die den GPS verändert | fachliche Entscheidung: soll es eigene Kompetenzen geben? |
| D9 bis D12 Kennzahlen der HR-Analysen (Jahresfilter, Entwürfe, PDF-Uploads, Rolle „manager“) | fachliche Entscheidung, ändert Kennzahlen |
| A12 Maßnahmen aus falschem Dokument · B12 Versionshistorie bei Textänderungen · C5 Dokumente bei gewähltem Vorjahr · C11 Teilen zurücknehmen · C15 doppelte Mitarbeiter bei Übernahme · D14 Notizen der Kalibrierung · S13 weiße Seite bei blockiertem CDN · A6 lokale Entwürfe nach 24 Stunden gelöscht | noch nicht umgesetzt |
| Teilweise: A13/B15/S12 (restliche Labels, HR-Reiter „Backup & Restore“ nur deutsch), D15 (Kleinigkeiten) | Rest noch nicht umgesetzt |

### Tests, die technisch nicht durchgeführt werden konnten

- Hochladen in Firebase Storage (kein Storage-Emulator): PDF hochladen, ersetzen, löschen nur am Code geprüft.
- Salary Review nach fehlgeschlagenem Laden: am Code geprüft, im Browser nicht gezielt auslösbar.
- Echte Geräte und Screenreader: geprüft mit Chromium bei 390 bis 1280 px und automatischen axe-Regeln.

### Externe Abhängigkeiten

- Versand von E-Mails (Passwort zurücksetzen, Adresse bestätigen): Im Test hält der Emulator die Links bereit.
  Ob die echten E-Mails ankommen (Absender, Spam-Filter der Firma), zeigt erst der Live-Betrieb.
- Datenbankregeln: Ich kann sie nicht einspielen. Ob Stufe 1b live ist, weiß ich nicht.

### Fachlich nicht eindeutig

- Was soll mit den 70 Selbstreflexionen geschehen, die einen fremden `gpsScore` tragen?
- Dürfen Mitarbeiter eine abgeschickte Selbstreflexion nachträglich ändern? Umgesetzt ist: ja, aber nur durch
  erneutes Abschicken, mit sichtbarem Hinweis.
