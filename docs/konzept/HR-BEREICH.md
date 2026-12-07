# HR-Bereich neu: Konzept

Stand 07.12.2026. Grundlage: neue App (web/), Branch claude/gifted-planck-ttiz4v, Stand 7f79cfc, dazu die Funktion „Neues Passwort vergeben“ (Etappe 0). Ein Konzept, umgesetzt ist noch nichts. Diese Fassung ist gegen den Code geprüft und nach der Mängelliste vom selben Tag überarbeitet.

## 1. Worum es geht

Der HR-Bereich besteht aus /hr und neun Unterseiten, erreichbar über drei Navigationsmuster: Werkzeug-Karten auf /hr, die Unter-Navigation „HR-Bereiche“ nur auf den Unterseiten und am Handy die Schublade „Mehr“. /hr selbst ist ein langer Schlauch mit acht Blöcken, von den Werkzeug-Karten über „Jahr abschließen“ bis zur Unterlagen-Tabelle.

Wer welches Team führt, steht an vier Stellen: im Stand je Führungskraft auf /hr, in „Teams der Führungskräfte“, in der Team-Zahl unter „Benutzer“ und in der Rolle, die die Anmeldung vergibt. Gezählt wird auf zwei Arten (nur das eigene Team oder eigenes plus geteiltes Team), und die Konten-Listen sind verschieden gefiltert: Teams und Berichtslinien blenden gesperrte Konten aus (`TeamsScreen.tsx:35`), der Stand je Führungskraft nicht.

Den Stand je Person (Selbstreflexion, Beurteilung, Gespräch, Zielvereinbarung) sieht HR nur einzeln in der Akte. Der Name einer Führungskraft im Stand führt nirgendwohin, Gespräche fehlen im HR-Überblick ganz. Dazu gelten zwei Fristregeln nebeneinander: Die Team-Übersicht rechnet die Selbstreflexion seit 04.12.2026 vom Gesprächstermin aus (U07b, U07c), der HR-Stand und die Erinnerung noch mit dem 30.11. (`hrView.ts:16-19`, `106`).

„Benutzer“ zeigt nur Konten, „Zugänge vorbereiten“ nur Mitarbeiter-Einträge. Die Verknüpfung über die Adresse gibt es schon (`accessRows`, `web/src/domain/access.ts:25-37`), sie ist aber nur auf /hr/zugaenge zu sehen. Teilen, Zuordnen und Konto anlegen gibt es doppelt, mit ähnlichen Wörtern für verschiedene Dinge. Für ein neues Passwort musste HR Adresse und Namen in einen eigenen Kasten tippen, und das Protokoll zeigt gerade die Passwort-Aktionen nur als rohe Kennung. Die einzige Einstellung, die Jahressperre, steckt mitten in der Alltagsübersicht.

**Ziel:** HR sieht morgens in einer Minute, wo die Jahresrunde hakt, und erledigt die häufigsten Handgriffe in höchstens drei Klicks: neues Passwort, Person umhängen, Führungskraft erinnern.

**Grundsätze:**
- Keine Funktion fällt weg. Jede alte Adresse öffnet weiter ihre Seite.
- Überblicke werden aus vorhandenen Daten berechnet.
- Anmeldung, Rollen und die bisherige App bleiben unberührt.
- Server-Routen: Die einzige Änderung ist das zusätzliche, optionale Feld `password` in `POST /api/konten/zugang` (Etappe 0, Auftrag vom 07.12.2026). Jede weitere Änderung an Request- oder Response-Formaten gehört zum Schutzbereich und kommt nur nach Freigabe (Etappe 9).
- Mit ausgeschaltetem Schalter bleibt alles wie heute, bis auf die kleinen Anzeige-Verbesserungen der Etappen 1 bis 3 (Abschnitt 9 nennt sie und die betroffenen Tests).

## 2. Neue Struktur auf einen Blick

| Bereich | Seiten | Wie oft |
|---|---|---|
| Überblick | /hr selbst | täglich |
| Führung und Teams | Teams der Führungskräfte, Berichtslinien | täglich |
| Personen und Konten | Benutzer, Zugänge vorbereiten | wöchentlich |
| Auswerten und nachvollziehen | Auswertungen, Protokoll, Versionen | bei Bedarf |
| Daten und Einstellungen | Sicherung, Papierkorb, Einstellungen (neu) | selten |

Quelle bleibt `web/src/features/shell/nav.ts`:
- `hrPages(t)` bleibt für Schalter aus unverändert (drei Gruppen, 9 Einträge).
- Neu ist die Variante `hrPages(t, hr2)` mit den vier Gruppen unter dem Überblick (10 Einträge, mit Einstellungen). Beide Varianten bekommen Unit-Tests.
- Der Überblick (/hr) ist kein Eintrag in `hrPages`. Zu ihm führen der Hauptpunkt „HR“ und der Wegweiser. So entsteht kein zweites `aria-current` (`isCurrent`, `nav.ts:41`, vergleicht mit Präfix). Sollte /hr später doch in die Liste kommen, gilt für ihn nur der genaue Vergleich.
- Die Seitennamen bleiben. Mit Schalter heißt die Karte „Sicherung laden“ wie in der Seitenleiste „Sicherung“.
- „Auswerten und nachvollziehen“ gibt es schon (`toolGroups.analyse`). „Führung und Teams“, „Personen und Konten“ und „Daten und Einstellungen“ sind neue Texte in de, it und en.

**Am Rechner:** Hauptpunkt „HR“ bleibt. Auf /hr bleiben die Werkzeug-Karten die Navigation, auf den Unterseiten die Unter-Navigation „HR-Bereiche“ (wie heute, `showHrAreas`). So steht auf keiner Seite dieselbe Navigation doppelt. Mit Schalter stehen die Karten als kompakter Block direkt unter dem Kopf. Sie erscheinen sofort, nicht erst nach dem Laden (`HrScreen.tsx:152-163`). Der Knopf „Sicherung erstellen“ bleibt bei den Karten (`hr-tools`) und kommt zusätzlich auf /hr/sicherung. Aus Bogen oder Akte führt „Zurück“ wieder nach HR statt nach /team, wenn man von HR kam; gemerkt nur im Arbeitsspeicher wie in `state/teamNav.ts`, ohne neuen Browser-Schlüssel.

**Am Handy:** Die untere Leiste bleibt. „Mehr“ zeigt wie heute auf den Unterseiten die HR-Bereiche, auf /hr stehen die Karten. Die Kopfzeile zeigt den Seitennamen statt nur „HR“. Breite Tabellen werden unter 768 px zu Karten, Filter mit vielen Stufen zu einer Auswahlliste. Ab 320 px kein waagerechtes Scrollen.

| Heute | Bereich | Was sich ändert |
|---|---|---|
| /hr | Überblick | kürzer; Reiter „Überblick“ und „Unterlagen“; #hr-stand bleibt (Block „Braucht Aufmerksamkeit“), #hr-unterlagen und #hr-freigabe öffnen den Reiter Unterlagen |
| /hr/auswertungen | Auswerten und nachvollziehen | bekommt die KI-Rückmeldungen von /hr |
| /hr/teams | Führung und Teams | wird der Führungskräfte-Überblick, mit ?fk= und ?jahr= |
| /hr/zuordnung | Führung und Teams | Filter aus der Adresse (nur Kennungen), Ansicht „nach Führungskraft“ |
| /hr/benutzer | Personen und Konten | eine Zeile je Person; alle heutigen Spalten, Sortierungen, Filter und Aktionen bleiben |
| /hr/zugaenge | Personen und Konten | bleibt für Sammel-Anlegen und Einladen |
| /hr/protokoll | Auswerten und nachvollziehen | lesbare Texte, Namen statt Kennungen |
| /hr/versionen | Auswerten und nachvollziehen | Jahr, Suche, Link zum Bogen |
| /hr/sicherung | Daten und Einstellungen | Erstellen und Laden an einem Ort |
| /hr/papierkorb | Daten und Einstellungen | Art und Jahr der Unterlage (wo gespeichert), Suche |
| neu: /hr/einstellungen | Daten und Einstellungen | Jahressperre, Fristen und Systemstand |

Weiterleitungen braucht es nicht: Alle Seiten bleiben, wo sie sind. Neu ist nur die Route /hr/einstellungen.

## 3. Startseite HR „Überblick“

```
HR · Überblick                  Jahr [2026 v]   Jahr 2026 offen · Einstellungen >
Werkzeuge: [Teams] [Berichtslinien] [Benutzer] [Zugänge] ... [Sicherung erstellen]  (hr-tools)
[Überblick] [Unterlagen]
[Selbstreflexion 41/58] [Beurteilung 22/58, 9 Entwurf] [Gespräch 18/58]
[Ziele 2027 12/58] [Freigegeben 15/22] [Kenntnis genommen 10/15]

Braucht Aufmerksamkeit                                              (#hr-stand)
  Führungskraft A   Überfällig: Beurteilung bei 3 Personen      [Team >] [Erinnern]
  Führungskraft B   Frist naht: Beurteilung in 9 Tagen          [Team >]
  Führungskraft C   Konto gesperrt, 4 Personen im Team          [Team >]
  Zu klären: 2 Adressen doppelt > Berichtslinien · 1 ohne Führungskraft > Berichtslinien
             3 Passwort nicht geändert > Benutzer · 5 ohne Konto > Benutzer (nur mit Server-Liste)
Zuletzt passiert (5 Einträge, mit Namen)   > Protokoll
```

- **Oben:** Jahresleiste, Stand des Jahres, Werkzeug-Karten. Ein Hinweis erscheint nur, wenn etwas nicht stimmt (Leseprobe, Server-Teil nicht bereit).
- **Kennzahlen je Schritt** nach festen Zählregeln (Tabelle unter dieser Liste); jede Person zählt einmal, geteilte Mitarbeiter nicht doppelt. Jede Kachel öffnet den Führungskräfte-Überblick, gefiltert auf diesen Schritt. Die bisherigen Kennzahlen (`hr-kpis`) bleiben im Reiter Unterlagen.
- **Braucht Aufmerksamkeit:** Führungskräfte mit dem Stand „Überfällig“ oder „Frist naht“ (Regeln in Abschnitt 4), dazu solche mit gesperrtem oder ohne Konto; die mit den meisten Überfälligen zuerst. Darunter die Klärfälle mit gefiltertem Sprung, in der Adresse nur Kennungen. Der heutige Hinweis auf doppelte Adressen (`hr-dup-mails`) wird zu diesem Klärfall-Eintrag, der Anker bleibt.
- **Erinnern** wie heute (Outlook-Entwurf, mailto, Kopieren). Der Knopf erscheint wie heute, wenn `managerRows` für diese Führungskraft Überfälliges meldet. Der Text bleibt unverändert (`reminderText`, kennt kein Gespräch) und nennt die Frist, auf die er sich bezieht. Bis Entscheidung 3 ist das bei der Selbstreflexion der 30.11.; der Text kann also Personen nennen, die im Stand noch „Im Plan“ sind.
- **App-Startseite (/):** Mit Schalter zählt der Kasten „Überfällig in der Jahresrunde“ (`HrOverdue.tsx`) nach derselben Regel wie „Braucht Aufmerksamkeit“; seine Links bleiben `/hr#hr-stand`. Mit Schalter aus bleibt er bei `managerRows`.
- **Stand je Führungskraft (`hr-process`):** Mit Schalter aus wie heute, ab Etappe 2 mit verlinkten Namen. Mit Schalter ersetzt ihn der Führungskräfte-Überblick auf /hr/teams. So stehen die neuen Kacheln und die alte Tabelle nie gleichzeitig auf einer Seite. Was die Tabelle heute zeigt (Zahlen je Führungskraft, offene Namen, Erinnern, gleiche Namen mit Adresse darunter), steht dort.
- **Jahr abschließen:** Mit Schalter in der Kopfzeile („Jahr 2026 offen“) mit demselben Dialog (`year-lock`) und zusätzlich auf Einstellungen. Erst nach Freigabe bleibt auf /hr nur ein Hinweis mit Link.
- **Zuletzt passiert** liest nur die letzten 5 Protokolleinträge; die Namen kommen aus den schon geladenen Konten und Mitarbeitern.
- **Reiter Unterlagen:** die heutige Tabelle (`hr-docs`) mit allen Filtern (`#hr-search`, `#hr-kind`, `#hr-status`), CSV, Drucken, Papierkorb und Sammel-Freigabe (`hr-bulk`), neu mit Filter „Führungskraft“. Das CSV-Format bleibt unverändert.

**Zählregeln der Kacheln** (gelten auch für die Spalten in Abschnitt 4):

| Kachel | zählt als erledigt | zählt als begonnen |
|---|---|---|
| Selbstreflexion | `isSelfSubmitted` (`web/src/domain/selfDoc.ts:155`: `completed` oder `submitted_self`) oder PDF | digitale Selbstreflexion vorhanden, nicht abgeschickt |
| Beurteilung | `completed` oder PDF (wie `done`, `hrView.ts:87`) | vorhanden, nicht erledigt (Entwurf) |
| Gespräch | `meetingDone` | Termin eingetragen (`scheduledAt`) |
| Ziele Folgejahr | `completed` oder PDF | vorhanden, nicht erledigt (Entwurf) |
| Freigegeben | abgeschlossene Beurteilung mit `sharedWithEmployee` (wie `personFile.ts`) | |
| Kenntnis genommen | freigegeben und `employeeAcknowledgedAt` gesetzt | |

Gegenüber `managerRows` weicht nur die Selbstreflexion mit `submitted_self` ab (Entscheidung 2). Gegenüber der Team-Liste (`isFinished`, `teamView.ts:9-15`: alles außer Entwurf gilt als fertig) ergeben die Regeln bei den heute vorkommenden Werten (`draft`, `completed`, PDF) dasselbe; ein Unit-Test hält das fest.

## 4. Führungskräfte-Überblick (/hr/teams)

```
Führungskraft       Team     Selbstr. Beurt.     Gespräch Ziele Freigabe Stand
Führungskraft A     8 + 2 g  6/8      3/8 (2 E)  2/8      0/8   1/8      Überfällig (3)            [Team >] [Erinnern]
Führungskraft B     5        5/5      5/5        4/5      2/5   3/5      Frist naht (9 Tage)       [Team >]
Führungskraft C     4        4/4      1/4        0/4      0/4   0/4      Im Plan · Konto gesperrt  [Team >]
Ohne Führungskraft  1        0/1      0/1        0/1      0/1   0/1                                [Berichtslinien >]
```

- **Wer in der Liste steht:** alle verschiedenen `userId` aus teamMembers, so gruppiert wie in `managerRows` (`hrView.ts:94-101`), dazu Konten, die nur geteilte Mitarbeiter haben (Adresse in `sharedWith`). Die Liste beruht nicht auf Konten oder `#teams-manager`, denn dort fehlen gesperrte Konten und Führungskräfte ohne Eintrag in registeredUsers. Name wie in `managerRows`: aus dem Konto, sonst aus einer Unterlage (`managerName`), sonst die Adresse am Eintrag. Kennzeichen „Konto gesperrt“ oder „ohne Konto“. Einträge ohne Führungskraft stehen als eigene Zeile und führen nach `/hr/zuordnung?ohne=1`.
- „8 + 2 g“: 8 eigene, 2 geteilte Mitarbeiter. „(2 E)“: davon 2 als Entwurf begonnen.
- Suche, Filter, Sortierköpfe, CSV. Filter: Alle; Hängt (Stand „Überfällig“ oder „Frist naht“); Überfällig; Schritt offen (Auswahl eines Schritts, zeigt Führungskräfte mit Personen, bei denen dieser Schritt nicht erledigt ist).
- Umschalter „Alle Personen“: dieselben Spalten je Person über alle Teams. So findet HR etwa alle offenen Gespräche auf einen Blick.

**Team einer Führungskraft** (`/hr/teams?fk=<uid>&jahr=2026`):

```
Führungskraft A · 8 eigene, 2 geteilt · Überfällig    [Führungskraft v] Jahr [2026 v]
Filter: [Alle 10] [Hängt 4] [Liegt bei Mitarbeiter 2] [Liegt bei Führungskraft 3] [Fertig 3]
Person (Akte)  Selbstr.    Beurteilung        Gespräch      Ziele 2027  Abschluss      Nächster Schritt
Person B       abgeschickt Entwurf seit 41 T  Termin 12.01. offen       offen          Beurteilung abschließen
Person D (g)   abgeschickt abgeschlossen      geführt       vereinbart  gelesen 14.02. erledigt
[CSV dieses Teams]      Bestehenden Mitarbeiter dazunehmen (wie heute)
```

- Der Name führt in die Akte (`/team/akte?m=<id>`). Eine Plakette führt nur in eine vorhandene Unterlage: Beurteilung und Ziele über `formHref` immer mit Dokument-Kennung, die Selbstreflexion in die Lese-Ansicht `/team/selbst`. Offene Zellen und „Nächster Schritt“ sind reiner Text ohne Link. Grund: Ohne Kennung öffnet `formHref` einen neuen Bogen (`teamView.ts:33-35`, ebenso `nextTarget`, `teamView.ts:52-58`), und beim Speichern würde HR Besitzer der Unterlage (`useFormContext.ts:51`, `domain/documents.ts:279-280`). Ein E2E-Test prüft, dass die Ansicht keinen Link auf /team/beurteilung oder /team/ziele ohne `&id=` enthält. Es entstehen keine neuen Bögen und keine zusätzlichen Rechte.
- Je Person „Umhängen“ (Dialog „Neu zuordnen“ der Berichtslinien mit Grund und „Zugriff behalten“, nach Etappe 3b), bei geteilten „Teilen beenden“ (wie heute).
- Führungskraft, Jahr und Filter stehen in der Adresse, nur als Kennung, nie als Name oder E-Mail-Adresse.
- `#teams-manager` bleibt, vorbelegt aus der Adresse; Führungskräfte oben, übrige Konten darunter (für „Dazunehmen“). Gehört die Kennung zu keinem aktiven Konto, zeigt die Ansicht das Team trotzdem aus teamMembers, mit Hinweis; „Dazunehmen“ gibt es dann nicht (wie heute).
- „Dazunehmen“ bleibt wie heute (`TeamsScreen.tsx:62`, ohne Grund).
- Die Filterleiste wird unter 768 px zur Auswahlliste.
- Status immer als Wort und Zeichen, nie nur als Farbe, in den vorhandenen Tönen ok, warn, danger.

**Stand (Vorschlag, Entscheidungen 3 und 4):** je Person aus dem nächsten Schritt, genau wie in der Team-Liste der Führungskraft: `shownDue(nextStep(s), year, now, s.scheduledAt)` (`hrView.ts:63-71`). So sieht HR dieselbe Frist wie die Führungskraft.
- **Überfällig** (Ton danger, Warnzeichen): `shownDue` meldet die Frist als überschritten.
- **Frist naht** (Ton warn, Uhr): Frist in höchstens 14 Tagen, oder ein Entwurf ruht seit mehr als 30 Tagen. „Ruht“ misst ab dem späteren Datum von `lastEditedAt` und `updatedAt`, sonst ab `createdAt`. Bei der Selbstreflexion meldet `shownDue` eine Frist erst ab dem Fälligkeitstag (2 Tage vor dem Termin, U07b); „Frist naht“ erscheint dort also erst an diesem Tag.
- **Im Plan** (Ton ok, Haken): sonst. **Erledigt** (Ton ok, Haken): nächster Schritt `done`.
- Eine Führungskraft trägt den schlechtesten Stand ihres eigenen Teams.
- `managerRows().overdue` (Frist der Selbstreflexion 30.11.) dient nur noch dem Knopf „Erinnern“, bis Entscheidung 3 fällt.

| Was | Vorhandene Quelle |
|---|---|
| Laden | `useHrData`: teamMembers, teamAppraisals, registeredUsers (`web/src/data/hr.ts`) |
| Wer gehört zu wem | `teamMembers.userId`, `ownerEmail`, `sharedWith`; heute `ownOf`/`sharedFor` in `web/src/features/hr/TeamsScreen.tsx`; Liste der Führungskräfte wie `managerRows` (`hrView.ts:94-101`) |
| Stand je Person | `memberStatus` (`web/src/domain/placement.ts:105-137`): Selbstreflexion, Beurteilung, Ziele Folgejahr, `meetingDone`, `scheduledAt` |
| erledigt, begonnen | Zählregeln aus Abschnitt 3 (`isSelfSubmitted`, `completed` oder PDF, `cellState`) |
| Nächster Schritt | `nextStep` (`teamView.ts:17-26`), nur als Text |
| Link zur Unterlage | `formHref` nur mit Dokument-Kennung (`teamView.ts:33-35`) |
| Freigabe, Kenntnisnahme | `sharedWithEmployee`, `sharedWithEmployeeAt`, `sharedRevokedAt`, `employeeAcknowledgedAt` (wie `web/src/domain/personFile.ts`) |
| Fristen, Stand | `shownDue`, `dueInfo` (`web/src/domain/hrView.ts`) |
| Erinnern | `managerRows().overdue`, `reminderText` (`hrView.ts`), `openOutlookDraft` (`web/src/features/common/outlook.ts`) |
| Jahressperre | `useClosedYears` (`web/src/data/notes.ts`) |
| Export | `csvCell` (Schutz gegen Excel-Formeln); neues Format nur hierfür, ohne Noten |

Neu ist nur eine Datei mit reinen Rechenfunktionen (`web/src/domain/hrLeaders.ts`) samt Unit-Tests. `managerRows`, `dueDates`, `shownDue` und `nextStep` bleiben unverändert.

## 5. Personen & Konten (/hr/benutzer)

Heute zeigt „Benutzer“ nur Konten (registeredUsers und die Kontenliste des Servers) und „Zugänge vorbereiten“ nur Mitarbeiter-Einträge. Die Verknüpfung über die Adresse gibt es schon in `accessRows` (`web/src/domain/access.ts:25-37`): Sie erkennt fehlende Adresse, Konflikt, fremde Adresse und vorhandenes Konto. Künftig zeigt /hr/benutzer **eine Zeile je Person** und baut genau darauf auf. Zugeordnet wird über die Adresse, unabhängig davon, ob sie bestätigt ist (anders als „Mein Bereich“, das nur bestätigte Adressen nimmt und bei Konflikt alles weglässt, `myArea.ts:38-41`).

```
Name      E-Mail   Rolle          Führungskraft    Team       Registriert  Stand
Person A  (Adr.)   keine          Führungskraft B  keins      03.12.2026   Aktiv · Passwort nicht geändert   [Aktionen v]
Person C  (Adr.)   keine          Führungskraft B  keins      (leer)       Kein Konto                        [Konto mit Passwort anlegen]
Person E  (Adr.)   Führungskraft  keine            4 + 1 g >  12.05.2024   Aktiv · Aus der bisherigen App    [Aktionen v]
Person F  (Adr.)   keine          Führungskraft B  keins      (leer)       Klärfall: Adresse doppelt         [Berichtslinien >]
```

**Regeln für die Zeilen:**
- Konto mit einem Mitarbeiter-Eintrag: eine Zeile.
- Konto mit mehreren Einträgen gleichen Namens (Doppelte, etwa bei zwei Führungskräften): eine Zeile; die Spalte Führungskraft nennt alle, dazu der Hinweis „2 Einträge“ mit Sprung nach `/hr/zuordnung?doppelt=1`.
- Konflikt (gleiche Adresse, verschiedene Namen): je Eintrag eine Klärfall-Zeile, ohne Konto-Aktion, mit Sprung nach `/hr/zuordnung?m=<id>`.
- Fremde Adresse (keine Firmen-Adresse): Hinweis, ohne Konto-Aktion.
- Eintrag ohne Adresse: „Keine Adresse“; „Adresse ergänzen“ führt nach /hr/zugaenge (Vorschlag nach Firmenmuster wie heute).
- Konto ohne Eintrag: Stand „Kein Profil“.
- „Konto mit Passwort anlegen“ nur beim Status `ready` aus `accessRows`. Fremde Adressen lehnt der Server schon ab (`web/src/server/accountRules.ts:45`), einen Adress-Konflikt prüft die Route `zugang` nicht, weil sie teamMembers nicht liest. Die Oberfläche sperrt die Aktion deshalb; eine zusätzliche Prüfung im Server wäre eine Änderung an der Route (Entscheidung 11).
- Schlüssel einer Zeile (für `?p=` und intern): die uid, ohne Konto `m:<memberId>`. Test-Anker: `data-user` bleibt die Adresse (wie heute, `UsersScreen.tsx:139`); Zeilen ohne Konto tragen `data-member=<id>`.
- „Ohne Konto“ lässt sich nur mit der Kontenliste des Servers verlässlich sagen: Konten aus der bisherigen App ohne Eintrag in registeredUsers kennt nur sie, und sie lädt nur bei bereitem Server-Teil und nicht in der Leseprobe (`UsersScreen.tsx:52`, `55`, `63`). Ohne sie sind Filter und Zahl ausgeblendet, mit Hinweis. Dasselbe gilt für „Adresse nicht bestätigt“.

**Was bleibt (nichts fällt weg):** die Spalten E-Mail, Rolle und Registriert; die Sortierung nach Name, Rolle, Team und Registriert (`benutzer.spec.mjs:149-176`); der Hinweis „Aus der bisherigen App“; der Sammel-Knopf „Alle n Firmen-Adressen bestätigen“ (`verify-all`, `UsersScreen.tsx:124`, Rundgang `tours.ts:22`); die Filter „Mit Team“, „Ohne Team“ und „Gesperrt“. Neu kommt die Spalte Führungskraft dazu; „Profil“ steht im Stand und in der Personenkarte.

**Team und Rolle:** Die Team-Spalte zeigt „eigene + geteilte“ aus einem eigenen Anzeige-Feld. `userRows.team` bleibt unverändert (nur eigenes Team): Daran hängen die Rollen-Anzeige (`domain/users.ts:16-17`), die Filter „Mit Team“ und „Ohne Team“ und die Lösch-Sperre (`UsersScreen.tsx:189`). Der neue Filter „Führungskräfte“ rechnet wie die Anmeldung: eigenes oder geteiltes Team (`auth.tsx:72-73`, `97`).

**Filter** (als Auswahlliste, passt ab 320 px): Alle, Mit Team, Ohne Team, Gesperrt (alle wie heute), Führungskräfte, Ohne Konto, Konto ohne Profil, Passwort nicht geändert, Adresse nicht bestätigt, Klärfall.

**Aktionen je Zeile** (alle bisherigen bleiben):
- **Neues Passwort vergeben** (Etappe 0): erzeugt oder von HR festgelegt, Wechsel bei der nächsten Anmeldung, Anzeige einmalig mit Kopieren und fertigem Mail-Text. Drei Klicks: Aktionen, „Neues Passwort vergeben“, „Passwort setzen“ (`UsersScreen.tsx:146`, `NewPassword.tsx:56`). Die Aktion gibt es nur bei bereitem Server-Teil, nicht in der Leseprobe, nicht für das eigene und nicht für HR-Konten (`UsersScreen.tsx:52`, `96`); sonst erklärt ein Hinweis, warum sie fehlt.
- **Passwort-Reset senden** (Mail mit Link), mit einem Satz zum Unterschied.
- **Umhängen**, **Teilen** und **Stammdaten korrigieren** öffnen die Dialoge der Berichtslinien, sobald sie herausgelöst sind (Etappe 3b).
- Name ändern, Adresse bestätigen, exportieren, sperren oder entsperren, löschen: wie heute. „Löschen blockiert“ verlinkt zusätzlich das Team (`/hr/teams?fk=<uid>`).
- Ohne Konto: **Konto mit Passwort anlegen** (nur Status `ready`). Der Kasten „Zugang mit Initialpasswort“ wird zum Knopf „Neues Konto mit Passwort“, der denselben Dialog öffnet; Funktion und Anker `initial-access` bleiben.

**Personenkarte:** Klick auf den Namen öffnet `/hr/benutzer?p=<schlüssel>`: am Rechner eine Seitenleiste, am Handy den ganzen Bildschirm. Bei reduzierter Bewegung erscheint sie ohne Einfahren (`motion-reduce`); der Fokus wandert hinein und beim Schließen zurück. Inhalt: Konto, Profil (alle Einträge), Führungskraft, Teilen, eigenes Team, Stand im Jahr, Akte, Protokolleinträge zur Person (im Browser aus den geladenen Einträgen gefiltert, siehe Abschnitt 7).

**Außerdem:** Fehlt der Server-Teil, erklärt ein Hinweis, warum Aktionen fehlen. /hr/zugaenge bleibt für die Sammel-Arbeit, mit Erklärsatz und Link zu Benutzer. Verwechselbare Begriffe („E-Mail bestätigen“ gegen „Adresse bestätigen“, „Einladen“ gegen „Passwort-Reset senden“) bekommen einen erklärenden Untertitel; Button-Texte bleiben.

## 6. Teams & Berichtslinien

- **Aufgabenteilung:** „Teams der Führungskräfte“ ist der Blick von der Führungskraft aus (Abschnitt 4). „Berichtslinien“ ist der Blick vom Mitarbeiter aus: Zuständigkeit mit Grund und Verlauf ändern, teilen, Stammdaten korrigieren, Doppelte zusammenführen.
- **Dialoge herauslösen (Etappe 3b):** Die Dialoge „Neu zuordnen“, „Teilen“, „Stammdaten korrigieren“ und „Zusammenführen“ sind heute lokaler Zustand in `ReportingScreen.tsx` (`:31-39`, `:174-269`). Sie werden in eigene Bausteine verschoben, ohne Verhaltensänderung; `zuordnung.spec.mjs` muss dabei unverändert grün bleiben, bevor Benutzer und Teams sie nutzen. Umhängen aus Teams und Benutzer läuft danach immer mit Grund und „Zugriff behalten“ wie in den Berichtslinien. „Dazunehmen“ in Teams bleibt wie heute (`reassignMember` ohne Grund, `TeamsScreen.tsx:62`).
- **Doppelte Wege bleiben**, nutzen aber dieselben Dialoge und dieselbe Funktion (`reassignMember`). Jede Seite sagt in einem Satz, wofür sie da ist, und verlinkt die andere.
- **Berichtslinien neu:** Filter aus der Adresse, nur mit Kennungen: `?m=<memberId>` (Zeile hervorgehoben), `?fk=<uid>` (Gruppe dieser Führungskraft aufgeklappt), `?doppelt=1`, `?ohne=1`. Namen kommen nicht in Adresse und Verlauf. Dazu die Ansicht „nach Führungskraft gruppiert“ (aufklappbar), mit gesperrten und kontolosen Führungskräften als eigene, gekennzeichnete Gruppe. Das beantwortet „wer führt wen“ ohne eigenes Organigramm.
- Zeilen mit Handlungsbedarf (z. B. doppelte Adresse) bekommen einen sichtbaren Hinweis.
- „Löschen blockiert“ in Benutzer führt direkt zum Team der Führungskraft.

## 7. Protokoll, Papierkorb, Versionen, Sicherung, Einstellungen

| Seite | Nutzung | Verbesserungen |
|---|---|---|
| Protokoll | Alltag, über „Zuletzt passiert“ | Texte für 7 unbekannte Aktionen (u. a. `initial_password_set`, `account_created_by_hr`, `initial_password_changed`), Passwort-Aktionen unter „Konten“; Namen statt E-Mail-Adressen und Kennungen über die Lese-Variante (Konten und Mitarbeiter lesen, ohne `ensureAccessLinks`; die Seite schreibt heute nichts, `AuditScreen.tsx:29`, und bleibt so); Person aus den vorhandenen Ziel-Feldern in der Reihenfolge von `auditRows` (`targetEmail`, `memberName`, `employeeName`, `target`, `employeeId`); Filter Zeitraum und Person im Browser innerhalb der geladenen Einträge, ohne neuen Index; Link zur Akte, wo `employeeId` steht; Nachladen in Schritten von 500 (gleiche Sortierung nach `at`) |
| Versionen | selten | Jahr, Suche, Führungskraft, „Im Bogen öffnen“ (nur vorhandene Unterlagen), passende Kennzahlen |
| Papierkorb | selten | Art und Jahr, wo gespeichert (`docType`, `docYear` schreibt nur die neue App und nur für Unterlagen, `trash.ts:73`); alte Einträge und Mitarbeiter-Einträge zeigen wie heute; Suche, Filter „nur offene“ |
| Sicherung | Notfall | Erstellen (dieselbe Funktion wie der Knopf auf /hr, der bleibt) und Laden an einem Ort, Spaltenkopf, Sammel-Wiederherstellen weniger auffällig |
| Einstellungen (neu) | selten | alle Jahre abschließen oder öffnen (gleicher Dialog, `setYearClosed`, mit demselben Hinweistext samt Zahl offener Beurteilungen wie `HrScreen.tsx:304` und denselben Jahren wie `reviewYears`, `HrScreen.tsx:80`); Fristen zur Ansicht, beide Regeln (Team-Übersicht: Selbstreflexion 2 Tage vor dem Termin, ohne Termin ab 01.02. die Beurteilungsfrist; HR-Stand und Erinnerung: 30.11., 31.01., Ende Februar); Systemstand zur Ansicht (Echt- oder Testdaten, Schreiben an oder aus, Server-Teil bereit, KI an oder aus); Link zu den Gehaltsrunde-Zugriffen auf /gehalt |

Die Einstellungen-Seite lädt `useHrData` nicht, damit beim Öffnen nichts still geschrieben wird (`ensureAccessLinks`, `web/src/data/hr.ts:21`). Sie liest über `useAllAppraisals` (`data/hr.ts:34-43`, schreibt nichts) und eine Lese-Variante für teamMembers. Ein Test prüft: Öffnen schreibt nichts, Hinweistext und Jahre stimmen mit /hr überein. „Jahr abschließen“ steht zunächst zusätzlich dort; erst nach Freigabe bleibt auf /hr nur ein Hinweis mit Link.

## 8. Datenmodell

**Unverändert:** alle vorhandenen Felder und Sammlungen; die Zuordnung jeder Unterlage zu Person, Jahr und Art; die Status-Logik (`managerRows`, `dueDates`, `shownDue`, `nextStep`); Unterlagen-CSV und Sicherungsformat; die Rollen (HR über die feste Adressliste, Führungskraft über Team-Einträge).

**Etappen 1 bis 8: keine neuen Felder, keine neuen Sammlungen, keine neue Art von Schreibvorgang** (geschrieben wird nur über die vorhandenen Funktionen, wie heute). Neu sind nur:
- Anzeige und reine Rechenfunktionen (`hrLeaders.ts`);
- eine Lese-Variante für teamMembers und registeredUsers ohne `ensureAccessLinks` (in `web/src/data/hr.ts`);
- Adress-Parameter `fk`, `jahr`, `filter`, `p`, `m`, `doppelt`, `ohne` (nur Kennungen und Schalterwerte, keine Namen oder Adressen);
- die neue Route `/hr/einstellungen` (alle bestehenden Adressen bleiben);
- die Umgebungsvariable `NEXT_PUBLIC_NW_HR2` und der sessionStorage-Schlüssel `nw_web_hr2` (nur im Teststand). Beide gehören zum Schutzbereich (Entscheidung 5). `NEXT_PUBLIC_*` wird beim Bauen eingesetzt: Ein- oder Ausschalten im Echtbetrieb braucht eine neue Veröffentlichung.

**Etappe 0 (läuft) ergänzt:** `POST /api/konten/zugang` nimmt optional `password` an (von HR festgelegt, Auftrag vom 07.12.2026). Aufrufe ohne `password` verhalten sich wie bisher, die Antwort bleibt gleich. Der Protokolleintrag `initial_password_set` bzw. `account_created_by_hr` bekommt optional `chosenByHr: true`; Schreiber ist die Server-Route. Genutzt werden die schon vorhandenen optionalen Felder `mustChangePassword`, `initialPasswordAt`, `initialPasswordBy` (schreibt die Server-Route) und `passwordChangedAt` (schreibt die Person beim Wechsel). Request-Formate gehören zum Schutzbereich: Die Ergänzung wird in `docs/konzept/NEXT-APP-STAND.md` benannt, die Schutzbereich-Baseline nur nach ausdrücklicher Freigabe fortgeschrieben.

**Optional, nur nach Freigabe (Etappe 9):**
- auditLog-Aktion `reminder_prepared` (by, byUid, targetEmail der Führungskraft, year, steps), geschrieben vom Browser der HR bei „Erinnern“. Damit zeigt die Ansicht „erinnert am“.
- auditLog-Aktion `backup_created`, geschrieben vom Browser der HR; `hr.spec.mjs:122` („es wird nichts geschrieben“) würde begründet angepasst.
- `lastLoginAt` in der Kontenliste: `listAccounts` liest es heute nicht (`web/src/server/google.ts:63-73`), nur `accountByEmail` (`google.ts:77-80`). Nötig wären eine Änderung an `listAccounts` und ein zusätzliches Feld in der Antwort von `GET /api/konten/bestaetigen`.
- reviewComments und appraisalAuthors in der Sicherung; alte Sicherungen bleiben ladbar; `hr.spec.mjs:113` (Schlüssel der Sicherung) würde begründet angepasst.

Vor und nach Etappe 3a läuft die Platz-Prüfung, obwohl nichts geschrieben wird; vor und nach einer Angleichung von `managerRows` (Entscheidungen 2 und 3) ebenso.

## 9. Umsetzung in Etappen

Schalter `NEXT_PUBLIC_NW_HR2=on`, standardmäßig aus; im Teststand zusätzlich über den sessionStorage-Schlüssel `nw_web_hr2` nach dem Muster von `nw_web_ki` (`web/src/data/ki.ts:13-16`, wirkt nur ohne echte Daten). Mit Schalter aus bleibt alles wie heute, bis auf die Anzeige-Verbesserungen der Etappen 1 bis 3 (in der Tabelle mit „nein“ markiert). Jede Etappe ist ein eigener, rücknehmbarer Commit mit den Pflichtprüfungen aus CLAUDE.md, getestet nur im Emulator mit synthetischen Daten. Zu jeder Abnahme gehören alle neuen Texte in de, it und en sowie ein Rundgang für jede neue oder geänderte Seite (`rundgang-alle.spec.mjs` prüft jede Seite in allen drei Sprachen).

| Nr. | Inhalt | Schalter | Tests | Abnahme |
|---|---|---|---|---|
| 0 | „Neues Passwort vergeben“ fertigstellen, committen (läuft) | nein | initialpasswort.spec.mjs, adresse-bestaetigen.spec.mjs, Unit-Tests passwords, accessMail | Passwort in 3 Klicks, Wechsel erzwungen, Hinweis bei fehlendem Server-Teil |
| 1 | Protokoll lesbar (Texte, Gruppe „Konten“, Namen über Lese-Variante); Chip „Passwort nicht geändert“ in Benutzer | nein, nur Anzeige | auditView.test.ts, protokoll.spec.mjs (Gruppen und Zahlen begründet angepasst), benutzer.spec.mjs (Spalte Stand), Prüfung „nichts geschrieben“ auf /hr/protokoll | Passwort-Aktionen mit Namen unter „Konten“ |
| 2 | /hr/teams liest ?fk= (`#teams-manager` vorbelegt, Hinweis ohne aktives Konto); Namen in `hr-process` und Team-Zahl in Benutzer verlinkt; Karten auf /hr sofort sichtbar. Die App-Startseite (/) bleibt unverändert. | nein, nur Links | teams.spec.mjs (neu: Vorbelegung, gesperrte Führungskraft); bleiben grün: hr.spec.mjs:15-25, :320-345, :360-371, benutzer.spec.mjs:36-39 | in 1 Klick beim Team |
| 3a | Rechenfunktionen `hrLeaders.ts` | nein, unsichtbar | Unit-Tests inkl. geteilter, `submitted_self`, gesperrter und kontoloser Führungskräfte, Einträge ohne Führungskraft, Stand über `shownDue`, Zählregeln; Platz-Prüfung | Zahlen stimmen; Stand wie in der Team-Liste |
| 3b | Dialoge der Berichtslinien herauslösen, ohne Verhaltensänderung | nein, unsichtbar | zuordnung.spec.mjs und teams.spec.mjs unverändert grün | kein sichtbarer Unterschied |
| 4a | Führungskräfte-Überblick, nur lesen | ja | neue E2E mit Schalter, axe, Handy 320 px | offene Gespräche je Führungskraft sichtbar, gesperrte und kontolose Führungskräfte erscheinen |
| 4b | Team-Ansicht einer Führungskraft (lesen), ?fk= und ?jahr= | ja | neue E2E inkl. „kein Bogen-Link ohne &id=“, Handy 320 px; Rundgang /hr/teams (tours.ts, rundgang-alle.spec.mjs) | Stand je Person wie in der Team-Liste der Führungskraft |
| 4c | Umschalter „Alle Personen“, CSV | ja | neue E2E, Unit-Test CSV (`csvCell`, keine Noten) | alle offenen Gespräche auf einen Blick |
| 4d | Aktionen: Umhängen, Teilen beenden, Erinnern | ja | neue E2E, zuordnung.spec.mjs, teams.spec.mjs | Umhängen mit Grund; Erinnerungstext unverändert |
| 5 | Überblick neu, Reiter Unterlagen, App-Startseite nach derselben Regel | ja | hr.spec.mjs und weitere mit Schalter (Liste unten) | Morgenblick in einer Minute; Rundgang /hr mit mindestens 5 Stationen |
| 6 | Personen und Konten: eine Liste, Personenkarte | ja | benutzer.spec.mjs, zugaenge.spec.mjs, konto-loeschen.spec.mjs, initialpasswort.spec.mjs mit Schalter | Konto und Profil auf einen Blick; keine heutige Spalte, Sortierung, kein Filter und keine Aktion fehlt |
| 7a | Navigation (vier Gruppen, Karten oben), Rückweg | ja | hrAreas.test.ts (beide Varianten), hr.spec.mjs:360-371 und :409 mit Schalter, sicherung.spec.mjs:61, handy.spec.mjs | jede Seite in 2 Klicks, je Seite ein `aria-current` |
| 7b | Einstellungen | ja | neue E2E (nichts geschrieben, Hinweistext, Jahre), notiz-jahr.spec.mjs; Rundgang /hr/einstellungen | Jahressperre und beide Fristregeln an einem Ort |
| 7c | Berichtslinien: Filter aus der Adresse, Gruppierung | ja | zuordnung.spec.mjs | Sprünge vom Überblick landen gefiltert |
| 7d | Papierkorb, Versionen, Sicherung | ja | papierkorb.spec.mjs, versionen.spec.mjs, sicherung.spec.mjs | Art und Jahr, wo gespeichert; Erstellen und Laden an einem Ort |
| 8 | Schalter an (nach Freigabe); Tests begründet anpassen (Liste unten) | entfällt später | alle | Auftraggeber |
| 9 | Optionales aus Abschnitt 8 | je Punkt | je Punkt | nur nach Rückfrage |

**Tests, die sich mit Schalter ändern** (bis Etappe 8 laufen sie mit Schalter aus unverändert weiter; die neue Fassung kommt in der genannten Etappe als Variante mit Schalter dazu):

| Test | Prüft heute | Warum er sich ändert | Etappe |
|---|---|---|---|
| hr.spec.mjs:15-25 | `hr-process`, `hr-summary` auf /hr | Tabelle zieht nach /hr/teams, Zusammenfassung in die Kacheln | 5 |
| hr.spec.mjs:28-38, :80; akte.spec.mjs:238, :284-285; leseprobe.spec.mjs:18 | `hr-docs` auf /hr | Tabelle im Reiter Unterlagen: erst den Reiter öffnen | 5 |
| handy.spec.mjs:29 | `#hr-search`, `#hr-kind`, `#hr-status` | im Reiter Unterlagen | 5 |
| leseprobe.spec.mjs:27 | `hr-bulk` | im Reiter Unterlagen | 5 |
| hr.spec.mjs:330-336 | Links der App-Startseite auf `/hr#hr-stand` | Links bleiben; Zahlen mit Schalter nach `hrLeaders`, Erwartungen ggf. neu | 5 |
| hr.spec.mjs:338-343 | `hr-process` nach `/hr#hr-stand` im Bild | Ziel ist der Block „Braucht Aufmerksamkeit“ | 5 |
| tours.ts:21, rundgang-alle.spec.mjs:23 | Rundgang /hr (`hr-tools`, `hr-kpis`, `hr-process`, `year-lock`, `hr-bulk`, `hr-docs`), mindestens 5 Stationen | Ziele ziehen um, weiter mindestens 5 Stationen; neue Rundgänge /hr/teams und /hr/einstellungen | 4b, 5, 7b |
| teams.spec.mjs:24, :35 | Listen `teams-own`, `teams-shared` | Team-Ansicht ersetzt die Listen | 4b |
| benutzer.spec.mjs:36, :39, :149, :176; konto-loeschen.spec.mjs:39 | Zeilenzahl, Filter-Knöpfe, sieben Spaltenköpfe | Zeilen ohne Konto kommen dazu, Filter als Auswahlliste, Spalte Führungskraft | 6 |
| initialpasswort.spec.mjs | Kasten `initial-access` | Knopf öffnet den Dialog, Anker bleibt | 6 |
| hr.spec.mjs:360-371 | Kartenreihenfolge, „Sicherung laden“ (:366), keine Unter-Navigation auf /hr, 9 Unterpunkte auf /hr/benutzer | vier Gruppen, neue Reihenfolge, „Sicherung“, 10 Unterpunkte; „keine Unter-Navigation auf /hr“ bleibt | 7a |
| hr.spec.mjs:409 | 9 Links in der Schublade | 10 mit Einstellungen | 7a |
| sicherung.spec.mjs:61 | Karte „Sicherung laden“ | heißt „Sicherung“ | 7a |
| hrAreas.test.ts:13-27 | drei Gruppen, 9 Einträge, nur „Sicherung“ weicht vom Titel ab | Variante mit Schalter: vier Gruppen, 10 Einträge; alte Variante bleibt geprüft | 7a |
| notiz-jahr.spec.mjs:53 | `year-lock` auf /hr | Kopfzeile und Einstellungen | 7b |

Unverändert grün bleiben sollen: hr.spec.mjs:106 und :367 (Knopf „Sicherung erstellen“ bleibt bei den Karten), hr.spec.mjs:113 und :122 (bis Etappe 9), tours.ts:22 (`verify-all` bleibt) und alle Tests, die über `hr-tools` eine Unterseite öffnen (die Namen bleiben, außer „Sicherung laden“).

## 10. Entscheidungen des Auftraggebers

1. **Zählweise geteilter Mitarbeiter.** Empfehlung: Zahlen und Stand zählen das eigene Team; geteilte stehen als „+ n geteilt“ daneben und erscheinen in der Team-Ansicht.
2. **Zählregeln je Spalte und `submitted_self`.** Heute zählt `managerRows` eine Selbstreflexion mit `submitted_self` (Link der bisherigen App) nicht als abgeschickt (`hrView.ts:87`), Team-Liste und Mein Bereich schon (`selfDoc.ts:155`, `myArea.ts:16`); `nextStep` wertet schon einen Entwurf der Selbstreflexion als „weiter“ (`teamView.ts:19`). Empfehlung: Die neue Ansicht zählt nach den Zählregeln aus Abschnitt 3 (`submitted_self` gilt als abgeschickt); „Nächster Schritt“ und Stand rechnen wie die Team-Liste. `managerRows` wird erst nach Platz-Prüfung und Zustimmung angeglichen; bis dahin gilt es für „Erinnern“ und mit Schalter aus für /hr und die App-Startseite.
3. **Fristregel.** Die Team-Übersicht rechnet seit U07b/U07c (04.12.2026) die Selbstreflexion vom Gesprächstermin aus, `managerRows`/`dueDates` (HR-Stand, App-Startseite, Erinnerung) noch mit dem 30.11. Empfehlung: Der Stand in der neuen Ansicht folgt `shownDue`; der Erinnerungstext bleibt vorerst unverändert und nennt seine Frist; eine Angleichung von `managerRows` und Erinnerung kommt nur nach Platz-Prüfung und Zustimmung. Die Einstellungen zeigen beide Regeln.
4. **Stand-Regeln** (14 Tage, 30 Tage, Wörter „Überfällig“, „Frist naht“, „Im Plan“, „Erledigt“). Empfehlung: übernehmen, nach einer Jahresrunde prüfen.
5. **Schalter:** Die neue Umgebungsvariable, der Test-Schlüssel und die neue Route /hr/einstellungen gehören zum Schutzbereich. Empfehlung: zustimmen.
6. **Zwei Wege zum Konto.** Empfehlung: „Konto mit Passwort anlegen“ (Server, Wechsel erzwungen) als Standard für Einzelfälle; Sammel-Anlegen mit Einladung auf /hr/zugaenge für viele auf einmal.
7. **Erinnerungsvermerk** (`reminder_prepared`). Empfehlung: ja.
8. **Letzte Anmeldung** in der Kontenliste (Änderung an `listAccounts` und ein Feld mehr in der Antwort von `GET /api/konten/bestaetigen`). Empfehlung: ja, als eigener Schritt mit Freigabe.
9. **Sicherung** protokollieren und um zwei Sammlungen ergänzen. Empfehlung: ja, nur ergänzend.
10. **Fristen einstellbar?** Empfehlung: vorerst nur anzeigen.
11. **Server-Prüfung beim Konto anlegen:** Die Route `zugang` prüft keinen Adress-Konflikt in teamMembers. Empfehlung: zunächst nur in der Oberfläche sperren; eine Prüfung im Server als eigene Rückfrage.
12. **Nicht in diesem Konzept:** Rollen in der App vergeben (etwa eine zweite HR-Person), Sperre am Firebase-Konto selbst, Kalibrierung über alle Teams. Empfehlung: jeweils eigene Rückfrage, später.