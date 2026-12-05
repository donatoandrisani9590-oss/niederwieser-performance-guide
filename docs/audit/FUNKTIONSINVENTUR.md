# Funktionsinventur (Audit 28.11.2026)

Die App ist eine einzelne Datei `index.html` (rund 30.000 Zeilen, React 18 ohne Build, Firebase Auth/Firestore/Storage).
Es gibt keinen eigenen Server: „Server-seitig“ wirken nur die Firestore-Regeln (`tests/rules/`).

## Rollen

| Rolle | Erkennung | Zugang |
|---|---|---|
| Besucher (nicht angemeldet) | kein Konto | Dashboard (Einstieg), Anleitung, Kompetenzen, GPS Formel, HR-Copilot |
| Mitarbeiter über Link | `?accessCode=…`, anonyme Anmeldung | nur Willkommensseite und eigene Selbstreflexion |
| Führungskraft | Konto mit E-Mail und Passwort (Firmen-Adresse oder von HR freigegebene Ausnahme) | eigenes Team, geteilte Mitarbeiter, Kalibrierung, eigene Selbstreflexion |
| Führungskraft mit Einladung | Eintrag in `salaryReviewAccess` (`executive` / `manager`) | zusätzlich Salary Review und/oder Ziel-Dashboard |
| HR-Admin | E-Mail in `HR_ADMIN_EMAILS` | alles, dazu HR Dashboard mit allen Reitern |

## Ansichten und Funktionen

„Test“ nennt die Art der Prüfung in diesem Audit: **A** automatischer Browser-Test (Playwright gegen Emulator),
**E** Erkundung im Browser mit Extremwerten, **C** Code-Durchsicht, **R** Regel-Prüfung (direkte Anfragen an Firestore).

| # | Bereich | Funktion | Rollen | Test |
|---|---|---|---|---|
| 1 | Rahmen | Seitenleiste, Handy-Menü, Zurück/Start, Sprache DE/IT/EN | alle | A, E |
| 2 | Rahmen | Offline-Hinweis, Fehlerseite (ErrorBoundary), Meldungen (Toast), einheitlicher Dialog | alle | A, C |
| 3 | Rahmen | HR-Copilot (lokaler Assistent, Strg+J), Schnellfragen, Aktionsknöpfe | alle | E, C |
| 4 | Anmeldung | Anmelden, Registrieren (nur Firmen-Adresse, E-Mail bestätigen), Passwort vergessen, Abmelden (räumt Browser-Daten), Sitzung bleibt nach Neuladen, Sperrseiten | FK, HR | A, E, R |
| 5 | Dashboard | Einstieg ohne Konto, „Lege dein Team an“, Stand des Jahres, offene Punkte mit Direktaktion, Grundlagen | alle | A |
| 6 | Team-Übersicht | Mitarbeiter anlegen (Name, Position, E-Mail) | FK, HR | A, E |
| 7 | Team-Übersicht | Status-Matrix je Jahr (Selbstreflexion · Beurteilung & Gespräch · Zielvereinbarung Folgejahr), Jahreswähler | FK, HR | A |
| 8 | Team-Übersicht | Kartenansicht | FK, HR | A, C |
| 9 | Team-Übersicht | Selbstreflexion einladen: Link kopieren, Versand-Dialog (Outlook/Mail), Erinnern | FK, HR | A |
| 10 | Team-Übersicht | Selbstreflexion ansehen (Einzelansicht, PDF) | FK, HR | A, C |
| 11 | Team-Übersicht | Termin planen/ändern/löschen, Gespräch geführt (je Jahr), Zielgespräch geführt | FK, HR, geteilte FK | A, R |
| 12 | Team-Übersicht | Mit Führungskraft teilen, geteilte Ansicht | FK | A, C |
| 13 | Team-Übersicht | PDF hochladen/ansehen/ersetzen/löschen (Selbstreflexion, Beurteilung, Ziele) | FK, HR | C |
| 14 | Team-Übersicht | E-Mail ergänzen | FK | A |
| 15 | Team-Übersicht | Mitarbeiter entfernen (Papierkorb, Name eintippen, Sicherungsdatei) | FK, HR | A |
| 16 | Team-Übersicht | Mit Mitarbeiter teilen (Schalter `shareWithEmployee`, aus) | FK | A |
| 17 | Beurteilungsbogen | Ziele (Gewicht, Erreichung, BARS), Kompetenzen 1–5 mit Ankern, GPS, Bonus, Entwicklung, Karriere, Feedback | FK, HR | A, E, C |
| 18 | Beurteilungsbogen | Ziele aus Zielvereinbarung übernehmen, Selbstreflexion daneben, Abweichungen | FK, HR | A |
| 19 | Beurteilungsbogen | Entwurf speichern (bleibt im Bogen), Abschließen mit Abschluss-Prüfung, Abbrechen, Versionshistorie, PDF | FK, HR | A, E |
| 20 | Zielvereinbarung | Ziele mit SMART-Prüfung, Entwicklungsziele, Bonus, Entwurf/Abschließen, PDF | FK, HR | A, C |
| 21 | Meine Selbstreflexion | eigener Bogen der Führungskraft, Auto-Save, Entwurf, Abschicken an Führungskraft | FK, HR | A, C |
| 22 | Mitarbeiter-Link | Willkommen, Sprache, Bogen, Auto-Save, Entwurf, Abschicken mit Übersicht leerer Felder | Mitarbeiter | A, E, C |
| 23 | Wartende Selbstreflexionen | Übernahme per E-Mail-Adresse nach der Anmeldung, Import-Link `?import_self=` | FK | C |
| 24 | Kalibrierung (Team) | Kennzahlen, Heatmap, Warnungen, Peer-Learning, Jahr | FK, HR | A, C |
| 25 | HR Dashboard | Übersicht: Jahresfilter, Kennzahlen, Liste mit Suche/Filter, Ansehen, Bearbeiten, PDF, Drucken, Löschen, CSV | HR | A, C |
| 26 | HR Dashboard | Normalverteilung, Rater-Bias, Kompetenz-Radar, Ziel-Dashboard | HR | A (Aufruf), C |
| 27 | HR Dashboard | Versionen, Backup erstellen, Backup laden mit Vergleich, einzeln/alle wiederherstellen | HR | A, C |
| 28 | HR Dashboard | Papierkorb: Wiederherstellen, endgültig löschen | HR | A, R |
| 29 | HR Dashboard | Benutzer (Schalter `userAdmin`, aus): Name, Passwort-Reset, Sperren, Export | HR | A, R |
| 30 | HR Dashboard | Werkzeuge: GPS für alle neu berechnen, Versionshistorie initialisieren, Manager-IDs reparieren | HR | C |
| 31 | Salary Review | Budget, Tabelle, Import aus Reviews, Zugriffe vergeben/entfernen, Verlauf, Export | HR, eingeladen | A (Aufruf), C, R |
| 32 | Ziel-Dashboard | Kennzahlen, Jahresfilter, Details je Mitarbeiter | HR, eingeladen | A |
| 33 | Wissen | Anleitung, Kompetenzen mit Stufen und Beispielen, GPS Formel, Glossar | alle | A |
| 34 | Daten | Zyklus Juli–Juni, alte Daten laden unverändert, Migration lokaler Daten | – | A, C |
| 35 | Sicherheit | Firestore-Regeln (Stufe 1b und 1c als Vorschlag), Maskierung in PDF/Druck | – | R, A |

## Nicht automatisch prüfbar in dieser Umgebung

- Hochladen in Firebase Storage (kein Storage-Emulator eingerichtet): nur Code-Durchsicht.
- Versand von E-Mails (Mail-Programm, Outlook im Web): die App erzeugt nur Links; geprüft ist der erzeugte Link.
- Echte Geräte (iPhone/Safari, Android), Screenreader: geprüft sind 390 px Breite mit Touch im Chromium und axe-Regeln.
- Echte Daten und Konten: bewusst nicht berührt.
