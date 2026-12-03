# Testmatrix der neuen App (Stand 03.12.2026)

Geprüft wird nur im Teststand: Firebase-Emulator mit erfundenen Personen, Regeln der Stufe 2. Echte Server sind im
Test gesperrt. Auf der Live-Adresse wurde nichts eingegeben.

## Ergebnis

| Prüfung | Umfang | Ergebnis |
|---|---|---|
| Browser-Tests neue App (`npm run test:web`) | 150 Abläufe in 39 Dateien | 150 bestanden, 0 fehlgeschlagen (Stand `cb2f3a6`) |
| Regeln und Logik neue App (`npm run check`) | Typen, Lint, Fachregeln, Inhalte | bestanden (106 Fachregel-Tests) |
| Browser-Tests bisherige App (`npm test`) | wie `docs/BASELINE.md` | in diesem Durchgang nicht erneut gelaufen: `index.html` ist seit dem letzten grünen Lauf unverändert (Schutzbereich-Prüfung bestätigt das) |
| Schutzbereich (`fingerprint.mjs`) | Konfiguration, Anmeldung, Datenzugriffe, Schlüssel, Adressen | unverändert |
| Platz-Prüfung (`platz-pruefung.mjs --selbsttest`) | Zuordnung Person, Jahr, Art | bestanden |

Jeder Browser-Test prüft zusätzlich: keine Fehlermeldung in der Konsole, keine Anfrage an echte Server,
Barrierefreiheit der geöffneten Seite (axe, WCAG AA).

## Rollen und Bereiche

„ja“ heißt: Ablauf im Browser geprüft. „gesperrt“ heißt: geprüft, dass die Rolle dort nicht hinkommt.

| Bereich | Mitarbeiter | Führungskraft | HR | Gast per Link | Testdateien |
|---|---|---|---|---|---|
| Anmelden, Abmelden, Passwort vergessen, nur Firmen-Adresse | ja | ja | ja | – | anmeldung, fundament |
| Startseite „Jetzt dran“, Rundgang, Suche (Strg K), Sprachen DE/IT/EN | ja | ja | ja | – | fundament, rundgang, rundgang-alle, suche |
| Mein Bereich: Ziele, Selbstreflexion, geteilte Beurteilung je Jahr | ja | ja | ja | – | ich, selbst, wartend |
| Mein Konto: Name, Passwort, Adresse bestätigen | ja | ja | ja | – | konto, adresse-bestaetigen |
| Selbstreflexion per Link (ohne Konto), Vorjahr einblenden | – | – | – | ja | link, selbst |
| Mein Team: Übersicht je Jahr, Status, Einladen, Erinnern, Termin, Teilen | gesperrt | ja | ja | – | team, team-aktionen, teilen-vermerke |
| Zielvereinbarung, Zwischenstand, Maßnahmen | lesen (eigene) | ja | ja | – | ziele, zwischenstand, bogen-details |
| Beurteilung: GPS, WAS, WIE, BARS, Prüfung vor Abschluss, Entwurf, PDF | lesen (geteilt) | ja | ja | – | beurteilung, bogen-hilfen, pruefung-korrekturen, entwurf-hinweis, pdf |
| Interne Notiz, Jahr abschließen | gesperrt | ja (Notiz) | ja | – | notiz-jahr |
| Akte je Person, Versionen | gesperrt | ja | ja | – | akte, versionen |
| HR: Übersicht, Ablauf, Auswertungen, Kalibrierung | gesperrt | gesperrt | ja | – | hr, ablauf, auswertungen, kalibrierung |
| HR: Benutzer, Zugänge, Berichtslinien, Konto löschen | gesperrt | gesperrt | ja | – | benutzer, zugaenge, zuordnung, konto-loeschen |
| HR: Protokoll, Papierkorb, Sicherung | gesperrt | gesperrt | ja | – | protokoll, papierkorb, sicherung |
| Gehaltsrunde | gesperrt | nur mit Einladung | ja | – | gehalt |
| Leseprobe (Schreiben aus): jede Schreibaktion gesperrt | ja | ja | ja | ja | leseprobe |
| Handy-Breite | ja | ja | ja | ja | handy |

## Was der Gesamtlauf gefunden hat

| Nr. | Was | Ursache | Behoben |
|---|---|---|---|
| 1 | Mein Team: Ein Fenster (zum Beispiel „Termin planen“) schloss sich von selbst, wenn kurz vorher eine andere Aktion gestartet wurde und in dem Moment fertig wurde. | Das Ende einer Aktion schloss immer das gerade offene Fenster, auch ein inzwischen neu geöffnetes. | ja (`TeamActions.tsx`), Test `team-aktionen` |
| 2 | Aktionen-Menü schloss sich gelegentlich sofort wieder. | Das Menü schloss bei jedem Scroll-Ereignis, auch ohne Bewegung. | ja (`Menu.tsx`) |
| 3 | Test „Zahlenfelder“ scheiterte beim Abmelden. | Kein Fehler der App: Seit dem Schutz vor ungespeicherten Eingaben fragt das Abmelden nach. Der Test kannte die Frage noch nicht. | Test angepasst |

## Was nur mit echten Daten prüfbar ist (Aufgabe Auftraggeber)

- Anmeldung mit dem eigenen Konto auf der Live-Adresse, eigene Daten ansehen (`docs/GO-LIVE.md`, Nr. 3).
- Mail „Passwort vergessen“: Absender, Sprache, Spam.
- PDF-Dateien über 500 KB (im Teststand gibt es keinen Dateispeicher).
