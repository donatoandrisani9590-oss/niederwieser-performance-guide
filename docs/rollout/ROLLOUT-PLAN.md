# Rollout im Unternehmen: Plan und Stand (02.12.2026)

Adresse der neuen App: `https://nw-performance-next.vercel.app`
Die bisherige App bleibt bis zum Umschalten in Betrieb. Beide schreiben dieselben Unterlagen.

## Stand

| Was | Stand | Wer |
|---|---|---|
| Neue App online, aktueller Stand, Schreiben eingeschaltet | erledigt 02.12. | Claude |
| Zugriffsschutz von Vercel nur noch für Vorschauen | erledigt 02.12. | Claude |
| HR-Knopf „Adresse bestätigen“ | erledigt 02.12. (wirkt erst mit Dienst-Schlüssel) | Claude |
| Autorisierte Domain in Firebase, Anmelde-Probe | offen | du (Anleitung Teil A) |
| Regeln erste Stufe (`vorschlag.rules`) | offen | du (Teil B) |
| Dienst-Schlüssel bei Vercel | offen | du (Teil F) |
| Adressen bestätigen | offen | du in der App (Teil C) |
| Regeln Stufe 1c und 2 | offen, frühestens am Tag nach Teil C | du (Teil D, E) |
| Pilot, Umschalten, Regeln Stufe 2b, PRs zusammenführen | offen | du, ich unterstütze (Teil G) |

Anleitung: `docs/konzept/EINSCHALTEN-SCHRITT-FUER-SCHRITT.md`.
Was ich nicht tun kann: Firebase-Konsole (Regeln, Domain, Dienst-Schlüssel). Dafür habe ich keinen Zugang, und der
Dienst-Schlüssel darf nicht durch den Chat gehen.

## Reihenfolge mit Terminen (Vorschlag)

| Tag | Schritt | Dauer |
|---|---|---|
| 1 | Teil A (Domain, Anmelde-Probe), Teil B (Regeln erste Stufe), Teil F (Dienst-Schlüssel) | 30 Minuten |
| 1 | Teil C: ein Konto probeweise bestätigen, dann alle bekannten Firmen-Konten | 15 Minuten |
| 1 | Ankündigung an die Pilot-Personen (Text unten) | 5 Minuten |
| 2 | Teil D und E (Regeln 1c, dann 2), je mit der Probe aus der Anleitung | 20 Minuten |
| 2 bis 15 | Pilot: ein bis zwei Führungskräfte arbeiten nur mit der neuen App | 2 Wochen |
| 16 | Auswertung des Pilots; Entscheidung über das Umschalten | 30 Minuten |
| 17 | Ankündigung an alle; Links in Einladungen und Lesezeichen auf die neue Adresse | 1 Stunde |
| danach | Regeln Stufe 2b; nach einem ruhigen Monat die bisherige App nur noch lesend aufbewahren | |

## Vor jedem Schritt an den Regeln

1. Sicherung ziehen (neue App: HR → Sicherung erstellen).
2. Den bisherigen Regel-Text aufheben.
3. Nach dem Veröffentlichen die Probe aus der Anleitung in **beiden** Apps.

## Wenn etwas schiefgeht

| Was | Sofort-Maßnahme |
|---|---|
| Nach einer Regel-Stufe kann jemand nicht mehr arbeiten | den aufgehobenen Regel-Text wieder einfügen und veröffentlichen |
| Die neue App schreibt etwas Falsches | in Vercel `NEXT_PUBLIC_NW_WRITE` löschen und neu ausrollen: Die neue App ist dann wieder eine Leseprobe; die bisherige App läuft weiter |
| Eine Unterlage fehlt oder ist verändert | neue App: HR → Sicherung → Sicherungsdatei laden → einzelne Unterlage wiederherstellen; sonst `NOTFALL-BACKUP.md` |
| Ein Konto wurde zu Unrecht bestätigt | HR → Benutzer → Konto sperren |

## Was im Pilot zu beobachten ist

- Sieht jede Pilot-Führungskraft genau ihre Mitarbeiter, je Jahr mit demselben Stand wie in der bisherigen App?
- Lassen sich Zielvereinbarung, Beurteilung und Selbstreflexion öffnen, speichern, abschließen?
- Kommt die Selbstreflexion eines Mitarbeiters nach dem Abschicken bei der Führungskraft an?
- Zeigt die bisherige App eine in der neuen App gespeicherte Unterlage am selben Platz?
- Geschwindigkeit auf dem echten Server (im Test nicht messbar), Handy, Firefox, Safari.
