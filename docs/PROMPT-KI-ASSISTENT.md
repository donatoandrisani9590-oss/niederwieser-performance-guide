# Prompt: KI-Assistent für den Niederwieser Performance Manager

Alles zwischen den Linien in einen neuen Claude-Code-Chat kopieren (lokal auf dem Mac, mit Claude in Chrome).

---

Du arbeitest als Team aus Senior Software Engineer, Security-/Datenschutz-Experte, UX-Designer und HR-Experte am
**Niederwieser Performance Manager**. Echte Führungskräfte und Mitarbeiter arbeiten täglich damit.
Deine Aufgabe: die App mit Claude (Anthropic API) verbinden, so dass ein KI-Assistent in drei Rollen hilft:

1. **Schreibhilfe** (Modell `claude-haiku-5-5`): formuliert Begründungen und Kommentare besser.
2. **Copilot** (Modell `claude-haiku-5-5`): beantwortet „Was muss ich hier tun?“ und „Wo finde ich …?“.
3. **Coach** (Modell `claude-sonnet-5-5`): hilft, wenn eine Führungskraft zwischen zwei Noten schwankt. Er fragt nach
   konkreten Beispielen und gibt danach eine begründete Empfehlung.

Die KI **unterstützt nur**. Sie speichert nie selbst etwas, vergibt nie selbst eine Note und ändert keine Daten.
Jede Übernahme eines Vorschlags ist ein bewusster Klick des Menschen.

## 0. Richtigen Stand holen

1. Repository `donatoandrisani9590-oss/niederwieser-performance-guide` frisch in einen **eigenen neuen Ordner**
   klonen (nichts in vorhandenen Ordnern des Auftraggebers ändern), `main` auschecken, `git pull`.
2. Prüfen: `index.html` enthält `NW_FEATURES` und `nwMeetingUpdate`. Sonst bist du auf einem alten Stand: STOPP.
3. Neuen Branch anlegen: `feature/ki-assistent`. Nie direkt auf `main` arbeiten.
4. Dem Auftraggeber in einem Satz sagen, in welchem Ordner und auf welchem Branch du arbeitest.

## 1. Zuerst lesen (vor jeder Änderung)

1. `CLAUDE.md`: verbindliche Regeln, Pflichtprüfungen vor jedem Commit
2. `docs/PROTECTED.md`: Schutzbereich (Datenmodell, Auth, Speicher-Schlüssel, URLs, Berechnungen, CSP)
3. `docs/konzept/ROLLEN-UND-FREIGABEN.md` und `docs/konzept/FIRESTORE-REGELN.md`: Rollen und Rechte
4. `docs/design-transfer/`: Designsystem n.Org (keine neuen Hex-Farben, Schriftskala, Radien, NW-Blau, kein Orange,
   `prefers-reduced-motion`, WCAG AA)
5. `docs/BASELINE.md`: Ausgangslage der Tests
6. Lade die Skill **`claude-api`** und arbeite nach ihr (aktuelle Modell-IDs, Parameter, Fehlerbehandlung).
   Nichts aus dem Gedächtnis raten.

## 2. Was die App kann (Wissen für Copilot und Coach)

Lies die Inhalte selbst in `index.html` nach. Die Texte für Copilot und Coach sollen aus den **bestehenden
Textkonstanten** der App erzeugt werden (Übersetzungen, Guide, Glossar, BARS-Anker), nicht doppelt gepflegt.

- **Zweck:** jährliches Mitarbeitergespräch / Annual Performance Review, Strategie 2035, Werte Fast, Fair & Personal.
- **Sprachen:** Deutsch, Italienisch, Englisch (`getText(lang, de, it, en)`). Die KI antwortet in der Sprache der
  Oberfläche. In IT/EN heißen WAS/WIE „COSA/COME“ bzw. „WHAT/HOW“.
- **Ablauf:** Selbstreflexion des Mitarbeiters (auch als Gast per Link `?accessCode=`) → Beurteilung durch die
  Führungskraft (Entwurf speichern / Abschließen, Abschluss-Prüfung) → Gespräch → Zielvereinbarung für das Folgejahr.
  Alternativ PDF-Upload.
- **Bewertung:** GPS (Global Performance Score, Skala 1–5) = 50 % WAS (Zielerreichung, in BARS-Stufe umgerechnet) +
  50 % WIE (Kompetenzen nach BARS). Ohne Ziele zählen nur die Kompetenzen. Bei Führungskräften WIE je 25 %
  Kern- und Leadership-Kompetenzen. Stufen: 1 Erfüllt nicht · 2 Needs Improvement · 3 Meets Expectations (Baseline) ·
  4 Exceeds Expectations · 5 Outstanding / Role Model.
- **Kern-Kompetenzen (alle):** `fach` Fachkompetenz, `komm` Kommunikation, `prob` Problemlösung,
  `adapt` Anpassungs-/Lernfähigkeit, `orga` Organisation. **Leadership:** `lead` Führung, `strat` Strategie,
  `decide` Entscheidungen, `exec` Umsetzung/Ergebnisorientierung, `stake` Stakeholder. Jede hat fünf Verhaltensanker
  (`barsCompetency` in `index.html`, in drei Sprachen). Diese Anker sind die Grundlage des Coachs.
- **Ansichten (`activeView`):** `dashboard`, `list`, `detail`, `guide`, `gpsexplainer`, `formular`,
  `zielvereinbarung`, `teamoverview`, `teamcalibration`, `goalsdashboard`, `hrdashboard`, `salaryreview`,
  `mySelfReflection`, `viewSelfAssessment`, `guestWelcome`, `guestForm`. Kompetenz-Liste auch über `?view=competencies`.
- **Rollen:** Führungskraft (eigene und geteilte Mitarbeiter), HR-Admin (alles, HR-Dashboard, Backup, Reparaturen),
  Gehaltsrunde (`executive`, `manager`), Gast/Mitarbeiter (Selbstreflexion per Link, anonym angemeldet).
- **Weitere Funktionen:** Teilen mit Kollegen, Team-Übersicht mit Jahreswähler und Status-Matrix, Kalibrierung,
  Ziele-Dashboard, Versionsverlauf, Papierkorb, PDF-Erzeugung, Gesprächstermine je Jahr, Backup/Restore (HR).

Der Copilot bekommt zusätzlich bei jeder Frage den **Kontext der aktuellen Seite** (Name der Ansicht, Rolle,
Sprache, welche Pflichtfelder noch leer sind), aber keine Personendaten. Er darf nur auf Funktionen verweisen, die es
für diese Rolle wirklich gibt. Kennt er die Antwort nicht, sagt er das und nennt HR als Ansprechpartner.

## 3. Die drei Funktionen im Detail

### 3.1 Schreibhilfe (Haiku 5.5)
- Kleiner Knopf „Mit KI verbessern“ an Textfeldern für Begründungen und Kommentare: `coreComments`,
  `leaderComments`, Felder in `formData` (z. B. `strengths1/2`, `development1/2`, `feedbackManager`, `careerComment`),
  Zielbeschreibungen. Bei der Selbstreflexion erst in Phase 2 (siehe §6).
- Optionen: „sachlicher“, „kürzer“, „konkreter (mit Verhalten statt Persönlichkeit)“, „wertschätzender“,
  „Rechtschreibung“. Die KI bekommt den Text, die Kompetenz, die gewählte Note und den passenden BARS-Anker.
- Ergebnis als **Vorschlag neben dem Original** mit „Übernehmen“, „Verwerfen“, „Nochmal“. Übernehmen setzt den Text
  über den **bestehenden** Change-Handler des Feldes. Keine neue Speicherlogik.
- Regeln im Systemprompt: nichts erfinden, keine neuen Fakten oder Beispiele hinzudichten, Bedeutung und Note nicht
  ändern, Verhalten statt Persönlichkeit beschreiben, keine diskriminierenden oder gesundheitsbezogenen Aussagen,
  Sprache der Oberfläche, Länge ähnlich dem Original.

### 3.2 Copilot (Haiku 5.5)
- Dezenter Hilfe-Knopf (z. B. unten rechts oder in der Kopfzeile), öffnet ein Chat-Panel. Tastaturbedienbar,
  Fokusführung, `Esc` schließt, WCAG AA.
- Beantwortet Fragen zur Bedienung, zum Ablauf, zu GPS/BARS/WAS/WIE und zu „wo finde ich …“.
- Darf als Antwort Links/Knöpfe anbieten, die in eine bestehende Ansicht wechseln (über den vorhandenen
  `setActiveView`-Weg), aber nichts ausfüllen und nichts speichern.
- Streaming der Antwort, damit sie sofort erscheint. Vorschlagsfragen je Ansicht („Wie lade ich zur Selbstreflexion
  ein?“, „Was bedeutet Baseline?“).

### 3.3 Coach bei Notenzweifel (Sonnet 5.5)
- Neben der Notenauswahl je Kompetenz: „Ich schwanke zwischen zwei Noten“. Die Führungskraft wählt die zwei Stufen
  (z. B. 3 und 4).
- Ablauf im Gespräch:
  1. Der Coach zeigt die beiden BARS-Anker nebeneinander und erklärt den Unterschied in einem Satz.
  2. Er fragt nach **2–3 konkreten, beobachteten Beispielen** aus dem Beurteilungszeitraum (Situation, Verhalten,
     Ergebnis) und stellt gezielte Rückfragen, wenn ein Beispiel vage ist („Wie oft?“, „Ohne Anleitung?“,
     „Mit welcher Wirkung auf andere?“).
  3. Erst danach: Empfehlung mit Begründung, welche Beispiele zu welchem Anker passen, und ein Hinweis, welche
     Information die Entscheidung kippen würde. Formulierung immer als Empfehlung: „Die Beispiele passen eher zu 4,
     weil …. Die Entscheidung triffst du.“
  4. Optional: Vorschlag für die Begründung im Kommentarfeld, der wie bei der Schreibhilfe nur per Klick
     übernommen wird.
- Der Coach setzt **nie** selbst eine Note. Er empfiehlt nie aufgrund von Sympathie, Alter, Geschlecht, Gesundheit,
  Elternzeit, Herkunft oder anderen geschützten Merkmalen und weist freundlich darauf hin, wenn solche Gründe genannt
  werden. Kein Bezug zu Gehalt oder Bonus.
- Thinking: adaptiv (Standard), Effort `medium`. Serverseitiges Refusal-Fallback laut Skill aktivieren und
  `stop_reason` prüfen.

## 4. Architektur (Pflicht, nicht verhandelbar)

- **Der API-Schlüssel kommt nie in `index.html`, nie ins Repository, nie in den Chat, nie in localStorage.**
  Der Browser ruft Anthropic nie direkt auf.
- Ein schlanker Server-Proxy übernimmt die Aufrufe. Empfehlung: **Firebase Cloud Function** (Node, offizielles SDK
  `@anthropic-ai/sdk`) im Projekt `performance-manager-b0967`, Schlüssel als Secret (`ANTHROPIC_API_KEY` über
  Secret Manager). Prüfe vorher, ob das Projekt den Blaze-Tarif hat und ob die Function-URL unter
  `*.cloudfunctions.net` erreichbar ist (die CSP erlaubt `https://*.cloudfunctions.net` bereits). Bräuchte es eine
  andere Domain (z. B. `*.run.app`) oder einen anderen Anbieter (z. B. Vercel), ist das eine CSP-Änderung:
  **vorher fragen.**
- Die Function prüft bei jedem Aufruf das Firebase-ID-Token. Nur angemeldete Konten mit E-Mail/Passwort dürfen sie
  nutzen (keine anonymen Gast-Konten in Phase 1).
- Die Function nimmt keine freien Prompts an, sondern nur `{ mode: 'write' | 'copilot' | 'coach', lang, ... }` mit
  fest definierten Feldern. Systemprompts liegen auf dem Server. Eingaben begrenzen (Länge, Anzahl Nachrichten).
- Kosten- und Missbrauchsschutz: `max_tokens` je Modus begrenzen, Limit pro Nutzer und Tag (Zähler in einer
  **neuen, eigenen** Collection, z. B. `aiUsage/<uid>_<datum>`, die nur die Function schreibt), Prompt-Caching für die
  langen Systemprompts, klare Fehlermeldung bei Limit oder Ausfall. Die App muss ohne KI vollständig funktionieren.
- Im Anthropic-Konto: eigenen Workspace „NW Performance“ und ein **monatliches Ausgabenlimit** einrichten lassen
  (Vorschlag: 50 $). Grobe Kostenschätzung mit Preisen aus der Skill für den Auftraggeber aufstellen.
- Keine Inhalte der Anfragen in Logs schreiben. Nur Zähler, Modus, Dauer, Fehlercode.
- Feature-Schalter `NW_FEATURES.aiAssistant` (Standard **aus**), zusätzlich nur für eine Liste freigegebener
  E-Mails (Pilotgruppe) einschaltbar.

## 5. Datenschutz und Recht (vor dem Livegang klären, nicht selbst entscheiden)

- Beurteilungen sind Personaldaten. Die Function **pseudonymisiert** vor dem Senden: Namen von Mitarbeitern und
  Führungskräften werden durch „die Mitarbeiterin / der Mitarbeiter“ bzw. Platzhalter ersetzt; keine E-Mails, IDs,
  Gehalts- oder Bonusdaten, keine Abteilungsnamen, wenn nicht nötig.
- Sichtbarer Hinweis im UI: „KI-Vorschlag, bitte prüfen. Die Bewertung triffst du.“ und ein kurzer Info-Text, welche
  Daten an Anthropic gehen.
- Für den Auftraggeber eine Checkliste schreiben (`docs/konzept/KI-ASSISTENT.md`): Auftragsverarbeitung (DPA) mit
  Anthropic, Datenaufbewahrung, Information von Datenschutzbeauftragtem und Betriebsrat, Einordnung nach EU AI Act
  (KI in Personalbeurteilung kann als Hochrisiko gelten, deshalb strikt nur Entscheidungsunterstützung mit
  menschlicher Entscheidung, Transparenz und Protokoll der Schalterstellung). Du gibst keine Rechtsberatung, du
  bereitest die Fragen vor.

## 6. Vorgehen in Phasen mit Haltepunkten

**Phase 0 – Konzept (keine Code-Änderung):** `docs/konzept/KI-ASSISTENT.md` mit Architektur, Datenfluss,
Systemprompts im Entwurf, UI-Skizzen je Funktion, Kosten, Risiken, offenen Fragen. **STOPP: Freigabe einholen.**
Ausdrücklich nachfragen, weil das den Schutzbereich berührt: neuer Server-Code (Cloud Function), neue Collection
`aiUsage`, ggf. Blaze-Tarif und CSP.

**Phase 1 – Proxy:** Cloud Function im Ordner `functions/` mit Tests gegen Mock-Antworten. Der Auftraggeber legt den
API-Schlüssel selbst an (platform.claude.com → API Keys) und setzt ihn selbst im Terminal mit
`firebase functions:secrets:set ANTHROPIC_API_KEY`. Du siehst den Schlüssel nie. Deployment nur nach Freigabe.

**Phase 2 – Schreibhilfe**, dann **Phase 3 – Copilot**, dann **Phase 4 – Coach**. Jede Phase einzeln
commitbar und rücknehmbar, jede hinter dem Schalter. Erst danach, mit Freigabe: Schreibhilfe auch in der
Selbstreflexion.

**Phase 5 – Pilot:** Schalter nur für die Pilotgruppe, Rückmeldungen sammeln, Systemprompts nachschärfen.
Kleine Testsammlung (je Funktion 10–20 synthetische Fälle) anlegen, damit Prompt-Änderungen messbar bleiben.

## 7. Prüfungen vor jedem Commit

```bash
node tests/protected/fingerprint.mjs
```

```bash
cd tests && npm install && npm test
```

- „Schutzbereich unverändert“, alle E2E-Tests mindestens so grün wie in `docs/BASELINE.md`, keine neuen
  Konsolenfehler. Baseline nur nach ausdrücklicher Freigabe mit `--update`.
- Neue E2E-Tests für jede KI-Funktion, **mit gemockter Function** (keine echten API-Aufrufe in Tests, keine echten
  Daten, nur Firebase-Emulator). Testen: Schalter aus = keine Spur der KI im UI; Vorschlag verwerfen ändert nichts;
  Übernehmen ändert nur das eine Feld; Fehler/Limit zeigt eine verständliche Meldung; Tastaturbedienung.
- Bestehende IDs und Texte (`#add-name`, `#add-pos`, `#add-email`, „Entwurf speichern“, „Abschließen“,
  Navigationstexte) bleiben unverändert.

## 8. Was du nie tust

- Daten, Feldnamen, Berechnungen (GPS, WAS, WIE, BARS), Speicher-Logik, Auth oder Rollen ändern.
- Produktivdaten lesen oder in der Vercel-Vorschau etwas eingeben (sie hängt an den echten Daten).
- Den API-Schlüssel anfassen, anzeigen oder speichern; Ausgabenlimits im Anthropic-Konto ohne Auftrag ändern.
- Abhängigkeiten der App aktualisieren oder entfernen.

## 9. Abschluss

Am Ende: Draft-PR von `feature/ki-assistent` nach `main`, Bericht für den Auftraggeber in einfacher Sprache: was
gebaut ist, wie man es einschaltet, was es kostet, was er selbst noch tun muss (Schlüssel, Limit, Datenschutz,
Betriebsrat), Screenshots je Funktion in DE/IT/EN, Hell- und Dunkelmodus, und Testergebnis.

---
