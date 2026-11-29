# Neue App: Stand gegenüber der bisherigen App

Stand 29.11.2026. Grundlage ist die Funktionsinventur der bisherigen App (`docs/audit/FUNKTIONSINVENTUR.md`, Nummern
in Spalte 1). Die neue App löst die bisherige erst ab, wenn jede Zeile hier „fertig“ oder ausdrücklich vom
Auftraggeber gestrichen ist (Regel: nichts stillschweigend weglassen).

**fertig** = gebaut und im Browser getestet · **teilweise** = nutzbar, aber mit Lücke (steht dabei) · **offen** = noch
nicht gebaut.

| # | Bereich | Funktion der bisherigen App | Neue App | Anmerkung |
|---|---|---|---|---|
| 1 | Rahmen | Seitenleiste, Handy-Menü, Sprache DE/IT/EN | fertig | Wegweiser statt „Zurück/Start“ |
| 2 | Rahmen | Fehlerseite, Meldungen, einheitlicher Dialog | teilweise | Offline-Hinweis fehlt |
| 3 | Rahmen | HR-Copilot | offen | Entscheidung offen, ob er übernommen wird |
| 4 | Anmeldung | Anmelden, Passwort vergessen, Abmelden, Sitzung bleibt | teilweise | Registrieren mit E-Mail-Bestätigung und Sperrseiten fehlen |
| 5 | Start | Stand des Jahres, offene Punkte mit Direktaktion | fertig | „Jetzt dran“ führt zum Team bzw. zur Selbstreflexion |
| 6 | Team | Mitarbeiter anlegen | teilweise | anlegen ja; die Nachfrage bei gleichem Namen fehlt |
| 7 | Team | Status je Jahr, Jahreswähler | fertig | gleiche Zuordnung, mit der Sicherung verglichen |
| 8 | Team | Kartenansicht | fertig | am Handy automatisch |
| 9 | Team | Selbstreflexion einladen (Link, Versand, Erinnern) | teilweise | Link kopieren ja; Versand-Dialog und Erinnern fehlen |
| 10 | Team | Selbstreflexion ansehen, PDF | fertig | Druck über den Browser |
| 11 | Team | Termin planen, Gespräch geführt, Zielgespräch geführt | fertig | je Jahr; ein Haken aus einem anderen Jahr bleibt erhalten |
| 12 | Team | Mit Führungskraft teilen | teilweise | geteilte Mitarbeiter werden gezeigt; teilen selbst fehlt |
| 13 | Team | PDF hochladen, ansehen, ersetzen, löschen | offen | Status „Als PDF“ wird gezeigt |
| 14 | Team | E-Mail ergänzen | fertig | |
| 15 | Team | Mitarbeiter entfernen (Papierkorb) | offen | |
| 16 | Team | Mit Mitarbeiter teilen (Freigabe der Beurteilung) | teilweise | einzeln freigeben und zurücknehmen ja; Sammel-Freigabe durch HR fehlt |
| 17 | Beurteilung | Ziele, Kompetenzen mit Ankern, GPS, Entwicklung, Karriere, Feedback | teilweise | Bonus-Berechnung je Ziel und „Wünsche für das kommende Jahr“ fehlen im Bogen (Werte bleiben erhalten) |
| 18 | Beurteilung | Ziele übernehmen, Selbstreflexion daneben | teilweise | Stufen und Kommentare daneben ja; Abweichungs-Hinweise fehlen |
| 19 | Beurteilung | Entwurf, Abschließen mit Prüfung, Versionsverlauf, PDF | teilweise | Verlauf wird geschrieben; Ansicht alter Fassungen und Begründung bei HR-Änderung fehlen |
| 20 | Zielvereinbarung | Ziele, Entwicklungsziele, Bonus, Entwurf/Abschließen | teilweise | SMART-Hinweise und Übernahme von Maßnahmen aus der Beurteilung fehlen |
| 21 | Selbstreflexion | eigener Bogen, Auto-Save, Abschicken | fertig | in „Mein Bereich“, mit Übernahme der vereinbarten Ziele |
| 22 | Mitarbeiter-Link | Bogen ohne Konto über Zugangscode | teilweise | Bogen, Auto-Save und Abschicken ja; Adresse ist `/s?accessCode=…`, die bisherigen Links (`/?accessCode=…`) müssen bei der Ablösung dorthin führen; Willkommensseite fehlt |
| 23 | Wartende Selbstreflexionen | Übernahme über die Adresse der Führungskraft | offen | Abschicken an eine Adresse ist fertig, das Übernehmen fehlt |
| 24 | Kalibrierung | Kennzahlen, Heatmap, Warnungen | teilweise | Kennzahlen, Verteilung, Stufen je Kompetenz und Hinweise ja; Sortierung und Peer-Learning fehlen |
| 25 | HR | Übersicht: Jahresfilter, Liste mit Suche/Filter, Ansehen, Bearbeiten | teilweise | Stand je Führungskraft und Liste ja; Kennzahlen, Löschen, CSV und Drucken fehlen |
| 26–30 | HR | Auswertungen, Versionen, Sicherung, Papierkorb, Benutzer, Werkzeuge | offen | Etappe 3 |
| 31 | Gehaltsrunde | Budget, Tabelle, Zugriffe, Verlauf, Export | offen | Etappe 3 |
| 32 | Ziel-Dashboard | Kennzahlen, Details | offen | Etappe 3 |
| 33 | Wissen | Anleitung, Kompetenzen, GPS, Stufen, Ablauf | fertig | Glossar fehlt |
| 34 | Daten | Zyklus Juli–Juni, alte Daten laden unverändert | fertig | Zwillings-Prüfung und Rundlauf über die Sicherung |
| 35 | Sicherheit | Regeln, Maskierung | teilweise | Regeln sind dieselben; nichts Eigenes in der neuen App |

Zusätzlich in der neuen App, in der bisherigen nur hinter Schaltern: „Mein Bereich“ mit eigener Lese-Ansicht,
„Gelesen und besprochen“, Selbstreflexion direkt am Mitarbeiter-Eintrag.

## Was die Prüfungen heute belegen

- Gleicher Platz: 187 Unterlagen der Sicherung, 7.040 Felder der Team-Übersicht, 0 Abweichungen zur bisherigen App.
- Gleiche Form beim Speichern: 34 Zielvereinbarungen, 63 Beurteilungen und 80 Selbstreflexionen der Sicherung geöffnet
  und neu gebaut, Inhalt verändert: 0.
- Gleiche Unterlage in beiden Apps: Zielvereinbarung, Beurteilung und Selbstreflexion aus der neuen App erscheinen in
  der bisherigen App am selben Platz und mit demselben Ergebnis (Browser-Tests).

## Auffälligkeiten in den Daten (nur Zahlen, nichts verändert)

- 1 von 47 abgeschlossenen Beurteilungen trägt einen gespeicherten GPS, der von der heutigen Rechnung abweicht. Beim
  nächsten Speichern (in jeder der beiden Apps) würde er neu berechnet.
- 3 abgeschlossene Selbstreflexionen ebenso.
- 5 ältere Selbstreflexionen tragen ihre Stufen nur als Einzelwerte, nicht als Liste. Die neue App übernimmt sie beim
  Öffnen von dort, damit beim erneuten Speichern keine Einschätzung auf die Vorbelegung zurückfällt.
