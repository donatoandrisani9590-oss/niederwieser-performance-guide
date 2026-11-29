# Firestore-Regeln: Befund und Vorschlag (Stufe 1)

Stand 23.11.2026. Grundlage: die in der Firebase-Konsole eingespielten Regeln, Kopie in `tests/rules/aktuell.rules`.
**Was ist live?** Seit 23.11.2026 die Fassung `tests/rules/eingespielt-2026-11-23.rules` (Stufe 1).
**Nächste Fassung:** `tests/rules/vorschlag.rules` (Stufe 1b, noch nicht eingespielt, Änderungen siehe Kopf der Datei).
**Danach:** `tests/rules/vorschlag-1c.rules` (Stufe 1c, Konten nur mit bestätigter Firmen-Adresse; Abschnitt unten).
**Vor dem 23.11.2026:** `tests/rules/aktuell.rules` (alte Regeln, nur zum Vergleich).

## Befund der aktuellen Regeln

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

Datei: `tests/rules/vorschlag-1c.rules`. Geprüft mit `cd tests && npm run rules:1c` (66 direkte Anfragen und alle
App-Tests unter diesen Regeln, nur Emulator und Testdaten).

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
   (aus `max.muster@web.de` wird `max_muster_web_de`), Feld `email` mit der Adresse. Die Person muss ihre Adresse
   ebenfalls bestätigen. Hinweis: Lesen kann die App diese Ausnahmen erst unter Stufe 1c; bis dahin bleibt die
   Sperrseite stehen.
5. **Regeln einspielen:** ganzen Inhalt von `tests/rules/vorschlag-1c.rules` in der Konsole einfügen → Veröffentlichen.
6. **Schalter setzen:** Sammlung `appConfig` → Dokument `access` → Feld `requireVerifiedEmail` = `true` (Typ boolean).
   Wer dann noch nicht bestätigt hat, sieht statt Fehlermeldungen die Seite „Bitte bestätige deine E-Mail-Adresse“.
7. **Kurz prüfen:** als Führungskraft anmelden und Team sehen; einen Mitarbeiter-Link öffnen und einen Entwurf speichern;
   als HR das HR-Dashboard öffnen.

**Zurück:** den Text der vorher eingespielten Fassung einfügen und veröffentlichen, das Feld `requireVerifiedEmail`
auf `false` setzen. Daten werden dabei nie verändert.

**Stärkere Alternative, jederzeit zusätzlich möglich:** In der Firebase-Konsole unter Authentication → Einstellungen →
Nutzeraktionen die Selbstregistrierung abschalten. Dann legt nur noch HR Konten an.

