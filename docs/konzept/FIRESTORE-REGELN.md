# Firestore-Regeln: Befund und Vorschlag (Stufe 1)

Stand 23.12.2026.
**Was ist live?** Seit 02.12.2026 die Fassung `tests/rules/vorschlag.rules` (Stufe 1b), laut Meldung des Auftraggebers;
die Firebase-Konsole ist von hier aus nicht einsehbar.
**Nächste Fassung:** `tests/rules/vorschlag-1c.rules` (Stufe 1c, Konten nur mit bestätigter Firmen-Adresse; Abschnitt
unten). Am 23.12.2026 korrigiert und mit beiden Apps geprüft, noch nicht eingespielt.
**Danach:** Stufe 2 und Stufe 2b (Abschnitte unten).
**Früher:** `tests/rules/eingespielt-2026-11-23.rules` (Stufe 1, live vom 23.11. bis 02.12.2026) und
`tests/rules/aktuell.rules` (alte Regeln, nur zum Vergleich). Die beiden folgenden Abschnitte beschreiben diesen
Übergang und sind erledigt.

## Befund der Regeln vor dem 23.11.2026

Geprüft mit `npm run rules:aktuell` (im Ordner `tests`, nur Emulator und Testdaten). 14 Abweichungen vom Sollzustand:

| Lücke | Bedeutung |
|---|---|
| Wer einen Mitarbeiter-Link hat (anonyme Anmeldung), kann **Gehaltsdaten lesen** | `salaryReviewData` ist für jede Anmeldung offen, auch anonym |
| Jeder, auch anonym, kann sich **selbst Gehalts-Zugriff geben** | `salaryReviewAccess` ist für jede Anmeldung beschreibbar |
| Anonym können Beurteilungen **angelegt, geändert und gelöscht** werden | `teamAppraisals` ist für jede Anmeldung voll beschreibbar |
| Anonym ist die **Kontenliste** lesbar | `registeredUsers` für jede Anmeldung lesbar |
| Führungskräfte ohne Einladung lesen Gehaltsdaten | wie oben |
| Eine gesperrte Person kann die **Sperre selbst aufheben** | eigener Eintrag in `registeredUsers` frei änderbar |
| HR-Adresse der App fehlt in der Regel-Liste `isHRAdmin` | HR kann fremde Mitarbeiter nicht anlegen/wiederherstellen |
| Protokoll, Papierkorb, HR-Benutzerverwaltung sind nicht freigegeben | die neuen Funktionen greifen in der echten App nicht (Papierkorb fragt dann nach endgültigem Löschen) |

Was heute schon korrekt ist: Mitarbeiter (`teamMembers`) darf nur die eigene Führungskraft anlegen, ändern, löschen;
der Gehalts-Verlauf ist nicht änderbar; Konten können nicht gelöscht werden.

## Der Vorschlag (Stufe 1)

Ändert nichts an Daten und nichts an der App. Alles, was heute funktioniert, funktioniert weiter:
alle 57 App-Tests laufen unter dem Vorschlag (`npm run rules:vorschlag`), und die heute live laufende Version (`main`)
nutzt dieselben Datenbankzugriffe.

- Gehaltsdaten und Gehalts-Verlauf nur für HR und eingeladene Personen (Eintrag in `salaryReviewAccess`).
  Geprüft an der Sicherung vom 08.11.2026: alle 3 bestehenden Einladungen haben das erwartete Format.
- Gehalts-Zugriff vergeben nur HR.
- Mitarbeiter-Link (anonym): nur Selbstreflexionen anlegen und ändern, nichts löschen, keine Kontenliste.
- Konten: eigener Name änderbar, die Sperre nicht. HR darf Name und Sperre ändern, sonst nichts.
- Protokoll (`auditLog`): nur anhängen, nur im eigenen Namen, lesen nur HR, nie ändern/löschen.
- Papierkorb (`trash`): ablegen durch die entfernende Person, lesen/wiederherstellen/endgültig löschen nur HR.
- HR-Liste um die HR-Adresse der App ergänzt (die bisherigen zwei Adressen bleiben).

**Bleibt offen bis Stufe 2:** Lesen von Mitarbeitern und Beurteilungen ist weiter für jede Anmeldung offen, auch über
den Mitarbeiter-Link. Das zu schließen braucht den Umbau der Abfragen (`accessUids`, `accessLinks`, Konzept Abschnitt 9).

## Einspielen (5 Minuten)

1. Firebase-Konsole → Projekt `performance-manager-b0967` → Firestore Database → Reiter **Regeln**.
2. Den heutigen Text zur Sicherheit noch einmal kopieren und aufheben (eine Kopie liegt in `tests/rules/aktuell.rules`).
3. Den ganzen Inhalt von `tests/rules/vorschlag.rules` einfügen → **Veröffentlichen**.
4. Kurz prüfen: als Führungskraft anmelden, Team sehen; einen Mitarbeiter-Link öffnen; als HR das HR-Dashboard öffnen.

**Zurück:** Den Text aus `tests/rules/aktuell.rules` einfügen und veröffentlichen. Daten werden dabei nie verändert.

## Prüfen lassen

```bash
cd tests && npm run rules:aktuell     # zeigt die Lücken der heutigen Regeln
cd tests && npm run rules:vorschlag   # Sicherheitsprüfung + alle App-Tests unter dem Vorschlag
```

## Stufe 1c: Konten nur mit bestätigter Firmen-Adresse (Vorschlag vom 29.11.2026)

Datei: `tests/rules/vorschlag-1c.rules`. Geprüft mit `cd tests && npm run rules:1c` (direkte Anfragen und alle Tests der
bisherigen App) und `cd tests && npm run test:web:1c` (alle Tests der neuen App), nur Emulator und Testdaten.

**Korrektur vom 23.12.2026.** Die Datei stammte vom 29.11. und war älter als die eingespielte Stufe 1b:

- „Teilen mit mir beenden“ (seit 02.12. in der neuen App) fehlte und wäre nach dem Einspielen abgewiesen worden. Die
  Regel ist jetzt wortgleich mit Stufe 1b enthalten.
- Eine Ausnahme in `allowedAccounts` gilt nur noch, wenn das Feld `email` im Dokument zur Adresse des Kontos passt. Der
  Schlüssel allein reicht nicht, weil ähnliche Adressen denselben Schlüssel ergeben. Gilt auch in Stufe 2 und 2b.

Sonst unterscheidet sich die Datei von Stufe 1b nur in dem, was Stufe 1c schließen soll.

### Was Stufe 1c schließt

- Ein selbst registriertes Konto mit beliebiger Adresse kann Beurteilungen nicht mehr ändern, löschen oder lesen.
  Als Konto zählt nur, wer eine **bestätigte** E-Mail-Adresse der Firmen-Domain hat oder von HR als Ausnahme
  freigegeben ist.
- Wer nur über einen Mitarbeiter-Link (oder ganz ohne Konto) kommt, liest keine Beurteilungen und Zielvereinbarungen mehr.

### Was offen bleibt (erst Stufe 2 schließt es)

- **Die Mitarbeiterliste ist weiter für jede Anmeldung lesbar, auch ohne Konto.** Für die Mitarbeiter-Links ist in
  Firebase die anonyme Anmeldung eingeschaltet; damit kann jede Person, die die Web-Adresse der App kennt, die Liste
  der Mitarbeiter mit Namen, E-Mail-Adressen und den Zugangscodes der Links abrufen, und mit einem Zugangscode die
  Selbstreflexion dieser Person öffnen und ändern. Alle Selbstreflexionen sind ebenfalls weiter lesbar.
- Schließen lässt sich das nur mit dem Umbau der Abfragen (Stufe 2, Konzept `ROLLEN-UND-FREIGABEN.md`, Abschnitt 9):
  Der Link führt dann über ein eigenes Dokument je Zugangscode statt über die Suche in der Mitarbeiterliste.
- Eine Führungskraft mit Konto kann über direkte Anfragen weiter Unterlagen fremder Teams lesen und ändern.

### Stufe 1c einspielen (Reihenfolge einhalten, sonst sperrst du Bestandskonten aus)

1. **App live** (dieser Stand auf `main`): Neue Konten gehen nur noch mit Firmen-Adresse und bestätigen sie.
   Bestehende Konten sehen den Hinweis „Bitte bestätige einmalig deine E-Mail-Adresse“ und arbeiten normal weiter.
   Konten ohne Firmen-Adresse sehen ab dann die Seite „Dieses Konto ist nicht freigeschaltet“.
2. **Deine eigene HR-Adresse bestätigen** (Hinweis in der App → „Bestätigungs-Mail senden“ → Link in der E-Mail →
   „Ich habe bestätigt“). Ohne das hast du unter Stufe 1c selbst keinen Zugriff.
3. **Den Führungskräften Bescheid geben**, dass sie den Hinweis einmal durchklicken. Wer bestätigt hat, sieht den
   Hinweis nicht mehr.
4. **Ausnahmen anlegen** für Personen ohne Firmen-Adresse, die weiter arbeiten sollen (Stand der Sicherung vom
   08.11.2026: 6 Konten ohne Firmen-Domain, davon 3 mit `example.com`). Firebase-Konsole → Firestore → Sammlung
   `allowedAccounts` → Dokument-ID = E-Mail-Adresse klein geschrieben, jedes Sonderzeichen durch `_` ersetzt
   (aus `max.muster@web.de` wird `max_muster_web_de`), Feld `email` mit der Adresse (Pflicht, sonst wirkt die Ausnahme
   nicht). Die Person muss ihre Adresse
   ebenfalls bestätigen. Hinweis: Lesen kann die App diese Ausnahmen erst unter Stufe 1c; bis dahin bleibt die
   Sperrseite stehen.
5. **Schalter setzen:** Sammlung `appConfig` → Dokument `access` → Feld `requireVerifiedEmail` = `true` (Typ boolean).
   Er wirkt erst mit den neuen Regeln. Wer dann noch nicht bestätigt hat, sieht von der ersten Minute an die Seite
   „Bitte bestätige deine E-Mail-Adresse“ statt Fehlermeldungen.
6. **Regeln einspielen:** ganzen Inhalt von `tests/rules/vorschlag-1c.rules` in der Konsole einfügen → Veröffentlichen.
7. **Kurz prüfen, nur ansehen:** als Führungskraft anmelden und Team sehen; einen Mitarbeiter-Link ohne Anmeldung öffnen;
   als HR das HR-Dashboard öffnen.

**Zurück:** den Text der vorher eingespielten Fassung einfügen und veröffentlichen, das Feld `requireVerifiedEmail`
auf `false` setzen. Daten werden dabei nie verändert.

**Vorsicht, Selbstregistrierung nicht einfach abschalten.** Der Schalter in der Firebase-Konsole (Authentication →
Einstellungen → Nutzeraktionen) sperrt jedes Anlegen eines Kontos aus dem Browser. Damit ginge „Konto anlegen“ durch HR
nicht mehr, und sehr wahrscheinlich auch kein Mitarbeiter-Link: Er beginnt mit einer Anmeldung ohne Konto, die jedes Mal
ein Anmelde-Konto anlegt. Vorher im Testsystem prüfen.


## Stufe 2: Unterlagen nur für Berechtigte (Vorschlag vom 02.12.2026, freigegeben am 02.12.2026)

Datei: `tests/rules/vorschlag-2.rules`. Geprüft mit `cd tests && npm run rules:2` (direkte Anfragen und alle Tests
der bisherigen App unter diesen Regeln) und mit allen Tests der neuen App unter diesen Regeln.

### Was Stufe 2 schließt

- Eine Führungskraft liest und ändert keine Unterlagen eines fremden Teams mehr, auch nicht über direkte Anfragen.
- Ein Konto ohne Bezug zu einer Unterlage liest und ändert sie nicht.
- Die betroffene Person liest ihre Selbstreflexion, ihre vereinbarten Ziele und ihre **freigegebene** Beurteilung;
  an der Beurteilung ändert sie nur die Kenntnisnahme.
- Löschen nur durch die Führungskraft der Person und HR.

Wer weiterhin alles liest: HR und Personen mit Einladung zur Gehaltsrunde oder zum Ziel-Dashboard (so lädt es die
bisherige App heute).

### Was sich an den Daten ändert

Nichts. Die Regeln stützen sich nur auf Felder, die es schon gibt (`userId`, `managerId`, `employeeId`,
`employeeEmail`, `createdByUid`, `pendingForEmail`, `sharedWithEmployee`) und auf den Mitarbeiter-Eintrag (`userId`,
`sharedWith`, `email`). Der ursprüngliche Plan (ein neues Feld `accessUids` auf jeder alten Unterlage) entfällt.

Stand der Sicherung vom 08.11.2026 (nur Zahlen): 187 Unterlagen, davon 173 mit Besitzer und Mitarbeiter-Eintrag.
14 haben weder Besitzer noch Eintrag; 8 davon bleiben über die verfassende Person oder die genannte Führungskraft
erreichbar, **6 sind unter Stufe 2 nur noch für HR lesbar** (sie stehen schon heute in keiner Team-Übersicht).
6 Unterlagen gehören einer früheren Führungskraft; die heutige Führungskraft erreicht sie über den Eintrag.

### Was offen bleibt (Stufe 2b)

Der Mitarbeiter-Link (anonym) liest weiter die Mitarbeiterliste (Namen, Adressen, Zugangscodes) und alle
Selbstreflexionen und kann Selbstreflexionen ändern. Die bisherige App löst den Link über eine Suche in der
Mitarbeiterliste auf; solange sie läuft, lässt sich das nicht schließen.

### Stufe 2 einspielen

1. Stufe 1c ist eingespielt und alle Schritte dort sind erledigt.
2. Sicherung ziehen.
3. Ganzen Inhalt von `tests/rules/vorschlag-2.rules` in der Konsole einfügen → Veröffentlichen.
4. Prüfen: als Führungskraft das Team sehen und eine Beurteilung öffnen; als zweite Führungskraft prüfen, dass ein
   fremder Bogen nicht öffnet; einen Mitarbeiter-Link öffnen und einen Entwurf speichern; als HR das HR-Dashboard öffnen.

**Zurück:** die vorher eingespielte Fassung einfügen und veröffentlichen. Daten werden dabei nie verändert.

## Stufe 2b: Mitarbeiterliste geschlossen, Link nur für den eigenen Eintrag (Vorschlag vom 02.12.2026)

Datei: `tests/rules/vorschlag-2b.rules`. Geprüft mit `cd tests && npm run rules:2b` und mit allen Tests der neuen App
unter diesen Regeln. **Erst einspielen, wenn die bisherige App abgelöst ist** (Ablösung Stufe 3): Ihr Mitarbeiter-Link
funktioniert unter Stufe 2b nicht mehr.

### Was Stufe 2b schließt

- Die Mitarbeiterliste ist nicht mehr für jede Anmeldung lesbar. Einen Eintrag liest seine Führungskraft, eine
  eingeladene Führungskraft, die Person selbst, HR, Personen mit Einladung zur Gehaltsrunde und der Mitarbeiter-Link
  genau für seinen Eintrag.
- Der Mitarbeiter-Link liest und schreibt nur noch die Selbstreflexion seines Eintrags.

### Wie der Link dann funktioniert (zwei neue Sammlungen, keine Änderung an alten Daten)

- `accessLinks/<Zugangscode>` nennt den Mitarbeiter-Eintrag. Die neue App legt das Dokument beim Anlegen eines
  Mitarbeiters an und zieht es für vorhandene Einträge still nach, sobald die Führungskraft ihr Team oder HR den
  HR-Bereich öffnet (nur im Schreibbetrieb). Der Zugangscode am Eintrag bleibt unverändert.
- `linkSessions/<Sitzung>`: Die Sitzung des Links meldet sich mit ihrem Code an; die Regel prüft, dass Code und
  Eintrag zusammengehören.
- Gibt es zu einem Code noch kein Dokument, nimmt die neue App den bisherigen Weg (Suche in der Liste); der ist nur
  bis Stufe 2 erlaubt.

Stand der Sicherung: 110 Einträge, alle mit Zugangscode, kein Code doppelt.

### Stufe 2b einspielen

1. Bisherige App ist abgelöst; die Links in Einladungen zeigen auf die neue App.
2. HR öffnet in der neuen App einmal den HR-Bereich (zieht alle Zugangs-Links nach). Kontrolle in der Konsole:
   Sammlung `accessLinks` hat so viele Dokumente wie es Einträge mit Zugangscode gibt.
3. Regeln aus `tests/rules/vorschlag-2b.rules` einfügen → Veröffentlichen.
4. Prüfen: einen Mitarbeiter-Link öffnen und einen Entwurf speichern; als Führungskraft das Team sehen.

**Zurück:** Stufe 2 wieder einfügen und veröffentlichen.

### Prüfläufe vom 02.12.2026 (Emulator, Testdaten)

| Lauf | Ergebnis |
|---|---|
| Direkte Anfragen, Stufe 2 und Stufe 2b | alle Erwartungen erfüllt |
| Bisherige App unter Stufe 2 | 172 bestanden, 2 übersprungen, 1 Ausfall (Zeitverhalten beim Anlegen; einzeln dreimal wiederholt: 3 von 3 bestanden) |
| Neue App unter Stufe 2 | 102 bestanden, 1 übersprungen (unbestätigtes Konto, entfällt ab Stufe 1c) |
| Neue App unter Stufe 2b | 102 bestanden, 1 übersprungen |
| Bisherige App ohne Regeln (`npm test`) | 175 bestanden |

`npm run test:web` läuft seit 02.12.2026 unter Stufe 2 (`npm run test:web:2b` unter Stufe 2b). Ohne Regeln schlagen drei
Tests der neuen App fehl, die gerade prüfen, dass die Regeln etwas verbieten (interne Notiz, Jahressperre, Austragen).
