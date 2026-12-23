# Sicherheitsprüfung der neuen App (Stand 02.12.2026)

Geprüft wurden Code, Einstellungen und Regel-Dateien im Repository. Es gab **keinen Angriff auf die Live-Umgebung**;
Belege stammen aus dem Code und aus dem Emulator. Nicht einsehbar von hier: die Firebase-Konsole (eingespielte
Regeln, Anmelde-Einstellungen, Regeln des Dateispeichers) und die von Vercel gesetzten Header.

Schutzbereich „ja“ heißt: Die Abhilfe greift in Regeln, Anmeldung oder Rechte ein. Sie liegt fertig bereit oder ist
beschrieben und wartet auf die Entscheidung des Auftraggebers.

## Befunde

| Nr. | Stufe | Ort | Was | Abhilfe | Schutzbereich | Status |
|---|---|---|---|---|---|---|
| 1 | kritisch | Regeln, eingespielt ist laut Meldung des Auftraggebers seit 02.12.2026 Stufe 1b (`tests/rules/vorschlag.rules`) | Jede Anmeldung, auch eine anonyme und ein selbst angelegtes Konto mit beliebiger Adresse, liest über direkte Anfragen alle Mitarbeiter-Einträge und alle Unterlagen. Jedes Konto kann Unterlagen ändern und löschen. Die Prüfung auf die Firmen-Adresse findet nur in der Oberfläche statt. | Stufe 1c (`tests/rules/vorschlag-1c.rules`, verlangt bestätigte Adresse), dann Stufe 2 (`vorschlag-2.rules`, schließt das Lesen), später 2b (Gast-Links). Reihenfolge und Klickwege: `docs/konzept/EINSCHALTEN-SCHRITT-FUER-SCHRITT.md` | ja | **offen, wartet auf Auftraggeber** |
| 2 | hoch | `web/src/data/pdf.ts`, `web/src/features/team/TeamActions.tsx:254` | Beim Ansehen eines PDFs wurde die gespeicherte Adresse ungeprüft geöffnet. Wer eine Unterlage schreiben darf (siehe Nr. 1: jedes Konto), konnte statt eines PDFs eine Seite mit Skript hinterlegen, die im Namen der Führungskraft läuft. | Geöffnet wird nur noch eine PDF-Datei mit festem Dateityp oder eine https-Adresse (`web/src/domain/pdf.ts`: `pdfSource`). Gespeicherte Daten bleiben unverändert. | nein | **behoben**, mit Test (`web/src/domain/pdf.test.ts`) |
| 3 | hoch | `vorschlag.rules` Zeile 46 bis 48, 61 bis 63, 127, 190 f. | Die Regeln prüfen nicht, ob die Adresse im Konto bestätigt ist. Die Liste der zur Gehaltsrunde Eingeladenen ist für jedes Konto lesbar. Wer dort eine Adresse ohne Konto findet, kann sie registrieren und erhält deren Rechte auf die Gehaltsdaten. Gleiches Muster bei „geteilt mit“. | Stufe 1c (bestätigte Adresse). Zusätzlich die Liste nur für HR und den eigenen Eintrag lesbar machen. | ja | **offen, wartet auf Auftraggeber** |
| 4 | hoch | `web/next.config.ts` | Keine Schutz-Header: Die App ließ sich in fremde Seiten einbetten (untergeschobene Klicks), kein Schutz vor Raten des Dateityps, volle Adresse ging an fremde Seiten. | Header ergänzt: `X-Frame-Options`, `frame-ancestors 'self'`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. Eine vollständige Inhalts-Richtlinie (CSP) ist ein eigener Schritt mit eigenem Test, weil sie Anmeldung und Schriften sperren kann. | nein (Header) / CSP nach Rückfrage | **behoben** (Header), CSP offen als mittel |
| 5 | mittel | `vorschlag.rules:57`, `web/src/data/selfDoc.ts:69` | Gast-Codes sind nicht erratbar (122 Bit Zufall). Aber eine anonyme Sitzung kann die ganze Mitarbeiterliste samt aller Codes lesen und damit jede Selbstreflexion lesen und überschreiben. Codes laufen nie ab. | Stufe 2b (`vorschlag-2b.rules`, bindet den Link an eine Sitzung). Ablauf der Codes als Ergänzung. | ja | offen |
| 6 | mittel | alle Regel-Dateien | Die Kontosperre wirkt nur in der Oberfläche. Eine gesperrte Person kann mit direkten Anfragen weiterarbeiten. | Sperre in den Regeln prüfen und das Anmelde-Konto über den Server-Teil sperren. | ja | offen |
| 7 | mittel | `vorschlag.rules:137,139` | Jedes Konto liest die ganze Kontenliste (Namen, Adressen). | Lesen auf HR und den eigenen Eintrag begrenzen; Stufe 1c mildert. | ja | offen |
| 8 | mittel | `vorschlag.rules:149` | Jedes Konto kann beliebige Einträge an das Protokoll anhängen. Das Protokoll ist damit fälschbar. | Verfasser-Adresse und Feldliste in der Regel prüfen. | ja | offen |
| 9 | mittel | `vorschlag.rules:199-201` | Sammlung `appraisals`: Lesen und Schreiben für jedes Konto. Die neue App nutzt sie nicht. | Klären, ob die bisherige App sie braucht, sonst sperren. | ja | offen |
| 10 | niedrig | `web/src/server/token.ts`, Regeln | Das HR-Recht hängt an der Adresse im Konto, ohne Prüfung „bestätigt“. Solange das HR-Konto besteht, nicht ausnutzbar. | Nach dem Bestätigen der Adressen im Server und in den Regeln verlangen. Vorher würde es HR aussperren. | ja | offen, bewusst |
| 11 | niedrig | `web/src/app/api/konten/*` | Kein Mengenlimit; nur HR kann die Routen aufrufen. | Limit ergänzen, wenn weitere Routen dazukommen (KI-Assistent bringt eines mit). | nein | offen |
| 12 | niedrig | `tests/package.json`, `index.html` | Die Prüfwerkzeuge haben 33 bekannte Schwachstellen in Abhängigkeiten (nur Test und Emulator, nie ausgeliefert). Die neue App selbst: 0. Die bisherige App lädt Firebase 10.7.1 und html2pdf 0.10.1 ohne Prüfsumme von einem fremden Server. | Für die neue App nichts. Bisherige App: Sicherheitsupdate nur nach Freigabe. | ja (Abhängigkeiten) | offen |
| 13 | niedrig | Repository | **Das Repository ist öffentlich.** Jeder kann Code, Regeln, Konzepte und die echte HR-Adresse lesen (Code, Regeln, ein Bildschirmfoto). Personendaten oder Geheimnisse liegen nicht darin (geprüft, auch in der Historie). Die Adresse ist ein Ziel für gefälschte Mails. | Entscheidung: privat stellen. Achtung: Die bisherige App läuft über GitHub Pages; im kostenlosen Tarif geht das nur bei öffentlichem Repository. Privat stellen also erst, wenn die bisherige App nicht mehr als Rückfall gebraucht wird, oder mit bezahltem Tarif. | nein | offen, Entscheidung Auftraggeber |

**Stand 23.12.2026 zu Nr. 1 und Nr. 3:** Die Regeldatei der Stufe 1c ist korrigiert und mit beiden Apps im Emulator
geprüft (`docs/konzept/FIRESTORE-REGELN.md`). Eingespielt ist sie nicht; das macht der Auftraggeber in der
Firebase-Konsole.

## Einordnung für den Start (Stand 02.12.2026)

- **Im Code der neuen App ist kein kritischer oder hoher Befund mehr offen.**
- **Offen bleiben Nr. 1 und Nr. 3.** Sie liegen in den Regeln der Datenbank und gelten genauso für die bisherige
  App, die seit einem Jahr so läuft. Der Start morgen macht sie nicht schlimmer, aber auch nicht besser.
  Beheben kann sie nur der Auftraggeber durch Einspielen der vorbereiteten Regeln. Voraussetzung für Stufe 1c ist,
  dass die Adressen bestätigt sind; in der Sicherung vom 08.11.2026 war das bei keinem von 143 Konten der Fall.
  Deshalb die Reihenfolge: heute `vorschlag.rules` (sperrt niemanden aus), dann Adressen bestätigen (jede Person
  selbst oder HR für alle über den Server-Teil), dann 1c, dann 2.
- Wer das Risiko bis dahin senken will: In der Firebase-Konsole unter Authentication prüfen, ob die anonyme
  Anmeldung nur für Gast-Links gebraucht wird, und die Liste der Konten regelmäßig auf fremde Adressen ansehen.

## Geprüft und in Ordnung

- Kein Einsetzen von HTML aus Daten (`dangerouslySetInnerHTML`, `innerHTML`, `eval`) in der neuen App.
- Adress-Parameter (`m`, `id`, `jahr`, `accessCode`, `q`) dienen nur als Schlüssel oder Suchtext; keine offene
  Weiterleitung.
- CSV-Export entschärft Formeln (`= + - @`), es gibt keinen CSV-Import in der neuen App.
- Server-Routen: Anmelde-Token wird vollständig geprüft (Signatur, Empfänger, Aussteller, Ablauf), HR-Prüfung auf
  dem Server, nur allgemeine Fehlermeldungen, Dienst-Schlüssel nur aus dem Vercel-Geheimnis.
- Keine Geheimnisse im Arbeitsstand und in der gesamten Historie (Dienst-Schlüssel, API-Schlüssel, Token). Der
  Firebase-Web-Schlüssel ist öffentlich vorgesehen.
- Keine Sicherungen oder Exporte mit Personendaten im Repository.
- Im Browser bleiben nach dem Abmelden nur Sprache, „Rundgang gesehen“ und Formular-Modus zurück.
- `mail` ist in den Regeln gesperrt, die App verschickt nichts.

## Lücken in der Regel-Prüfung (`tests/rules/pruefen.mjs`)

Noch ohne Prüfzeile: `salaryReviewHistory`, `managerNotes`, `cycleLocks`, `mail`, `appraisals`; Lesen von
`salaryReviewAccess` und `registeredUsers` durch ein fremdes Konto; Übernahme einer eingeladenen Adresse (Nr. 3);
Kontosperre (Nr. 6). Ergänzen ist reine Testarbeit und folgt mit den nächsten Regel-Stufen.
