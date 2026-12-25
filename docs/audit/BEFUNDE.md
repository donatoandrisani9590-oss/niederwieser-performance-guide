# Audit 28.11.2026: Befundliste

Status: `gemeldet` (aus der Code-Durchsicht, noch nicht selbst nachgestellt) · `bestätigt` (im Browser oder am Code nachvollzogen) · `behoben` (mit Test) · `Freigabe nötig` (Schutzbereich, wartet auf Entscheidung) · `offen`.
„Paket 1–4“ sind die vier am 28.11.2026 freigegebenen Korrektur-Pakete (siehe `docs/audit/AUDITBERICHT.md`).
Schutzbereich = Bewertungslogik, Datenmodell, Anmeldung, Datenbankzugriffe, Speicher-Schlüssel (siehe `docs/PROTECTED.md`).

## A. Zielvereinbarung, Anmeldung, PDF (Zeilen 1650–6770)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| A1 | kritisch | `getBarsScore`: Zielerreichung mit Komma (110,5 · 89,5 · 130,5) fällt zwischen die Stufen und ergibt BARS 1 | behoben (Paket 2, Test „Umrechnung lückenlos“) |
| A2 | hoch | HR-Copilot-Knopf „Zielvereinbarung“ öffnet den Zielbogen mit dem gerade gemerkten Bogen; Speichern schreibt eine Beurteilung zur Zielvereinbarung um (Typ, Scores 0) | behoben (Test „Copilot SMART“) |
| A3 | hoch | Registrierung ohne E-Mail-Bestätigung und ohne Domain-Beschränkung; wartende Selbstreflexionen werden per E-Mail-Adresse zugeordnet | teilweise behoben (X1): App lässt Registrierung nur mit Firmen-Adresse zu und verlangt bei neuen Konten die Bestätigung; verbindlich erst mit Regeln Stufe 1c (noch einzuspielen) |
| A4 | hoch | Speichern einer Zielvereinbarung/Beurteilung setzt den geplanten Termin auf das Bogen-Datum (Vorgabe heute) | behoben (Test „Termin bleibt“) |
| A5 | mittel | Bonusfeld: „1500,50“ wird zu 150.050 €, „2.500,00“ zu 250.000 € | behoben (Paket 2, Test „Bonusfeld“) |
| A6 | mittel | Lokale Entwürfe werden nach 24 Stunden still gelöscht (Mitarbeiter-Link) | bestätigt (Code) · offen, Schutzbereich (DraftManager) |
| A7 | mittel | Zielgewichte: keine Grenzen, keine Summe am Desktop im Zielbogen, PDF ohne Warnung bei ≠ 100 % | behoben (Paket 2: Grenzen, Summe am Desktop; Abschluss-Prüfung sperrt bei ≠ 100 %) |
| A8 | mittel | Zielbogen: Kasten „Versionshistorie“ verspricht Versionen, die nie entstehen; Wiederherstellen ruft nicht vorhandene Funktionen auf | behoben (Kasten nur bei vorhandenen Versionen; Wiederherstellen ohne nicht vorhandene Funktionen) |
| A9 | mittel | Speichern ohne Anmeldung (Sitzung in anderem Tab beendet) schlägt still fehl; Änderungen an Entwicklungszielen setzen „ungespeichert“ nicht | behoben (Meldung bei fehlender Anmeldung; Entwicklungsziele zählen als Änderung) |
| A10 | mittel | Handy: Entwicklungsziel-Karte ohne Feld „Erfolgskriterium“ | behoben (Test „Zielbogen am Handy“) |
| A11 | niedrig | Ziel-PDF: Kategorien certification/career/soft unübersetzt, Jahr fehlt, „Dokumentdatum“ fest deutsch | behoben (Kategorien, Jahr, „Dokumentdatum“) |
| A12 | mittel | „Maßnahmen aus letzter Beurteilung“ kommen ggf. aus falschem Dokument und ersetzen gespeicherte | bestätigt (Code) · offen |
| A13 | niedrig | Barrierefreiheit: Labels nicht verknüpft (Anmeldung, Teil A), Lösch-Icons ohne Namen, Ziel löschen ohne Rückfrage | teilweise behoben (Mitarbeiter anlegen, Registrierung, Papierkorb-Symbole; Tests); Labels in Teil A der Bögen offen |
| A14 | niedrig | Anmeldung: kein „Passwort vergessen“, alle Fehler dieselbe Meldung | behoben (Paket 4, Test „Passwort vergessen“) |
| A15 | niedrig | Toter Code: `PrintLayout` samt Seiten wird nie verwendet (damit ist die 130/131-%-Abweichung nicht erreichbar) | bestätigt (Code): `PrintLayout` ist unbenutzt; die 130-%-Kopie lebt aber in „Selbstreflexion ansehen“ (siehe S8) |

## B. Beurteilungsbogen und HR-Copilot (Zeilen 6768–11170)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| B1 | kritisch | HR „Im Formular bearbeiten“ ohne Typprüfung: Speichern macht aus Selbstreflexion/Zielvereinbarung/PDF eine „review“ mit Vorgabewerten | behoben (Test „HR bearbeitet nach Typ“) |
| B2 | hoch | Ungespeicherte Eingaben gehen beim Wechsel über Seitenleiste oder Copilot-Knöpfe ohne Rückfrage verloren; nach Abschluss führt „Zurück“ in einen leeren Bogen | behoben (Tests „Seitenleiste fragt nach“, „Zurück-Verlauf“) |
| B3 | hoch | = A2 | behoben (= A2) |
| B4 | hoch | = A4 (Bogen-Datum überschreibt Termin bei jedem Speichern) | behoben (= A4) |
| B5 | hoch | Beurteilungsbogen zeigt die neueste Selbstreflexion aller Jahre statt die des Beurteilungsjahres | behoben (Test „Selbstreflexion des Beurteilungsjahres“) |
| B6 | hoch | = A1 | behoben (= A1) |
| B7 | mittel | „Kompetenz hinzufügen“ erzeugt namenlose, nicht löschbare Kompetenz, die den GPS verändert | bestätigt (Code) · offen, berührt GPS |
| B8 | mittel | „Wünsche für das kommende Jahr“ wird gespeichert, aber nie wieder geladen; fehlt im PDF | behoben (Feld wird wieder geladen); PDF offen |
| B9 | mittel | „Entwurf speichern“ in abgeschlossener Beurteilung setzt sie still auf Entwurf zurück | behoben (Test „Abgeschlossene Beurteilung fragt nach“) |
| B10 | mittel | Zwei Bearbeiter/Tabs: letzter überschreibt, Versionshistorie verliert den Zwischenstand | bestätigt (Code) · offen |
| B11 | mittel | Zahlenfelder ohne Grenzen (negativ, riesig); Summe 33,4+33,3+33,3 zeigt 99.99999999999999 % | behoben (Paket 2, Test „Zahlenfelder im Bogen“) |
| B12 | niedrig | Versionshistorie erfasst reine Textänderungen nicht; Zeitstempel irreführend | bestätigt (Code) · offen |
| B13 | mittel | HR-Copilot: veraltete/falsche Antworten (9-Box, alte Knopfnamen, Schlüsselwort-Treffer daneben, `**` sichtbar, HR-Dashboard-Knopf für Nicht-HR) | behoben (Test „Copilot ohne 9-Box und Sternchen“); Schlüsselwort-Treffer teils offen |
| B14 | niedrig | Jeder PDF-Upload gilt im Bogen als PDF-Selbstreflexion | behoben (mit B5) |
| B15 | niedrig | Barrierefreiheit im Bogen; italienischer Text für Englisch-Nutzer; „mit dem-Button“ | teilweise behoben (italienischer Text für Englisch-Nutzer, Test „Englisch“); Rest offen |

## E. Eigene Browser-Erkundung

| ID | Schwere | Befund | Status |
|---|---|---|---|
| E1 | mittel | Mitarbeiter anlegen: ungültige E-Mail wird gespeichert, Duplikat ohne Hinweis, keine Längengrenze, Enter löst nichts aus, Felder ohne Label | behoben (Test „Mitarbeiter anlegen prüft Eingaben“) |
| E2 | mittel | Zahlenfelder im Bogen ohne min/max; −50 % Gewicht und 99999 % Erreichung werden im Entwurf gespeichert | behoben (Paket 2, Test „Zahlenfelder im Bogen“) |
| E3 | offen | Mitarbeiter-Link: Eingabe nach 4 s und Neuladen nicht wieder da (Auto-Save-Takt prüfen) | behoben (Paket 1: Auto-Save nach 10 s) |
| E5 | mittel | Offline speichern: Meldung nur „Fehler beim Speichern!“, kein Hinweis auf die Verbindung | behoben (Meldung nennt Grund und sagt, dass die Eingaben im Bogen bleiben) |

## S. Selbstreflexion, Mitarbeiter-Link, Rahmen (Zeilen 1–1650, 25958–30281)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| S1 | kritisch | Selbstreflexion wird nach Kalenderjahr gesucht (`period == Jahr`), die App rechnet sonst im Zyklus Juli–Juni: (a) Link im Folgejahr öffnet und überschreibt die Vorjahres-Selbstreflexion, (b) Entwurf aus Dezember wird im Januar nicht gefunden → zweites Dokument | behoben (Paket 1, Tests „Vorjahres-Selbstreflexion“, „Entwurf des laufenden Zyklus“) |
| S2 | kritisch | Abgeschickte Selbstreflexion fällt still auf „Entwurf“ zurück: Auto-Save nach 60 s schreibt `status: 'draft'` (nach dem Abschicken bzw. beim erneuten Öffnen); Bogen bleibt nach dem Abschicken voll bearbeitbar | behoben (Paket 1, Test „Abgeschickte Selbstreflexion bleibt abgeschickt“) |
| S3 | hoch | „Wird automatisch gespeichert“ stimmt nur nach 60 s Pause; „Zurück“ im Mitarbeiter-Link verwirft ohne Rückfrage; kein Speichern beim Verlassen | behoben (Paket 1, Test „Auto-Save greift rund 10 Sekunden …“; Rückfrage bei „Zurück“) |
| S4 | hoch | Fehlgeschlagenes Speichern meldet „Lokal gespeichert“ bzw. „übermittelt“, die lokale Kopie wird im Mitarbeiter-Link nie gelesen | behoben (Paket 1: „Nicht gespeichert/abgeschickt“, keine Erfolgsmeldung ohne Speicherung; am Code geprüft) |
| S5 | hoch | Angemeldete Führungskraft öffnet einen `?accessCode=`-Link: Sitzung wird vermutlich durch eine anonyme ersetzt (100-ms-Wartezeit) | behoben (Paket 4, Test „Angemeldete Führungskraft öffnet einen Mitarbeiter-Link“) |
| S6 | mittel | Doppelte Selbstreflexionen nach Ladefehler oder bei gleichzeitigem Auto-Save und Klick | behoben (Paket 1, Tests „Auto-Save und Klick … ein Dokument“, „offline nicht laden“) |
| S7 | mittel | Unberührte Platzhalter-Ziele (60/40, 0 %) zählen als 0 % → WAS 1, GPS 2,00, obwohl Ziele „freiwillig“ sind | behoben (Paket 2, Test „Platzhalter-Ziele zählen nicht“) |
| S8 | mittel | Ansicht „Selbstreflexion ansehen“ rät die Skala (`achievement > 5`) → bei 0 %/100 % erscheint WAS 40,00 | behoben (Paket 2, Test „Selbstreflexion ansehen“) |
| S9 | niedrig | „Zurück“-Verlauf führt in Bögen ohne Kontext (leerer Bogen ohne Speichern-Knöpfe) | behoben (mit B2) |
| S10 | niedrig | `submittedAt` wird praktisch nie gesetzt; Bogen zeigt das Anlagedatum als Abgabedatum | behoben (Paket 1: `submittedAt` bei jedem Abschicken) |
| S11 | niedrig | Irreführende Texte: „außer Name und FK-E-Mail“ im Mitarbeiter-Link, Platzhalter `@niederwieser.com`, „Bisher nur als Entwurf“ | behoben (Hinweis zu Pflichtfeldern, Beispiel-Adresse, Text im Abschluss-Kasten) |
| S12 | niedrig | Sprachmix: Englisch-Nutzer bekommen Italienisch (Willkommen, Meldungen); Statuszeilen nur deutsch; Profil-Radios ohne `name` | teilweise behoben (Englisch ohne italienische Reste, Test); HR-Reiter „Backup & Restore“ nur deutsch, Statuszeilen offen |
| S13 | niedrig | Weiße Seite ohne Meldung, wenn esm.sh blockiert ist; CSP mit `unsafe-inline`/`unsafe-eval` | bestätigt (Code) · offen |

## C. App-Kern, Team-Übersicht, Uploads (Zeilen 11168–17600)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| C1 | kritisch | Salary Review „Import aus Reviews“ ersetzt die ganze Liste (alle Gehälter/Boni/Erhöhungen = 0) ohne Rückfrage und speichert nach 2 s | behoben (Test „Import ergänzt“) |
| C2 | kritisch | Salary Review: Speichern ersetzt das ganze Dokument aus dem lokalen Stand; nach fehlgeschlagenem Laden wird eine leere Liste gespeichert; zwei Bearbeiter überschreiben sich | behoben (Paket 3, Test „Salary Review: hat inzwischen jemand anderes gespeichert“; Ladefehler am Code geprüft) |
| C3 | hoch | Kartenansicht: Karte mit nur einem PDF öffnet den Bogen auf dem PDF-Dokument; Speichern lässt PDF und Beurteilung aus der Übersicht verschwinden | behoben (Kartenansicht öffnet nur digitale Bögen; Typprüfung im Bogen) |
| C4 | hoch | „PDF ersetzen“ löscht den alten Eintrag vor dem Hochladen; scheitert der Upload, ist das alte PDF weg; alte Datei bleibt im Speicher liegen | behoben am Code (Paket 3); nicht ausführbar geprüft, kein Storage-Emulator |
| C5 | hoch | Dokumente, die bei gewähltem Vorjahr angelegt werden (Bogen/PDF), landen in der Anzeige im laufenden Jahr (Zyklus aus `createdAt`) | bestätigt (Code) · offen |
| C6 | hoch | HR „GPS für alle neu berechnen“ schreibt falsche GPS-Werte in Selbstreflexionen (WAS als Prozent gedeutet) | behoben (Paket 3, Test „GPS für alle neu berechnen“). Hinweis: 70 Selbstreflexionen der Sicherung tragen bereits einen `gpsScore` aus früheren Neuberechnungen; die Daten wurden nicht angefasst |
| C7 | hoch | XSS in HR-PDF/Drucken: Zielgewicht, Zielerreichung, `feedbackQ7` unmaskiert in HTML | behoben (Test in sicherheit.spec.mjs) |
| C8 | hoch | HR-PDF/Druck: Feedback-Antworten stehen unter falschen Fragen; Work-Life-Balance 1–5 als „Gesamtzufriedenheit n/10“ | behoben (gleicher Test) |
| C9 | mittel | Vertrauliche Daten bleiben nach dem Abmelden im Browser (`nw_team_appraisals_cache`, `nw_view_self_assessment`); `?view=viewSelfAssessment` zeigt sie ohne Anmeldung | behoben (Paket 4, Test „Abmelden räumt …“) |
| C10 | mittel | = A4 (Termin wird überschrieben) | behoben (= A4) |
| C11 | mittel | Teilen mit anderer Führungskraft lässt sich nicht zurücknehmen; „Aus meiner Ansicht entfernen“ scheitert an den Regeln | bestätigt (Code) · offen |
| C12 | mittel | Letzten Mitarbeiter entfernen: bleibt bis zum Neuladen sichtbar, zweites Entfernen erzeugt leeren Papierkorb-Eintrag | behoben (Test „Letzten Mitarbeiter entfernen“) |
| C13 | mittel | Termin löschen nimmt „Gespräch geführt“ still zurück (Altdaten ohne `meetingsByYear`) | behoben (Paket 3, Test „Termin löschen lässt Gespräch geführt stehen“) |
| C14 | mittel | Alter Bogen-Kontext (`nw_current_employee`) wird in „Neues Review“ (Kalibrierung) und nach Abmelden wiederverwendet → Speichern in fremdes Dokument | behoben (Kalibrierung führt zur Team-Übersicht; Typ- und Team-Prüfung im Bogen) |
| C15 | niedrig | Selbstreflexion übernehmen/importieren legt Mitarbeiter doppelt an (Abgleich nur über exakte E-Mail) | bestätigt (Code) · offen |
| C16 | niedrig | Kleineres: „Link kopiert!“ auch bei Fehler; mailto-Empfänger unkodiert; Überfällig-Kennzahl nutzt alten Merker | behoben (Test „Link kopieren meldet Fehler“); Überfällig-Kennzahl offen |

## D. HR-Dashboard, Salary Review, Backup (Zeilen 17600–25960)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| D1 | kritisch | = C1 | behoben (= C1) |
| D2 | kritisch | = B1 | behoben (= B1) |
| D3 | hoch | = C2 | behoben (= C2) |
| D4 | hoch | = C7 | behoben (= C7) |
| D5 | hoch | HR löscht Beurteilungen endgültig: kein Papierkorb, kein Protokoll, eine Rückfrage, PDF-Datei bleibt im Speicher | behoben (Paket 3, Test „HR löscht eine Unterlage“) |
| D6 | hoch | Wiederherstellen: nur die ersten 50 Einträge einzeln wählbar; andere JSON-Exporte führen zu stillem Fehler; Datei-Auswahl wird nicht zurückgesetzt | behoben (Test „Backup laden“) |
| D7 | hoch | CSV-Export: Formel-Injektion (`=`, `+`, `-`, `@`), Dezimalpunkt in `;`-Datei (Excel liest Datum), Selbstreflexions-Spalten leer | behoben (Paket 3, Test „Excel-Export“) |
| D8 | mittel | „Vollständiges Backup“ ohne Papierkorb, Konten, Protokoll, Gehalts-Verlauf, PDF-Dateien | behoben (Paket 3, Test „Vollständiges Backup“); PDF-Dateien und Anmeldedaten bleiben außen vor und werden genannt |
| D9 | mittel | Kalibrierung „Intelligente Analyse“: Text „GPS ≥ 4,0“ meint tatsächlich nur Stufe 5; widerspricht dem Diagramm | gemeldet · offen, fachliche Entscheidung |
| D10 | mittel | Analyse-Reiter (Verteilung, Rater-Bias, Radar, Ziele, Team-Kalibrierung) ignorieren Jahresfilter und zählen Entwürfe | gemeldet · offen, fachliche Entscheidung (ändert Kennzahlen) |
| D11 | mittel | PDF-Uploads zählen in HR-Kennzahlen als Entwurf/gar nicht („Abschlussrate“ kann nie 100 % werden) | gemeldet · offen, fachliche Entscheidung (ändert Kennzahlen) |
| D12 | mittel | Gehalts-Rolle „manager“ funktioniert nicht (leere Tabelle), sieht aber Firmen-Summen | gemeldet · offen |
| D13 | mittel | = C6 | behoben (= C6) |
| D14 | mittel | Notizen in der Kalibrierung werden nie gespeichert | gemeldet · offen |
| D15 | niedrig | Kleineres: 9-Box-Resttexte; „[object Object]“ im Radar; „0“ im Ansichtsdialog; Rater-Bias „Keine“ zeigt alle; Versions-Initialisierung scheitert an `undefined`; Zugriff entfernen ohne Rückfrage; Gehaltstabelle springt beim Tippen; PDF-Kopf mit Kalenderjahr | teilweise behoben (9-Box-Texte, Rückfrage bei „Zugriff entfernen“ mit Test); Rest offen |

## X. Sicherheit: direkte Anfragen an die Datenbank (Regeln „Stufe 1b“, `tests/rules/pruefen.mjs`)

| ID | Schwere | Befund | Status |
|---|---|---|---|
| X1 | kritisch | Jede Person kann sich mit einer beliebigen E-Mail-Adresse registrieren (keine Bestätigung, keine Beschränkung auf die Firmen-Domain) und danach über direkte Anfragen **alle Mitarbeiter und alle Beurteilungen lesen und Beurteilungen ändern oder löschen**. In der Sicherung vom 08.11.2026 gibt es 31 Konten mit E-Mail: 25 mit Firmen-Domain, 6 mit anderer Domain, keines mit bestätigter E-Mail | teilweise behoben: App (Registrierung nur mit Firmen-Adresse, Bestätigung, Sperrseite; Tests) fertig. Verbindlich erst mit Regeln Stufe 1c (`tests/rules/vorschlag-1c.rules`, 66 Regel-Prüfungen), die der Auftraggeber einspielt |
| X2 | kritisch | Jede Person, die die Web-Adresse der App kennt, kann ohne Konto und ohne Link über direkte Anfragen alle Mitarbeiter (mit Zugangscodes) und alle Unterlagen **lesen** (nicht ändern); mit einem Zugangscode lässt sich die Selbstreflexion dieser Person öffnen und ändern | verschärft und offen: Lesen der Mitarbeiterliste (mit Zugangscodes) und aller Selbstreflexionen ist **ohne Konto** möglich, weil die anonyme Anmeldung für die Mitarbeiter-Links eingeschaltet ist. Stufe 1c nimmt Beurteilungen und Zielvereinbarungen heraus; den Rest schließt erst Stufe 2 |
| X3 | mittel | Eine Führungskraft kann über direkte Anfragen Beurteilungen fremder Teams ändern (die App selbst bietet das nicht an) | bestätigt (Regel-Prüfung) · offen bis Regeln „Stufe 2“ |
| X4 | – | Mitarbeiter-Link kann keine Beurteilung ändern, keine Selbstreflexion in eine Beurteilung umwandeln, nichts löschen, keine Gehaltsdaten, Konten, Papierkorb, Protokoll lesen | geprüft, in Ordnung |

## Betrieb der Testumgebung

| ID | Schwere | Befund | Status |
|---|---|---|---|
| T1 | – | Die Emulator-Protokolle (`tests/firebase-debug.log`, `tests/firestore-debug.log`) wuchsen in dieser Sitzung auf 27 GB und füllten die Platte; Tests wurden dadurch langsam und brachen ab | behoben für diese Sitzung (Protokolle geleert und nach `/dev/null` umgeleitet); betrifft die App nicht |
