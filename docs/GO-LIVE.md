# Go-Live der neuen App (Stand 02.12.2026, abends)

Entscheidung des Auftraggebers vom 02.12.2026: Ab morgen ist die **neue App** die offizielle Adresse für alle.
Die bisherige App bleibt unverändert erreichbar und ist der Rückfall. Beide lesen und schreiben dieselbe Datenbank.

## 1. Adressen

| Was | Adresse | Stand |
|---|---|---|
| **Offizielle App (neu)** | `https://nw-performance-next.vercel.app` | öffentlich erreichbar, echte Daten, Schreiben an |
| Selbstreflexion per Link (neu) | `https://nw-performance-next.vercel.app/s?accessCode=…` | über „Einladung senden“ im Team |
| Bisherige App (Rückfall) | `https://donatoandrisani9590-oss.github.io/niederwieser-performance-guide/` | Stand `main` vom 24.11.2026 |
| Vorschauen je Branch | `…-donato-andrisanis-projects.vercel.app` | nur für Mitglieder des Vercel-Teams, lesen echte Daten, schreiben nie |

- Alte Lesezeichen und alte Gast-Links (`?accessCode=` auf GitHub Pages) funktionieren weiter, sie öffnen die
  bisherige App.
- Von der Sitzung aus ist die GitHub-Pages-Adresse gesperrt. Ob dort wirklich der Stand von `main` läuft, prüft der
  Auftraggeber im Browser (Seite öffnen, Anmeldeseite im neuen Design = Stand nach dem Redesign).
- Rote Vercel-Meldungen an manchen PRs: Diese Branches zweigen von `main` ab, wo es den Ordner `web/` noch nicht
  gibt. Harmlos. Verschwindet, sobald PR 7 bis 26 in `main` sind. Nichts löschen.

## 2. Was läuft wo

| Umgebung | Stand | Daten | Schreiben |
|---|---|---|---|
| Live-Adresse der neuen App | wird in Abschnitt 4 festgehalten | echt | ja (`NEXT_PUBLIC_NW_WRITE=on`) |
| Vorschauen | jeweiliger Branch | echt | nein |
| Tests | lokal | Emulator, erfundene Daten | nur im Emulator |

## 3. Vor dem Start: Aufgaben des Auftraggebers

Nur der Auftraggeber hat Zugang zur Firebase-Konsole. Reihenfolge einhalten.
Genaue Klickwege: `docs/konzept/EINSCHALTEN-SCHRITT-FUER-SCHRITT.md`.

| Nr. | Was | Warum | Dauer | Erledigt am |
|---|---|---|---|---|
| 1 | Firestore-Export (`NOTFALL-BACKUP.md`, Variante A). Zusätzlich neue App → HR → „Sicherung erstellen“ | Rückweg für die Daten | 10 min | 03.12.2026, 00:23 Uhr (Export vollständig, 2,1 MB, liegt beim Auftraggeber) |
| 2 | Autorisierte Domain `nw-performance-next.vercel.app` in Firebase Authentication eintragen (Teil A) | sonst scheitert jede Anmeldung | 2 min | 02.12.2026 (Meldung Auftraggeber) |
| 3 | Probe: Adresse im privaten Fenster öffnen, mit dem eigenen Konto anmelden, eigene Daten ansehen (nichts ändern) | Beleg, dass alte Daten vollständig da sind | 5 min | |
| 4 | Regeln `tests/rules/vorschlag.rules` einspielen (Teil B) | schaltet interne Notiz, Jahr abschließen, Austragen frei; sperrt niemanden aus | 5 min | 02.12.2026 (Meldung Auftraggeber) |
| 5 | Dienst-Schlüssel als Vercel-Secret `NW_SERVICE_ACCOUNT` (Teil F) | für „Adresse bestätigen“ und „Konto löschen“ durch HR | 10 min | |
| 6 | Link auf der SharePoint-Seite auf die neue Adresse setzen | sonst landen alle in der bisherigen App | 5 min | |
| 7 | Wort für das Ausrollen des aktuellen Stands auf die Live-Adresse | Rundgang, neue Anmeldeseite, Suche, Mein Konto, Vorjahr | 1 Satz | 03.12.2026 (ja), ausgerollt |

Nicht für morgen, aber bald: Adressen bestätigen (Teil C), dann Regeln Stufe 1c und 2 (Teil D, E). Erst Stufe 2
verhindert, dass ein angemeldetes Konto über direkte Anfragen fremde Unterlagen lesen kann (siehe `docs/SICHERHEIT.md`).

## 4. Prüfergebnisse

Ausgerollt am 03.12.2026 morgens, mit Freigabe des Auftraggebers. Zuletzt neu ausgerollt am 07.12.2026 mit Freigabe
des Auftraggebers (Stand von PR #7, dazu die Glocke).

| Was | Stand |
|---|---|
| Live-Adresse | `https://nw-performance-next.vercel.app`, Stand `75d3586` (Branch `claude/gifted-planck-ttiz4v`), Deployment `dpl_GJbocNG9rcaBG6wpb6JcjaTtMSxx` (07.12.2026); zuvor `cb2f3a6`, Deployment `dpl_9FKbvADtibzquQ1StH83bq3fuqdb` (03.12.2026) |
| Schalter in Produktion | `NEXT_PUBLIC_NW_BACKEND=live`, `NEXT_PUBLIC_NW_WRITE=on`, seit 07.12.2026 auch `NEXT_PUBLIC_NW_GLOCKE=on` (Glocke), seit 08.12.2026 `NEXT_PUBLIC_NW_SONDERBONUS=on` (Sonderaufstockung zum Bonus, Entscheidung vom 07.12.2026; „nur die Führungskraft“ und „nur die freigegebene Fassung“ gelten nur in der Oberfläche, das Lesen fremder Beträge über direkte Anfragen schließt erst Regeln Stufe 2, siehe Abschnitt 3 und `docs/SICHERHEIT.md` Befund 1). `NEXT_PUBLIC_NW_GELOESCHT=on` (Hinweis „Inzwischen gelöscht“ statt stillem Neuanlegen einer inzwischen gelöschten Unterlage, siehe `docs/konzept/NEXT-APP-STAND.md`): Standard aus, wird mit dem Ausrollen eingeschaltet (Entscheidung vom 08.12.2026: sofort live, sobald alle Tests grün sind; G1 bis G3 gelten zusammen), Vercel → Settings → Environment Variables → `NEXT_PUBLIC_NW_GELOESCHT=on` → Redeploy; eingeschaltet am 09.12.2026 (Stand fe49ef2). `NEXT_PUBLIC_NW_ZIELE_NACHTRAG=on` (Ziele-Nachtrag: HR legt eine Zielvereinbarung auch nachträglich an, Einstieg „Nachträglich anlegen“ in der Akte; neue Zielvereinbarungen von HR und Mitbeurteilenden und neue Beurteilungen von HR gehören der Führungskraft der Person; siehe `docs/konzept/NEXT-APP-STAND.md`, Entscheidungen vom 08.12.2026): **geplant, Standard aus**; eingeschaltet wird erst nach der Platz-Prüfung gegen die Sicherung, dann Vercel → Settings → Environment Variables → `NEXT_PUBLIC_NW_ZIELE_NACHTRAG=on` → Redeploy |
| Lesende Prüfung nach dem Ausrollen | 07.12.2026: Glocke einmal sichtbar bei 1440 und 390 px, Abruf der Mitteilungen 200, ohne Anmeldung 401, Adressen erreichbar, keine Konsolenfehler. Nur lesend, nichts geändert. |
| Vorheriger Stand (für den Rückfall) | `d72a9c7`, Deployment `dpl_4disME2bqXMo52nKCqwvyzPPaPgc` |
| Browser-Tests | Stand `75d3586`: 262 bestanden, 2 bewusst übersprungen, 0 rot; `npm run check` grün (227 Einheitentests). Stand 03.12.2026 in `docs/TESTMATRIX.md` |
| Schutzbereich, Platz-Prüfung | unverändert, bestanden |

Neu gegenüber dem vorherigen Stand: Rundgang, neue Anmeldeseite, Suche, Mein Konto, Vorjahr in der
Selbstreflexion, Schutz-Header, geprüfte PDF-Anzeige, zwei behobene Fehler in „Mein Team“.

## 5. Rückfall in 5 Minuten

| Lage | Schritt | Wirkung |
|---|---|---|
| Neue App zeigt einen Fehler, Daten sind in Ordnung | Allen die Adresse der bisherigen App nennen (SharePoint-Link zurückstellen) | Arbeit geht in der bisherigen App weiter, dieselben Daten |
| Neuer Stand der neuen App macht Probleme | Vercel → Projekt `nw-performance-next` → Deployments → vorherigen Eintrag „Production“ (Stand `d72a9c7`) → drei Punkte → „Promote“ bzw. „Rollback“ | vorheriger Stand ist in etwa einer Minute wieder live |
| Glocke soll aus | Vercel → Settings → Environment Variables → `NEXT_PUBLIC_NW_GLOCKE` löschen → Redeploy | keine Glocke, keine Mitteilungen; Teilen und Beenden funktionieren weiter |
| Sonderaufstockung soll aus | Vercel → Settings → Environment Variables → `NEXT_PUBLIC_NW_SONDERBONUS` löschen → Redeploy | kein Knopf, keine Eingabe; gespeicherte Beträge bleiben nur lesend sichtbar (Bogen, PDF, „Mein Bereich“, Gehaltsrunde und CSV für HR) |
| Hinweis „Inzwischen gelöscht“ soll aus (Notaus) | Vercel → Settings → Environment Variables → `NEXT_PUBLIC_NW_GELOESCHT` löschen → Redeploy | wie vorher: Speichern legt eine inzwischen gelöschte Beurteilung oder Zielvereinbarung still neu an, ohne Netz wartet das Speichern, die Selbstreflexion zeigt die bisherigen Meldungen; das Ausschalten selbst ändert keine Daten |
| Ziele-Nachtrag soll aus | Vercel → Settings → Environment Variables → `NEXT_PUBLIC_NW_ZIELE_NACHTRAG` löschen → Redeploy | wie vorher: kein Einstieg „Nachträglich anlegen“ in der Akte, HR legt neue Zielvereinbarungen und Beurteilungen, Mitbeurteilende legen neue Zielvereinbarungen wieder auf das eigene Konto an (wie vor dem Schalter), keine Prüfung vom Server; schon angelegte Unterlagen bleiben gültig und bei der Führungskraft (keine neuen Pflichtfelder), nichts zurückzubauen; das Ausschalten selbst ändert keine Daten |
| Neue App soll nichts mehr schreiben | Vercel → Settings → Environment Variables → `NEXT_PUBLIC_NW_WRITE` löschen → Redeploy | neue App ist Leseprobe, jede Schreibaktion gesperrt |
| Neue Regeln sperren jemanden aus | Firebase → Firestore → Regeln → aufgehobenen alten Text einfügen → Veröffentlichen | alter Zustand, Daten unberührt |
| Daten sind beschädigt | Firestore-Import aus dem Export (Nr. 1) | Stand vom Export |

## 6. Was am ersten Tag anders ist als in der bisherigen App

- Jede Person bestätigt einmal ihre E-Mail-Adresse (Hinweis mit Knopf in „Mein Bereich“). Ohne Bestätigung bleibt
  „Mein Bereich“ ohne Ziele und Beurteilungen. HR kann das mit dem Dienst-Schlüssel für alle erledigen.
- Einladungen und Erinnerungen öffnen einen Entwurf in Outlook, die App verschickt selbst keine E-Mails.
- „Passwort vergessen“ auf der Anmeldeseite schickt die Mail von Firebase. Absender, Sprache und Spam-Verhalten
  einmal mit einem eigenen Konto prüfen.
- PDF-Dateien über 500 KB: einmal mit einer echten Datei prüfen (im Teststand gibt es keinen Dateispeicher).

## 7. Fragen an die IT

1. Sind im Firmennetz erreichbar: `nw-performance-next.vercel.app`, `*.googleapis.com`, `*.gstatic.com`,
   `*.firebaseio.com`, `performance-manager-b0967.firebaseapp.com`?
2. Standard-Browser Edge und Chrome in aktueller Fassung? Wird der Link aus SharePoint und Teams im normalen
   Browser geöffnet (nicht in einem eingebetteten Fenster)?
3. Landen Mails von `noreply@performance-manager-b0967.firebaseapp.com` im Spam?

## 8. Startanleitung zum Verschicken

Ausführlich je Rolle: `docs/rollout/KURZANLEITUNG.md`. Ankündigungstext: `docs/rollout/ANKUENDIGUNG.md`.

**Deutsch**

> Ab heute erreichst du den Performance Manager unter https://nw-performance-next.vercel.app
> Melde dich mit deiner Firmen-E-Mail und deinem bisherigen Passwort an. Alle bisherigen Daten sind da.
> Beim ersten Besuch bestätigst du einmal deine E-Mail-Adresse (Knopf in „Mein Bereich“).
> Ein kurzer Rundgang zeigt dir jede Seite. Passwort vergessen? Auf der Anmeldeseite „Passwort vergessen“ wählen.
> Führungskräfte finden alles unter „Mein Team“, Mitarbeiter unter „Mein Bereich“. Fragen an HR.

**Italiano**

> Da oggi il Performance Manager è disponibile su https://nw-performance-next.vercel.app
> Accedi con la tua e-mail aziendale e la password che usi già. Tutti i dati esistenti sono presenti.
> Al primo accesso confermi una volta il tuo indirizzo e-mail (pulsante in «La mia area»).
> Una breve guida ti mostra ogni pagina. Password dimenticata? Scegli «Password dimenticata» nella pagina di accesso.
> I responsabili trovano tutto in «Il mio team», i collaboratori in «La mia area». Per domande rivolgiti a HR.

**English**

> From today the Performance Manager is available at https://nw-performance-next.vercel.app
> Sign in with your company e-mail and your existing password. All existing data is there.
> On your first visit you confirm your e-mail address once (button in "My area").
> A short tour shows you every page. Forgot your password? Choose "Forgot password" on the sign-in page.
> Managers find everything under "My team", employees under "My area". Questions go to HR.
