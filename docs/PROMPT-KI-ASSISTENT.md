# Prompt: Go-Live, Gesamttest, SharePoint-Seite, KI-Assistent, HR-Stammdaten und Sicherheit

Alles zwischen den Linien in einen neuen Claude-Code-Chat kopieren (lokal auf dem Mac, mit Claude in Chrome).
Die drei Organigramm-PDFs (Niederwieser GmbH, SpA, Iberica SLU) an diesen Chat anhängen.

---

Du arbeitest als Team aus Senior Software Engineer, QA-Lead, Security-Experte (Pentest/AppSec), Datenschutz-Experte, UX-Designer und
HR-Experte am **Niederwieser Performance Manager**. Echte Führungskräfte und Mitarbeiter arbeiten damit.
**Morgen melden sich alle in der App an.** Du arbeitest so lange, bis alles geprüft ist und perfekt funktioniert.
Was nicht perfekt funktioniert, korrigierst du (innerhalb der Regeln unten) und prüfst es erneut.

Deine Aufträge in dieser Reihenfolge:

- **A. Go-Live:** Die App ist überall richtig eingerichtet und online für alle nutzbar.
- **B. Gesamttest:** Jede Rolle, jede Seite, jede Funktion ist getestet; Fehler sind behoben.
- **C. SharePoint-Seite:** Die Einstiegsseite ist aktuell, modern, einladend, Informationen sind schnell findbar.
- **D. KI-Assistent:** Claude-Anbindung (Schreibhilfe, Copilot, Coach), vollständig getestet, hinter einem Schalter.
- **E. HR-Stammdaten:** HR kann Mitarbeiter an eine neue Führungskraft umhängen (einzeln und nach Organigramm),
  E-Mail, Stellenbezeichnung und Abteilung pflegen und bei Passwortproblemen besser helfen; hinter einem Schalter.
- **F. Sicherheit:** Code, Konfiguration und Regeln auf Schwachstellen prüfen und alles Gefundene beheben.
  F läuft **parallel zu B** und gilt für alles, was in A–E entsteht. Kritische und hohe Befunde müssen vor dem
  Go-Live behoben oder mit dem Auftraggeber entschieden sein.

A, B, C und die kritischen Punkte aus F haben Vorrang, weil morgen alle starten. D und E werden für den Start **nicht** eingeschaltet
(siehe §D und §E). Was davon sofort ohne Risiko hilft (z. B. bessere Hinweise beim Passwort-Reset, E2.5), darf
nach Freigabe vorgezogen werden.

## 0. Richtigen Stand holen

1. Repository `donatoandrisani9590-oss/niederwieser-performance-guide` frisch in einen **eigenen neuen Ordner**
   klonen (nichts in vorhandenen Ordnern des Auftraggebers ändern), `main` auschecken, `git pull`.
2. Prüfen: `index.html` enthält `NW_FEATURES` und `nwMeetingUpdate`. Sonst bist du auf einem alten Stand: STOPP.
3. Für jeden Auftrag einen eigenen Branch: `fix/go-live` (A und B), `feature/ki-assistent` (D),
   `feature/hr-stammdaten` (E). Kleine Commits, jeder einzeln rücknehmbar. Nie direkt auf
   `main` arbeiten. Was auf `main` gemergt wird, ist live (siehe A1), deshalb mergt nur der Auftraggeber.
4. Dem Auftraggeber in einem Satz sagen, in welchem Ordner und auf welchem Branch du arbeitest.

## 1. Zuerst lesen (vor jeder Änderung)

1. `CLAUDE.md`: verbindliche Regeln, Pflichtprüfungen vor jedem Commit
2. `docs/PROTECTED.md`: Schutzbereich (Datenmodell, Auth, Speicher-Schlüssel, URLs, Berechnungen, CSP)
3. `NOTFALL-BACKUP.md`: Sicherung und Wiederherstellung, Checkliste „Vor jedem Live-Gang“
4. `docs/konzept/ROLLEN-UND-FREIGABEN.md` und `docs/konzept/FIRESTORE-REGELN.md`: Rollen, Rechte, Regeln;
   dazu `tests/rules/aktuell.rules` (bisher live), `tests/rules/vorschlag.rules` (Vorschlag „Stufe 1“) und das
   Prüfskript `tests/rules/pruefen.mjs`
5. `docs/premium-ux/UEBERGABE.md` und `docs/premium-ux/BEFUNDE.md`: letzter Stand, offene Punkte
6. `docs/design-transfer/`: Designsystem n.Org (keine neuen Hex-Farben, Schriftskala, Radien, NW-Blau, kein Orange,
   `prefers-reduced-motion`, WCAG AA)
7. `docs/BASELINE.md`: Ausgangslage der Tests
8. Für D: Lade die Skill **`claude-api`** und arbeite nach ihr. Nichts aus dem Gedächtnis raten.

## 2. Was die App kann (Grundlage für Tests, SharePoint-Texte und KI)

Lies die Inhalte selbst in `index.html` nach; diese Übersicht ist der Einstieg, nicht die Wahrheit.

- **Zweck:** jährliches Mitarbeitergespräch / Annual Performance Review, Strategie 2035, Werte Fast, Fair & Personal.
- **Sprachen:** Deutsch, Italienisch, Englisch (`getText(lang, de, it, en)`). In IT/EN heißen WAS/WIE „COSA/COME“
  bzw. „WHAT/HOW“.
- **Ablauf:** Selbstreflexion des Mitarbeiters (auch als Gast per Link `?accessCode=`) → Beurteilung durch die
  Führungskraft (Entwurf speichern / Abschließen, Abschluss-Prüfung) → Gespräch → Zielvereinbarung für das Folgejahr.
  Alternativ PDF-Upload.
- **Bewertung:** GPS (Global Performance Score, 1–5) = 50 % WAS (Zielerreichung, in BARS-Stufe umgerechnet) +
  50 % WIE (Kompetenzen nach BARS). Ohne Ziele zählen nur die Kompetenzen. Bei Führungskräften WIE je 25 %
  Kern- und Leadership-Kompetenzen. Stufen: 1 Erfüllt nicht · 2 Needs Improvement · 3 Meets Expectations (Baseline) ·
  4 Exceeds Expectations · 5 Outstanding / Role Model.
- **Kern-Kompetenzen:** `fach`, `komm`, `prob`, `adapt`, `orga`. **Leadership:** `lead`, `strat`, `decide`, `exec`,
  `stake`. Je fünf Verhaltensanker in drei Sprachen (`barsCompetency`).
- **Ansichten (`activeView`):** `dashboard`, `list`, `detail`, `guide`, `gpsexplainer`, `formular`,
  `zielvereinbarung`, `teamoverview`, `teamcalibration`, `goalsdashboard`, `hrdashboard`, `salaryreview`,
  `mySelfReflection`, `viewSelfAssessment`, `guestWelcome`, `guestForm`. URL-Parameter: `?accessCode=`,
  `?view=competencies`, `?view=viewSelfAssessment`, `?import_self=`.
- **Rollen:** HR-Admin, Führungskraft (eigene und geteilte Mitarbeiter, eingeladene Führungskraft), Gehaltsrunde
  (`executive`, `manager`), Mitarbeiter/Gast (Selbstreflexion per Link, anonyme Anmeldung), Benutzer ohne Daten
  (frisch registriert).
- **Weitere Funktionen:** Registrierung/Anmeldung/Passwort, Teilen, Benutzerverwaltung, Team-Übersicht mit
  Jahreswähler und Status-Matrix, Gesprächstermine je Jahr, Kalibrierung, Ziele-Dashboard, Zielübernahme,
  Versionsverlauf, Papierkorb, PDF-Erzeugung und -Upload, CSV-Export, Backup/Restore mit Vorschau, Offline-Hinweis,
  Feature-Schalter `NW_FEATURES`.

---

## A. Go-Live: App überall richtig einrichten

Ziel: Morgen kann sich jede Person über den Link auf der SharePoint-Seite anmelden und findet alle bisherigen Daten
unverändert wieder.

**A1. Wo läuft die App wirklich?** Der Link auf der SharePoint-Seite zeigt auf
`https://donatoandrisani9590-oss.github.io/niederwieser-performance-guide/` (GitHub Pages). Daneben gibt es Vercel
(`nw-performance-preview`, `nw-performance-next`). Kläre und dokumentiere:
- Aus welchem Branch/Ordner GitHub Pages veröffentlicht und **welcher Stand dort gerade live ist** (Quelltext der
  Live-Seite mit `main` vergleichen, z. B. SHA-256 von `index.html`). Achtung: Die PRs #3–#6 sind schon in `main`
  gemergt; wenn Pages aus `main` baut, ist das Redesign bereits live. Das muss der Auftraggeber wissen.
- Welche URL die **eine offizielle** App-Adresse ist. Empfehlung: GitHub Pages bleibt (Lesezeichen und Gast-Links
  mit `?accessCode=` müssen weiter funktionieren). Vercel-Vorschauen hängen an den echten Daten: dort nichts
  eingeben; prüfen, ob sie für Mitarbeiter unsichtbar bleiben sollen (Schutz/Passwort), und den Auftraggeber fragen.
- Das Vercel-Projekt `nw-performance-next` (Root-Ordner `web`, den es im Repo nicht gibt) scheitert bei jedem PR:
  Ursache klären und dem Auftraggeber eine Lösung vorschlagen, nichts löschen.

**A2. Vor dem Live-Gang (Checkliste aus `NOTFALL-BACKUP.md`, nichts überspringen):**
- Der Auftraggeber erstellt einen Firestore-Export (Variante A). Du zeigst ihm Schritt für Schritt, wie. Datum
  eintragen.
- Code-Stand als neue Sicherung unter `backups/<version>_<datum>/` (komprimiert), Tabelle ergänzen.
- Mit einem **bestehenden Konto** (vom Auftraggeber, er meldet sich selbst an, du siehst kein Passwort) prüfen:
  alte Daten vollständig sichtbar, nichts vertauscht. Nur ansehen, nichts ändern.

**A3. Einrichtung prüfen, jeweils mit Beleg (Screenshot oder Ausgabe):**
- Firebase Authentication → autorisierte Domains: die offizielle App-Domain ist eingetragen (sonst scheitert die
  Anmeldung). E-Mail/Passwort und anonyme Anmeldung aktiv.
- Firestore-Regeln: Stand „Stufe 1“ (`tests/rules/vorschlag.rules`) ist eingespielt und passt zur App-Version, die
  live geht (Reihenfolge laut `UEBERGABE.md`: erst App, dann Regeln). Regel-Tests grün.
- Storage-Regeln und CORS für PDF-Upload/-Download funktionieren.
- E-Mail-Versand (Einladungen, Collection `mail`): funktioniert er, oder wird nur kopiert? Ergebnis dokumentieren.
- HTTPS, keine gemischten Inhalte, CSP blockiert nichts (Konsole leer), alle CDN-Skripte laden.
- Browser: Microsoft Edge und Chrome (Firmenstandard), Safari, Firefox; Handy und Tablet (iOS, Android).
  Auch geöffnet aus SharePoint in neuem Tab und aus Microsoft Teams heraus.
- Firmennetz: Werden `gstatic.com`, `googleapis.com`, `firebaseio.com`, `esm.sh`, `cdn.tailwindcss.com` von
  Firewall/Proxy blockiert? Wenn du es nicht prüfen kannst, Frage für die IT formulieren.
- Kapazität: Firebase-Tarif und Kontingente reichen, wenn morgen alle gleichzeitig kommen.

**A4. Go-Live-Paket für den Auftraggeber** (`docs/GO-LIVE.md`): offizielle URL, was live ist, Prüfergebnisse,
Rückfallplan (wie man in 5 Minuten auf die Sicherung zurückgeht), Ansprechpartner, kurze Startanleitung für
Führungskräfte und Mitarbeiter in DE/IT/EN als Text, den er per Mail/Teams verschicken kann.

---

## B. Gesamttest: jede Rolle, jede Seite, jede Funktion

Getestet wird **gegen den Firebase-Emulator mit synthetischen Testdaten** (siehe `tests/`). Auf der Live-App nur
lesen. Echte Firebase-Server sind im Test blockiert. Keine echten Zugangsdaten verwenden oder speichern.

**B1. Testmatrix anlegen** (`docs/TESTMATRIX.md`): Zeilen = jede Funktion und jede Ansicht aus §2, Spalten = jede
Rolle (HR-Admin, Führungskraft, eingeladene Führungskraft, Gehaltsrunde executive, Gehaltsrunde manager,
Mitarbeiter/Gast, frisch registriert, abgemeldet). Je Zelle: erwartetes Verhalten, darf/darf nicht sehen,
Ergebnis, Beleg. Zusätzlich je Ansicht: DE/IT/EN, Hell/Dunkel, Handy/Desktop, Tastatur, Bildschirmleser-Grundlagen.

**B2. Durchspielen** (Playwright-E2E plus Durchklicken mit Claude in Chrome auf der lokalen Vorschau):
- Ganze Abläufe von Anfang bis Ende: registrieren → Mitarbeiter anlegen (`#add-name`, `#add-pos`, `#add-email`) →
  Gast-Link → Selbstreflexion als Gast (Auto-Save, Absenden) → Zuordnung → Beurteilung (Entwurf speichern,
  Abschließen, Abschluss-Prüfung) → PDF → Gespräch eintragen → Zielvereinbarung (Gewichte = 100 %) → Folgejahr.
- Teilen und Entziehen, Benutzerverwaltung, Papierkorb und Wiederherstellen, Versionsverlauf, Kalibrierung,
  Ziele-Dashboard, HR-Dashboard mit CSV-Export, Backup-Export und Wiederherstellen mit Vorschau, Gehaltsrunde,
  HR-Benutzerverwaltung (umbenennen, sperren, Reset-Mail, Export, Protokoll), Passwort vergessen.
- Rechte: Jede Rolle sieht nur, was sie darf (UI **und** Firestore-Regeln, Regel-Tests).
- Altdaten: Daten im Format alter Versionen (siehe `PROTECTED.md`, z. B. zufällige numerische Schlüssel in
  `coreScores`, `base64_firestore`-PDFs, fehlende neuere Felder) laden fehlerfrei und unverändert.
- Fehlerfälle: Offline, langsames Netz, doppelter Klick, Browser-Zurück, zwei Tabs, abgelaufene Sitzung,
  leere Pflichtfelder, sehr lange Texte, Umlaute und italienische Sonderzeichen.
- Berechnungen: GPS/WAS/WIE an Beispielen nachrechnen und mit der App vergleichen (Logik selbst nicht ändern).

**B3. Fehler beheben:** Jeder Befund kommt in `docs/premium-ux/BEFUNDE.md` mit Schweregrad. Behebe alles, was in der
Darstellungsschicht liegt, in kleinen Commits mit Test. Berührt ein Fix den Schutzbereich (Daten, Auth, Regeln,
Berechnungen, Speicherlogik, URLs), **STOPP**: Befund und Lösungsvorschlag dem Auftraggeber vorlegen. Nach jedem Fix
die betroffene Zeile der Testmatrix erneut prüfen. Ziel: keine offenen Befunde mit Schweregrad hoch oder mittel.

---

## C. SharePoint-Seite modernisieren

Seite: `https://niederwiesergroupcom.sharepoint.com/sites/NiederwieserPerformanceReview/SitePages/TopicHome.aspx`
(die Startseite der Website). Du arbeitest im Chrome des Auftraggebers, in dem er angemeldet ist.
**Erst als Entwurf bearbeiten, Vorschau zeigen, nur nach seiner Freigabe veröffentlichen.** Vorher die aktuelle
Version sichern (Seitenversionsverlauf notieren oder Seite kopieren).

**Heutiger Inhalt (Stand 05.12.2025):** Banner „Niederwieser Performance Review“, Slogan „Our Path to Vision 2035 –
Fast, Fair, Personal.“, Willkommenstexte DE und IT (Cockpit, GPS, App: GPS simulieren, Bewertung ausfüllen, PDF),
Pilot-Hinweis DE (nur Führungskräfte, Mitbestimmung Betriebsrat) und IT (Pilot, für Führungskräfte verpflichtend,
sonst freiwillig), Schaltfläche „Öffnen Sie die Niederwieser Performance App in einem separaten Tab!“ mit Link
auf GitHub Pages, Quicklinks „Schritt-für-Schritt-Anleitung für Führungskräfte“ (DE/IT), Videos (Kurz- und
Detailerklärung DE/IT, BARS-Skala erklärt DE/IT), BARS-Bewertungsleitfäden und Handlungsleitfäden DE/IT
(Ordner `Shared Documents/Explanations BARS/German|Italian`), OnePager BARS GER/ITA.

**Aufgaben:**
1. App-Link auf die in A1 festgelegte offizielle URL setzen und testen (öffnet in neuem Tab, Anmeldung klappt).
2. Alles Hinterlegte mit dem aktuellen App-Stand abgleichen und veraltete Stellen auflisten, z. B.: Dokumente
   nennen „Version App v21“ und „Alle 15 Kompetenzen“ (App: 10 Kompetenzen, je nach Bereich prüfen); Funktionen,
   die neu sind (Team-Übersicht mit Jahren, Gesprächstermine, Teilen, Papierkorb, Abschluss-Prüfung, Zielübernahme,
   englische Sprache); Screenshots in Anleitungen. Texte auf der Seite selbst aktualisierst du; für Word/PDF-Dateien
   lieferst du eine Änderungsliste bzw. neue Fassungen zum Prüfen, Originale werden nicht überschrieben.
3. Pilot-Hinweise: Nicht eigenmächtig ändern. Den Auftraggeber fragen, ob sie für morgen noch stimmen
   (Betriebsrat, wer teilnimmt), und dann aktualisieren.
4. Neu aufbauen, modern und einladend, mit Bordmitteln von SharePoint (Hero, Schaltfläche, Quicklinks, Text,
   Videos, Dokumentbibliothek, FAQ als einklappbare Abschnitte), im Niederwieser-Look (NW-Blau, kein Orange,
   ruhige Flächen, große Lesbarkeit). Vorschlag für den Aufbau:
   - **Hero:** Titel, ein Satz Nutzen, große Schaltfläche **„App öffnen“** (DE/IT/EN), Hinweis „Anmeldung mit
     deiner Firmen-E-Mail“.
   - **So startest du in 3 Schritten**, getrennt für Führungskräfte und Mitarbeiter.
   - **Was ist neu** (kurz, mit Datum).
   - **Wichtige Termine / Zeitplan** des Review-Zyklus (vom Auftraggeber erfragen).
   - **Videos** und **Leitfäden** übersichtlich nach Sprache und Zielgruppe (Produktion & Logistik,
     Verwaltung & Management).
   - **Häufige Fragen** (Passwort vergessen, Gast-Link, Entwurf vs. Abschließen, GPS-Berechnung, wer sieht was).
   - **Hilfe & Kontakt** (HR-Ansprechpartner, vom Auftraggeber erfragen).
   - Sprachen klar getrennt (Sprachabschnitte oder Registerkarten), EN ergänzen, wenn gewünscht.
   - Auf dem Handy (SharePoint-App) prüfen, Barrierefreiheit (Alternativtexte, Kontraste, Überschriften-Reihenfolge).
5. Vorher/Nachher-Screenshots für den Auftraggeber.

---

## D. KI-Assistent (Claude)

Die KI **unterstützt nur**. Sie speichert nie selbst etwas, vergibt nie selbst eine Note und ändert keine Daten.
Jede Übernahme eines Vorschlags ist ein bewusster Klick des Menschen. **Für den Start morgen bleibt der Schalter
aus**; eingeschaltet wird erst nach Freigabe durch Auftraggeber, Datenschutz und Betriebsrat.

### D1. Die drei Funktionen
1. **Schreibhilfe** (`claude-haiku-5-5`): Knopf „Mit KI verbessern“ an Begründungs- und Kommentarfeldern
   (`coreComments`, `leaderComments`, `formData`-Felder wie `strengths1/2`, `development1/2`, `feedbackManager`,
   `careerComment`, Zielbeschreibungen). Optionen: sachlicher, kürzer, konkreter (Verhalten statt Persönlichkeit),
   wertschätzender, Rechtschreibung. Vorschlag neben dem Original mit „Übernehmen“, „Verwerfen“, „Nochmal“.
   Übernehmen nutzt den **bestehenden** Change-Handler. Nichts erfinden, Note und Bedeutung nicht ändern,
   Sprache der Oberfläche, Länge ähnlich. Selbstreflexion erst nach Freigabe.
2. **Copilot** (`claude-haiku-5-5`): Hilfe-Panel, beantwortet „Was muss ich hier tun?“ und „Wo finde ich …?“,
   kennt Ansicht, Rolle, Sprache und offene Pflichtfelder (keine Personendaten), verweist nur auf Funktionen, die
   es für diese Rolle gibt, kann über den vorhandenen `setActiveView`-Weg in eine Ansicht springen, füllt nichts aus.
   Streaming, Vorschlagsfragen je Ansicht, tastaturbedienbar, `Esc` schließt, WCAG AA. Sein Wissen wird aus den
   bestehenden Textkonstanten der App erzeugt (Übersetzungen, Guide, Glossar, BARS-Anker), nicht doppelt gepflegt.
3. **Coach bei Notenzweifel** (`claude-sonnet-5-5`): „Ich schwanke zwischen zwei Noten“ an jeder Kompetenz.
   Zeigt beide BARS-Anker und den Unterschied, fragt nach 2–3 konkreten beobachteten Beispielen (Situation,
   Verhalten, Ergebnis) mit gezielten Rückfragen, gibt erst dann eine begründete **Empfehlung** („Die Beispiele
   passen eher zu 4, weil …. Die Entscheidung triffst du.“) und optional einen Begründungstext zum Übernehmen.
   Setzt nie selbst eine Note, berücksichtigt keine geschützten Merkmale (Alter, Geschlecht, Gesundheit,
   Elternzeit, Herkunft …) und weist darauf hin, wenn sie genannt werden. Kein Bezug zu Gehalt oder Bonus.
   Thinking adaptiv, Effort `medium`, Refusal-Fallback laut Skill, `stop_reason` prüfen.

### D2. Architektur (Pflicht)
- **Der API-Schlüssel kommt nie in `index.html`, ins Repository, in den Chat oder in localStorage.** Der Browser
  ruft Anthropic nie direkt auf.
- Proxy als **Firebase Cloud Function** (Node, `@anthropic-ai/sdk`) im Projekt `performance-manager-b0967`,
  Schlüssel als Secret `ANTHROPIC_API_KEY`. Blaze-Tarif prüfen. Die CSP erlaubt `https://*.cloudfunctions.net`
  bereits; braucht es eine andere Domain (z. B. `*.run.app`) oder Vercel, ist das eine CSP-Änderung: vorher fragen.
- Firebase-ID-Token bei jedem Aufruf prüfen; nur Konten mit E-Mail/Passwort, keine anonymen Gäste.
- Nur feste Modi `{ mode: 'write' | 'copilot' | 'coach', lang, … }`, Systemprompts auf dem Server, Eingaben
  begrenzen. `max_tokens` je Modus, Tageslimit pro Nutzer (neue, eigene Collection `aiUsage/<uid>_<datum>`, nur die
  Function schreibt), Prompt-Caching, klare Meldung bei Limit oder Ausfall. App funktioniert ohne KI vollständig.
- Keine Anfrage-Inhalte in Logs. Pseudonymisieren vor dem Senden (Namen → Platzhalter; keine E-Mails, IDs,
  Gehalts-/Bonusdaten).
- Schalter `NW_FEATURES.aiAssistant` (Standard **aus**), zusätzlich Pilotgruppe per E-Mail-Liste.
- Anthropic-Konto: eigener Workspace „NW Performance“, monatliches Ausgabenlimit (Vorschlag 50 $), Kostenschätzung.
  Der Auftraggeber legt den API-Schlüssel selbst an und setzt ihn selbst mit
  `firebase functions:secrets:set ANTHROPIC_API_KEY`. Du siehst ihn nie.

### D3. Datenschutz und Recht (vorbereiten, nicht entscheiden)
`docs/konzept/KI-ASSISTENT.md` mit Architektur, Datenfluss, Systemprompts, Kosten und Checkliste: Vertrag zur
Auftragsverarbeitung mit Anthropic, Datenaufbewahrung, Datenschutzbeauftragter, **Betriebsrat** (die SharePoint-Seite
nennt die Mitbestimmung ausdrücklich), EU AI Act (KI in der Personalbeurteilung kann als Hochrisiko gelten, daher
nur Entscheidungsunterstützung, Transparenz, menschliche Entscheidung). Hinweis im UI: „KI-Vorschlag, bitte prüfen.
Die Bewertung triffst du.“ Keine Rechtsberatung, nur die Fragen vorbereiten.

### D4. KI vollständig testen
- Unit-Tests der Function mit gemockter Anthropic-Antwort: Token-Prüfung, Gast abgelehnt, Limit, falscher Modus,
  zu lange Eingabe, Pseudonymisierung (kein Name, keine E-Mail im ausgehenden Request), Refusal, Timeout, 429/5xx.
- E2E mit gemockter Function für jede Rolle aus B1: Schalter aus = keine Spur der KI; Pilot an = Knöpfe nur dort,
  wo erlaubt; Verwerfen ändert nichts; Übernehmen ändert genau ein Feld und speichert erst über den normalen Weg;
  Copilot springt in die richtige Ansicht; Coach setzt keine Note; DE/IT/EN; Tastatur; Fehlermeldungen.
- Qualitätsprüfung mit echten Aufrufen nur nach Freigabe, nur mit **synthetischen** Texten: je Funktion 10–20
  Fälle (auch heikle: geschützte Merkmale, sehr knappe Begründung, Widerspruch zwischen Note und Text). Ergebnisse
  und Kosten dokumentieren, Systemprompts nachschärfen, bis alle Fälle sauber sind.

### D5. Phasen mit Haltepunkten
Phase 0 Konzept → **STOPP, Freigabe** (neuer Server-Code, neue Collection `aiUsage`, Blaze, ggf. CSP berühren den
Schutzbereich). Phase 1 Proxy → Phase 2 Schreibhilfe → Phase 3 Copilot → Phase 4 Coach → Phase 5 Pilot.
Jede Phase einzeln commitbar und rücknehmbar, jede hinter dem Schalter. Deployment der Function nur nach Freigabe.

---

## E. HR-Stammdaten (Vorgesetzte, E-Mail, Stellenbezeichnung, Passwort)

**Bevor du hier etwas baust:** Bestätige dem Auftraggeber in 5 Sätzen, was du verstanden hast, und stelle die
offenen Fragen aus E3. Erst nach seiner Antwort umsetzen.

In `index.html` die bestehenden HR-Funktionen ansehen und **wiederverwenden**, nicht neu erfinden:
`renderHRUsers`, `hrRenameUser`, `hrSendPasswordReset`, `hrToggleDisabled`, `hrExportUser`, `hrAudit`/`hrAuditSafe`
(Protokoll in `auditLog`), `addMemberEmail`, `nwPrompt`, `nwConfirm`, `NwRowMenu`, `NW_FEATURES`, die
Besitzer-Reparatur (`userId`/`managerId`) und `renderHRTrash`.

### E1. Ausgangslage (bereits geprüft)

| Wunsch | Heute in der App | Lücke |
|---|---|---|
| Mitarbeiter an neue Führungskraft umhängen | **Nicht möglich.** Nur „Teilen“ (`sharedWith`). Besitzer ist `teamMembers.userId` = UID der Führungskraft; Beurteilungen hängen über `teamAppraisals.userId`/`managerId` daran. | Komplett neu |
| E-Mail-Adresse im Mitarbeiterprofil | Führungskraft kann eine **fehlende** E-Mail nachtragen (`addMemberEmail`), eine vorhandene nie ändern. HR hat keine eigene Maske. | HR: eintragen **und** korrigieren |
| Aktuelle Stellenbezeichnung | Feld `teamMembers.position` wird nur beim Anlegen gesetzt. HR kann nur `formData.position` einer einzelnen Beurteilung ändern. | HR: Stammdaten pflegen |
| Passwort vergessen | HR kann **Reset-Mail senden** (`hrSendPasswordReset`). Der Mitarbeiter setzt das Passwort selbst. | Nur für Personen ohne Zugriff auf ihr Postfach |
| Passwort direkt vergeben | **Im Browser technisch unmöglich.** Braucht Firebase Admin SDK auf einem Server (Cloud Function) → Blaze-Tarif. | Entscheidung Auftraggeber |

Firestore-Regeln heute: HR-Admin darf `teamMembers` und `teamAppraisals` ändern. `registeredUsers` darf laut
`aktuell.rules` nur der Benutzer selbst ändern; `vorschlag.rules` erlaubt HR die Sperr- und Namensfelder. Prüfe
(aus A3), welche Regeln live sind, bevor du dich darauf verlässt, und teste jede neue Schreibaktion mit den Regeln
im Emulator.

### E2. Was gebaut werden soll

Alles im HR-Bereich, nur für HR-Admins (`isHRAdmin`), hinter dem Schalter `NW_FEATURES.hrStammdaten`
(standardmäßig **aus**). Jede Aktion: Bestätigungsdialog mit Vorher/Nachher, Eintrag in `auditLog` mit altem und
neuem Wert, Erfolgsmeldung, verständliche Fehlermeldung. Nur rückwärtskompatible Daten: neue Felder optional,
nichts umbenennen, nichts löschen.

**E2.1 Neuer Reiter „Mitarbeiter“ im HR-Bereich**
- Tabelle aller `teamMembers` aller Führungskräfte: Name, Stellenbezeichnung, Abteilung, E-Mail, aktuelle
  Führungskraft (Name aus `registeredUsers`), Anzahl Beurteilungen. Suche und Filter nach Führungskraft/Abteilung.
- Zeilenmenü: **Führungskraft ändern**, **E-Mail ändern**, **Stellenbezeichnung ändern**, **Abteilung ändern**.

**E2.2 Führungskraft ändern (Kernfunktion, höchstes Risiko)**
- Auswahl der neuen Führungskraft aus aktiven Konten (`registeredUsers`, nicht gesperrt), mit Suche.
- **Vorschau vor dem Speichern:** welche Dokumente sich ändern (Mitarbeiter + jede Beurteilung mit Typ, Jahr,
  Status), was gleich bleibt.
- Speichern in **einem** Firestore-`batch` (alles oder nichts):
  - `teamMembers.userId` → neue UID, `ownerEmail` → neue E-Mail.
  - Beurteilungen dieses Mitarbeiters (`teamAppraisals.employeeId == member.id`) nach der in E3 Frage 1 gewählten
    Regel umhängen (`userId` und `managerId`).
  - Rücknahme ermöglichen: optionales neues Feld `managerHistory` (Array `{fromUid, fromEmail, toUid, toEmail, at,
    by}`) am Mitarbeiter. Im Protokoll alle geänderten Dokument-IDs mit alten Werten.
  - Bisherige Führungskraft optional in `sharedWith` behalten (Häkchen „Bisherige Führungskraft behält
    Lesezugriff“).
- Knopf **„Rückgängig“** im Protokoll für die letzte Umhängung eines Mitarbeiters.
- Die bestehende Besitzer-Reparatur darf die Umhängung danach **nicht** wieder zurückdrehen. Prüfen und testen.

**E2.3 Massen-Umhängung nach Organigramm**
- Die angehängten Organigramme lesen und daraus eine Zuordnung **Mitarbeiter → Führungskraft** erstellen.
- In der App: CSV-Import (Spalten `Mitarbeiter-Name`, `Mitarbeiter-E-Mail`, `Führungskraft-E-Mail`,
  `Stellenbezeichnung`, optional `Abteilung`) → **Abgleichsliste** mit Ampel: eindeutig gefunden / mehrdeutig /
  nicht gefunden / unverändert. Nichts wird gespeichert, bevor HR die Liste geprüft und Zeilen einzeln bestätigt hat.
- Kein automatisches Raten bei Namensgleichheit; mehrdeutige Zeilen ordnet HR von Hand zu.
- Die CSV mit echten Namen **nie** ins Repository legen; im Test nur synthetische Daten.

**E2.4 E-Mail, Stellenbezeichnung, Abteilung**
- HR darf `teamMembers.email`, `position`, `department` setzen **und** korrigieren (anders als die Führungskraft,
  die nur ergänzen darf). Neue optionale Felder `emailChangedAt/By`, `positionChangedAt/By` wie beim Namen.
- Gültigkeitsprüfung der E-Mail wie in `addMemberEmail`. Warnung, wenn die Adresse schon bei einem anderen
  Mitarbeiter steht.
- Bestehende Beurteilungen behalten die Stellenbezeichnung, die zum Zeitpunkt der Beurteilung galt (historisch
  korrekt). Nur neue Beurteilungen übernehmen den neuen Wert. So mit dem Auftraggeber bestätigen.
- Die **Anmelde-E-Mail eines Kontos** (Firebase Auth) ändern geht nur mit Admin SDK → E2.5.

**E2.5 Passwort**
- **Ohne Blaze (sofort möglich):** Reset-Mail gibt es schon. Ergänzen: Hinweistext für HR („Link ist 1 Stunde
  gültig, Spam-Ordner prüfen“) und Anzeige, wann zuletzt ein Reset gesendet wurde (aus `auditLog`). Für morgen
  zusätzlich prüfen (A3/B2), dass „Passwort vergessen“ auf der Anmeldeseite und die Reset-Mail wirklich ankommen
  (Absender, Spam, Sprache, Link-Ziel = offizielle App-URL).
- **Mit Blaze (nur nach ausdrücklicher Freigabe, Schutzbereich „Anmeldung“):** Cloud Function (callable), die
  serverseitig prüft, dass der Aufrufer HR-Admin ist, und dann
  - `generatePasswordResetLink` → HR kann den Link kopieren und persönlich übergeben,
  - optional `updateUser({ password })` mit **Einmal-Passwort**, plus Pflicht zur Änderung beim nächsten Login
    (neues optionales Feld `mustChangePassword` in `registeredUsers`),
  - optional `updateUser({ email })` für die Anmelde-E-Mail.
  HR sieht oder speichert **nie** ein dauerhaftes Passwort. Jede Aktion ins Protokoll, ohne das Passwort.
  Keine Admin-Schlüssel im Code oder Repository. Wird Blaze für D und E gebraucht, beide Functions im selben
  `functions/`-Ordner, gemeinsame Rollenprüfung.

### E3. Offene Fragen an den Auftraggeber (vor dem Bauen stellen)

1. Beim Umhängen: Sollen **alle** Beurteilungen mitgehen, nur **Entwürfe und das laufende Jahr**, oder nur der
   Mitarbeiter (alte Beurteilungen bleiben bei der alten Führungskraft)? Empfehlung: Entwürfe + laufendes Jahr
   gehen mit, abgeschlossene Vorjahre bleiben, alte Führungskraft behält Lesezugriff über `sharedWith`.
2. Was passiert, wenn die neue Führungskraft noch **kein Konto** hat? Empfehlung: Zuordnung vormerken, ausführen,
   sobald sie sich registriert.
3. Firebase **Blaze-Tarif** aktivieren für Passwort-Vergabe, Änderung der Anmelde-E-Mail und KI (D)? Kosten bei
   dieser Nutzerzahl gering, aber Kreditkarte nötig.
4. Sollen Änderungen an Firestore-Regeln (`registeredUsers` für HR) live gehen? Das ist Schutzbereich.

### E4. STOPP-Regel und Tests
- Besitzer-Zuordnung `userId`/`managerId`, Firestore-Regeln, Firebase Auth und Cloud Functions berühren
  `docs/PROTECTED.md`: bei jedem davon **anhalten, in einfachen Worten erklären, Freigabe abwarten.**
  Fingerprint-Baseline nur nach ausdrücklicher Freigabe mit `--update`.
- E2E-Tests nur gegen den Emulator mit synthetischen Daten, mindestens: Umhängen mit Vorschau → alte Führungskraft
  sieht den Mitarbeiter nicht mehr (außer Lesezugriff), neue sieht ihn mit allen gewählten Beurteilungen;
  Rückgängig stellt exakt den alten Zustand her; Abbruch ändert nichts; Batch-Fehler ändert nichts; Nicht-HR sieht
  den Reiter nicht und die Regeln lehnen den Schreibzugriff ab; Schalter aus → App exakt wie vorher; CSV mit
  mehrdeutigen Namen speichert nichts ohne Bestätigung; Besitzer-Reparatur dreht nichts zurück.
- Regeln mit `tests/rules/pruefen.mjs` prüfen. Die neuen Zeilen in die Testmatrix aus B1 aufnehmen.
- Vor dem Live-Gang: Firestore-Export (Variante A), dann mit einem bestehenden Konto testen.
- Referenzen: offizielle Firebase-Doku (über Context7 oder firebase.google.com): Admin SDK „Manage users“
  (`updateUser`, `generatePasswordResetLink`), „Callable functions“, Firestore „Transactions and batched writes“,
  Security Rules „`diff().affectedKeys()`“; Beispiel-Repositories `firebase/functions-samples` und
  `firebase/firebase-admin-node`. Keine fremden Abhängigkeiten in der App; sie bleibt eine einzelne `index.html`
  ohne Build.

---

## F. Sicherheit: Schwachstellen finden und beheben

Die App läuft ganz im Browser; Sicherheit entsteht deshalb vor allem durch **Firestore-/Storage-Regeln**, saubere
Ausgabe von Nutzereingaben und eine strenge Konfiguration. Alles, was im Browser geprüft wird (z. B.
`HR_ADMIN_EMAILS`/`isHRAdmin`, Rollen der Gehaltsrunde, ausgeblendete Knöpfe), ist nur Komfort und muss **zusätzlich
in den Regeln** durchgesetzt sein.

**F1. Prüfen (mit Beleg für jeden Punkt):**
- Werkzeuge: die Skill `/security-review` bzw. `/code-review` auf `index.html`, `tests/`, `functions/` und die
  Regeln; `npm audit` in `tests/` und `functions/`; Suche nach Geheimnissen im Code **und in der Git-Historie**
  (z. B. gitleaks, falls verfügbar, sonst grep nach Schlüsselmustern); Prüfung der Live-Seite mit den
  Browser-Entwicklertools.
- **Zugriffsrechte (wichtigster Punkt):** Kann ein normales Konto, ein anonymes Gast-Konto oder ein frisch
  registriertes Konto per Konsole (`db.collection(...)`) fremde `teamMembers`, `teamAppraisals`, `registeredUsers`,
  `salaryReviewData`, `salaryReviewAccess`, `salaryReviewHistory`, `auditLog`, `mail` oder Storage-PDFs lesen,
  ändern oder löschen? Kann sich jemand selbst zum HR-Admin oder zur Gehaltsrunde machen? Kann ein Gast mit einem
  Zugangscode mehr als seine eigene Selbstreflexion sehen? Jede Antwort mit Regel-Test in `tests/rules/` belegen.
- **XSS/Injection:** Alle Stellen, an denen Nutzertexte als HTML landen, insbesondere `pdfContainer.innerHTML =
  pdfHTML` (mehrere Stellen) und `modal.innerHTML` in `index.html`, PDF-Vorlagen, Glossar-Aufbereitung,
  `?import_self=` (base64-JSON aus der URL), CSV-Import (E2.3). Test: Namen/Kommentare wie
  `<img src=x onerror=alert(1)>` dürfen nirgends ausgeführt werden. CSV-Export gegen Formel-Injection
  (`=`, `+`, `-`, `@` am Zellanfang) absichern.
- **E-Mail-Collection `mail`:** Kann ein Nutzer beliebige Empfänger und beliebiges HTML eintragen und damit über
  die Firmen-Absenderadresse Phishing verschicken? Regeln und Inhalte prüfen.
- **Gast-Zugang:** Zugangscodes ausreichend lang und zufällig (`crypto.getRandomValues`, kein `Math.random`-Fallback
  für sicherheitsrelevante Codes), nicht erratbar, nicht aufzählbar; Verhalten bei abgelaufenem/entzogenem Code;
  Missbrauch der anonymen Anmeldung (massenhaft Konten, Speicher füllen).
- **Konfiguration:** CSP (`'unsafe-inline'`/`'unsafe-eval'` sind wegen Babel/Tailwind Play nötig: Risiko
  dokumentieren, nichts verschärfen, was die App bricht), externe Skripte ohne Integritätsprüfung (esm.sh, CDNs),
  feste Versionen, Clickjacking (Einbettung in fremde Seiten), autorisierte Domains in Firebase Auth, API-Key-
  Einschränkungen in der Google Cloud Console (HTTP-Referrer), App Check (Vorschlag), Passwortregeln.
- **Daten im Browser:** Was liegt in localStorage (`nw_draft_<id>` usw.) und bleibt auf gemeinsam genutzten PCs
  liegen? Wird beim Abmelden genug aufgeräumt? Personendaten in Konsolen-Logs?
- **Vercel-Vorschauen** mit echten Daten öffentlich erreichbar? Repository öffentlich: liegen dort personenbezogene
  Daten, Backups oder Screenshots mit echten Namen?
- **KI (D) und Functions (D/E):** Prompt-Injection über Kommentartexte, Missbrauch als freier Chat, Kostenmissbrauch,
  fehlende Rollenprüfung, Geheimnisse in Logs. Gegen die OWASP-Top-10 und die OWASP-Top-10 für LLM-Anwendungen prüfen.

**F2. Beheben:**
- Jeder Befund kommt in `docs/SICHERHEIT.md` mit Schweregrad (kritisch/hoch/mittel/niedrig), Ort, Nachweis,
  Lösung und Status. Echte Angriffs-Details erst nach der Behebung ausführlich dokumentieren.
- Was in der Darstellungsschicht oder in neuem Code (D/E) liegt, behebst du **sofort**, in kleinen Commits, jeweils
  mit einem Test, der die Lücke vorher zeigt und nachher geschlossen beweist (z. B. Ausgabe sauber escapen statt
  HTML zusammenkleben, CSV-Werte entschärfen, Eingaben begrenzen).
- Liegt die Behebung im Schutzbereich (Firestore-/Storage-Regeln, Auth, CSP, Datenmodell, Speicherlogik,
  Abhängigkeits-Versionen), bereitest du die Änderung fertig vor (Regeln mit Tests, Diff), erklärst Risiko und
  Lösung in einfachen Worten und **wartest auf die Freigabe**. Sicherheitsfixes haben dabei Vorrang vor neuen
  Funktionen. Regeln immer erst im Emulator mit allen bestehenden Tests prüfen, damit niemand ausgesperrt wird.
- Nach jedem Fix: Pflichtprüfungen (§3), betroffene Zeilen der Testmatrix erneut prüfen, Befund auf „behoben“
  setzen. Ziel vor dem Go-Live: keine offenen kritischen oder hohen Befunde.
- Kein Angriff auf die Live-Umgebung: Angriffstests nur im Emulator oder lokal. Auf der Live-App höchstens
  lesend prüfen (z. B. Header, geladene Skripte).

---

## 3. Prüfungen vor jedem Commit

```bash
node tests/protected/fingerprint.mjs
```

```bash
cd tests && npm install && npm test
```

- „Schutzbereich unverändert“, alle Tests mindestens so grün wie in `docs/BASELINE.md`, keine neuen
  Konsolenfehler. Baseline nur nach ausdrücklicher Freigabe mit `--update`.
- Neue Tests aus B, D, E und F bleiben im Repository, damit jeder spätere Stand dieselbe Prüfung durchläuft.
- Bestehende IDs und Texte (`#add-name`, `#add-pos`, `#add-email`, „Entwurf speichern“, „Abschließen“,
  Navigationstexte) bleiben unverändert.

## 4. Was du nie tust

- Daten, Feldnamen, Berechnungen (GPS, WAS, WIE, BARS), Speicherlogik, Auth, Rollen oder URLs eigenmächtig ändern.
- Auf der Live-App oder in Vercel-Vorschauen etwas eingeben, speichern oder löschen.
- Passwörter oder den API-Schlüssel sehen, anzeigen oder speichern.
- Echte Namen, E-Mails oder Organigramm-Daten ins Repository legen; Mitarbeiter ohne Bestätigung von HR umhängen.
- Auf `main` pushen oder mergen, Firestore-Regeln einspielen, die SharePoint-Seite veröffentlichen oder Dateien
  dort überschreiben, ohne ausdrückliche Freigabe des Auftraggebers für genau diesen Schritt.
- Abhängigkeiten der App aktualisieren oder entfernen (Ausnahme: Sicherheitsupdate nach Freigabe).
- Gefundene Sicherheitslücken verschweigen, nur notieren statt beheben, oder die Live-Umgebung angreifen.

## 5. Abschluss

Draft-PRs für jeden Branch, dazu ein Bericht in einfacher Sprache: was live ist und unter welcher URL, Ergebnis der
Testmatrix (alle Rollen, alle Seiten, alle Funktionen, KI, HR-Stammdaten), Sicherheitsbericht `docs/SICHERHEIT.md`
(was gefunden, was behoben, was auf Freigabe wartet), behobene und offene Befunde,
Vorher/Nachher der SharePoint-Seite, Rückfallplan, für E zusätzlich: wie HR es benutzt und wie man eine Umhängung
zurücknimmt, und was der Auftraggeber selbst noch tun muss (Firestore-Export, Freigaben, Blaze, API-Schlüssel,
Ausgabenlimit, Datenschutz, Betriebsrat, Info an die Mitarbeiter).

---
