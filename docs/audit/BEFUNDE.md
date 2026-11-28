# Audit 28.11.2026: Befundliste

Status: `gemeldet` (aus der Code-Durchsicht, noch nicht selbst nachgestellt) · `bestätigt` (im Browser oder am Code nachvollzogen) · `behoben` (mit Test) · `Freigabe nötig` (Schutzbereich, wartet auf Entscheidung) · `offen`.
„Paket 1–4“ verweist auf die vier Freigabe-Pakete in `docs/audit/AUDITBERICHT.md`, Abschnitt F.
Schutzbereich = Bewertungslogik, Datenmodell, Anmeldung, Datenbankzugriffe, Speicher-Schlüssel (siehe `docs/PROTECTED.md`).

## A. Zielvereinbarung, Anmeldung, PDF (Zeilen 1650–6770)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| A1 | kritisch | `getBarsScore`: Zielerreichung mit Komma (110,5 · 89,5 · 130,5) fällt zwischen die Stufen und ergibt BARS 1 | bestätigt (Browser) · Freigabe nötig (Paket 2) |
| A2 | hoch | HR-Copilot-Knopf „Zielvereinbarung“ öffnet den Zielbogen mit dem gerade gemerkten Bogen; Speichern schreibt eine Beurteilung zur Zielvereinbarung um (Typ, Scores 0) | behoben (Test „Copilot SMART“) |
| A3 | hoch | Registrierung ohne E-Mail-Bestätigung und ohne Domain-Beschränkung; wartende Selbstreflexionen werden per E-Mail-Adresse zugeordnet | bestätigt (Code) · Freigabe nötig (Paket 4, fachliche Entscheidung) |
| A4 | hoch | Speichern einer Zielvereinbarung/Beurteilung setzt den geplanten Termin auf das Bogen-Datum (Vorgabe heute) | behoben (Test „Termin bleibt“) |
| A5 | mittel | Bonusfeld: „1500,50“ wird zu 150.050 €, „2.500,00“ zu 250.000 € | bestätigt (Code) · Freigabe nötig (Paket 2) |
| A6 | mittel | Lokale Entwürfe werden nach 24 Stunden still gelöscht (Mitarbeiter-Link) | bestätigt (Code) · offen, Schutzbereich (DraftManager) |
| A7 | mittel | Zielgewichte: keine Grenzen, keine Summe am Desktop im Zielbogen, PDF ohne Warnung bei ≠ 100 % | bestätigt · Freigabe nötig (Paket 2) |
| A8 | mittel | Zielbogen: Kasten „Versionshistorie“ verspricht Versionen, die nie entstehen; Wiederherstellen ruft nicht vorhandene Funktionen auf | behoben (Kasten nur bei vorhandenen Versionen; Wiederherstellen ohne nicht vorhandene Funktionen) |
| A9 | mittel | Speichern ohne Anmeldung (Sitzung in anderem Tab beendet) schlägt still fehl; Änderungen an Entwicklungszielen setzen „ungespeichert“ nicht | behoben (Meldung bei fehlender Anmeldung; Entwicklungsziele zählen als Änderung) |
| A10 | mittel | Handy: Entwicklungsziel-Karte ohne Feld „Erfolgskriterium“ | behoben (Test „Zielbogen am Handy“) |
| A11 | niedrig | Ziel-PDF: Kategorien certification/career/soft unübersetzt, Jahr fehlt, „Dokumentdatum“ fest deutsch | behoben (Kategorien, Jahr, „Dokumentdatum“) |
| A12 | mittel | „Maßnahmen aus letzter Beurteilung“ kommen ggf. aus falschem Dokument und ersetzen gespeicherte | bestätigt (Code) · offen |
| A13 | niedrig | Barrierefreiheit: Labels nicht verknüpft (Anmeldung, Teil A), Lösch-Icons ohne Namen, Ziel löschen ohne Rückfrage | teilweise behoben (Mitarbeiter anlegen, Registrierung, Papierkorb-Symbole; Tests); Labels in Teil A der Bögen offen |
| A14 | niedrig | Anmeldung: kein „Passwort vergessen“, alle Fehler dieselbe Meldung | berichtigt: Fehler werden unterschieden (falsches Passwort, E-Mail vergeben, Passwort zu schwach/ungleich; im Browser geprüft). Offen: „Passwort vergessen“ · Freigabe nötig (Paket 4) |
| A15 | niedrig | Toter Code: `PrintLayout` samt Seiten wird nie verwendet (damit ist die 130/131-%-Abweichung nicht erreichbar) | bestätigt (Code): `PrintLayout` ist unbenutzt; die 130-%-Kopie lebt aber in „Selbstreflexion ansehen“ (siehe S8) |

## B. Beurteilungsbogen und HR-Copilot (Zeilen 6768–11170)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| B1 | kritisch | HR „Im Formular bearbeiten“ ohne Typprüfung: Speichern macht aus Selbstreflexion/Zielvereinbarung/PDF eine „review“ mit Vorgabewerten | behoben (Test „HR bearbeitet nach Typ“) |
| B2 | hoch | Ungespeicherte Eingaben gehen beim Wechsel über Seitenleiste oder Copilot-Knöpfe ohne Rückfrage verloren; nach Abschluss führt „Zurück“ in einen leeren Bogen | behoben (Tests „Seitenleiste fragt nach“, „Zurück-Verlauf“) |
| B3 | hoch | = A2 | behoben (= A2) |
| B4 | hoch | = A4 (Bogen-Datum überschreibt Termin bei jedem Speichern) | behoben (= A4) |
| B5 | hoch | Beurteilungsbogen zeigt die neueste Selbstreflexion aller Jahre statt die des Beurteilungsjahres | behoben (Test „Selbstreflexion des Beurteilungsjahres“) |
| B6 | hoch | = A1 | = A1 · Freigabe nötig (Paket 2) |
| B7 | mittel | „Kompetenz hinzufügen“ erzeugt namenlose, nicht löschbare Kompetenz, die den GPS verändert | bestätigt (Code) · offen, berührt GPS |
| B8 | mittel | „Wünsche für das kommende Jahr“ wird gespeichert, aber nie wieder geladen; fehlt im PDF | behoben (Feld wird wieder geladen); PDF offen |
| B9 | mittel | „Entwurf speichern“ in abgeschlossener Beurteilung setzt sie still auf Entwurf zurück | behoben (Test „Abgeschlossene Beurteilung fragt nach“) |
| B10 | mittel | Zwei Bearbeiter/Tabs: letzter überschreibt, Versionshistorie verliert den Zwischenstand | bestätigt (Code) · offen |
| B11 | mittel | Zahlenfelder ohne Grenzen (negativ, riesig); Summe 33,4+33,3+33,3 zeigt 99.99999999999999 % | Anzeige behoben (Summe gerundet); Grenzen: Freigabe nötig (Paket 2) |
| B12 | niedrig | Versionshistorie erfasst reine Textänderungen nicht; Zeitstempel irreführend | bestätigt (Code) · offen |
| B13 | mittel | HR-Copilot: veraltete/falsche Antworten (9-Box, alte Knopfnamen, Schlüsselwort-Treffer daneben, `**` sichtbar, HR-Dashboard-Knopf für Nicht-HR) | behoben (Test „Copilot ohne 9-Box und Sternchen“); Schlüsselwort-Treffer teils offen |
| B14 | niedrig | Jeder PDF-Upload gilt im Bogen als PDF-Selbstreflexion | behoben (mit B5) |
| B15 | niedrig | Barrierefreiheit im Bogen; italienischer Text für Englisch-Nutzer; „mit dem-Button“ | teilweise behoben (italienischer Text für Englisch-Nutzer, Test „Englisch“); Rest offen |

## E. Eigene Browser-Erkundung

| ID | Schwere | Befund | Status |
|---|---|---|---|
| E1 | mittel | Mitarbeiter anlegen: ungültige E-Mail wird gespeichert, Duplikat ohne Hinweis, keine Längengrenze, Enter löst nichts aus, Felder ohne Label | behoben (Test „Mitarbeiter anlegen prüft Eingaben“) |
| E2 | mittel | Zahlenfelder im Bogen ohne min/max; −50 % Gewicht und 99999 % Erreichung werden im Entwurf gespeichert | bestätigt · Freigabe nötig (Paket 2) |
| E3 | offen | Mitarbeiter-Link: Eingabe nach 4 s und Neuladen nicht wieder da (Auto-Save-Takt prüfen) | bestätigt: Auto-Save erst nach 60 s (siehe S3) |
| E5 | mittel | Offline speichern: Meldung nur „Fehler beim Speichern!“, kein Hinweis auf die Verbindung | behoben (Meldung nennt Grund und sagt, dass die Eingaben im Bogen bleiben) |

## S. Selbstreflexion, Mitarbeiter-Link, Rahmen (Zeilen 1–1650, 25958–30281)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| S1 | kritisch | Selbstreflexion wird nach Kalenderjahr gesucht (`period == Jahr`), die App rechnet sonst im Zyklus Juli–Juni: (a) Link im Folgejahr öffnet und überschreibt die Vorjahres-Selbstreflexion, (b) Entwurf aus Dezember wird im Januar nicht gefunden → zweites Dokument | bestätigt (Browser) · Freigabe nötig (Paket 1) |
| S2 | kritisch | Abgeschickte Selbstreflexion fällt still auf „Entwurf“ zurück: Auto-Save nach 60 s schreibt `status: 'draft'` (nach dem Abschicken bzw. beim erneuten Öffnen); Bogen bleibt nach dem Abschicken voll bearbeitbar | bestätigt (Browser: nach 66 s wieder „Entwurf“) · Freigabe nötig (Paket 1) |
| S3 | hoch | „Wird automatisch gespeichert“ stimmt nur nach 60 s Pause; „Zurück“ im Mitarbeiter-Link verwirft ohne Rückfrage; kein Speichern beim Verlassen | teilweise behoben (Rückfrage bei „Zurück“); Speichertakt: Freigabe nötig (Paket 1) |
| S4 | hoch | Fehlgeschlagenes Speichern meldet „Lokal gespeichert“ bzw. „übermittelt“, die lokale Kopie wird im Mitarbeiter-Link nie gelesen | bestätigt (Code) · Freigabe nötig (Paket 1) |
| S5 | hoch | Angemeldete Führungskraft öffnet einen `?accessCode=`-Link: Sitzung wird vermutlich durch eine anonyme ersetzt (100-ms-Wartezeit) | nicht nachstellbar im Test · Freigabe nötig (Paket 4) |
| S6 | mittel | Doppelte Selbstreflexionen nach Ladefehler oder bei gleichzeitigem Auto-Save und Klick | bestätigt (Code) · Freigabe nötig (Paket 1) |
| S7 | mittel | Unberührte Platzhalter-Ziele (60/40, 0 %) zählen als 0 % → WAS 1, GPS 2,00, obwohl Ziele „freiwillig“ sind | bestätigt (Code) · Freigabe nötig (Paket 2) |
| S8 | mittel | Ansicht „Selbstreflexion ansehen“ rät die Skala (`achievement > 5`) → bei 0 %/100 % erscheint WAS 40,00 | bestätigt (Code): eigene Umrechnung mit Stufe 5 ab 130 % · Freigabe nötig (Paket 2) |
| S9 | niedrig | „Zurück“-Verlauf führt in Bögen ohne Kontext (leerer Bogen ohne Speichern-Knöpfe) | behoben (mit B2) |
| S10 | niedrig | `submittedAt` wird praktisch nie gesetzt; Bogen zeigt das Anlagedatum als Abgabedatum | bestätigt (Code) · Freigabe nötig (Paket 1) |
| S11 | niedrig | Irreführende Texte: „außer Name und FK-E-Mail“ im Mitarbeiter-Link, Platzhalter `@niederwieser.com`, „Bisher nur als Entwurf“ | behoben (Hinweis zu Pflichtfeldern, Beispiel-Adresse); „Bisher nur als Entwurf“ offen |
| S12 | niedrig | Sprachmix: Englisch-Nutzer bekommen Italienisch (Willkommen, Meldungen); Statuszeilen nur deutsch; Profil-Radios ohne `name` | teilweise behoben (Englisch ohne italienische Reste, Test); HR-Reiter „Backup & Restore“ nur deutsch, Statuszeilen offen |
| S13 | niedrig | Weiße Seite ohne Meldung, wenn esm.sh blockiert ist; CSP mit `unsafe-inline`/`unsafe-eval` | bestätigt (Code) · offen |

## C. App-Kern, Team-Übersicht, Uploads (Zeilen 11168–17600)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| C1 | kritisch | Salary Review „Import aus Reviews“ ersetzt die ganze Liste (alle Gehälter/Boni/Erhöhungen = 0) ohne Rückfrage und speichert nach 2 s | behoben (Test „Import ergänzt“) |
| C2 | kritisch | Salary Review: Speichern ersetzt das ganze Dokument aus dem lokalen Stand; nach fehlgeschlagenem Laden wird eine leere Liste gespeichert; zwei Bearbeiter überschreiben sich | bestätigt (Code) · Freigabe nötig (Paket 3) |
| C3 | hoch | Kartenansicht: Karte mit nur einem PDF öffnet den Bogen auf dem PDF-Dokument; Speichern lässt PDF und Beurteilung aus der Übersicht verschwinden | behoben (Kartenansicht öffnet nur digitale Bögen; Typprüfung im Bogen) |
| C4 | hoch | „PDF ersetzen“ löscht den alten Eintrag vor dem Hochladen; scheitert der Upload, ist das alte PDF weg; alte Datei bleibt im Speicher liegen | bestätigt (Code) · Freigabe nötig (Paket 3) |
| C5 | hoch | Dokumente, die bei gewähltem Vorjahr angelegt werden (Bogen/PDF), landen in der Anzeige im laufenden Jahr (Zyklus aus `createdAt`) | bestätigt (Code) · offen |
| C6 | hoch | HR „GPS für alle neu berechnen“ schreibt falsche GPS-Werte in Selbstreflexionen (WAS als Prozent gedeutet) | bestätigt (Code) · Freigabe nötig (Paket 3) |
| C7 | hoch | XSS in HR-PDF/Drucken: Zielgewicht, Zielerreichung, `feedbackQ7` unmaskiert in HTML | behoben (Test in sicherheit.spec.mjs) |
| C8 | hoch | HR-PDF/Druck: Feedback-Antworten stehen unter falschen Fragen; Work-Life-Balance 1–5 als „Gesamtzufriedenheit n/10“ | behoben (gleicher Test) |
| C9 | mittel | Vertrauliche Daten bleiben nach dem Abmelden im Browser (`nw_team_appraisals_cache`, `nw_view_self_assessment`); `?view=viewSelfAssessment` zeigt sie ohne Anmeldung | bestätigt (Code) · Freigabe nötig (Paket 4) |
| C10 | mittel | = A4 (Termin wird überschrieben) | behoben (= A4) |
| C11 | mittel | Teilen mit anderer Führungskraft lässt sich nicht zurücknehmen; „Aus meiner Ansicht entfernen“ scheitert an den Regeln | bestätigt (Code) · offen |
| C12 | mittel | Letzten Mitarbeiter entfernen: bleibt bis zum Neuladen sichtbar, zweites Entfernen erzeugt leeren Papierkorb-Eintrag | behoben (Test „Letzten Mitarbeiter entfernen“) |
| C13 | mittel | Termin löschen nimmt „Gespräch geführt“ still zurück (Altdaten ohne `meetingsByYear`) | bestätigt (Code) · Freigabe nötig (Paket 3) |
| C14 | mittel | Alter Bogen-Kontext (`nw_current_employee`) wird in „Neues Review“ (Kalibrierung) und nach Abmelden wiederverwendet → Speichern in fremdes Dokument | behoben (Kalibrierung führt zur Team-Übersicht; Typ- und Team-Prüfung im Bogen) |
| C15 | niedrig | Selbstreflexion übernehmen/importieren legt Mitarbeiter doppelt an (Abgleich nur über exakte E-Mail) | bestätigt (Code) · offen |
| C16 | niedrig | Kleineres: „Link kopiert!“ auch bei Fehler; mailto-Empfänger unkodiert; Überfällig-Kennzahl nutzt alten Merker | behoben (Test „Link kopieren meldet Fehler“); Überfällig-Kennzahl offen |

## D. HR-Dashboard, Salary Review, Backup (Zeilen 17600–25960)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| D1 | kritisch | = C1 | behoben (= C1) |
| D2 | kritisch | = B1 | behoben (= B1) |
| D3 | hoch | = C2 | = C2 · Freigabe nötig (Paket 3) |
| D4 | hoch | = C7 | behoben (= C7) |
| D5 | hoch | HR löscht Beurteilungen endgültig: kein Papierkorb, kein Protokoll, eine Rückfrage, PDF-Datei bleibt im Speicher | bestätigt (Code) · Freigabe nötig (Paket 3) |
| D6 | hoch | Wiederherstellen: nur die ersten 50 Einträge einzeln wählbar; andere JSON-Exporte führen zu stillem Fehler; Datei-Auswahl wird nicht zurückgesetzt | behoben (Test „Backup laden“) |
| D7 | hoch | CSV-Export: Formel-Injektion (`=`, `+`, `-`, `@`), Dezimalpunkt in `;`-Datei (Excel liest Datum), Selbstreflexions-Spalten leer | bestätigt (Code) · Freigabe nötig (Paket 3, Exportformat) |
| D8 | mittel | „Vollständiges Backup“ ohne Papierkorb, Konten, Protokoll, Gehalts-Verlauf, PDF-Dateien | bestätigt (Code) · Freigabe nötig (Paket 3) |
| D9 | mittel | Kalibrierung „Intelligente Analyse“: Text „GPS ≥ 4,0“ meint tatsächlich nur Stufe 5; widerspricht dem Diagramm | gemeldet · offen, fachliche Entscheidung |
| D10 | mittel | Analyse-Reiter (Verteilung, Rater-Bias, Radar, Ziele, Team-Kalibrierung) ignorieren Jahresfilter und zählen Entwürfe | gemeldet · offen, fachliche Entscheidung (ändert Kennzahlen) |
| D11 | mittel | PDF-Uploads zählen in HR-Kennzahlen als Entwurf/gar nicht („Abschlussrate“ kann nie 100 % werden) | gemeldet · offen, fachliche Entscheidung (ändert Kennzahlen) |
| D12 | mittel | Gehalts-Rolle „manager“ funktioniert nicht (leere Tabelle), sieht aber Firmen-Summen | gemeldet · offen |
| D13 | mittel | = C6 | = C6 · Freigabe nötig (Paket 3) |
| D14 | mittel | Notizen in der Kalibrierung werden nie gespeichert | gemeldet · offen |
| D15 | niedrig | Kleineres: 9-Box-Resttexte; „[object Object]“ im Radar; „0“ im Ansichtsdialog; Rater-Bias „Keine“ zeigt alle; Versions-Initialisierung scheitert an `undefined`; Zugriff entfernen ohne Rückfrage; Gehaltstabelle springt beim Tippen; PDF-Kopf mit Kalenderjahr | teilweise behoben (9-Box-Texte, Rückfrage bei „Zugriff entfernen“ mit Test); Rest offen |

## X. Sicherheit: direkte Anfragen an die Datenbank (Regeln „Stufe 1b“, `tests/rules/pruefen.mjs`)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| X1 | kritisch | Jede Person kann sich mit einer beliebigen E-Mail-Adresse registrieren (keine Bestätigung, keine Beschränkung auf die Firmen-Domain) und danach über direkte Anfragen **alle Mitarbeiter und alle Beurteilungen lesen und Beurteilungen ändern oder löschen**. In der Sicherung vom 08.11.2026 gibt es 31 Konten mit E-Mail: 25 mit Firmen-Domain, 6 mit anderer Domain, keines mit bestätigter E-Mail | bestätigt (Regel-Prüfung: „Selbst registriertes fremdes Konto liest/ändert“) · Entscheidung nötig |
| X2 | hoch | Wer einen Mitarbeiter-Link hat, kann über direkte Anfragen alle Mitarbeiter und alle Beurteilungen **lesen** (nicht ändern) | bestätigt (Regel-Prüfung) · offen bis Regeln „Stufe 2“ |
| X3 | mittel | Eine Führungskraft kann über direkte Anfragen Beurteilungen fremder Teams ändern (die App selbst bietet das nicht an) | bestätigt (Regel-Prüfung) · offen bis Regeln „Stufe 2“ |
| X4 | – | Mitarbeiter-Link kann keine Beurteilung ändern, keine Selbstreflexion in eine Beurteilung umwandeln, nichts löschen, keine Gehaltsdaten, Konten, Papierkorb, Protokoll lesen | geprüft, in Ordnung |

## Betrieb der Testumgebung

| ID | Schwere | Befund | Status |
|---|---|---|---|
| T1 | – | Die Emulator-Protokolle (`tests/firebase-debug.log`, `tests/firestore-debug.log`) wuchsen in dieser Sitzung auf 27 GB und füllten die Platte; Tests wurden dadurch langsam und brachen ab | behoben für diese Sitzung (Protokolle geleert und nach `/dev/null` umgeleitet); betrifft die App nicht |
