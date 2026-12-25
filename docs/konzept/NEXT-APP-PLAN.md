# Performance Manager 2: Gesamtplan für die neue App (29.11.2026)

Entscheidung des Auftraggebers vom 29.11.2026: Die App wird als Next.js-Anwendung **parallel** neu gebaut. Die
bestehende App (`index.html`) läuft unverändert weiter und bekommt nur noch Fehlerbehebungen. Abgelöst wird sie erst,
wenn die neue App nachweislich dasselbe kann. Beide lesen dieselbe Datenbank; es wird nichts kopiert oder umgezogen.

## 1. Zielbild

Eine Beurteilungs-App, die sich anfühlt wie Software eines großen Herstellers: ruhig, eindeutig, schnell, und so
selbsterklärend, dass jemand, der sie einmal im Jahr öffnet, ohne Anleitung ans Ziel kommt.

Was das konkret heißt, als prüfbare Regeln:

| Leitsatz | Regel in der App |
|---|---|
| **Eine Sache pro Bildschirm** | Jede Seite hat genau eine Hauptaktion (ein gefüllter Knopf). Alles andere ist zweitrangig gestaltet. |
| **Immer wissen, wo man ist** | Markierter Menüpunkt, Wegweiser ab der zweiten Ebene, eine Hauptüberschrift, sprechende Adresse im Browser. |
| **Die App sagt, was als Nächstes kommt** | Jede Rolle startet auf „Jetzt dran“: eine kurze Liste eigener Aufgaben mit Frist und einem Knopf. |
| **Erklären am Ort der Frage** | Fachbegriffe (GPS, WAS, WIE, BARS, Stufe) sind überall antippbar und erklären sich in einem Satz, mit Link zur Erklärseite. |
| **Nichts geht verloren** | Automatisches Speichern mit sichtbarem Zustand („Gespeichert um 14:32“), Rückgängig statt Nachfrage, wo es geht. |
| **Fehler gehören der App, nicht dem Nutzer** | Meldungen sagen, was passiert ist und was jetzt zu tun ist. Keine Fachcodes. |
| **Schnell** | Erste Ansicht in unter 1,5 s auf einem normalen Büro-Laptop; Seitenwechsel ohne Neuladen; Platzhalter statt leerer Flächen. |
| **Für alle bedienbar** | Tastatur, Vorleseprogramm, 200 % Zoom, Handy. Kontrast nach WCAG AA. Bewegung respektiert die Systemeinstellung. |
| **Eine Sprache, ein Ton** | Du-Form, kurze Sätze, dieselben Wörter für dieselben Dinge (Glossar in Abschnitt 9). Deutsch, Italienisch, Englisch. |
| **Gleiche Bausteine überall** | Nur Bausteine des Designsystems n.Org. Keine Sonderformen je Seite. |

## 2. Rollen und ihr Einstieg

| Rolle | Startseite zeigt | Hauptaktion |
|---|---|---|
| **Mitarbeiter** | Jetzt dran (Selbstreflexion starten oder fortsetzen), eigener Jahreskreis, freigegebene Beurteilung | „Selbstreflexion fortsetzen“ |
| **Führungskraft** | Jetzt dran je Mitarbeiter (Selbstreflexion fehlt, Beurteilung offen, Gespräch planen, Ziele vereinbaren), Fortschritt des Teams | der jeweils nächste Schritt der obersten Aufgabe |
| **HR** | Stand je Führungskraft, überfällige Schritte, Jahr im Überblick | „Erinnern“ bzw. Sprung in den Fall |
| **Mitarbeiter ohne Konto (Link)** | Nur der eigene Selbstreflexions-Bogen, ohne Menü | „Abschicken“ |

Eine Person kann mehrere Rollen haben (HR mit eigenem Team, Führungskraft mit eigener Beurteilung). Die Startseite
zeigt dann die Bereiche untereinander, das Menü alle zugehörigen Punkte.

## 3. Aufbau und Adressen

Jede Ansicht hat eine eigene, lesbare Adresse. Zurück und Vor im Browser funktionieren, Lesezeichen auch.

| Bereich | Adresse | Inhalt |
|---|---|---|
| Anmeldung | `/anmelden`, `/passwort`, `/bestaetigen` | Anmelden, Passwort setzen (Einladung), E-Mail bestätigen |
| Start | `/` | Jetzt dran, je Rolle |
| Mein Bereich | `/ich`, `/ich/selbstreflexion/[jahr]`, `/ich/ziele/[jahr]`, `/ich/beurteilung/[jahr]` | eigener Jahreskreis |
| Mein Team | `/team`, `/team/[person]`, `/team/[person]/beurteilung/[jahr]`, `/team/[person]/ziele/[jahr]` | Status-Matrix, Akte je Person, Bögen |
| Kalibrierung | `/team/kalibrierung` | Vergleich im eigenen Team |
| HR | `/hr`, `/hr/verteilung`, `/hr/beurteiler`, `/hr/kompetenzen`, `/hr/ziele`, `/hr/versionen`, `/hr/konten`, `/hr/sicherung`, `/hr/papierkorb` | heutige Reiter als eigene Seiten |
| Gehaltsrunde | `/gehalt` | Salary Review |
| Wissen | `/wissen`, `/wissen/gps`, `/wissen/stufen`, `/wissen/kompetenzen/[bereich]/[kompetenz]`, `/wissen/ablauf` | Erklärseiten |
| Link ohne Konto | `/s/[code]` | Selbstreflexion per persönlichem Link |

**Alte Links bleiben gültig:** `index.html?accessCode=…` leitet auf `/s/…` weiter. Die alte Adresse der App bleibt als
Rückfall bestehen.

Menü (links, wie heute): Start · Mein Bereich · Mein Team (Übersicht, Kalibrierung) · HR · Gehaltsrunde · Wissen.
Jede Rolle sieht nur ihre Punkte. Oben eine Suche („Person, Seite oder Begriff“, Strg K), unten das Konto.

## 4. Die Bereiche im Einzelnen

### 4.1 Anmeldung

- Eine ruhige, zweigeteilte Seite: links Marke und ein Satz Nutzen, rechts das Formular. Kein Wechsel-Reiter, sondern
  ein Weg: E-Mail eingeben → die App erkennt, ob es das Konto gibt → Passwort oder „Konto anlegen“.
- Einladung: Der Link aus der E-Mail führt auf „Passwort festlegen“ und danach direkt auf die Startseite.
- Klare Zustände: falsches Passwort, Konto gesperrt, E-Mail nicht bestätigt, keine Firmen-Adresse. Jeweils mit dem
  nächsten Schritt.
- Sprachwahl schon hier. Hinweis auf den Selbstreflexions-Link für Personen ohne Konto.

### 4.2 Startseite „Jetzt dran“

- Begrüßung mit Namen, darunter höchstens fünf Aufgaben, die wichtigste groß. Jede Aufgabe: was, für wen, bis wann,
  ein Knopf.
- Darunter der **Jahreskreis** als Leiste (Zielvereinbarung → Zwischenstand → Selbstreflexion → Beurteilung und
  Gespräch → Freigabe) mit dem heutigen Stand. Er erklärt den Ablauf ohne Text.
- Leere Zustände sagen, warum nichts zu tun ist und wann es weitergeht („Die nächste Runde beginnt im November“).

### 4.3 Mein Team

- Status-Matrix wie heute (sie ist die stärkste Seite), dazu **Akte je Person**: alles zu einer Person auf einer
  Seite, Jahr für Jahr, mit Verlauf.
- Sammelaktionen: allen ohne Selbstreflexion den Link senden, alle Gespräche planen.
- Filter merken sich die Auswahl. Spalten bleiben beim Scrollen stehen.

### 4.4 Die Bögen (Selbstreflexion, Zielvereinbarung, Beurteilung)

- **Geführter Ablauf** statt eines langen Formulars: Schritte links (Ziele, Kompetenzen, Stärken und Entwicklung,
  Zusammenfassung), ein Schritt je Bildschirm, Fortschritt sichtbar, jeder Schritt einzeln speicherbar. Wer mag,
  schaltet auf „alles auf einer Seite“ um.
- **Zwei Spalten in der Beurteilung:** links die eigene Einschätzung, rechts die Selbstreflexion des Mitarbeiters,
  Abweichungen hervorgehoben.
- **Verhaltensanker direkt am Regler:** Beim Wählen einer Stufe steht der passende Anker daneben. Kein zweites
  Fenster mehr.
- **Zusammenfassung vor dem Abschluss:** Ergebnis mit Herleitung (Gewicht × Stufe = Beitrag), Liste fehlender
  Angaben, erst dann „Abschließen“.
- Automatisches Speichern mit Zeitangabe, Konflikt-Hinweis bei zwei offenen Fenstern, Druck und PDF aus derselben
  Ansicht.

### 4.5 Mein Bereich

- Wie gebaut (Ziele, Selbstreflexion, Beurteilung je Jahr), ergänzt um den Zwischenstand der eigenen Ziele und
  „Gelesen und besprochen“.

### 4.6 HR

- Startseite HR: Stand je Führungskraft (gebaut), überfällige Schritte, Erinnern mit einem Klick.
- Die heutigen Reiter werden eigene Seiten mit eigener Adresse. Tabellen mit Suche, Filter, Export.
- Konten: Zugänge vorbereiten und einladen (gebaut), später Konto löschen und Einladungs-Mail mit eigenem Text
  (braucht den Server-Teil).
- Jede Änderung an Abgeschlossenem mit Begründung (gebaut) und zentralem Protokoll als eigene Seite.

### 4.7 Wissen: die Erklärseiten

Die Erklärungen sind heute lange Textseiten. Neu:

- **„So entsteht dein GPS“** als interaktive Seite: Regler für Zielerreichung und Kompetenzen, das Ergebnis rechnet
  live mit, jeder Schritt der Formel ist sichtbar.
- **„Die fünf Stufen“**: eine Skala von 1 bis 5 mit je einem Satz und einem Beispiel; von dort in jede Kompetenz.
- **Kompetenzen**: je Kompetenz eine Seite mit den fünf Ankern nebeneinander, Beispielen je Bereich und
  Beobachtungstipps. Dieselben Texte erscheinen im Bogen am Regler.
- **„Der Ablauf im Jahr“**: der Jahreskreis mit Rollen und Fristen.
- Überall durchsuchbar; jeder Fachbegriff im Rest der App verlinkt hierher.

## 5. Was aus den drei untersuchten Projekten einfließt

Untersucht am 29.11.2026 (Bericht `docs/benchmark/BENCHMARK.md`). Kein Code wird übernommen (GPL-2.0, AGPL-Plattform,
keine Lizenzdatei), nur Ideen.

| Idee | Quelle | Wo in der neuen App | Etappe | Neue Daten |
|---|---|---|---|---|
| Stand je Führungskraft, überfällige Schritte | GoalTrack Pro | HR-Startseite, „Erinnern“ | 3 | nein |
| Laufende Gewichtssumme mit Rest | GoalTrack Pro | Zielbogen (gebaut, wird übernommen) | 2 | nein |
| Herleitung des Ergebnisses (Gewicht × Stufe = Beitrag) | HR Performance Evaluation | Zusammenfassung im Bogen, Mein Bereich, Erklärseite GPS | 2 | nein |
| „Fehlende Angaben“ als Liste statt stillem Teilwert | HR Performance Evaluation | Zusammenfassung vor dem Abschluss (heute als Dialog) | 2 | nein |
| Begründung bei Änderungen an Abgeschlossenem | HR Performance Evaluation | Bögen, Versionen (gebaut) | 2 | freigegeben |
| Bestätigung durch den Mitarbeiter | HR Performance Evaluation | Mein Bereich (gebaut) | 1 | freigegeben |
| **Zwischenstand je Ziel** (Stand, Ampel, Notiz, Datum) | Steedos OKR, GoalTrack Pro | Zielbogen, Mein Bereich, Startseite | 2 | ja, zur Freigabe |
| **Messbare Ziele** (Start, Ziel, Richtung, Vorschlag der Zielerreichung) | Steedos OKR, GoalTrack Pro | Zielbogen, Beurteilung | 2 | ja, zur Freigabe |
| Status je Entwicklungsmaßnahme mit Wiedervorlage | HR Performance Evaluation | Beurteilung, Akte je Person | 2 | ja, zur Freigabe |
| Jahr abschließen und sperren | HR Performance Evaluation, Steedos OKR | HR | 3 | ja, zur Freigabe |
| Interne Notiz, die beim Teilen nicht mitgeht | HR Performance Evaluation | Beurteilung | 2 | ja, zur Freigabe |
| Rechte auf dem Server prüfen | Gegenbeispiel GoalTrack Pro (prüft die Berichtslinie nicht) | Server-Teil | 4 | nein |
| Rechenkern als eigenes, getestetes Modul | HR Performance Evaluation | `domain/` | 0–2 | nein |
| Vordefinierte Filter (meine, Team, Firma) | Steedos OKR | Tabellen in Team und HR | 1–3 | nein |

Bewusst nicht: Zielhierarchie mit OKR, Ziele vom Mitarbeiter mit Genehmigung, Pflicht-Eingaben je Quartal, drei
getrennte Rollen je Beurteilung, 360°-Feedback, Skala 0–120 (Gründe im Bericht).

## 6. Gestaltung

- **Grundlage bleibt n.Org** (`docs/design-transfer/`): Farben, Schrift Inter, Abstände, Radien, Schatten, Bewegung.
  Die React-Bausteine des Pakets werden direkt verwendet.
- **Neu dazu** (als Bausteine, nicht je Seite): Schritt-Leiste für Bögen, Jahreskreis, Aufgaben-Karte,
  Vergleichs-Spalte, Erklär-Karte für Fachbegriffe, Daten-Tabelle (Suche, Filter, feste Spalte), Befehls-Suche,
  Speicher-Anzeige.
- **Ruhe:** viel Weißraum, eine Akzentfarbe (NW-Blau), Grün nur für „passt“, Amber für Hinweis, Rot für Fehler.
  Keine dekorativen Flächen.
- **Bewegung:** nur wo sie etwas erklärt (Aufklappen, Schritt-Wechsel, Speichern), 150–280 ms.
- **Größen:** Desktop zuerst, alle Seiten am Handy nutzbar; Tabellen werden am Handy zu Karten.
- **Sprache der Oberfläche:** Glossar in Abschnitt 9; ein Wort je Sache.

## 7. Architektur

```
web/                       neue Anwendung (eigener Ordner, eigene Abhängigkeiten)
  src/app/                 Seiten nach Adresse (Next.js App Router)
  src/ui/                  Bausteine aus dem n.Org-Paket + die neuen Bausteine
  src/features/<bereich>/  je Bereich: Ansichten, Formulare, Texte
  src/domain/              Fachlogik ohne Oberfläche: Rechenkern, Jahres-Zuordnung, Status, Prüfungen
  src/data/                Zugriff auf die Datenbank: typisierte Lese- und Schreibfunktionen
  src/i18n/                Texte DE, IT, EN
  src/server/              Server-Teil (ab Etappe 4)
  tests/                   Tests der neuen App
```

- **Fachlogik getrennt von der Oberfläche.** Der Rechenkern (Zielerreichung → Stufe, WAS, WIE, GPS), die
  Jahres-Zuordnung und die Status-Logik sind reine Funktionen mit eigenen Tests. Sie werden gegen die Funktionen der
  alten App geprüft: gleiche Eingaben, gleiche Ergebnisse.
- **Datenzugriff an einer Stelle.** Jede Unterlage wird beim Lesen in einen festen Typ überführt; fehlende neue
  Felder bekommen dort ihre Vorgabe. Alte Unterlagen werden nie umgeschrieben, nur weil sie geöffnet wurden.
- **Dieselbe Datenbank, dieselben Regeln.** Kein zweiter Datenbestand, keine Kopie.
- **Seiten laufen im Browser** hinter der Anmeldung; der Server liefert die Hülle und (ab Etappe 4) geprüfte
  Aktionen: Konten anlegen und löschen, Einladungen mit eigenem Text, Erinnerungen, PDF.
- **Schalter für Neues** wie heute, standardmäßig aus.
- **Technik:** Next.js 16, React 19, TypeScript, Tailwind 4 mit den n.Org-Tokens, Firebase (Auth, Firestore),
  Playwright für Browser-Tests.

## 8. Sicherheit der Daten

1. Gebaut und getestet wird nur gegen den Emulator mit Testdaten.
2. Vor jeder Änderung an Datenmodell, Jahres-Zuordnung oder Status läuft die Platz-Prüfung gegen die Sicherung, für
   die alte und die neue App.
3. **Zwillings-Prüfung:** Dieselben Testdaten, beide Apps, gleiche Zahlen und gleiche Plätze. Sie ist die
   Voraussetzung für jede Etappe ab 1.
4. Neue Felder nur ergänzend und erst nach Freigabe. Die alte App ignoriert sie.
5. Vor dem Umschalten: Leseprobe der neuen App gegen die echten Daten, ohne zu schreiben.
6. Die strengeren Datenbankregeln (Stufe 2) gelten für beide Apps und kommen vor „Mein Bereich“.

## 9. Glossar (ein Wort je Sache)

| Wort | Bedeutung | Nicht verwenden |
|---|---|---|
| Beurteilung | Bogen der Führungskraft für ein Jahr | Review, Appraisal, Bewertung |
| Selbstreflexion | Bogen des Mitarbeiters | Self-Assessment, Selbsteinschätzung |
| Zielvereinbarung | Ziele für ein Jahr | Goals, MBO |
| Zwischenstand | kurzer Stand eines Ziels im Jahr | Check-in |
| Stufe | Wert 1 bis 5 einer Kompetenz oder Zielerreichung | Score, Rating, BARS-Wert |
| GPS | Gesamtergebnis aus Zielen und Kompetenzen | – |
| Freigeben | Beurteilung für den Mitarbeiter sichtbar machen | Teilen, Sharen |
| Gehaltsrunde | Jährliche Gehaltsüberprüfung | Salary Review |

Fachbegriffe wie GPS, WAS und WIE bleiben, weil sie im Haus eingeführt sind; sie werden an jeder Stelle erklärt.

## 10. Etappen

| Etappe | Inhalt | Fertig, wenn |
|---|---|---|
| **0 Fundament** | Projekt, Bausteine, Anmeldung, Hülle mit Menü und Wegweiser, Startseite (Gerüst), eine echte Erklärseite, Tests und Prüfungen eingehängt | Anmelden im Emulator, alle Adressen erreichbar, Tests grün, alte App unberührt |
| **1 Ansichten** | Startseite je Rolle, Team-Übersicht, Akte je Person, Mein Bereich, Wissen komplett | Zwillings-Prüfung für alle Lese-Ansichten grün |
| **2 Bögen** | Rechenkern, Selbstreflexion, Zielvereinbarung, Beurteilung als geführter Ablauf, PDF und Druck | Gleiche Zahlen wie die alte App für alle Testfälle; Bögen der einen App öffnen korrekt in der anderen |
| **3 HR** | HR-Seiten, Kalibrierung, Versionen, Papierkorb, Gehaltsrunde, Sicherung | alle HR-Tests grün |
| **4 Server-Teil** | Rechte auf dem Server, Konten, Einladungen, Erinnerungen | braucht einen Dienst-Schlüssel bei Vercel |
| **5 Ablösung** | Pilot mit ein bis zwei Führungskräften, Leseprobe gegen echte Daten, Umschalten der Adresse, alte App als Rückfall | Auftraggeber gibt frei |

Neue Fachfunktionen aus Abschnitt 5 (Zwischenstand, messbare Ziele, Status der Maßnahmen, Jahr abschließen, interne
Notiz) entstehen nur in der neuen App, jeweils nach Freigabe der neuen Felder.

### Stand (29.11.2026)

- **Etappe 0** fertig (PR 12): Projekt, Bausteine, Anmeldung, Hülle, Startseite, „So entsteht dein GPS“.
- **Etappe 1** fertig (PR 14), alles nur lesend:
  - Platz-Logik als Modul mit Zwillings-Prüfung gegen die bisherige App (auch gegen die lokale Sicherung: 0 Abweichungen).
  - Mein Team: Stand je Mitarbeiter und Jahr, Kennzahlen, nächster Schritt.
  - Mein Bereich: eigene Ziele, Selbstreflexion und freigegebene Beurteilung je Jahr, mit denselben Grenzen wie die bisherige App.
  - Startseite „Jetzt dran“: die eigene Selbstreflexion und die offenen Schritte des Teams.
  - Wissen: Stufen, Kompetenzen (Inhalte per Skript aus der bisherigen App, mit Abgleich), Ablauf im Jahr.
  - Deutsch, Italienisch, Englisch mit gemerkter Sprachwahl (Browser-Schlüssel `nw_web_lang`, nur in der neuen App).
- Noch offen aus Etappe 1: Der Titel im Browser-Reiter der Anmeldeseite ist nur deutsch. Ausfüllen und Einzelansicht der Bögen folgen mit Etappe 2.

## 11. Regeln während des Umbaus

- Alte App: nur Fehlerbehebungen. Keine neuen Funktionen.
- Die offenen Änderungen (PR 7 bis 11) sind die Vorlage; sie sollten vor Etappe 1 geprüft und zusammengeführt sein.
- Jede Etappe eigener Branch und eigener PR. Nichts geht live, bevor Etappe 5 freigegeben ist.
- Die Schutzregeln aus `CLAUDE.md` gelten für beide Apps.

## 12. Was der Auftraggeber beitragen muss

| Wann | Was |
|---|---|
| vor Etappe 1 | PR 7 bis 11 prüfen und zusammenführen; Datenbankregeln einspielen |
| Etappe 0–1 | ein zweites Vercel-Projekt für die neue App (Vorschau-Adresse) |
| Etappe 2 | Freigabe der neuen Felder je Funktion |
| Etappe 4 | Dienst-Schlüssel für Firebase als Geheimnis bei Vercel |
| Etappe 5 | Pilot-Personen benennen, Betriebsrat und Datenschutz, Freigabe zum Umschalten |

## 13. Risiken

| Risiko | Gegenmittel |
|---|---|
| Die neue App rechnet anders | Rechenkern als eigenes Modul, geprüft gegen die alte App mit denselben Fällen |
| Unterlagen erscheinen am falschen Platz | Platz-Prüfung und Zwillings-Prüfung vor jeder Etappe |
| Zwei Stände laufen auseinander | Feature-Stopp für die alte App; Vorlage ist der zusammengeführte Stand |
| Der Umbau dauert länger als gedacht | Etappen sind einzeln nutzbar; die alte App bleibt voll einsatzfähig |
| Mehr Abhängigkeiten als heute | feste Versionen, wenige Pakete, Prüfung bei jedem Update |
