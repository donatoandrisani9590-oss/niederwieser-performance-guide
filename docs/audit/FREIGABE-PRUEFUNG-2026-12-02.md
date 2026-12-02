# Prüfung vor der Freigabe der neuen App (02.12.2026)

Frage des Auftraggebers: Kann die neue App online gehen und übernehmen? Geprüft im Emulator mit erfundenen Daten,
unter den Regeln Stufe 2, Stand `ba878d3`. Es wurde nichts online geschaltet.

## Ergebnis

**Die App selbst ist bereit für den Pilot** (Ablösung Stufe 2: ein bis zwei Führungskräfte, die bisherige App läuft
weiter). **Für die Übernahme durch alle fehlen noch Schritte außerhalb des Codes**, vor allem die Datenbank-Regeln
und die Bestätigung der E-Mail-Adressen (Abschnitt „Was vor dem Einschalten fehlt“).

## Rollen-Prüfung (dieselben Skripte wie am 01.12.2026)

| Prüfung | 01.12.2026 | 02.12.2026 |
|---|---|---|
| Fremde Bögen per direkter Adresse offen (Mitarbeiter, neues Konto, fremde Führungskraft) | 14 von 54 Zugriffen | 0 von 54 |
| Schreibversuch auf eine fremde Beurteilung | 3 von 3 gelungen | 0 von 3 |
| Menü und Sperren je Rolle (6 Rollen × 29 Adressen, Gast-Link) | wie erwartet | wie erwartet |
| Jahresablauf (29 Schritte) | 22 bestanden | 27 bestanden; 2 Schritte scheitern am Prüfskript (es erwartet die Ziel-Zeilen sofort sichtbar), die Folgeschritte laufen |
| Protokoll: Anlegen, Gespräch, Zuordnung, Entfernen, Wiederherstellen, Jahr schließen und öffnen | lückenhaft | alle Einträge vorhanden |
| Entfernen nach Wechsel der Führungskraft | 4 Unterlagen blieben liegen | alle 4 im Papierkorb, Wiederherstellen Feld für Feld gleich |
| Grenzfälle (23 Schritte) | 15 bestanden, 5 Fehler | 19 bestanden, 3 teilweise (Anmelde-Sperre und Speichern nach Netzausfall im Emulator nicht voll prüfbar), 1 Schritt scheitert am Prüfskript (neues Hinweis-Fenster) |
| Konto sperren und entsperren | nicht geprüft | Prüfskript findet die Zeile nicht; durch `tests/web/benutzer.spec.mjs` abgedeckt |

Ein Schritt („Mitarbeiterin sieht ihre freigegebene Beurteilung“) schlug in einem von zwei Läufen fehl. Einzeln
nachgestellt und im zweiten Lauf bestand er; Ursache ist die feste Wartezeit des Prüfskripts.

## Belastungsprobe (`tests/audit/l1-last.spec.mjs`)

Datenmenge: 30 Führungskräfte, 600 Mitarbeiter, 3.000 Unterlagen. Zum Vergleich die Sicherung vom 08.11.2026:
110 Mitarbeiter, 187 Unterlagen, 143 Konten. Das ist das 5-Fache an Mitarbeitern und das 16-Fache an Unterlagen.

| Rolle | Vorgang | Zeit |
|---|---|---|
| Führungskraft | Anmelden bis Startseite | 0,5 s |
| Führungskraft | Mein Team mit 20 Mitarbeitern | 1,0 s |
| Führungskraft | Beurteilung öffnen / als Entwurf speichern | 0,6 s / 0,2 s |
| Führungskraft | Akte, Kalibrierung | 0,4 s, 0,5 s |
| Mitarbeiter | Anmelden, Mein Bereich, Selbstreflexion öffnen | 0,3 s, 1,1 s, 0,4 s |
| HR | Übersicht über alle 600 Mitarbeiter und 3.000 Unterlagen | 1,7 s |
| HR | Liste filtern | 0,3 s |
| HR | Auswertungen, Zuordnung, Benutzer, Zugänge, Versionen, Gehaltsrunde, Ziel-Dashboard | je 1,1 bis 1,6 s |
| HR | Protokoll, Papierkorb | je 0,3 bis 0,4 s |
| HR | Sicherung aller Daten als Datei | 2,6 s |

Gleichzeitige Nutzung (jede Sitzung: anmelden, Team öffnen, Bogen öffnen, Entwurf speichern):

| Sitzungen gleichzeitig | langsamster Einzelschritt | Fehler |
|---|---|---|
| 1 | 0,6 s | 0 |
| 4 | 1,5 s | 0 |
| 12 | 4,8 s | 0 |

12 Führungskräfte gleichzeitig mit je 20 Mitarbeitern: 12 von 12 Entwürfen gespeichert, keiner verloren, kein
Fehler. 12 Mitarbeiter-Links gleichzeitig: 12 von 12 gespeichert, kein Doppel (3.010 Unterlagen vorher und nachher).
Konsolenfehler in der ganzen Probe: 0.

Grenzen der Probe: Alle 12 Browser, die App und die Datenbank liefen auf einem Rechner mit 4 Kernen. Die Zeiten
steigen dort mit der Zahl der Sitzungen, weil sich alle denselben Rechner teilen; im echten Betrieb hat jede Person
ihr eigenes Gerät. Die Probe zeigt, dass die App mit der Datenmenge und mit gleichzeitigem Speichern zurechtkommt.
Sie misst nicht die Geschwindigkeit des echten Servers und des echten Netzes. Die Suche (Strg K) fand das Prüfskript
der Belastungsprobe nicht (falscher Feldname im Skript); sie ist durch `tests/web/suche.spec.mjs` abgedeckt, aber
nicht mit 600 Personen gemessen.

## Automatische Tests

| Lauf | Ergebnis |
|---|---|
| Neue App unter Regeln Stufe 2 | 108 von 109 bestanden; der eine Test ist angepasst und besteht einzeln |
| Neue App unter Regeln Stufe 2b | 107 von 109; die zwei betroffenen Dateien danach zweimal wiederholt: alle bestanden |
| Bisherige App ohne Regeln / unter Stufe 2 (Stand 02.12. morgens, seither unverändert) | 175 von 175 / 172 bestanden, 2 übersprungen, 1 Zeitproblem |
| Platz-Prüfung gegen die Sicherung | „Jede Unterlage steht an ihrem Platz“ |
| Schutzbereich | unverändert |

## Was vor dem Einschalten fehlt

| Nr. | Was | Wer | Warum |
|---|---|---|---|
| 1 | Live-Adresse auf den aktuellen Stand bringen | ich, auf dein Wort | `nw-performance-next.vercel.app` zeigt noch den Stand `d0454b2` vom 01.12. ohne die Korrekturen (dort öffnet eine direkte Adresse noch fremde Bögen, nur lesend) |
| 2 | Regeln einspielen: erst Stufe 1b (`vorschlag.rules`), nach der E-Mail-Bestätigung Stufe 1c, dann Stufe 2 | du (Firebase-Konsole) | Eingespielt ist Stufe 1 vom 23.11. Ohne die neuen Regeln sind interne Notiz, Jahressperre, Vermerke und Zugangs-Links wirkungslos und die Lücke an der Datenbank bleibt offen |
| 3 | Jede Person bestätigt einmal ihre E-Mail-Adresse | alle | In der Sicherung ist keines der 143 Konten bestätigt. Stufe 1c und 2 lassen nur bestätigte Firmen-Adressen zu; wer nicht bestätigt hat, ist danach ausgesperrt |
| 4 | `NEXT_PUBLIC_NW_WRITE=on` setzen und neu ausrollen | ich, auf dein Wort | Bis dahin ist die neue App eine Leseprobe |
| 5 | `NW_SERVICE_ACCOUNT` als Geheimnis bei Vercel | du | nur für „Konto löschen durch HR“ |
| 6 | Autorisierte Domain in Firebase, Zugriffsschutz des Vercel-Projekts | du | sonst kann sich außer dem Vercel-Team niemand anmelden |
| 7 | PR 7 bis 20 zusammenführen | du | der Stand liegt nur im Branch |
| 8 | Links in Einladungen auf die neue App umstellen, erst dann Stufe 2b | du und ich | der Mitarbeiter-Link der bisherigen App geht unter Stufe 2b nicht mehr |

## Nicht geprüft

Echter Server und echtes Netz; echte Handys, Firefox, Safari; Italienisch und Englisch über die vorhandenen Tests
hinaus; E-Mail-Versand (die App verschickt nichts selbst); Screenreader.
