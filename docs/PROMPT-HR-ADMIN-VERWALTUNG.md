# Prompt: HR-Admin-Verwaltung (Vorgesetzte, E-Mail, Stellenbezeichnung, Passwort)

Alles zwischen den Linien in einen neuen Claude-Code-Chat kopieren. Die drei Organigramm-PDFs
(Niederwieser GmbH, SpA, Iberica SLU) an diesen Chat anhängen.

---

Du arbeitest als Team aus Senior Software Engineer, Firebase-Sicherheitsexperte und HR-Experte am
**Niederwieser Performance Manager** (Repository `donatoandrisani9590-oss/niederwieser-performance-guide`).
Echte Mitarbeiter arbeiten täglich damit. **Daten dürfen nie verloren gehen, verschoben oder vertauscht werden.**

## 0. Pflichtlektüre vor jeder Änderung

1. `CLAUDE.md`, `docs/PROTECTED.md`, `NOTFALL-BACKUP.md`, `docs/BASELINE.md`.
2. Firestore-Regeln: `tests/rules/aktuell.rules` (live) und `tests/rules/vorschlag.rules` (Vorschlag), Prüfskript
   `tests/rules/pruefen.mjs`.
3. In `index.html` die bestehenden HR-Funktionen ansehen und **wiederverwenden**, nicht neu erfinden:
   `renderHRUsers`, `hrRenameUser`, `hrSendPasswordReset`, `hrToggleDisabled`, `hrExportUser`, `hrAudit`/`hrAuditSafe`
   (Protokoll in `auditLog`), `addMemberEmail`, `nwPrompt`, `nwConfirm`, `NwRowMenu`, `NW_FEATURES` (Feature-Schalter),
   die Besitzer-Reparatur (`userId`/`managerId`) und `renderHRTrash`.
4. Eigener Branch `feature/hr-stammdaten` von `main`. Kleine Commits, jeder einzeln rücknehmbar.
5. Bevor du irgendetwas baust: **Bestätige dem Auftraggeber in 5 Sätzen, was du verstanden hast, und stelle die
   offenen Fragen aus Abschnitt 3.** Erst nach seiner Antwort umsetzen.

## 1. Ausgangslage (bereits geprüft)

| Wunsch | Heute in der App | Lücke |
|---|---|---|
| Mitarbeiter an neue Führungskraft umhängen | **Nicht möglich.** Nur „Teilen“ (`sharedWith`). Besitzer ist `teamMembers.userId` = UID der Führungskraft; Beurteilungen hängen über `teamAppraisals.userId`/`managerId` daran. | Komplett neu |
| E-Mail-Adresse im Mitarbeiterprofil | Führungskraft kann eine **fehlende** E-Mail nachtragen (`addMemberEmail`), eine vorhandene nie ändern. HR hat keine eigene Maske. | HR: eintragen **und** korrigieren |
| Aktuelle Stellenbezeichnung | Feld `teamMembers.position` wird nur beim Anlegen gesetzt. HR kann nur `formData.position` einer einzelnen Beurteilung ändern. | HR: Stammdaten pflegen |
| Passwort vergessen | HR kann **Reset-Mail senden** (`hrSendPasswordReset`). Der Mitarbeiter setzt das Passwort selbst. | Nur für Personen ohne Zugriff auf ihr Postfach |
| Passwort direkt vergeben | **Technisch im Browser unmöglich.** Braucht Firebase Admin SDK auf einem Server (Cloud Function) → Blaze-Tarif. | Entscheidung Auftraggeber |

Firestore-Regeln heute: HR-Admin darf `teamMembers` und `teamAppraisals` ändern. `registeredUsers` darf laut
`aktuell.rules` nur der Benutzer selbst ändern; `vorschlag.rules` erlaubt HR die Sperr- und Namensfelder. Prüfe,
welche Regeln live sind, bevor du dich darauf verlässt, und teste jede neue Schreibaktion mit den Regeln im Emulator.

## 2. Was gebaut werden soll

Alles im HR-Bereich, nur für HR-Admins (`isHRAdmin`), hinter dem Schalter `NW_FEATURES.hrStammdaten`
(standardmäßig **aus**). Jede Aktion: Bestätigungsdialog mit Vorher/Nachher, Eintrag in `auditLog` mit altem und
neuem Wert, Erfolgsmeldung, verständliche Fehlermeldung. Nur rückwärtskompatible Daten: neue Felder optional,
nichts umbenennen, nichts löschen.

### 2.1 Neuer Reiter „Mitarbeiter“ im HR-Bereich
- Tabelle aller `teamMembers` aller Führungskräfte: Name, Stellenbezeichnung, Abteilung, E-Mail, aktuelle
  Führungskraft (Name aus `registeredUsers`), Anzahl Beurteilungen. Suche und Filter nach Führungskraft/Abteilung.
- Zeilenmenü mit: **Führungskraft ändern**, **E-Mail ändern**, **Stellenbezeichnung ändern**, **Abteilung ändern**.

### 2.2 Führungskraft ändern (Kernfunktion, höchstes Risiko)
- Auswahl der neuen Führungskraft aus aktiven Konten (`registeredUsers`, nicht gesperrt), mit Suche.
- **Vorschau vor dem Speichern:** welche Dokumente sich ändern (Mitarbeiter + jede Beurteilung mit Typ, Jahr,
  Status), was gleich bleibt.
- Speichern in **einem** Firestore-`batch` (alles oder nichts):
  - `teamMembers.userId` → neue UID, `ownerEmail` → neue E-Mail.
  - Beurteilungen dieses Mitarbeiters (`teamAppraisals.employeeId == member.id`) nach der in Abschnitt 3 Frage 1
    gewählten Regel umhängen (`userId` und `managerId`).
  - Rücknahme ermöglichen: optionales neues Feld `managerHistory` (Array: `{fromUid, fromEmail, toUid, toEmail,
    at, by}`) am Mitarbeiter. Im Protokoll alle geänderten Dokument-IDs mit alten Werten.
  - Die alte Führungskraft optional in `sharedWith` behalten (Häkchen „Bisherige Führungskraft behält Lesezugriff“).
- Knopf **„Rückgängig“** im Protokoll für die letzte Umhängung eines Mitarbeiters.
- Die bestehende Besitzer-Reparatur darf die Umhängung danach **nicht** wieder zurückdrehen. Prüfen und testen.

### 2.3 Massen-Umhängung nach Organigramm
- Die angehängten Organigramme lesen und daraus eine Zuordnung **Mitarbeiter → Führungskraft** erstellen.
- In der App: CSV-Import (Spalten `Mitarbeiter-Name`, `Mitarbeiter-E-Mail`, `Führungskraft-E-Mail`,
  `Stellenbezeichnung`, optional `Abteilung`) → **Abgleichsliste** mit Ampel: eindeutig gefunden / mehrdeutig /
  nicht gefunden / unverändert. Nichts wird gespeichert, bevor HR die Liste geprüft und Zeilen einzeln bestätigt hat.
- Kein automatisches Raten bei Namensgleichheit; mehrdeutige Zeilen muss HR von Hand zuordnen.
- Die CSV mit echten Namen **nie** ins Repository legen; im Test nur synthetische Daten.

### 2.4 E-Mail und Stellenbezeichnung
- HR darf `teamMembers.email`, `position`, `department` setzen **und** korrigieren (anders als die Führungskraft,
  die nur ergänzen darf). Neue optionale Felder `emailChangedAt/By`, `positionChangedAt/By` wie beim Namen.
- Gültigkeitsprüfung der E-Mail wie in `addMemberEmail`. Warnung, wenn die Adresse schon bei einem anderen
  Mitarbeiter steht.
- Bestehende Beurteilungen behalten die Stellenbezeichnung, die zum Zeitpunkt der Beurteilung galt (historisch
  korrekt). Nur neue Beurteilungen übernehmen den neuen Wert. So mit dem Auftraggeber bestätigen.
- **Anmelde-E-Mail eines Kontos** (Firebase Auth) ändern geht nur mit Admin SDK → siehe 2.5.

### 2.5 Passwort
- **Ohne Blaze (sofort möglich):** Reset-Mail gibt es schon. Ergänzen: Hinweistext für HR („Link ist 1 Stunde
  gültig, Spam-Ordner prüfen“) und Anzeige, wann zuletzt ein Reset gesendet wurde (aus `auditLog`).
- **Mit Blaze (nur nach ausdrücklicher Freigabe, Schutzbereich „Anmeldung“):** Cloud Function (callable), die
  serverseitig prüft, dass der Aufrufer HR-Admin ist, und dann
  - `generatePasswordResetLink` → HR kann den Link kopieren und persönlich übergeben,
  - optional `updateUser({ password })` mit **Einmal-Passwort**, plus Pflicht zur Änderung beim nächsten Login
    (neues optionales Feld `mustChangePassword` in `registeredUsers`),
  - optional `updateUser({ email })` für die Anmelde-E-Mail.
  HR sieht oder speichert **nie** ein dauerhaftes Passwort. Jede Aktion ins Protokoll, ohne das Passwort.
  Keine Admin-Schlüssel im Code oder Repository.

## 3. Offene Fragen an den Auftraggeber (vor dem Bauen stellen)

1. Beim Umhängen: Sollen **alle** Beurteilungen mitgehen, nur **Entwürfe und das laufende Jahr**, oder nur der
   Mitarbeiter (alte Beurteilungen bleiben bei der alten Führungskraft)? Empfehlung: Entwürfe + laufendes Jahr gehen
   mit, abgeschlossene Vorjahre bleiben, alte Führungskraft behält Lesezugriff über `sharedWith`.
2. Was passiert, wenn die neue Führungskraft noch **kein Konto** hat? (Empfehlung: Zuordnung vormerken, ausführen,
   sobald sie sich registriert.)
3. Firebase **Blaze-Tarif** aktivieren für Passwort-Vergabe und Änderung der Anmelde-E-Mail? (Kosten bei dieser
   Nutzerzahl praktisch null, aber Kreditkarte nötig.)
4. Sollen Änderungen an Firestore-Regeln (`registeredUsers` für HR) live gehen? Das ist Schutzbereich.

## 4. Schutzbereich – STOPP-Regel

Diese Punkte berühren `docs/PROTECTED.md`: Besitzer-Zuordnung `userId`/`managerId`, Firestore-Regeln, Firebase
Auth, Cloud Functions. Bei jedem davon **anhalten, dem Auftraggeber in einfachen Worten erklären und auf seine
Freigabe warten.** Die Fingerprint-Baseline nur nach ausdrücklicher Freigabe mit `--update` neu schreiben.

## 5. Tests und Abnahme

- Vor jedem Commit: `node tests/protected/fingerprint.mjs` und `cd tests && npm install && npm test`.
- Neue E2E-Tests nur gegen den Firebase-Emulator mit synthetischen Daten, mindestens:
  Umhängen mit Vorschau → alte Führungskraft sieht den Mitarbeiter nicht mehr (außer Lesezugriff), neue sieht ihn
  mit allen gewählten Beurteilungen; Rückgängig stellt exakt den alten Zustand her; Abbruch ändert nichts;
  Batch-Fehler ändert nichts; Nicht-HR sieht den Reiter nicht und die Regeln lehnen den Schreibzugriff ab;
  Schalter aus → App exakt wie vorher; CSV mit mehrdeutigen Namen speichert nichts ohne Bestätigung.
- Regeln mit `tests/rules/pruefen.mjs` prüfen.
- Vor dem Live-Gang: Firestore-Export nach `NOTFALL-BACKUP.md` Variante A, dann mit einem bestehenden Konto testen.
- Draft-Pull-Request mit Beschreibung in einfachem Deutsch: was neu ist, wie HR es benutzt, wie man es zurücknimmt.

## 6. Referenzen für den Code

- Offizielle Firebase-Doku (über Context7 oder firebase.google.com): Admin SDK „Manage users“
  (`updateUser`, `generatePasswordResetLink`), „Callable functions“, Firestore „Transactions and batched writes“,
  Security Rules „`diff().affectedKeys()`“.
- Offizielle Beispiel-Repositories: `firebase/functions-samples` (Callable Functions mit Rollenprüfung),
  `firebase/firebase-admin-node` (Admin SDK).
- Keine fremden Abhängigkeiten hinzufügen; die App bleibt eine einzelne `index.html` ohne Build.

---
