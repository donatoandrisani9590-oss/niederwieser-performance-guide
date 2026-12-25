# Neue App: Stand gegenüber der bisherigen App

Stand 30.11.2026, nach den Entscheidungen des Auftraggebers. Grundlage ist die Funktionsinventur der bisherigen App (`docs/audit/FUNKTIONSINVENTUR.md`, Nummern
in Spalte 1). Die neue App löst die bisherige erst ab, wenn jede Zeile hier „fertig“ oder ausdrücklich vom
Auftraggeber gestrichen ist (Regel: nichts stillschweigend weglassen).

**fertig** = gebaut und im Browser getestet · **teilweise** = nutzbar, aber mit Lücke (steht dabei) · **offen** = noch
nicht gebaut.

| # | Bereich | Funktion der bisherigen App | Neue App | Anmerkung |
|---|---|---|---|---|
| 1 | Rahmen | Seitenleiste, Handy-Menü, Sprache DE/IT/EN | fertig | Wegweiser statt „Zurück/Start“ |
| 2 | Rahmen | Fehlerseite, Meldungen, einheitlicher Dialog | fertig | mit Hinweis bei fehlender Internetverbindung |
| 3 | Rahmen | HR-Copilot | entfällt | Entscheidung des Auftraggebers vom 30.11.2026: kein HR-Copilot. Fachbegriffe und Anker findet die Suche (Strg K) und der Bereich Wissen |
| 4 | Anmeldung | Anmelden, Passwort vergessen, Abmelden, Sitzung bleibt | fertig | Registrieren mit Firmen-Adresse und E-Mail-Bestätigung; gesperrte Konten werden abgemeldet. Ausnahmen für fremde Adressen gibt es nicht (Entscheidung vom 30.11.2026) |
| 5 | Start | Stand des Jahres, offene Punkte mit Direktaktion | fertig | „Jetzt dran“ führt zum Team bzw. zur Selbstreflexion |
| 6 | Team | Mitarbeiter anlegen | fertig | mit Nachfrage bei gleichem Namen |
| 7 | Team | Status je Jahr, Jahreswähler | fertig | gleiche Zuordnung, mit der Sicherung verglichen |
| 8 | Team | Kartenansicht | fertig | am Handy automatisch |
| 9 | Team | Selbstreflexion einladen (Link, Versand, Erinnern) | fertig | Link kopieren; „Einladung senden“ mit fertigem Text für Outlook, Mail-Programm oder zum Kopieren (dient auch als Erinnerung). Die App verschickt wie bisher nichts selbst |
| 10 | Team | Selbstreflexion ansehen, PDF | fertig | Druck über den Browser |
| 11 | Team | Termin planen, Gespräch geführt, Zielgespräch geführt | fertig | je Jahr; ein Haken aus einem anderen Jahr bleibt erhalten |
| 12 | Team | Mit Führungskraft teilen | fertig | teilen und beenden durch die eigene Führungskraft; die geteilte Führungskraft kann sich selbst austragen (Vorgabe vom 29.11.2026; der Regel-Vorschlag erlaubt genau das Entfernen der eigenen Adresse) |
| neu | HR | Berichtslinien: Mitarbeiter neu zuordnen, mit Verlauf | fertig | Vorgabe vom 29.11.2026; `/hr/zuordnung`; schreibt nur den Mitarbeiter-Eintrag, siehe „Erweiterung des Datenmodells“ |
| 13 | Team | PDF hochladen, ansehen, ersetzen, löschen | fertig | Menü „PDF-Unterlagen“; gleiche Unterlage, gleiche Kennung. Der Dateispeicher wird nur mit echten Daten benutzt; im Teststand liegen kleine Dateien wie bisher direkt in der Unterlage |
| 14 | Team | E-Mail ergänzen | fertig | |
| 15 | Team | Mitarbeiter entfernen (Papierkorb) | fertig | Name eintippen, Sicherungsdatei, erst Papierkorb, dann löschen; strenger als bisher: ohne Papierkorb wird nichts gelöscht |
| 16 | Team | Mit Mitarbeiter teilen (Freigabe der Beurteilung) | fertig | einzeln freigeben und zurücknehmen; Sammel-Freigabe eines Jahres durch HR auf der HR-Seite |
| 17 | Beurteilung | Ziele, Kompetenzen mit Ankern, GPS, Entwicklung, Karriere, Feedback | fertig | mit Bonus-Berechnung je Ziel und „Wünsche für das kommende Jahr“ |
| 18 | Beurteilung | Ziele übernehmen, Selbstreflexion daneben | fertig | Stufen, Kommentare und Wünsche daneben; Hinweis ab zwei Stufen Abweichung |
| 19 | Beurteilung | Entwurf, Abschließen mit Prüfung, Versionsverlauf, PDF | fertig | frühere Fassungen im Bogen aufklappbar; ändert HR eine abgeschlossene Beurteilung inhaltlich, ist eine Begründung Pflicht (steht im Verlauf und im Protokoll) |
| 20 | Zielvereinbarung | Ziele, Entwicklungsziele, Bonus, Entwurf/Abschließen | fertig | mit SMART-Hinweisen (gegen die bisherige App geprüft), Bonus je Ziel und Übernahme der Maßnahmen aus der letzten Beurteilung |
| 21 | Selbstreflexion | eigener Bogen, Auto-Save, Abschicken | fertig | in „Mein Bereich“, mit Übernahme der vereinbarten Ziele |
| 22 | Mitarbeiter-Link | Bogen ohne Konto über Zugangscode | fertig | Willkommensseite, Bogen, Auto-Save, Abschicken; Adresse ist `/s?accessCode=…`, alte Links (`/?accessCode=…`) werden nicht umgeleitet (Entscheidung vom 29.11.2026: für 2026 ist nichts versendet, 2025 ist abgeschlossen) |
| 23 | Wartende Selbstreflexionen | Übernahme über die Adresse der Führungskraft | fertig | Hinweis auf der Startseite; Übernahme legt den Mitarbeiter an (oder nutzt den vorhandenen) und ordnet die Unterlage zu |
| 24 | Kalibrierung | Kennzahlen, Heatmap, Warnungen | fertig | mit Sortierung der Tabelle und Peer-Learning (gleiche Regel wie bisher) |
| 25 | HR | Übersicht: Jahresfilter, Liste mit Suche/Filter, Ansehen, Bearbeiten | fertig | mit Kennzahlen, CSV-Export (gleiche Spalten und Absicherung wie bisher), Drucken und Löschen einzelner Unterlagen über den Papierkorb |
| 26 | HR | Auswertungen (Normalverteilung, Rater-Bias, Kompetenz-Radar) | fertig | `/hr/auswertungen`: gleiche Rechnung (gegen die bisherige App geprüft), neu mit Jahreswahl; Einzelauswahl, Schnellwahl obere/untere 25 %, Detailtabellen und Begründungen je Kompetenz |
| 27 | HR | Versionen, Backup erstellen, Backup laden mit Vergleich, wiederherstellen | fertig | Versionen ansehen und exportieren (`/hr/versionen`); Sicherung laden, vergleichen, einzeln oder gesammelt wiederherstellen (`/hr/sicherung`). Strenger als bisher: Gesammelt wird nichts überschrieben, was aktuell neuer ist, außer es wird ausdrücklich gewählt |
| 28 | HR | Papierkorb: Wiederherstellen, endgültig löschen | fertig | getestet: nach Entfernen und Wiederherstellen steht jede Unterlage Feld für Feld wie vorher |
| 29, 30 | HR | Benutzer, Werkzeuge | fertig | Benutzer (`/hr/benutzer`) und „Zugänge vorbereiten“ (`/hr/zugaenge`). Die Werkzeuge „Versionshistorie für alle anlegen“ und „Zuordnung reparieren“ entfallen (Entscheidung vom 30.11.2026) |
| 31 | Gehaltsrunde | Budget, Tabelle, Zugriffe, Verlauf, Export | fertig | gleiche Unterlage und Rechnung (Zwillings-Prüfung); Schutz vor Überschreiben wie bisher; Zugriffe vergibt HR, neu mit Auswahl der zugewiesenen Zeilen; Verlauf zum Lesen. Einen Export hat die bisherige App an dieser Stelle nicht |
| 32 | Ziel-Dashboard | Kennzahlen, Details | fertig | `/ziele`, nur lesen; gleiche Zählweise. Jede Zielvereinbarung steht als eigener Eintrag (bisher verdeckte bei „Alle Jahre“ die spätere Vereinbarung einer Person die frühere; betrifft 1 Person in der Sicherung) |
| 33 | Wissen | Anleitung, Kompetenzen, GPS, Stufen, Ablauf | fertig | mit Glossar (Wortlaut aus der bisherigen App) |
| 34 | Daten | Zyklus Juli–Juni, alte Daten laden unverändert | fertig | Zwillings-Prüfung und Rundlauf über die Sicherung |
| 35 | Sicherheit | Regeln, Maskierung | fertig | Regeln sind dieselben; dazu die Schreibsperre der Leseprobe (`web/src/data/write.ts`) |
| neu | Server-Teil | Konto löschen durch HR | fertig (Teststand) | Etappe 4. `/hr/benutzer` → „Konto löschen“. Der Server prüft selbst: nur HR, nie das eigene oder ein HR-Konto, kein Konto mit eigenem Team (erst neu zuordnen). Gelöscht wird nur das Anmelde-Konto; der Eintrag bleibt gesperrt stehen, alle Unterlagen bleiben. Mit echten Daten erst aktiv, wenn der Dienst-Schlüssel (`NW_SERVICE_ACCOUNT`) hinterlegt und das Schreiben eingeschaltet ist; bis dahin fehlt der Menüpunkt |
| entfällt | E-Mail | Versand durch die App | entschieden | Entscheidung vom 30.11.2026: kein eigener Mail-Dienst. Einladung und Erinnerung öffnen Outlook mit fertigem Entwurf (dazu Mail-Programm und Kopieren); gesendet wird von der Person selbst |
| neu | HR | Überfällige Schritte je Führungskraft, Erinnerung | fertig | Fristen: Selbstreflexion 30.11., Beurteilung 31.01., Zielvereinbarung Ende Februar. Erinnerung als fertiger Text (Mail-Programm oder Kopieren); keine neuen Felder |
| neu | Ziele | Zwischenstand je Ziel, messbare Ziele | fertig | `/team/zwischenstand`: Ampel, Wert, Notiz, Verlauf; Messgröße mit Start und Ziel; Vorschlag der Zielerreichung in der Beurteilung; Ampel in „Mein Bereich“. Neue Felder, siehe unten |
| neu | Entwicklung | Status je Entwicklungsmaßnahme mit Wiedervorlage | fertig | auf derselben Seite; fällige Wiedervorlagen stehen auf der Startseite. Neues Feld, siehe unten |
| neu | Beurteilung | Interne Notiz | fertig | nur für die verfassende Person; eigene Sammlung, die der Mitarbeiter nicht lesen kann. Braucht die neue Regel |
| neu | HR | Jahr abschließen und wieder öffnen | fertig | abgeschlossenes Jahr: Beurteilung, Zielvereinbarung und Zwischenstand nur ansehen (HR ausgenommen). Braucht die neue Regel |
| neu | Team | Akte je Person | fertig | `/team/akte`: je Jahr Stand von Selbstreflexion, Beurteilung (GPS, Gespräch, Freigabe) und Zielvereinbarungen, Zwischenstand, Berichtslinie mit Verlauf. Nur lesen, keine neuen Daten |
| neu | HR | Zentrales Protokoll | fertig | `/hr/protokoll`: letzte 500 Einträge, Suche und Bereich. Nur lesen |
| neu | Rahmen | Suche (Strg K) | fertig | Seiten, Personen (Führungskraft: eigenes Team, HR: alle) und Fachbegriffe. Nur lesen |
| neu | Rahmen | Geschäftsjahr-Leiste, Sprachwahl mit Flagge | fertig | auf jeder Seite mit Jahreswahl (Mein Team, HR, Kalibrierung, Zwischenstand, Ziel-Dashboard, Auswertungen): Jahr groß und mit Erklärung; Mein Bereich: ein Geschäftsjahr zur Zeit, jedes neue Jahr kommt von selbst dazu. Sprachwahl oben neben der Suche |
| neu | Team | Sammel-Einladung zur Selbstreflexion | fertig | je Person ein Outlook-Entwurf mit persönlichem Link; schreibt nichts |
| neu | Bögen | Geführter Ablauf „Schritt für Schritt“ | fertig | umschaltbar in Beurteilung, Zielvereinbarung und Selbstreflexion; Vorgabe „Alles auf einer Seite“, die Wahl bleibt gemerkt (Browser-Schlüssel `nw_web_form_mode`, nur neue App). Gespeichert und geprüft wird immer der ganze Bogen |

Zusätzlich in der neuen App, in der bisherigen nur hinter Schaltern: „Mein Bereich“ mit eigener Lese-Ansicht,
„Gelesen und besprochen“, Selbstreflexion direkt am Mitarbeiter-Eintrag.

## Entscheidungen des Auftraggebers vom 30.11.2026

1. Das Feld `teamMembers.managerHistory` und die Austragen-Regel im Regel-Vorschlag sind freigegeben.
2. Die beiden HR-Werkzeuge „Versionshistorie für alle anlegen“ und „Zuordnung reparieren“ entfallen.
3. Konten ohne Firmen-Adresse: keine Ausnahmen.
4. Etappe 4 (Server-Teil) ist gewünscht; sie braucht den Dienst-Schlüssel bei Vercel.
5. Etappe 5 (Ablösung) ist freigegeben. Ablauf: `docs/konzept/ABLOESUNG.md`.
6. Kein Demo-Modus mit erfundenen Daten.

## Erweiterung des Datenmodells (freigegeben am 30.11.2026)

**`teamMembers.managerHistory`** (neu, optional): Liste der Wechsel der Führungskraft. Je Wechsel: Zeitpunkt, bisherige
und neue Führungskraft (Kennung, Adresse, Name), wer geändert hat, Grund, ob die bisherige Führungskraft Einblick behält.

- Geschrieben wird nur von der neuen App, nur durch HR, nur beim Neu-Zuordnen (`/hr/zuordnung`).
- Beim Neu-Zuordnen ändern sich am Mitarbeiter-Eintrag außerdem die vorhandenen Felder `userId` und `ownerEmail`
  (Besitzer, gleiche Bedeutung wie bisher) und gegebenenfalls `sharedWith`. Keine Unterlage wird angefasst.
- Fehlt das Feld, verhält sich alles wie vorher. Die bisherige App liest das Feld nicht und lässt es stehen.
- Bis zur Ablösung arbeitet die neue App nur mit Testdaten; in echten Daten entsteht das Feld erst danach.

Zu wissen: Die bisherige App gleicht, sobald HR sie öffnet, die Kennung der Führungskraft in den Unterlagen an den
aktuellen Besitzer an (vorhandene stille Korrektur, der alte Wert wird dabei vermerkt). Der Name der Führungskraft,
die eine Beurteilung geführt hat, bleibt in der Unterlage stehen.

## Weitere Entscheidungen vom 30.11.2026

7. Kein eigener E-Mail-Dienst. Wo die App eine Nachricht vorbereitet, öffnet sich Outlook mit fertigem Entwurf.
8. Kein HR-Copilot.
9. Neue Felder und Sammlungen dürfen ohne Rückfrage ergänzt werden, solange bestehende Daten unberührt bleiben.

## Erweiterungen vom 30.11.2026 (Ausbau, freigegeben: „du kannst ruhig die neuen Datenfelder bauen“)

Alles ist ergänzend und optional. Geschrieben wird nur von der neuen App. Fehlt ein Feld, verhält sich alles wie vorher.

| Was | Wo | Inhalt | Wer schreibt |
|---|---|---|---|
| `goalMeasures` | Zielvereinbarung (`teamAppraisals`, oberste Ebene) | je Ziel-Kennung: Einheit, Startwert, Zielwert | Führungskraft, HR |
| `goalCheckins` | Zielvereinbarung, oberste Ebene | Liste, nur anhängen: Ziel-Kennung, Zeitpunkt, wer, Ampel, Wert, Notiz | Führungskraft, HR |
| `measureStatus` | Beurteilung, oberste Ebene | je Maßnahmen-Kennung: Status, Wiedervorlage, Notiz, Zeitpunkt, wer | Führungskraft, HR |
| `managerNotes` | neue Sammlung, Kennung `<Beurteilung>_<Person>` | Notiz, Beurteilung, Mitarbeiter, verfassende Person, Zeitpunkte | verfassende Person |
| `cycleLocks` | neue Sammlung, Kennung = Jahr | abgeschlossen ja/nein, wann, durch wen | HR |

- Vorhandene Felder der Unterlagen (Ziele, Gewichtung, Status, Versionen, `updatedAt`) werden dabei nicht angefasst.
  Die Browser-Tests vergleichen die Unterlage vorher und nachher Feld für Feld.
- Die bisherige App liest die neuen Felder nicht. Beim Speichern ändert sie einzelne Felder und lässt die neuen stehen.
  Ausnahme: „Backup laden und wiederherstellen“ in der bisherigen App setzt eine Unterlage auf den Stand der Sicherung
  zurück; neue Felder, die in der Sicherung fehlen, sind danach weg.
- `managerNotes` und `cycleLocks` brauchen die beiden neuen Abschnitte im Regel-Vorschlag (`tests/rules/vorschlag.rules`).
  Solange die Regeln nicht eingespielt sind, meldet die interne Notiz „noch nicht freigeschaltet“ und kein Jahr gilt
  als abgeschlossen.
- Die Sicherung der neuen App (HR → Sicherung) enthält beide Sammlungen.
- Grenzen, bewusst so: Die Notiz zu einem Zwischenstand sieht der Mitarbeiter in der App nicht, technisch liegt sie
  aber in der Zielvereinbarung, die er lesen darf. Vertrauliches gehört in die interne Notiz. Die Jahressperre gilt in
  der neuen App; die bisherige App kennt sie nicht, und die eigene Selbstreflexion des Mitarbeiters sperrt sie nicht.
- Mit der Sicherung geprüft: 187 Unterlagen, in keiner sind die neuen Felder vorhanden, und jede Auswertung der neuen
  Felder liefert dort „nichts eingetragen“.

## Hilfen in den Bögen (30.11.2026, nur Anzeige, keine neuen Felder)

- **Stufen erklärt:** Beim Überfahren oder mit der Tastatur zeigt jede Stufe 1 bis 5 ihre Beschreibung. „Stufen
  erklärt“ klappt Definition und alle fünf Stufen mit Beispielen auf; ein Klick wählt die Stufe. Leitfaden Büro oder
  Produktion umschaltbar. Gilt in Beurteilung und Selbstreflexion. Texte wie auf der Seite „Kompetenzen“.
- **Selbstreflexion danebenlegen:** Leiste am rechten Rand mit der ganzen Selbstreflexion; der Bogen bleibt
  bedienbar. Zusätzlich an den Feldern: Selbsteinschätzung der Ziele, eigene Stärken und Entwicklungsfelder.
- **Vorjahr je Feld:** Unter Kompetenz, Stärken, Karriere und Wünschen steht, was im Jahr davor dort stand; dazu die
  damals vereinbarten Maßnahmen mit ihrem Stand und die Entwicklungsziele aus der Zielvereinbarung. Abschaltbar.
  In der Selbstreflexion dasselbe mit der eigenen Selbstreflexion des Vorjahres.
- **Selbstreflexion vorbelegt:** Name aus dem Konto, Führungskraft aus der letzten Zielvereinbarung, vereinbarte
  Ziele stehen bei einem neuen Bogen gleich drin. Gespeichert wird in derselben Form wie bisher.

## Suche und Feinschliff (01.12.2026, nur Anzeige)

- **Suche (Strg K):** Person eingeben, darunter stehen ihre Unterlagen als Sprungziel (Beurteilung, Selbstreflexion,
  Zielvereinbarung je Jahr mit Stand, Zwischenstand). „clara beurteilung“ öffnet den Bogen direkt. Mehrere Wörter in
  beliebiger Reihenfolge, Umlaute und ihre Umschrift, Tippfehler, andere Wörter für dieselbe Seite („bonus“ findet
  die Gehaltsrunde), Kompetenzen. Ohne Eingabe: zuletzt Geöffnetes (nur im Speicher der Sitzung). HR sieht alle
  Personen, eine Führungskraft ihr Team; die Sichtbarkeit folgt denselben Regeln wie die Seiten selbst.
- **HR:** Werkzeuge in drei Gruppen (auswerten, Personen, Daten). **Akte:** Führungskraft mit Namen.
- **Anmeldung, Seitenleiste, Start:** Sprachwahl sitzt oben rechts, Ablauf als Zeitleiste, Markierung der
  aktiven Seite, Datum und Geschäftsjahr über der Begrüßung.

## Korrekturen nach der Nutzer-Simulation (02.12.2026, freigegeben: „1 ja, 2 ok, 3 ok, 4 ok“)

Bericht: `docs/audit/NUTZER-SIMULATION-2026-12-01.md`. Vorhandene Felder und Unterlagen bleiben unverändert.

| Was | Wo | Wer schreibt |
|---|---|---|
| Bögen und Lese-Ansicht der Selbstreflexion öffnen nur für eigene Führungskraft, eingeladene Führungskraft, HR | nur Anzeige | niemand |
| Adresse ohne Kennung öffnet die vorhandene Unterlage für Person und Jahr (kein Doppel); neue Unterlagen nur für die Jahre 2015 bis laufendes Jahr + 2 | nur Anzeige | niemand |
| Warnung, wenn die Unterlage seit dem Öffnen geändert wurde (Vergleich über das vorhandene Feld `lastEditedAt`) | nur Anzeige | niemand |
| Entfernen eines Mitarbeiters nimmt alle Unterlagen der Person in den Papierkorb, auch die einer früheren Führungskraft | `trash/…/items`, wie bisher | die entfernende Führungskraft |
| Neue Protokoll-Einträge: `appraisal_completed`, `appraisal_reopened`, `appraisal_changed_after_completion`, `member_added`, `meeting_done`, `meeting_undone` | `auditLog` (nur anhängen) | das handelnde Konto |
| Grenzen für neue Eingaben: Gewicht 0 bis 100 %, Erreichung 0 bis 300 %, Beträge 0 bis 9.999.999, Erhöhung 0 bis 100 %. Gespeicherte Werte werden beim Öffnen nicht verändert | nur Eingabe | niemand |
| Neue Sammlung `accessLinks/<Zugangscode>` mit `memberId`, `createdAt`, `createdByUid` | neu | Führungskraft des Eintrags oder HR (beim Anlegen und still beim Öffnen von Team oder HR-Bereich, nur im Schreibbetrieb) |
| Neue Sammlung `linkSessions/<Sitzung>` mit `code`, `memberId`, `at` | neu | die Sitzung des Mitarbeiter-Links |
| Unterpaket `@grpc/grpc-js` auf 1.14.7 festgelegt (`overrides` in `web/package.json`); `firebase` war schon aktuell (13.4.0). `npm audit`: 0 Befunde | Abhängigkeit | – |

Regeln dazu: `tests/rules/vorschlag-2.rules` (Stufe 2) und `tests/rules/vorschlag-2b.rules` (Stufe 2b), Beschreibung in
`docs/konzept/FIRESTORE-REGELN.md`. Solange die eingespielten Regeln `accessLinks` nicht kennen, schlägt das Anlegen
still fehl und der Link nimmt den bisherigen Weg.

## Geteilte Mitarbeiter, Vermerke und klarere Bedienung (02.12.2026)

Wunsch des Auftraggebers vom 02.12.2026. Vorhandene Felder und Unterlagen bleiben unverändert.

| Was | Wo | Wer schreibt |
|---|---|---|
| Neue Sammlung `appraisalAuthors/<Kennung der Beurteilung>` mit `employeeId`, `fields` (je Feld: `by`, `name`, `at`), `updatedAt`: wer welches Feld der Beurteilung zuletzt geändert hat | neu, getrennt von der Beurteilung | die speichernde Führungskraft oder HR, beim Speichern des Beurteilungsbogens |
| Anzeige im Beurteilungsbogen: „Eingetragen von …“ unter dem Feld und „Mitgewirkt“ oben; nie im Druck, nie in der Ansicht der beurteilten Person | nur Anzeige | niemand |
| Team-Übersicht: Plakette „Geteilt mit N“ (Adressen im Hinweis); bei geteilten Personen der Hinweis, zu wessen Team sie gehören | nur Anzeige | niemand |
| Team-Übersicht: neben jedem Stand steht die Aktion („Beginnen“, „Weiter bearbeiten“, „Öffnen“, „Lesen“), der nächste Schritt ist ein Knopf | nur Anzeige | niemand |
| Selbstreflexion: Kasten „Entwurf: noch nicht abgeschickt“ bzw. „Abgeschickt am …“ mit den Empfängern (Führungskraft des Eintrags und alle, mit denen geteilt ist); dieselbe Zeile vor dem Abschicken | nur Anzeige | niemand |

| Team-Übersicht: Fehlt noch die Selbstreflexion, steht unter „Selbstreflexion anfordern“ der Knopf „Beurteilung schon beginnen“ | nur Anzeige | niemand |
| Beurteilung: Die Ziele der Zielvereinbarung desselben Jahres werden jetzt auch in einem vorhandenen Entwurf vorbelegt, wenn dort noch kein einziges Ziel steht (bisher nur bei einer neuen Beurteilung). Gespeichert wird erst auf Knopfdruck; Entwürfe mit eigenen Zielen und abgeschlossene Beurteilungen bleiben unangetastet | nur Vorbelegung im Bogen | die Führungskraft beim Speichern |

| Entwurf der Selbstreflexion bleibt für die Führungskraft verborgen (Entscheidung des Auftraggebers vom 02.12.2026): In „Mein Team“ steht nur der Stand „Entwurf“, die Lese-Ansicht und der Beurteilungsbogen zeigen den Inhalt erst nach dem Abschicken. HR sieht weiterhin alles | nur Anzeige | niemand |
| Hinweis-Fenster nach „Entwurf speichern“: in der Selbstreflexion („noch nicht an deine Führungskraft gesendet … klicke auf Abschicken“), in der Beurteilung („der Mitarbeiter sieht sie nicht … erst abgeschlossen und freigegeben“) | nur Anzeige | niemand |

Grenze: Das Verbergen des Entwurfs geschieht in der Oberfläche der neuen App. Die bisherige App zeigt der Führungskraft
den Entwurf weiterhin, und die Regeln lassen das Lesen technisch zu (sie können den Stand der Unterlage nicht prüfen,
ohne die Abfragen der bisherigen App zu sperren).

| HR trägt E-Mail-Adressen als bestätigt ein (Entscheidung des Auftraggebers vom 02.12.2026: „ich kann sie als HR bestätigen“): Server-Adresse `/api/konten/bestaetigen`, nur HR, nur Firmen-Adressen; einzeln oder alle offenen auf einmal. Geändert wird nur das Merkmal „bestätigt“ am Anmelde-Konto; Protokoll-Eintrag `email_confirmed_by_hr` | Anmelde-Konto (über den Server mit Dienst-Schlüssel), `auditLog` | HR |

Teilen mit mehreren Führungskräften gab es schon (`sharedWith` ist eine Liste); neu ist nur, dass man es sieht.
Regeln für `appraisalAuthors` stehen in allen vier Fassungen (`vorschlag`, `vorschlag-1c`, `vorschlag-2`, `vorschlag-2b`):
lesen und schreiben nur die Führungskraft des Mitarbeiters, eine eingeladene Führungskraft und HR. Solange die
eingespielten Regeln die Sammlung nicht kennen, speichert die Beurteilung wie bisher, nur die Vermerke fehlen.

## Rundgang je Seite (02.12.2026, nur Anzeige)

Auftrag: Beim ersten Besuch einer Seite sollen einzelne Stellen hervorgehoben und erklärt werden, für jede Seite und
jede Rolle.

- Jede der 27 Seiten der App und der Bogen hinter dem persönlichen Link haben einen Rundgang (28 insgesamt). Er beginnt
  mit einer Einleitung (wofür ist die Seite da) und zeigt danach die Stellen der Seite, je eine Karte mit „Weiter“,
  „Zurück“ und „Überspringen“. Der Rest der Seite ist solange abgedunkelt und gesperrt.
- Je Rolle: Die Einleitung auf „Start“ und „Mein Bereich“ ist für Mitarbeiter, Führungskraft und HR verschieden
  formuliert. Stellen, die es für ein Konto oder eine Bildschirmbreite nicht gibt, entfallen von selbst.
- Erneut starten: „Rundgang zu dieser Seite“ im Menü unter dem Namen (beim persönlichen Link das Info-Symbol oben).
- Bedienung: Pfeiltasten, Esc beendet, Fokus bleibt in der Karte; ohne Bewegung, wenn das Gerät das so wünscht.
  Deutsch, Italienisch, Englisch.
- Die Anmeldeseite hat keinen Rundgang.
- **Keine Daten:** Es wird nichts in der Datenbank gelesen oder geschrieben. Was dazukommt: ein eigener Schlüssel im
  Browser, `nw_web_tour_seen` (Liste der schon gesehenen Rundgänge). Geschrieben wird er nur im Browser der Person,
  beim Beenden eines Rundgangs. Folge: Auf einem zweiten Gerät erscheint der Rundgang noch einmal.
- Tests: `tests/web/rundgang.spec.mjs` (5). In automatisch gesteuerten Browsern startet der Rundgang nicht von selbst,
  damit er nicht über den übrigen Tests liegt; der Test schaltet ihn ein.
- Dateien: `web/src/features/tour/` (`tours.ts`: Seiten und Stellen, `Tour.tsx`: Anzeige), Texte in `web/src/i18n`.
- Nachprüfung am selben Tag (Frage des Auftraggebers: „funktioniert wirklich alles, in jeder Sprache?“):
  - Neuer Test `tests/web/rundgang-alle.spec.mjs` (22): jede Seite, für Mitarbeiter, Führungskraft, HR und den
    persönlichen Link, in Deutsch, Italienisch und Englisch, am großen Bildschirm und am Handy. Je Schritt: Der Text
    steht wörtlich so in der gewählten Sprache, die Karte liegt ganz im Fenster und verdeckt die Stelle nicht.
  - Behoben: Die Karte verdeckte hohe Stellen (Wissen › Kompetenzen, am Handy „Der Ablauf im Jahr“). Sie weicht jetzt
    zur Seite aus; Stelle und Karte werden zusammen in die Mitte gerollt.
  - Behoben: Auf 19 Seiten beschrieb der Text etwas, das die Seite so nicht zeigt (zum Beispiel ein Download auf
    „Sicherung“, ein Zeitraum-Filter im Protokoll, „frühere Runden“ in der Gehaltsrunde). Alle Texte sind Aussage für
    Aussage mit den Seiten abgeglichen und in allen drei Sprachen berichtigt.
  - Stellen, die beim ersten Besuch nie zu sehen waren, sind ersetzt: Sicherung zeigt die Datei-Auswahl, das Protokoll
    Suche und Filter, die Auswertungen die Umschaltung der drei Ansichten, die Akte die Jahre und die Berichtslinie.
  - Grenze: Wo eine Seite noch leer ist (kein Team, leerer Papierkorb), besteht der Rundgang nur aus der Einleitung.
- Vergleich mit driver.js und react-joyride (Wunsch des Auftraggebers, beide MIT-Lizenz, Quelltext gelesen). Keine der
  beiden Bibliotheken wurde eingebaut: Beide brächten eigene Farben, Radien und Schriftgrößen mit, und keine achtet
  durchgehend auf „keine Bewegung“. Übernommen sind ihre Techniken, von Hand nachgebaut:
  - Tasten gelten im ganzen Fenster. Vorher wirkten Esc und Pfeiltasten nicht mehr, sobald man auf die abgedunkelte
    Seite geklickt hatte, und Tab lief durch die gesperrte Seite.
  - Die Hervorhebung wird nachgemessen, wenn sich die Seite von selbst ändert (Inhalt lädt nach, Liste wächst).
  - Zu einer Stelle, die fest im Fenster steht (Knopfleiste der Bögen, Menü), wird nicht mehr gerollt.
  - Die Karte bleibt unsichtbar, bis ihre Stelle gemessen ist (kein Aufblitzen an der alten Stelle), und rollt in
    sich, falls sie höher als das Fenster wäre (starke Vergrößerung).
  - Feinschliff: Die Hervorhebung gleitet von Stelle zu Stelle, der helle Ausschnitt hat runde Ecken, die Karte hat
    einen kleinen Zeiger zur Stelle, der Fokus liegt auf „Weiter“ (Eingabetaste blättert), jeder Schritt wird für
    Vorlesehilfen angesagt, eine gedrückt gehaltene Taste blättert nicht durch.
  - Tests dazu: `tests/web/rundgang.spec.mjs` (jetzt 7).

## Was die Prüfungen heute belegen

- Gleicher Platz: 187 Unterlagen der Sicherung, 7.040 Felder der Team-Übersicht, 0 Abweichungen zur bisherigen App.
- Gleiche Form beim Speichern: 34 Zielvereinbarungen, 63 Beurteilungen und 80 Selbstreflexionen der Sicherung geöffnet
  und neu gebaut, Inhalt verändert: 0.
- Gehaltsrunde: 10 Zeilen der Sicherung geladen und neu gebaut, verändert: 0; alle 3 Zugriffe werden erkannt.
- Gleiche Unterlage in beiden Apps: Zielvereinbarung, Beurteilung und Selbstreflexion aus der neuen App erscheinen in
  der bisherigen App am selben Platz und mit demselben Ergebnis (Browser-Tests).

## Auffälligkeiten in den Daten (nur Zahlen, nichts verändert)

- **E-Mail-Adressen sind nicht bestätigt:** In der Sicherung trägt keines der 143 Konten eine bestätigte Adresse
  (31 ausdrücklich unbestätigt, 112 ohne Angabe). „Mein Bereich“ zeigt Ziele und freigegebene Beurteilungen aus dem
  Mitarbeiter-Eintrag erst nach der Bestätigung (Schutz: sonst sähe ein fremdes Konto mit derselben Adresse sie).
  Die Seite sagt das jetzt deutlich und bietet die Bestätigungs-Mail an. Für den Start heißt das: Jede Person
  bestätigt einmal ihre Adresse.
- 3 von 83 Selbstreflexionen sind selbst begonnene Entwürfe ohne Anlagedatum (Januar 2026, Jahres-Eintrag 2026).
  Die neue App ordnet sie nach dem Datum im Bogen dem Geschäftsjahr 2025 zu (`selfCycleYear`); sonst würden sie als
  die Selbstreflexion 2026 weitergeführt. An den Unterlagen wird nichts geändert. Sie haben keinen
  Mitarbeiter-Eintrag und stehen in keiner Team-Übersicht.

- 1 von 47 abgeschlossenen Beurteilungen trägt einen gespeicherten GPS, der von der heutigen Rechnung abweicht. Beim
  nächsten Speichern (in jeder der beiden Apps) würde er neu berechnet.
- 3 abgeschlossene Selbstreflexionen ebenso.
- 5 ältere Selbstreflexionen tragen ihre Stufen nur als Einzelwerte, nicht als Liste. Die neue App übernimmt sie beim
  Öffnen von dort, damit beim erneuten Speichern keine Einschätzung auf die Vorbelegung zurückfällt.

## Anmeldeseite und Suche (02.12.2026)

- **Anmeldeseite:** oben links steht das Logo direkt auf der blauen Fläche (`nw-logo-weiss.svg`: Schriftzug weiß,
  Zusatz im Marken-Grün; abgeleitet aus dem offiziellen Logo, bis eine offizielle Fassung für dunklen Grund vorliegt).
  Die linke Fläche ist reines NW-Blau `#243186`, ohne Verlauf und ohne Schmuckkreise.
- **Suche, nach Vergleich mit cmdk und orama** (beide nur gelesen, keine neue Abhängigkeit):
  - Treffer stehen nach Art gruppiert (Seiten, Personen, Unterlagen, Begriffe), die Gruppe mit dem besten Treffer oben.
  - Knöpfe grenzen auf eine Art ein und zeigen die Zahl der Treffer.
  - Füllwörter zählen nicht („beurteilung von clara“), Mehrzahl wird verstanden („beurteilungen“),
    Anfangsbuchstaben finden Personen („cb“).
  - Die Liste wird einmal aufbereitet statt bei jedem Tastendruck.
  - Pfeiltasten laufen im Kreis, die gewählte Zeile bleibt sichtbar, die Maus wählt nur bei echter Bewegung.
  - HR sieht, solange die Personen laden, einen Hinweis; schlägt das Laden fehl, steht es da.
- **Ungespeicherter Bogen:** Die Rückfrage kommt jetzt auch beim Sprung über die Suche, beim Klick aufs Logo und beim
  Abmelden. Offen bleiben Zurück-Taste des Browsers und abgelaufene Sitzung.
- Daten: nichts Neues, die Suche liest nur.

## Mein Konto (02.12.2026)

In „Mein Bereich“ steht der Abschnitt „Mein Konto“.

- **Name ändern:** schreibt den Anzeigenamen des Kontos und im eigenen Eintrag `registeredUsers/{uid}` die Felder
  `fullName`, `fullNameChangedAt`, `fullNameChangedBy`. Das sind dieselben Felder, die HR beim Umbenennen schreibt,
  kein neues Feld. Bestehende Unterlagen werden nicht angefasst, dort bleibt der Name, wie er gespeichert ist.
- **Passwort ändern:** erst das bisherige Passwort, dann das neue (mindestens 6 Zeichen, zweimal). Gespeichert wird
  es bei der Anmeldung von Firebase, nicht in der Datenbank. Wer das bisherige nicht mehr weiß, lässt sich den Link
  zum Zurücksetzen schicken.
- **E-Mail-Adresse:** nur Anzeige. An ihr hängt die Zuordnung der Unterlagen, deshalb ändert sie niemand selbst.
- **Protokoll:** zwei neue Einträge `own_name_changed` (mit altem und neuem Namen) und `own_password_changed`
  (ohne Inhalt). Schreibt die Person selbst, in `auditLog`.
- Regeln: keine Änderung nötig. Den eigenen Konto-Eintrag darf jede Person schon heute ändern (außer den Sperrfeldern).
- In der Leseprobe ist beides gesperrt, die Meldung sagt das.

## Selbstreflexion: Vorjahr einblenden (02.12.2026)

- In der Selbstreflexion steht die eigene, abgeschickte Selbstreflexion des Vorjahres zum Nachlesen an den Feldern:
  Ziele mit Erreichung, Stufe und Kommentar je Kompetenz, Stärken, Entwicklungsfelder, Karriere, Wünsche, Feedback.
- Ein Schalter „Vorjahr einblenden“ blendet alles aus. Er erscheint nur, wenn es eine Vorjahres-Unterlage gibt.
  Seit 07.12.2026 je Abschnitt und beim Öffnen aus, siehe „Vorjahr und Selbstreflexion je Abschnitt“ unten.
- Gilt für Mitarbeiter mit Konto, über den Einladungs-Link und für Konten ohne Mitarbeiter-Eintrag.
- Nur Anzeige. Kein neues Feld, keine neue Sammlung, nichts wird übernommen oder geschrieben.

## KI-Assistent, Phase 1 (03.12.2026, freigegeben am 02.12.2026: „3 ja zustimmung“)

- **Ausgeschaltet.** Server-Route `/api/ki` (nur Server, keine Knöpfe in der Oberfläche). Ohne `NW_KI=on` bei
  Vercel antwortet sie wie eine Adresse, die es nicht gibt. Konzept und Stand: `docs/konzept/KI-ASSISTENT.md`.
- **Neue Abhängigkeit der neuen App:** `@anthropic-ai/sdk` (nur Server-Code).
- **Neue Sammlung:** `aiUsage/<uid>_<JJJJ-MM-TT>` mit `uid`, `date`, `write`, `copilot`, `coach` (Zahlen),
  `updatedAt`. Geschrieben wird nur vom Server mit dem Dienst-Schlüssel, und erst, wenn die KI eingeschaltet ist.
  Browser haben keinen Zugriff (keine Regel = gesperrt). Bestehende und historische Daten bleiben unberührt.
- Neue Umgebungsvariablen (alle noch nicht gesetzt): `NW_KI`, `NW_KI_PILOT`, `ANTHROPIC_API_KEY`.

## KI-Assistent, Phase 2 bis 4 (03.12.2026, freigegeben am 03.12.2026: „komplett bauen“)

- **Ausgeschaltet.** Schreibhilfe als Symbol an den Textfeldern, SMART-Prüfung je Ziel, ein Fenster „KI-Assistent“
  (Fragen, in der Beurteilung zusätzlich Gesprächsleitfaden) über einen Knopf im Bogenkopf und einen Eintrag in
  der Seitenleiste. Sichtbar nur mit `NEXT_PUBLIC_NW_KI=on` und nur für Konten, die der Server zulässt (Schalter `NW_KI`,
  Pilotliste `NW_KI_PILOT`, Schlüssel hinterlegt). Einschalt-Anleitung: `docs/konzept/KI-ASSISTENT.md`.
- **Kein neues Feld, keine neue Sammlung** gegenüber Phase 1. Geschrieben wird weiter nur der Tageszähler
  `aiUsage/<uid>_<JJJJ-MM-TT>` durch den Server. Die KI speichert keinen Vorschlag und ändert keine Unterlage;
  übernommen wird nur per Klick in das Feld, gespeichert erst mit „Entwurf speichern“ wie jede andere Eingabe.
- Neue Route-Methode `GET /api/ki` (Auskunft für die Oberfläche; gibt weder Pilotliste noch Modell preis).
- Neuer Browser-Schlüssel nur im Teststand: `nw_web_ki` in sessionStorage (schaltet die Knöpfe für Tests ein; mit
  echten Daten ohne Wirkung). Neue Umgebungsvariable: `NEXT_PUBLIC_NW_KI`. Im Test zusätzlich `ANTHROPIC_BASE_URL`
  auf den nachgebildeten Server (`tests/web/ki-mock.mjs`).

## KI-Assistent als Chat mit Handbuch und Unterlagen (03.12.2026, Auftrag des Auftraggebers vom 03.12.2026)

- **Chat-Fenster.** Der Assistent ist ein Fenster, das die Seite nicht sperrt: verschieben an der Kopfzeile (Zeiger
  oder Pfeiltasten), aus- und einblenden, Verlauf bleibt bis „Neues Gespräch“ oder Neuladen. Am Handy ein Blatt am
  unteren Rand. Der Hinweis zum Datenschutz steht dauerhaft im Fenster.
- **Handbuch.** Der Server gibt dem Assistenten bei Fragen ein Handbuch mit, das aus den Texten der App entsteht
  (`web/src/server/kiWissen.ts`): Ablauf im Jahr, Stufen, GPS, Glossar, Rollen, jede Seite mit ihren Rundgängen, alle
  Kompetenzen mit Verhaltensankern. Keine Daten von Personen.
- **Frühere Unterlagen.** Mit der Frage gehen die Unterlagen mit, die die fragende Person selbst sehen darf: ohne
  geöffneten Bogen die eigenen (dieselben Abfragen wie „Mein Bereich“), im Bogen die der Person des Bogens (eine
  Selbstreflexion im Entwurf bleibt verborgen). Abschaltbar je Frage. Es geht nur der fachliche Inhalt hinaus: keine
  Kennungen, keine Adressen, kein Bonus, kein Gehalt; Namen ersetzt der Server (`web/src/domain/kiText.ts`).
- **Datenmodell:** keine Ergänzung in der Datenbank, es wird nur gelesen. Neu im Browser: der Schlüssel
  `nw_web_ki_pos` (Platz des Fensters, zwei Zahlen). Schnittstelle `/api/ki` unverändert; die Grenze für Fragen liegt
  jetzt bei 60 000 Zeichen, das Modell für Fragen ist `claude-sonnet-5-5` (seit 21.12.2026 `claude-sonnet-5-6`, siehe unten).
- **Offen:** Eine echte Antwort der KI ist nur im Test mit Nachbildung geprüft, nicht gegen Anthropic.

## Frühere Fassung zurückholen und Sprachregel im KI-Chat (03.12.2026, Auftrag des Auftraggebers)

- **Beurteilung:** Im Verlauf („frühere Fassungen“ im Ergebnis-Kasten) hat jede Fassung „Zurückholen“. Die Fassung
  kommt erst in den Bogen; übernommen wird sie mit dem nächsten Speichern. Der Stand davor wandert dabei immer in den
  Verlauf (auch wenn sich nur Texte unterscheiden) und lässt sich genauso zurückholen. Vorbild ist das Zurückholen
  der bisherigen App (`restoreVersion` in `index.html`): nichts wird gelöscht, der Verlauf wächst nur.
- **Selbstreflexion:** Stände, die ausdrücklich gespeichert oder abgeschickt werden, stehen im Verlauf (nicht das
  automatische Speichern). Hat eine bestehende Unterlage noch keinen Verlauf, wird beim ersten Speichern auch der
  Stand festgehalten, der beim Öffnen gespeichert war.
- **Ergänzung des Datenmodells (nur neue, optionale Angaben; bestehende Unterlagen bleiben unberührt):**
  - `teamAppraisals.versionHistory[]` jetzt auch an Selbstreflexionen (`type` `self_assessment`,
    `self_assessment_standalone`). Einträge: `savedAt`, `savedStatus`, `finalGPS`, dazu der Inhalt (`formData`,
    `goals`, `noGoalsMode`, `coreList`, `leadList`, `devPlan`, `careerChecks`, `isManager`, `selfCoreScores`,
    `selfCoreComments`, `selfLeaderScores`, `selfLeaderComments`). Höchstens 15. Es schreibt die Person selbst beim
    Speichern oder Abschicken (neue App, angemeldet oder per Link).
  - Eintrag im Verlauf einer Beurteilung: neuer, optionaler Schlüssel `replacedByVersionOf` (Zeitpunkt der
    zurückgeholten Fassung). Es schreibt, wer die Beurteilung speichert.
  - Hinweis: Wer die Selbstreflexion lesen darf (Führungskraft nach dem Abschicken, HR), kann technisch auch deren
    Verlauf lesen. Die Oberfläche zeigt ihn nur der Person selbst.
- **KI-Chat:** Der Assistent antwortet in der Sprache, in der die Frage gestellt ist, unabhängig von der Sprache der
  Oberfläche (`systemPrompt` in `web/src/server/ki.ts`). Schreibhilfe und Gesprächsleitfaden bleiben bei der Sprache
  der App.

## HR teilt Profile und bestätigt alle Konten (03.12.2026, Auftrag des Auftraggebers: Belastungstest)

Anlass: Sabine Niederwieser, Hannes Niederwieser und Matthias Schweizer sollen acht Profile samt früherer Jahre sehen.
Dabei fielen zwei Lücken auf.

- **Berichtslinien, neuer Knopf „Teilen“ (nur HR):** HR trägt weitere Führungskräfte in die Teilen-Liste eines
  Mitarbeiters ein (mehrere Adressen auf einmal) oder nimmt eine wieder heraus. Geschrieben wird nur
  `teamMembers.sharedWith` (vorhandenes Feld, es wird nur angehängt oder eine Adresse entfernt). Besitzer (`userId`,
  `ownerEmail`) und alle Unterlagen bleiben unberührt. Protokoll: `member_shared_by_hr`, `member_unshared_by_hr` in
  `auditLog` (neue Werte im vorhandenen Feld `action`). Wer schreibt: HR.
- **Benutzerliste zeigt alle Konten:** Bisher standen dort nur Konten mit Eintrag in `registeredUsers` (im Echtbestand
  4 von 143). Jetzt kommen die übrigen Anmelde-Konten vom Server dazu (nur für HR, gekennzeichnet „Aus der bisherigen
  App“). Für sie gibt es „Passwort-Reset senden“ und „Adresse bestätigen“; „Alle Firmen-Adressen bestätigen“ zählt sie
  mit und arbeitet in Päckchen zu 20. Es entsteht kein neuer Eintrag und kein neues Feld. Die Antwort von
  `GET /api/konten/bestaetigen` (eigene Route der neuen App) nennt zusätzlich die Adresse je Konto.
- **Korrektur:** Teilt jemand, der nicht Besitzer ist, wird seine Adresse nicht mehr als `ownerEmail` nachgetragen.
- **Anzeige:** Fehlt `ownerEmail` an einem Eintrag, zeigt die Berichtslinie die Adresse, die an anderen Einträgen
  derselben Führungskraft steht, statt „Ohne Zuordnung“. Gespeichert wird dabei nichts.

## Korrigieren, Zusammenführen, Geteilt-mit und PDF-Knopf (03.12.2026, Auftrag des Auftraggebers)

- **PDF in jedem Bogen:** Beurteilung, Zielvereinbarung und Selbstreflexion haben im Kopf den Knopf „PDF / Drucken“. Er
  zeigt den gespeicherten Stand in der Lese-Ansicht; von dort drucken oder als PDF speichern. Ungespeicherte Eingaben:
  Hinweis, zuerst zu speichern. Es wird nichts geschrieben.
- **Geteilt mit:** In „Mein Team“ stehen die Namen direkt in der Zeile; ein Klick zeigt die Liste mit „Entfernen“.
  In HR → Berichtslinien steht je Adresse Name, Adresse und ein Entfernen-Knopf.
- **HR korrigiert Stammdaten** (Berichtslinien → „Korrigieren“): Name, Position, E-Mail-Adresse eines Eintrags.
  - Was kommt dazu: `teamMembers.masterChanges` (neu, optional): Liste aus `{ at, by, changes: { feld: { from, to } } }`.
  - Wo wird geschrieben: `teamMembers/{id}` (nur die geänderten Felder und der Verlauf). Auf Wunsch ziehen
    `employeeName`, `formData.employee`, `formData.position` in den Unterlagen der Person nach, nur wo genau der
    bisherige Wert steht; frühere Fassungen und die Lese-Fassung für den Mitarbeiter bleiben unberührt.
  - Wer schreibt: nur HR. Protokoll: `member_edited_by_hr` mit alten und neuen Werten.
- **HR führt doppelte Einträge zusammen** (im selben Dialog, nur bei gleichem Namen angeboten; ausdrücklicher Auftrag
  des Auftraggebers): Die Unterlagen des doppelten Eintrags bekommen den bleibenden Eintrag.
  - Was kommt dazu: `teamAppraisals.mergedFromEmployeeId`, `mergedAt`, `mergedBy` (neu, optional);
    `trash.mergedInto`, `trash.movedDocs` (neu, optional).
  - Was sich an bestehenden Feldern ändert: nur `employeeId` der gewanderten Unterlagen. Inhalt, Jahr, Art, Status und
    Verfasser bleiben. Nichts wird überschrieben: Gibt es am bleibenden Eintrag schon dieselbe Art im selben Jahr, oder
    hängt am doppelten Eintrag ein hochgeladenes PDF, passiert nichts.
  - Der doppelte Eintrag liegt danach im Papierkorb. Rückweg: Eintrag aus dem Papierkorb wiederherstellen und bei den
    im Protokoll (`members_merged_by_hr`, `movedDocs`) genannten Unterlagen `employeeId` auf `mergedFromEmployeeId` setzen.
  - Wer schreibt: nur HR.

## Kommentare zur Beurteilung, Team-Wissen der KI, Seitenbreite (03.12.2026, Wünsche des Auftraggebers)

**Kommentare wie in einem Word-Dokument.** Im Beurteilungsbogen steht an jedem Ziel, an jeder Kompetenz und an den
Stärken eine Marke „Kommentieren“. Führungskräfte, die eine Person gemeinsam führen, schreiben dort, was sie anders
sehen („Sehe ich anders“ mit Begründung und freiwilligem Vorschlag einer Stufe, oder „Hinweis“), antworten einander
und markieren den Kommentar als erledigt (wieder öffnen geht). Oben im Bogen steht, wie viele Kommentare offen und wie
viele neu sind. Vorbild für Aufbau und Regeln: Thread-Modell von Liveblocks (Anker als Daten am Faden), Regeln von
Outline (eine Antwort-Ebene, erledigt mit Person und Zeit); nachgebaut, keine neue Abhängigkeit.

- Neue Sammlung **`reviewComments`**, ein Eintrag je Kommentar-Faden: `appraisalId`, `employeeId`,
  `anchor { key, label }`, `valueAtCreate`, `kind`, `proposal`, `status`, `resolvedAt`, `resolvedBy`, `createdByUid`,
  `createdBy`, `createdByName`, `createdAt`, `updatedAt`, `posts[]`, `readBy{}`.
- Geschrieben wird nur von der neuen App, von Führungskräften der Person (eigene oder geteilte) und HR.
- Die Beurteilung selbst wird nie angefasst (im Test Feld für Feld verglichen); ein Vorschlag wird nie von selbst
  übernommen. Kommentare werden nicht gedruckt und stehen nicht in der Lese-Fassung des Mitarbeiters.
- Braucht eine neue Regel (in `tests/rules/vorschlag-2.rules` und `vorschlag-2b.rules`, Block `reviewComments`):
  lesen und schreiben nur, wer die Person führt, und HR; Verknüpfung nach dem Anlegen fest; löschen nie.
  **Solange die Regel nicht eingespielt ist, bleibt die Funktion in der App unsichtbar** (die Sammlung lässt sich
  dann nicht lesen). Das ist der Schalter.

**KI kennt das eigene Team.** Fragt eine Führungskraft (oder HR) im Chat außerhalb eines Bogens, gehen mit: wer
angemeldet ist, die Liste des eigenen Teams (eigene und geteilte Mitarbeiter, höchstens 30 Zeilen) und, sobald ein
Name aus dem Team in der Frage steht, die Unterlagen dieser Person aus allen Jahren (höchstens drei Personen je Frage;
eine Selbstreflexion im Entwurf bleibt verborgen). Gelesen wird mit den Rechten der angemeldeten Person, geschrieben
wird nichts. Alle Namen werden wie bisher vor dem Aufruf ersetzt; dafür nimmt die eigene Server-Route jetzt bis zu
40 Namen an (bisher 10). Schalter und Pilotgruppe der KI gelten unverändert.

**Darstellung.** Seiten und Bögen nutzen die ganze Seitenbreite. „Mein Team“: „Geteilt mit“ steht ruhig unter der
Position, der frühe Beginn der Beurteilung ist ein kleiner Textlink. „Mein Bereich“: In der Zeile der Selbstreflexion
und in ihrer Ansicht steht direkt „Weiter ausfüllen“ (bzw. „Selbstreflexion starten“, „Ändern“).

## Zugang mit Initialpasswort (03.12.2026, Auftrag des Auftraggebers)

- **Was kommt dazu:** im Konto-Eintrag `registeredUsers/<Kennung>` die neuen, optionalen Felder `mustChangePassword`,
  `initialPasswordAt`, `initialPasswordBy` und `passwordChangedAt`. Fehlen sie, verhält sich die App wie vorher.
- **Wo wird geschrieben:** neue Server-Route `POST /api/konten/zugang` (nur HR, nur Firmen-Adressen, nie das eigene und
  nie ein HR-Konto). Sie legt das Konto an oder setzt das Passwort neu und trägt `mustChangePassword` ein. Das
  Initialpasswort entsteht auf dem Server, steht nur in der Antwort an HR und wird nirgends gespeichert.
- **Wer schreibt:** der Server im Auftrag von HR (HR → Benutzer → „Zugang mit Initialpasswort“); die Person selbst
  setzt nach der ersten Anmeldung ihr eigenes Passwort und damit `mustChangePassword` auf falsch (Sperrseite
  „Lege dein eigenes Passwort fest“). Protokoll: `initial_password_set`, `account_created_by_hr`, `initial_password_changed`.
- Vorhandene Felder und Unterlagen werden nicht verändert.

## Teams der Führungskräfte (03.12.2026, Auftrag des Auftraggebers)

Neue HR-Seite `/hr/teams` (Kachel unter HR, Werkzeuge, Personen; auch über die Suche). HR wählt eine Führungskraft und
sieht ihre eigenen und die mit ihr geteilten Mitarbeiter. Ein bestehender Mitarbeiter lässt sich dazunehmen, ohne ihn
jemandem wegzunehmen:

- **Teilen**: hängt nur die Adresse der Führungskraft an `sharedWith` (dieselbe Funktion wie unter Berichtslinien).
- **Allein zuordnen**: nur möglich, wenn die Person keine zuständige Führungskraft mit Konto hat. Schreibt `userId`,
  `ownerEmail` und einen Eintrag in `managerHistory` (dieselbe Funktion wie „Neu zuordnen“).

Kein neues Feld, keine neue Sammlung, keine Unterlage wird angefasst. Ein Wechsel der zuständigen Führungskraft bleibt
bewusst unter Berichtslinien. Test: `tests/web/teams.spec.mjs`.

## KI-Assistent: eine Sprache je Antwort, Gruß mit Vornamen (03.12.2026, Meldung des Auftraggebers)

- In englischen und italienischen Antworten standen deutsche Wörter. Die feste Anweisung verlangt jetzt die ganze
  Antwort in der Sprache der Frage und enthält die Fachbegriffe in Deutsch, Englisch und Italienisch. Wörtliche Zitate
  aus Unterlagen bleiben unverändert.
- Vor der ersten Antwort eines Gesprächs schickt die Oberfläche eine Zeile „Begrüßung: … Vorname …“ im Kontext mit;
  der Assistent grüßt dann kurz mit dem Vornamen. Bei jeder weiteren Nachricht fehlt die Zeile.
- Keine Änderung an Daten, Schnittstelle oder Grenzen des Assistenten.

## KI-Assistent: Antwort läuft mit, kein Tageslimit, Rückmeldung, Abgleich (03.12.2026, Auftrag des Auftraggebers)

Auftrag: „1 machen, 3 keine Tageslimits, 4 ok um zu verbessern für uns, 6 ja“. Einzelheiten:
`docs/konzept/KI-ASSISTENT.md`, Nachtrag 03.12.2026 (2).

- **Neue Sammlung `kiFeedback`** (ein Eintrag je Daumen, Kennung vom Server vergeben): `at` (Zeitpunkt), `vote`
  (`up`/`down`), `mode` (Funktion), `lang` (Sprache der Oberfläche), `reason` (leer oder einer von vier festen
  Gründen). Kein Text der Frage oder Antwort, keine Person, keine Kennung. **Geschrieben und gelesen nur vom Server**
  mit dem Dienst-Schlüssel (`/api/ki/feedback`: schreiben darf, wer die KI nutzen darf; lesen nur HR). Eine neue
  Firestore-Regel ist nicht nötig.
- **Kein Tageslimit:** `aiUsage` wird weiter gezählt, sperrt aber nicht mehr. Kein Feld geändert; für den Abgleich
  kommt dort der neue, optionale Zähler `compare` dazu (schreibt nur der Server).
- **Schnittstelle `/api/ki`:** neues optionales Feld `stream` in der Anfrage und neue Funktion `compare`. Ohne beides
  verhält sich die Route wie vorher.
- Bestehende Unterlagen werden nur gelesen (Selbstreflexion für den Abgleich, nur was die Person ohnehin sieht).
- Tests: `web/src/server/ki.test.ts`, `tests/web/ki.spec.mjs` („Abgleich und Rückmeldung“).
- **Offen:** Eine echte, mitlaufende Antwort ist nur im Test mit Nachbildung geprüft, nicht gegen Anthropic.

## Handy-Ansicht aufgeräumt, Namen statt Adressen, Warnung bei doppelter Adresse (03.12.2026, Auftrag des Auftraggebers)

Nur Darstellung, kein neues Feld, keine Unterlage wird angefasst.

- Seitenkopf: Am Handy stehen Titel und Aktionen untereinander (vorher wurde der Titel neben den Knöpfen gequetscht).
- Selbstreflexion: Empfänger als Namen statt Adressen (Adresse als Tooltip); der Regeltext zum Entwurf klappt am Handy auf.
- Startseite am Handy: vom Ablauf nur der aktuelle Schritt (Rest aufklappbar), Bereiche kompakt, Texte unter „Jetzt dran“
  brechen um statt abgeschnitten zu werden.
- Hinweise auf die „bisherige App“ unter Mein Bereich und Mein Team entfernt.
- HR-Startseite: Warnhinweis, wenn eine E-Mail-Adresse in mehreren Einträgen steht (diese Personen bekommen ihre
  Selbstreflexion sonst nicht zugeordnet), mit Sprung zu den Berichtslinien.
- Tests: `tests/web/handy.spec.mjs` (neu: Ablauf und Kopf am Handy), `tests/web/teilen-vermerke.spec.mjs` angepasst
  (Namen statt Adressen, mit Begründung im Test).

## Selbstreflexion und Beurteilung: Handy wie eine App, Rechner mit Inhaltsverzeichnis (03.12.2026, Auftrag des Auftraggebers)

Nur Darstellung, kein neues Feld, keine Unterlage wird angefasst. Berechnung (GPS, WAS, WIE), Speichern und
Abschicken sind unverändert. Alle bisherigen Funktionen bleiben erreichbar.

- Handy, beide Bögen: ein Schritt je Bildschirm. Oben ein fester Kopf („Schritt 2 von 6“, Titel, Fortschrittsbalken),
  ein Tipp darauf öffnet die Liste aller Schritte und die Wahl „Alles auf einer Seite“. Unten eine Leiste mit einer
  Hauptaktion („Weiter“, im letzten Schritt „Abschicken“ bzw. „Abschließen“), Zurück-Pfeil und „Weitere Aktionen“
  (Entwurf speichern, Abschicken/Abschließen, Schließen).
- Handy: leere freiwillige Textfelder (Anmerkung, Kommentar) sind eingeklappt („Kommentar hinzufügen“); das Ergebnis
  steht in der Selbstreflexion erst im letzten Schritt.
- Handy, ganze App: Leiste unten mit den wichtigsten Bereichen und „Mehr“ (in den Bögen ausgeblendet).
- Rechner, beide Bögen: rechts unter dem Ergebnis ein Inhaltsverzeichnis. Es zeigt den Abschnitt, in dem man gerade
  ist, und springt per Klick zu jedem Abschnitt (in beiden Ansichten).
- Ergebnis: Solange nichts eingeschätzt ist, steht „–“ statt 2,00, mit dem Satz, wann das Ergebnis erscheint. Danach
  steht darunter in einem Satz, was GPS, WAS und WIE bedeuten, mit Sprung zu „So entsteht dein GPS“. Die gespeicherte
  Zahl ist dieselbe wie vorher.
- Startseite: „Deine Selbstreflexion“ unter „Jetzt dran“ öffnet direkt den Bogen (vorher Umweg über Mein Bereich).
- Selbstreflexion: Der Hinweis „Ziele übernehmen“ erscheint nur noch, wenn vereinbarte Ziele im Bogen fehlen.
- Anmeldung: Hinweis für Personen, die schon ein Initialpasswort bekommen haben, damit sie nicht in die Registrierung
  laufen.
- Bewusst nicht geändert (Entscheidung des Auftraggebers): Ein Bogen darf auch mit leeren Feldern abgeschickt werden.

## KI-Assistent: Gesprächstermin eintragen (03.12.2026, Wunsch des Auftraggebers)

Kein neues Feld, keine neue Sammlung. Gespeichert werden dieselben drei Felder wie bei „Termin planen“ unter Mein
Team (`scheduledAt`, `scheduledSource: 'manual'`, `scheduledByName` am Mitarbeiter-Eintrag), mit den Rechten der
angemeldeten Person.

- Führungskraft oder HR schreibt dem Assistenten, mit wem und wann das Gespräch vereinbart ist. Die KI bestätigt in
  einem Satz und hängt eine Marke an ihre Antwort. Die App zeigt dazu eine Karte „Gesprächstermin“ mit Person, Datum
  und Uhrzeit und den Knöpfen „Termin speichern“ und „Nicht speichern“.
- Die KI speichert nie selbst. Geschrieben wird erst mit dem Klick, im Browser der Person. Der Server der KI hat
  weiterhin keinen Schreibweg.
- Die Person wird nur zugeordnet, wenn sie eindeutig im eigenen Team steht (genauer Name oder ein einziger Treffer).
  Sonst sagt die Karte, dass der Termin unter Mein Team einzutragen ist. Fehlen Datum oder Uhrzeit, fragt die KI nach.
- Die KI bekommt dafür zusätzlich die Zeile „Heute: Wochentag, Datum“. Namen bleiben wie bisher durch Platzhalter
  ersetzt.
- Beim Öffnen des Assistenten steht für Führungskräfte und HR der Hinweis „Gesprächstermin eintragen“. Ein Klick
  füllt nur das Eingabefeld vor, gesendet wird nichts.
- Code: `web/src/domain/kiTermin.ts` (mit Test), `web/src/features/ki/Ki.tsx`, Anweisung in `web/src/server/ki.ts`.
  Test: `tests/web/ki.spec.mjs` (Gesprächstermin über die KI).

## Startseite moderner, Karten leicht angehoben (03.12.2026, Wunsch des Auftraggebers)

Nur Darstellung. Farben, Schriftgrößen und Radien stammen unverändert aus dem Designsystem; keine neue Abhängigkeit.
Vorlage war das offene Projekt `Kiranism/next-shadcn-dashboard-starter` (Aufbau: Begrüßung, Kennzahlen-Kacheln,
ruhige Karten). Kein Code übernommen. Das genannte Dribbble-Beispiel war aus der Arbeitsumgebung nicht abrufbar
(Bot-Schutz der Seite) und ist deshalb nicht eingeflossen.

- Startseite: Begrüßung als Kopfkarte mit der wichtigsten Aktion („Selbstreflexion ausfüllen“ oder „Zum Team“).
- Führungskräfte: vier Kennzahlen-Kacheln (Team, Selbstreflexionen, Beurteilungen, Ziele des Folgejahres), dieselben
  Zahlen wie unter Mein Team (`teamStats`), mit Symbol und Fortschrittsbalken.
- KI-Assistent als eigene Kachel auf der Startseite (nur für Konten, die die KI nutzen dürfen).
- Alle Karten (`Pane`, `StatCard`) tragen den vorhandenen Schatten `shadow-card`; Kacheln unter Mein Team haben
  Symbol und Fortschrittsbalken.

## Gezielte UX-Optimierung, erster Schritt (03.12.2026)

Liste mit Befund, Nutzen, Aufwand, Risiko und Stand: `docs/konzept/UX-OPTIMIERUNG.md`. Umgesetzt sind die Punkte 1
bis 9 (Startseite als Aktionszentrale, Filter und Suche unter Mein Team, dauerhafter Speicherstand in Beurteilung und
Zielvereinbarung, Abschnitte in Mein Bereich, einheitliche Link-Knöpfe, Handy-Korrekturen). Nur Darstellung; keine
neuen Felder, nichts wird anders gespeichert.

## Fristen bei „Jetzt dran“ und „Nächster Schritt“ (04.12.2026, UX-Punkt U07, nur Anzeige)

Führungskräfte sehen jetzt dieselben Fristen, die HR schon für die Überfällig-Liste nutzt (`dueDates`): unter jedem
Schritt des Teams in „Jetzt dran“ und in der Spalte „Nächster Schritt“ unter Mein Team (Tabelle und Karten). Keine
neuen Felder, keine neue Sammlung, kein Schreibweg; `dueDates`, `managerRows`, `nextStep` und `openSteps` bleiben
unverändert.

- Zuordnung: Selbstreflexion 30.11. (seit U07b für Führungskräfte 2 Tage vor dem Gesprächstermin, siehe unten),
  Beurteilung beginnen oder abschließen und Gespräch 31.01., Zielvereinbarung Ende Februar. Erledigt: keine Frist.
  Überfällig wie bei HR erst am Tag nach der Frist.
- Darstellung: „Frist 31.01.2027“, ab 14 Tagen davor mit „noch 5 Tage“ bzw. „heute fällig“. Nach der Frist steht das
  Datum mit dem Chip „seit 4 Tagen überfällig“ (Ton warn, Warnsymbol, damit er sich vom Chip „Entwurf“ abhebt).
- Nur im laufenden Geschäftsjahr; im Vorjahr der Team-Übersicht erscheint keine Frist.
- Die eigene Selbstreflexion in „Jetzt dran“ bleibt ohne Frist (wäre auch für Mitarbeiter sichtbar, nur nach
  Rückfrage).
- Bewusste Abweichungen zur HR-Liste (dort ändert sich nichts): (a) Ist das Gespräch nach dem 31.01. noch offen,
  sieht die Führungskraft „überfällig“, weil die Frist laut `dueDates` für „Beurteilung mit Gespräch“ gilt; die
  HR-Liste zählt nur die abgeschlossene Beurteilung. (b) Liegt die Selbstreflexion als Entwurf vor, meldet HR sie
  als überfällig; bei der Führungskraft ist der nächste Schritt aber „Beurteilung beginnen“ mit Frist 31.01.
- Code: `dueInfo` in `web/src/domain/hrView.ts` (mit Test), `web/src/features/common/DueNote.tsx`, Einbau in
  `StartScreen.tsx` und `TeamScreen.tsx`, Texte unter `due` in de, it und en. Tests: `tests/web/fundament.spec.mjs`
  und `tests/web/team.spec.mjs` (Fristen, mit fest gestellter Uhr im Browser).

## Frist der Selbstreflexion erst 2 Tage vor dem Gesprächstermin (04.12.2026, UX-Punkt U07b, nur Anzeige)

Anweisung des Auftraggebers vom 04.12.2026 (nach Ansicht der Vorschau von U07): „wegen der frist selbstreflexion, bitte
erst einblenden, ab 2 tage vor eingetragenen gesprächstermin, sonst nicht“. Hintergrund: Mitarbeiter sollen ihre
Selbstreflexion am besten 2 Tage vor dem Termin abschicken (so steht es in den Einladungs-Mails); die feste Frist 30.11.
zeigte Führungskräften schon „überfällig“.

- Gilt nur für die Fristzeile beim Schritt Selbstreflexion der Führungskraft: „Jetzt dran“ auf der Startseite und
  „Nächster Schritt“ unter Mein Team (Tabelle und Karten). Alle anderen Schritte bleiben wie in U07.
- Grundlage ist der eingetragene Gesprächstermin `scheduledAt` am Mitarbeiter-Eintrag, so wie `memberStatus` ihn liefert
  (nur wenn er ins angezeigte Beurteilungsjahr fällt). Er wird nur gelesen.
- Frist = Kalendertag des Termins in lokaler Zeit minus 2 Tage. Ohne Termin keine Zeile; vor dem Fristtag keine Zeile;
  am Fristtag „Frist 04.12.2026 · heute fällig“; danach Datum und Chip „seit 3 Tagen überfällig“ (überfällig ab dem Tag
  nach der Frist, wie bisher). Liegt der Termin schon zurück und fehlt die Selbstreflexion weiter, bleibt sie überfällig.
  Nur im laufenden Geschäftsjahr.
- „Jetzt dran“: Die Gruppe Selbstreflexion zeigt die dringendste Frist (früheste) unter den Personen, die eine Zeile
  bekämen; bei mehreren Personen in der Gruppe mit dem Namen in Klammern („Frist 01.12.2026 (Greta Probe)“), bei einer
  Person ohne Namen. Neuer Text `due.sinceFor` in de, it und en. Die eigene Selbstreflexion bleibt ohne Frist.
- Ausdrücklich unverändert: die HR-Überfällig-Liste und die Erinnerungstexte für HR (`managerRows`, `dueDates`) bleiben
  beim 30.11.; der Auftraggeber kann das später gesondert ändern. `nextStep` und `openSteps` bleiben unverändert.
- Code: `dueInfo` (neuer optionaler Parameter `scheduledAt`) und `mostUrgentSelfDue` in `web/src/domain/hrView.ts` (mit
  Tests), `web/src/features/common/DueNote.tsx` (optionale Props `scheduledAt` und `who`), Einbau in `TeamScreen.tsx`
  und `StartScreen.tsx`. Tests: `tests/web/team.spec.mjs` (Fristen: ohne Termin, Termin in 5 Tagen, in 2 Tagen,
  gestern; Fristzeilen nur im Team-Bereich gezählt) und `tests/web/fundament.spec.mjs` (Gruppe mit Namen in Klammern).
- Keine neuen Felder, Sammlungen, Schreibwege, Routen oder Speicher-Schlüssel.

## Ab 01.02. abgelaufene Beurteilungsfrist auch bei offener Selbstreflexion (04.12.2026, UX-Punkt U07c, nur Anzeige)

Entscheidung des Auftraggebers vom 04.12.2026 (Rückfrage nach der Gesamtprüfung von Welle 1, Antwort „Ja, ab 01.02.
zeigen“): Bei einer Person ohne eingetragenen Gesprächstermin, ohne Selbstreflexion und mit offener Beurteilung zeigte
Mein Team seit U07b gar keine Frist. Ab 01.02. (Tag nach der Beurteilungsfrist 31.01.) steht dort die abgelaufene
Beurteilungsfrist als „überfällig“. Nur Anzeige, an den Daten nichts.

- Gilt für den nächsten Schritt Selbstreflexion in „Nächster Schritt“ unter Mein Team (Tabelle und Karten) und in
  „Jetzt dran“ auf der Startseite. Ergibt der Gesprächstermin eine Fristzeile (U07b: Termin vorhanden und heute
  frühestens 2 Tage davor), bleibt es genau dabei.
- Sonst (kein Termin oder Termin weiter als 2 Tage entfernt): Ist die Beurteilungsfrist `dueDates(year).review`
  (31.01. des Folgejahres) vorbei, steht sie mit Bezug und Überfällig-Chip da: „Beurteilung: Frist 31.01.2027“ und
  „seit 5 Tagen überfällig“ (Warnsymbol). Überfällig wie in U07 ab dem Tag nach der Frist; vor dem 01.02. und am 31.01.
  selbst nichts. Neuer Text `due.sinceReview` in de, it und en („Valutazione: scadenza …“, „Review: due …“).
- „Jetzt dran“, Gruppe Selbstreflexion: Die dringendste Frist aus einem Termin (U07b, mit Namen bei mehreren Personen)
  hat Vorrang. Hat niemand in der Gruppe eine solche Frist, steht ab 01.02. einmal die Beurteilungsfrist, ohne Namen
  (sie gilt für die ganze Gruppe gleich).
- Nur im laufenden Geschäftsjahr (Bedingung in DueNote unverändert). Die eigene Selbstreflexion bleibt ohne Frist.
- Ausdrücklich unverändert: `dueInfo`, `dueDates`, `managerRows` (HR-Überfällig-Liste, Erinnerungstexte), `nextStep`,
  `openSteps` und `mostUrgentSelfDue`. Keine neuen Felder, Sammlungen, Schreibwege, Routen oder Speicher-Schlüssel.
- Code: neuer reiner Helfer `shownDue` in `web/src/domain/hrView.ts` (dueInfo plus Kennung `of`, zu welcher Frist die
  Zeile gehört: Frist des Schritts oder ersatzweise 'review'), `web/src/features/common/DueNote.tsx` wählt damit den
  Bezug-Text. Tests: `hrView.test.ts` (31.01. nichts, 01.02. ein Tag überfällig, Termin in 10, 3 und 2 Tagen, Termin
  gestern, andere Schritte unverändert), `tests/web/team.spec.mjs` (Fristen ab 01.02., auch am Handy in drei Sprachen)
  und `tests/web/fundament.spec.mjs` („Jetzt dran“ ohne Namen, Vorrang der Termin-Frist). Die zwei Prüfungen in
  `fundament.spec.mjs`, die mit der echten Uhr laufen, erwarten ab dem 01.02. des Folgejahres die neue Zeile.

## Gemeinsamer Sortierkopf, Team nach nächstem Schritt (04.12.2026, UX-Punkt U09, nur Anzeige)

Neuer Baustein `web/src/ui/components/SortHeader.tsx` (nur Darstellung, ohne eigenen Zustand und ohne Sortierlogik):
th mit `aria-sort` und einem Knopf, dessen Name den sichtbaren Text enthält („Nach Mitarbeiter sortieren“). Aktive
Spalte mit Pfeil nach oben oder unten in NW-Blau, inaktive Spalte mit Doppelpfeil (mit Maus bei Hover oder
Tastaturfokus, auf Touch immer); der Platz des Symbols ist reserviert, nichts springt.

- Kalibrierung: nutzt den Baustein statt der Textpfeile. Zustand (GPS absteigend), Umschaltung (erster Klick
  absteigend, danach Wechsel), `sortRows` in `domain/calibration.ts`, aria-label und title bleiben unverändert.
- Mein Team: Tabelle sortierbar nach „Mitarbeiter“ und „Nächster Schritt“, sonst keine Spalte. Start ist die
  bisherige Reihenfolge (Name aufsteigend wie `useTeam`); nach dem nächsten Schritt in der Reihenfolge des Jahres
  (`STEP_ORDER`, erledigt am Ende), bei Gleichstand nach Name. Sortiert wird eine Kopie nach Filter und Suche, die
  Karten am Handy folgen derselben Reihenfolge (dort ohne Sortiersteuerung). Der Zustand lebt nur im Arbeitsspeicher,
  kein Browser-Speicher-Schlüssel. Code: `sortTeamRows` in `web/src/domain/teamView.ts` (mit Test), Text `team.sortBy`
  in de, it und en.
- Einheitlichkeit nur teilweise: Die Gehaltsrunde behält ihre eigenen Spaltenköpfe (bewusst ausgenommen, siehe
  `UX-OPTIMIERUNG.md`). Ob sich ein gemeinsamer Sortier-Hook lohnt, wird mit den HR-Listen (U15) geprüft.
- Keine neuen Felder, Sammlungen, Schreibwege, Routen oder Speicher-Schlüssel.

## HR-Unterlagen und Benutzer sortierbar (04.12.2026, UX-Punkt U15, nur Anzeige)

Beide HR-Listen nutzen den gemeinsamen Sortierkopf aus U09 (`SortHeader`, gleiches Muster: th mit `aria-sort`, Knopf
„Nach X sortieren“). Start ist jeweils die bisherige Reihenfolge (nach Name), ehrlich als aufsteigend angezeigt. Klick
auf die aktive Spalte dreht die Richtung um; eine andere Spalte beginnt bei Text und Datum aufsteigend, bei Zahlen
(GPS, Team) absteigend. Leere Werte stehen in beiden Richtungen am Ende, bei Gleichstand entscheidet der Name.

- HR-Unterlagen: Mitarbeiter, Art (Reihenfolge der Auswahl: Beurteilung, Ziele, Selbstreflexion, PDF), Stand (wie die
  Zelle: Entwurf, Abgeschlossen, Als PDF), GPS, Führungskraft und Zuletzt geändert (`updatedAt`, sonst `createdAt`).
  Mit dem Filter „Entwurf“ steht so die älteste offene Unterlage oben. Nur die Tabelle zeigt die sortierte Kopie: der
  CSV-Export `HR_Dashboard_Export_<datum>.csv`, die Trefferzahl und die Knöpfe bleiben bei der gefilterten Liste,
  Inhalt und Reihenfolge des Exports ändern sich nicht. Die Statuslogik (`isDone`, Filter, `hrKpis`) bleibt unberührt.
- Benutzer: Name, Rolle (HR, Führungskraft, ohne Team), Team und Registriert (`createdAt`; Konten ohne Eintrag am
  Ende). E-Mail und Stand bleiben ohne Sortierung. Zähler, Auswahl und „Alle bestätigen“ bleiben unverändert.
- Zugänge und Papierkorb bleiben, wie sie sind (schon nach Name bzw. „gelöscht am“ sortiert).
- Code: reine Funktionen in `web/src/domain/listSort.ts` (mit Test), Zustand per `useState` in `HrScreen.tsx` und
  `UsersScreen.tsx`. Ein eigener Sortier-Hook lohnt sich nicht: je Seite ist es eine Zeile Zustand. Der Sortierknopf
  hat jetzt eine Trefferfläche von mindestens 24 px (gilt auch für Mein Team und Kalibrierung, die Kopfzeile wird
  dadurch nicht höher). Text wie in U09 (`team.sortBy`), keine neuen Texte.
- Keine neuen Felder, Sammlungen, Schreibwege, Routen oder Speicher-Schlüssel; die Wahl lebt nur im Arbeitsspeicher.

## Strg/⌘+S speichert den Entwurf, Speicherstand wird angesagt (04.12.2026, UX-Punkt U04, nur Anzeige)

In Beurteilung, Zielvereinbarung und Selbstreflexion (auch per Mitarbeiter-Link) löst Strg+S bzw. ⌘+S jetzt
„Entwurf speichern“ aus. Es ist derselbe Handler wie am Knopf (`onDraft` aus `ReviewForm.tsx`, `GoalsForm.tsx`,
`SelfForm.tsx`); Wieder-öffnen-Abfrage, HR-Grund, Konfliktdialog, Jahressperre und das Fenster „Als Entwurf
gespeichert“ laufen unverändert. Keine neue Speicherlogik.

- Gespeichert wird nur, wenn es den Knopf gibt, etwas ungespeichert ist, nicht schon gespeichert wird und kein
  Fenster den Tastendruck hat (modale Fenster, KI-Fenster, Vergleichsleiste). Abgefangen wird das Kürzel immer,
  damit der Browser nicht „Seite speichern“ anbietet. Im Lesemodus hängt kein Listener. Strg+Umschalt+S, Alt und
  eine gehaltene Taste lösen nichts aus.
- Am Knopf: `aria-keyshortcuts="Control+S Meta+S"` und Hinweis „Entwurf speichern (Strg S)“; ab Tablet-Breite steht
  daneben ein kleines „Strg S“ (für Screenreader ausgeblendet). Am Handy kein Hinweis im Menü „Weitere Aktionen“.
- Der Stand neben den Knöpfen („Nicht gespeicherte Änderungen“, in der Selbstreflexion „Automatisch gespeichert um
  …“) steht in einer ständig vorhandenen Live-Region (`role="status"`). „Gespeichert“ sagt weiter die Meldung unten
  an, deshalb liegt `form-saved` außerhalb. Texte und Bedingungen von `form-dirty`, `self-state` und `form-saved`
  bleiben gleich.
- Code: reine Entscheidung in `web/src/domain/saveShortcut.ts` (mit Test), Einbau in `FormBar`
  (`web/src/features/forms/parts.tsx`), neuer Text `form.saveShortcut` in de, it und en. Test:
  `tests/web/bogen-fuehrung.spec.mjs`.
- Bestehendes Verhalten, nicht geändert (Hinweis an den Auftraggeber): Wer oft Strg+S drückt, sieht in Beurteilung
  und Selbstreflexion jedes Mal das Fenster „Als Entwurf gespeichert“; in der Selbstreflexion legt jedes ausdrückliche
  Speichern eines geänderten Inhalts eine Fassung an (höchstens 15), ältere fallen dadurch früher heraus. Ob das
  Fenster nur einmal je Öffnen erscheinen soll, entscheidet der Auftraggeber.
- Keine neuen Felder, Sammlungen, Schreibwege, Routen oder Speicher-Schlüssel.

## Suche: Kürzel am Knopf, Strg K öffnet direkt nach Esc wieder (04.12.2026, UX-Punkt U13, nur Anzeige)

- Am Knopf „Suchen“ in der Seitenleiste steht rechts das Kürzel als kleines `kbd`: „Strg K“ (de) bzw. „Ctrl K“ (it, en)
  aus dem vorhandenen Text `search.shortcut`, auf Mac, iPhone und iPad „⌘K“. Für Screenreader ausgeblendet, auf
  Touch-Geräten nicht angezeigt. Der Hinweis beim Darüberfahren folgt demselben Kürzel, `aria-keyshortcuts` nennt jetzt
  „Control+K Meta+K“ (der Handler nahm Cmd K schon immer an). Der Knopf heißt weiter „Suchen“; die kompakte Lupe in der
  Kopfzeile am Handy ist unverändert. Das Betriebssystem liest der neue Hook `useIsMac()` in
  `web/src/ui/components/shortcut.ts`; Server und erstes Zeichnen zeigen „Strg K“, ohne Hydration-Abweichung.
- Damit „Suchen“ in der 264 px breiten Seitenleiste neben dem Kürzel ungekürzt bleibt (vorher wäre es zu „Suc…“
  abgeschnitten worden), hat der Knopf jetzt Innenabstand und Lücke wie die Sprachwahl daneben (8 px statt 10 px,
  6 px statt 8 px).
- Befund U-05 aus der Nutzer-Simulation vom 01.12.2026 behoben: Strg K direkt nach dem Schließen mit Esc öffnete die
  Suche nicht wieder, weil der kurze Abgang des Fensters 130 ms später das Schließen nachholte. Jedes Kürzel baut den
  Suchdialog jetzt frisch auf (neuer `key`); `Modal` und der Fokus-Stapel sind unverändert. Folge: Strg K bei schon
  offener Suche beginnt sie neu mit leerem Feld.
- Die Fußzeile „Pfeiltasten wählen, Eingabe öffnet, Esc schließt.“ bleibt Text. „/“ für die Listensuchen kommt
  später als eigener Schritt.
- Code: `web/src/features/shell/CommandSearch.tsx`, `web/src/ui/components/shortcut.ts`. Test:
  `tests/web/suche.spec.mjs` (Kürzel am Knopf, Wieder-Öffnen nach Esc, Mac-Anzeige mit Cmd K).
- Keine neuen Texte, Felder, Sammlungen, Schreibwege, Routen oder Speicher-Schlüssel.

## Handy: Team-Kennzahlen als eine Zeile, Kacheln aufklappbar (04.12.2026, UX-Punkt U17, nur Anzeige)

Am Handy stehen unter Mein Team die vier Kennzahlen jetzt als eine kurze Zeile vor dem Filter, zum Beispiel
„Selbstreflexionen 1 von 4“, „Beurteilungen 2 von 4“, „Ziele 2027 1 von 4“ und „GPS im Schnitt 3,8“ (je Paar ohne
Umbruch, die Zeile bricht nur zwischen den Paaren). Dahinter steht der Knopf „Alle Kennzahlen zeigen“ bzw. „Weniger zeigen“ (NW-Blau mit Pfeil, wie „Alle
fünf Schritte zeigen“ auf der Startseite), der die vier Kacheln unverändert aufklappt. Damit ist Punkt 10 aus
`UX-OPTIMIERUNG.md` erledigt (einklappen statt unter die Liste).

- Ab Tablet-Breite ändert sich nichts: keine Zeile, kein Knopf, die Kacheln stehen wie bisher. Die Sichtbarkeit regelt
  nur CSS, es gibt keine Abfrage der Bildschirmbreite im Code.
- Zahlen unverändert aus `teamStats`, sie zählen weiter das ganze Team. „1 von 4“ statt „1/4“ und „GPS im Schnitt“
  statt „Ø“, damit Screenreader es richtig vorlesen. Zeile als Definitionsliste, Knopf mit `aria-expanded` und
  `aria-controls`; am Handy ist immer nur eine der beiden Darstellungen eingeblendet.
- Der Klappzustand lebt nur im Arbeitsspeicher (beim nächsten Öffnen wieder zu), kein Browser-Speicher-Schlüssel.
  Keine Animation.
- Der Rundgang zeigt weiter auf `team-stats` (jetzt die Zeile samt Knopf). PageHeader mit Fortschritt, Jahr,
  Werkzeuge, Filter, Hinweis, Karten und Tabelle sind unverändert; die Kennzahlen der Startseite bleiben, wie sie sind.
- Code: `web/src/features/team/TeamScreen.tsx`, neue Texte `team.stats.short`, `team.stats.more`, `team.stats.less` in
  de, it und en. Test: `tests/web/team.spec.mjs` (Handy: Zeile, eingeklappte Kacheln, Aufklappen, kein seitliches
  Scrollen, axe; Rechner: Kacheln sichtbar, Zeile und Knopf nicht).
- Keine neuen Felder, Sammlungen, Schreibwege, Routen oder Speicher-Schlüssel.

## Seitenleiste: aktiver Unterpunkt beim Öffnen sichtbar (04.12.2026, UX-Punkt U08b, nur Anzeige)

Seit U08 stehen auf jeder HR-Unterseite alle neun HR-Unterseiten als Unter-Navigation „HR-Bereiche“ in der Seitenleiste;
Suche und Navigation rollen in einem eigenen Bereich, Konto-Block und Abmelden bleiben unten sichtbar. Am Laptop
(1440 × 900 und kleiner) und in der Schublade am Handy ist die Leiste damit höher als das Fenster. Wer direkt oder über
die Karten auf /hr zu einem unteren Unterpunkt kam (Berichtslinien, Teams, Sicherung, Papierkorb), sah die Markierung
erst nach dem Rollen.

- Beim Öffnen einer Seite und beim Wechsel der Seite holt die Leiste den markierten Eintrag (`aria-current="page"`; auf
  einer HR-Unterseite der Unterpunkt, sonst der Hauptpunkt) in ihren sichtbaren Teil, mit 8 px Abstand zum Rand. Ist er
  schon ganz zu sehen, rollt nichts. Gerollt wird nur der Bereich der Leiste, nie die Seite; ohne Animation; der Fokus
  bleibt, wo er ist. Die Schublade prüft beim Öffnen. Lädt die Schrift erst danach, wird noch einmal geprüft.
- Nachbesserung nach der Prüfung: Der Konto-Block unter dem Rollbereich kann nach dem Öffnen noch wachsen, vor allem
  durch den KI-Knopf, der erst nach der Antwort von /api/ki erscheint (48 px). Die Leiste beobachtet deshalb die Höhe
  ihres Bereichs und seines Inhalts (ResizeObserver) und prüft bei einer Änderung erneut, aber nur in den ersten vier
  Sekunden nach dem Öffnen und nur, bis die Person selbst in der Leiste rollt, tippt oder klickt. Ihr Rollen wird nie
  überschrieben. Wird die Leiste erst später sichtbar (Fenster vom Handy auf Rechnerbreite gezogen), zählt das wie ein
  neues Öffnen.
- Das Logo der Leiste hält beim Laden jetzt den Platz im Seitenverhältnis der Wortmarke frei (196 × 65 wie auf der
  Anmeldeseite statt 196 × 46). Vorher wurde die Leiste nach dem Laden des Bilds um 19 px niedriger und hätte den eben
  geholten Eintrag wieder angeschnitten. Nach dem Laden sieht alles aus wie bisher.
- Code: `revealDelta` in `web/src/features/shell/nav.ts` (Test `web/src/domain/navReveal.test.ts`), `SideScroll` in
  `web/src/features/shell/AppShell.tsx` (mit `data-testid="side-scroll"`). Test: `tests/web/hr.spec.mjs` (Papierkorb
  direkt bei 1440 × 900 und 1280 × 720, Berichtslinien über die Karten, kein Springen beim Nachbarpunkt, Schublade bei
  390 px, Abmelden im Bild, axe; dazu mit eingeschalteter KI für Anna: /wissen bei 1280 × 480 mit zurückgehaltener
  Antwort von /api/ki, bis die Leiste gerollt hat, Schublade bei 390 × 480 und Verbreitern vom Handy auf Rechnerbreite,
  jeweils erst geprüft, wenn der KI-Knopf steht).
- Keine neuen Texte, Felder, Sammlungen, Schreibwege, Routen oder Speicher-Schlüssel.

## Team-Liste behält Jahr und Filter auf dem Rückweg (05.12.2026, UX-Punkt U02, nur Anzeige)

Entscheidung des Auftraggebers vom 04.12.2026: Jahr und Filter der Team-Übersicht kommen als optionale Parameter in die
Adresse, die Suche nicht. Wer 2025 mit „Bei mir offen“ abarbeitet, landet nach dem Bogen wieder genau dort.

- Neue optionale Query-Parameter an `/team` der neuen App: `jahr` (vierstellig) und `filter` (`mine`, `waiting`,
  `done`), immer in dieser Reihenfolge, zum Beispiel `/team?jahr=2025&filter=mine`. Standardwerte (laufendes
  Geschäftsjahr, „Alle“) stehen nie in der Adresse: `/team` ohne Parameter verhält sich wie bisher, bestehende Links und
  Lesezeichen funktionieren weiter. Ein Jahr ohne Unterlagen oder ein unbekannter Filter zeigt die Standardansicht
  (geprüft wie vorher die Auswahl); die Adresse wird dabei nicht umgeschrieben. Die Suche bleibt nur im Arbeitsspeicher,
  damit keine Namen von Beschäftigten in Verlauf, geteilte Links oder Server-Logs geraten.
- Geschrieben wird die Adresse nur beim Wählen (Jahresleiste, Filter, „Alle anzeigen“), mit `history.replaceState`:
  kein neuer Schritt für Browser-Zurück, kein Neuaufbau der Liste, der Fokus bleibt. Neuladen behält die Auswahl.
- Rückweg: Die Team-Liste merkt sich ihre bereinigte Query je Konto im Arbeitsspeicher (zusammengeführt mit der
  zuletzt geöffneten Person aus U14 in `web/src/state/teamNav.ts`, `useTeamHref`). Damit führen zurück: „Schließen“,
  „Schließen ohne Speichern“ und „Abschließen“ in Beurteilung und Zielvereinbarung, „Zurück“ im Leser der Selbstreflexion, „Zurück
  zum Team“ bei einem nicht zu öffnenden Bogen, der Wegweiser „Mein Team“ auf allen Team-Unterseiten und die Links
  „Zum Team“ bzw. „Zurück zum Team“ in den Leer- und Fehlerzuständen von Akte, Zwischenstand und Kalibrierung. Nach
  einem Kontowechsel im selben Fenster passt das Konto nicht mehr, der Rückweg ist dann wieder `/team`.
- Bewusst unverändert als frischer Einstieg auf `/team`: Menüpunkt und untere Leiste „Mein Team“, Start-Kachel und
  „Jetzt dran“ (seit U10 mit passendem Filter, siehe unten). Die Scrollposition wird nicht wiederhergestellt (die
  zuletzt geöffnete Person holt weiter U14 ins Bild).
- Code: reine Helfer `TEAM_FILTERS`, `readTeamView`, `teamViewQuery` und `teamHrefFor` in
  `web/src/domain/teamView.ts` (Test `teamView.test.ts`), `TeamScreen.tsx` liest Jahr und Filter mit
  `useSearchParams`, `app/(app)/team/page.tsx` hat dafür eine Suspense-Hülle mit dem vorhandenen Platzhalter. Test:
  `tests/web/team.spec.mjs` (Vorjahr und „Bei mir offen“ wählen, Bogen schließen, Browser-Zurück, Akte und Wegweiser,
  Neuladen, Leser, Menüpunkt, „Alle anzeigen“, ungültige Werte, axe).
- Keine Datenmodell-Änderung: keine neuen Texte, Felder, Sammlungen, Schreibwege oder Speicher-Schlüssel; die Route
  `/team` bleibt. Die geschützten Adress-Parameter der bisherigen App (PROTECTED.md §6) sind nicht betroffen.

## „Jetzt dran“ öffnet die passend gefilterte Team-Liste (05.12.2026, UX-Punkt U10, nur Anzeige)

Entscheidung des Auftraggebers vom 04.12.2026: Nur „Jetzt dran“ und der Knopf im Kopf der Startseite verlinken
gefiltert; die Kennzahl-Kacheln bleiben ohne Link (sie zählen Erledigtes, die Filter zeigen Offenes).

- Jeder Schritt unter „Jetzt dran“ führt auf `/team` mit dem Filter aus U02: „Selbstreflexion fehlt noch“ auf
  `/team?filter=waiting` (genau dieselben Personen, beide nach dem nächsten Schritt), Beurteilung, Gespräch und
  Zielvereinbarung auf `/team?filter=mine` (eine Obermenge, die jede gemeinte Person enthält). Kein Jahr in der Adresse:
  Die Startseite zeigt das laufende Jahr, und das ist die Vorgabe der Team-Liste. Texte, Symbole und Fristen bleiben.
- Knopf im Kopf der Startseite: Ist die eigene Selbstreflexion fällig, führt er wie bisher dorthin. Sonst auf
  `/team?filter=mine`, sobald ein Schritt bei der Führungskraft liegt, andernfalls `/team?filter=waiting`; so landet
  niemand in einer leeren Auswahl.
- Der Filter kommt aus der Adresse (U02), auch wenn das Framework eine früher besuchte Team-Seite samt Zustand
  bereithält. Menüpunkt, untere Leiste und Start-Kachel führen weiter auf `/team` ohne Filter.
- Code: reiner Helfer `teamHrefForSteps` in `web/src/domain/teamView.ts` (Test `teamView.test.ts`), verwendet in
  `web/src/features/start/StartScreen.tsx`. Tests: `tests/web/fundament.spec.mjs` (Einträge mit Ziel, Emil allein unter
  „Wartet auf Mitarbeiter“, früherer Besuch mit „Fertig“, Menüpunkt volle Liste, Knopf nach abgeschickter eigener
  Selbstreflexion, axe); der bisherige Klick auf „Beurteilung abschließen“ erwartet jetzt `/team?filter=mine`.
- Keine Datenmodell-Änderung: keine neuen Texte, Felder, Sammlungen, Schreibwege oder Speicher-Schlüssel; die Route
  `/team` und ihr Verhalten ohne Parameter bleiben.

## Gespräch direkt in der Spalte „Gespräch“ planen oder vermerken (05.12.2026, UX-Punkt U11, nur Anzeige)

Entscheidung des Auftraggebers vom 04.12.2026: umsetzen; das Menü „Aktionen ▾“ bleibt exakt gleich (Texte,
Reihenfolge, Gruppen, Meldungen, Schreibwege).

- Die Gesprächs-Plakette der Team-Liste ist jetzt ein Knopf (Tabelle und Karte) und öffnet ein kurzes Menü mit genau den
  drei Einträgen der Gruppe „Gespräch“ aus „Aktionen“: „Termin planen/ändern“, „Gespräch geführt/doch nicht geführt“,
  „Zielgespräch geführt/doch nicht geführt“. „Termin planen/ändern“ steht immer oben, damit der zuerst fokussierte
  Eintrag nie einen Vermerk zurücknimmt. Neben der Plakette steht ein Chevron wie bei den anderen anklickbaren Ständen;
  der Name des Knopfs („Gespräch: {Name} – {Stand}“) enthält den sichtbaren Text, die Zelle bekommt keinen weiteren Text.
- Ist das Gespräch der nächste Schritt, steht in „Nächster Schritt“ statt des reinen Texts der Knopf „Gespräch führen“
  (`data-testid="next-meeting"`, nicht `next-step`; `next-step` bleibt ein Link in einen Bogen, auch für den Rundgang).
  Dann entfällt das Chevron an der Plakette (ein Hauptschritt je Zeile), die Plakette bleibt anklickbar. Verschwindet der
  Knopf nach dem Vermerk, springt der Fokus auf die Plakette derselben Zeile.
- Code: `web/src/features/team/TeamActions.tsx` mit `meetingItems` (eine Quelle für beide Menüs), `ScheduleDialog` (das
  bisherige Termin-Fenster, jetzt eigene Komponente) und `MeetingMenu`; `RowActions` baut seine Gruppe „Gespräch“ und
  das Termin-Fenster daraus. `TeamScreen.tsx` setzt die Auslöser in die Zellen. Test: `tests/web/team-aktionen.spec.mjs`
  (Termin über die Plakette, Vermerk über „Gespräch führen“ samt geschriebener Felder, Fokus, Handy-Karte, axe bei
  offenem Menü); die bestehenden Tests blieben unverändert.
- Keine Datenmodell-Änderung: dieselben Schreibwege (`setMeeting`, `setSchedule`, `clearSchedule`) und Felder, keine
  neuen Texte, Sammlungen, Rechte, Routen oder Speicher-Schlüssel. Der optionale „Rückgängig“-Knopf im Toast ist nicht
  umgesetzt (eigener Schritt, bräuchte einen neuen Text).

## Startseite für HR: Überfälliges der Jahresrunde je Führungskraft (05.12.2026, UX-Punkt U12, nur Anzeige)

Entscheidung des Auftraggebers vom 04.12.2026: umsetzen als eigener Abschnitt unter „Jetzt dran“, nicht in dessen Liste;
nur lesend, `managerRows`, `dueDates` und `reminderText` bleiben unverändert.

- Nur für die Rolle HR steht auf der Startseite direkt unter „Jetzt dran“ der Abschnitt „Überfällig in der Jahresrunde“
  (`data-testid="start-hr-overdue"`, Zeilen `start-hr-overdue-row`, kein `data-tour`). Je Führungskraft mit
  Überfälligem eine Zeile im Aussehen von „Jetzt dran“: Name (bei zwei Konten mit gleichem Namen die Adresse darunter, wie
  auf /hr), darunter die Schritte mit den vorhandenen Texten („Selbstreflexion: 2 · Beurteilung: 1“), rechts „Zum
  Stand“. Höchstens fünf Zeilen, danach „N weitere Führungskräfte“. Jeder Link führt auf `/hr#hr-stand`; „Erinnern“ und
  der Dialog bleiben nur auf /hr. Zahlen und Jahr wie „Stand je Führungskraft“ auf /hr in der Voreinstellung (laufendes
  Geschäftsjahr). Solange die Daten laden, bei einem Fehler oder ohne Überfälliges steht nichts da (kein Platzhalter);
  von Juli bis November ist das der Regelfall. „Jetzt dran“, der Zähler im Kopf und der Ladezustand der Startseite
  bleiben unverändert und warten nicht auf die HR-Daten; andere Rollen laden nichts zusätzlich.
- `/hr` springt eine Sprungmarke aus der Adresse (`#hr-stand`, `#hr-werkzeuge`, `#hr-freigabe`, `#hr-unterlagen`)
  einmal an, sobald die Abschnitte nach dem Laden dastehen (`scrollIntoView` ohne Animation). Vorher landete
  `/hr#hr-stand` oben auf der Seite, weil der Anker erst nach dem Laden existiert.
- Nebenwirkung, benannt: Der Abschnitt nutzt `useHrData` wie alle HR-Seiten. Dieser Hook legt über `ensureAccessLinks`
  fehlende Dokumente in der schon freigegebenen Sammlung `accessLinks` an (Ergänzung vom 02.12.2026: je Zugangscode
  einmal pro Sitzung, idempotent, in der Leseprobe gar nicht). Für HR geschieht das bisher beim Öffnen einer HR-Seite,
  jetzt zusätzlich schon auf der Startseite. Vorhandene und historische Daten bleiben unberührt; wer schreibt: das
  HR-Konto, wie bisher.
- Code: reiner Helfer `overdueLeaders` in `web/src/domain/hrView.ts` (filtert `overdue.length > 0`, ordnet nach der Summe
  der überfälligen Namen, dann nach Name; Test `hrView.test.ts`), Komponente `web/src/features/start/HrOverdue.tsx`,
  eingebunden in `StartScreen.tsx`; Sprung in `HrScreen.tsx`. Neue Texte `start.hrOverdue` in de, it, en. Test:
  `tests/web/hr.spec.mjs` (mit der echten Uhr: von Dezember bis Juni Abschnitt mit Anna oben, fünf Zeilen und „1 weitere
  Führungskraft“, Adresse bei gleichem Namen, Klick springt zum Stand, Handy-Breite, axe; sonst kein Abschnitt; Teams und
  Unterlagen unverändert).
- Keine Datenmodell-Änderung: keine neuen Felder, Sammlungen, Rechte, Routen oder Speicher-Schlüssel; die Route `/hr` und
  ihr Anker `hr-stand` bestehen schon.

## Neues Passwort direkt aus der Benutzerliste (07.12.2026, Auftrag des Auftraggebers)

Wunsch: HR soll einer Person schnell ein neues Passwort geben können, ohne Umweg über ein eigenes Formular. Unter
HR → Benutzer hat jede Zeile im Menü „Aktionen“ jetzt den Punkt **„Neues Passwort vergeben“** (Schlüssel-Symbol), auch
bei Konten aus der bisherigen App ohne Listeneintrag. Nicht angeboten für das eigene Konto, HR-Konten und fremde
Adressen (dieselbe Prüfung wie auf dem Server) und nur, wenn der Server-Teil bereit ist.

- **Dialog:** HR wählt „Automatisch erzeugen (empfohlen)“ (wie bisher 12 Zeichen) oder „Selbst festlegen“ (mindestens
  8 Zeichen, Buchstaben und Ziffern, kein Leerzeichen am Rand, nicht die Adresse; Hinweis beim Tippen, verbindlich auf
  dem Server). Danach steht das Passwort einmalig da, mit „Kopieren“ und einem fertigen Mail-Text in Deutsch,
  Italienisch oder Englisch („Mail-Text kopieren“). Derselbe Ergebnis-Dialog gilt jetzt auch für „Zugang mit
  Initialpasswort“ oben auf der Seite.
- **Was kommt dazu (Daten):** kein neues Feld im Konto-Eintrag. Die Route `POST /api/konten/zugang` nimmt zusätzlich ein
  optionales Feld `password` an; fehlt es, verhält sie sich genau wie vorher. Ein zu schwaches Passwort lehnt sie mit
  400 `nw/weak-password` ab, bevor etwas geändert wird. Im Protokoll-Eintrag (`auditLog`, `initial_password_set` bzw.
  `account_created_by_hr`) steht bei einem selbst festgelegten Passwort zusätzlich das optionale Feld `chosenByHr: true`.
- **Wo und wer schreibt:** wie beim Initialpasswort der Server im Auftrag von HR: neues Passwort im Anmelde-Konto,
  `mustChangePassword`, `initialPasswordAt`, `initialPasswordBy` im Konto-Eintrag. Die Person muss bei der nächsten
  Anmeldung ein eigenes Passwort festlegen. Das Passwort und der Mail-Text werden nirgends gespeichert.
- Vorhandene Felder und Unterlagen bleiben unverändert. Kein Schalter: Die Funktion erweitert das vorhandene
  Initialpasswort um einen kürzeren Weg und war dringend gewünscht.
- Nach den unabhängigen Prüfungen (07.12.2026) behoben: Solange der Server arbeitet, sind „Abbrechen“, Escape, das X
  und die Suche (Strg K) gesperrt (vorher wurde das Passwort trotzdem gesetzt, aber nie angezeigt). Ist das Passwort da,
  steht der Fokus auf „Kopieren“ (`AccessResult`). Mail-Text und Server bekommen nur einen hinterlegten Namen
  (`fullName` oder `name`), nie den Teil der Adresse vor dem @; ohne Namen grüßt die Mail mit „Hallo,“. Dasselbe
  Sperren gilt für „Zugang mit Initialpasswort“. Baustein: `DialogButtons` hat dafür `cancelDisabled`, ein arbeitender
  Dialog trägt `data-busy`.
- Nach der dritten Prüfung (07.12.2026): Solange ein Dialog arbeitet, fragt der Browser vor Neuladen oder Schließen
  des Tabs nach (`Modal` mit `busy`). Der OK-Knopf zeigt dann den Ladezustand (`DialogButtons okLoading`) und behält den
  Fokus. Die Seite hinter jedem offenen Dialog ist inert: Kopfzeile, Seitenleiste, Inhalt, Tab-Leiste und Sprunglink
  tragen `data-modal-inert` (vorher fehlte das Merkmal, mit Tab kam man aus jedem Dialog). Nach dem Setzen liest der
  Screenreader mit „Kopieren“ auch Bestätigung und Passwort vor. Die Schublade schließt erst ab 64rem (wie die
  Seitenleiste), nicht schon ab 1024px.
- Code: `web/src/domain/passwords.ts` (Regel, Test `passwords.test.ts`), `web/src/domain/accessMail.ts` (Mail-Text, Test
  `accessMail.test.ts`), `web/src/features/hr/NewPassword.tsx`, `web/src/features/hr/AccessResult.tsx`, Menüpunkt in
  `UsersScreen.tsx`, Route `web/src/app/api/konten/zugang/route.ts`. Neue Texte `hr.users.newPw` und
  `hr.users.initialPw.mail*` in de, it, en. Test: `tests/web/initialpasswort.spec.mjs` (Menüpunkt fehlt am eigenen Konto,
  Regeln im Dialog, selbst festgelegtes Passwort, Mail-Text auf Italienisch, altes Passwort gilt nicht mehr, Sperrseite,
  gesperrtes „Abbrechen“ und Strg K während des Setzens, Fokus auf „Kopieren“, neutraler Gruß ohne Namen).
  `tests/web/adresse-bestaetigen.spec.mjs` erwartet den neuen Menüpunkt bei Konten ohne Listeneintrag.

## Glocke „Neu seit deinem letzten Besuch“ und Teilen beenden mit Mitteilung (07.12.2026, Auftrag des Auftraggebers)

Auftrag vom 07.12.2026: eine Glocke mit allem, was seit der letzten Anmeldung neu ist (für Führungskräfte und
Mitarbeitende), und Teilen beenden in allen Richtungen mit Mitteilung „beendet von Vorname Nachname“. Die Entscheidung
vom 30.11.2026 („keine Benachrichtigungen“, `docs/audit/NUTZER-SIMULATION-2026-12-01.md`) gilt damit für Mitteilungen
in der App nicht mehr; E-Mails werden weiterhin nicht verschickt.

- Glocke in der Seitenleiste neben „Suchen“ und am Handy in der Kopfzeile (`data-testid="bell"`, Zähler `bell-count`,
  Liste `bell-panel`). Sie zeigt die letzten 60 Tage; was seit dem letzten Öffnen dazukam, steht unter „Neu seit deinem
  letzten Besuch“, der Rest unter „Früher“. Ohne gespeicherten Besuch gilt als neu, was in den letzten 7 Tagen kam.
  Neu geladen wird alle 2 Minuten (nur bei sichtbarem Fenster) und beim Zurückkehren ins Fenster.
  - Platz: Neben der Glocke bleiben im Suchfeld weniger als 6rem; dann weicht das Kürzel „Strg K“ in den Tooltip aus,
    damit „Suchen“ ganz bleibt (ohne Glocke unverändert sichtbar). Menüs und Popover bleiben waagrecht im Fenster
    (`ui/components/Menu.tsx`): Am Handy rückt die Liste der Glocke so weit, dass links und rechts 8 px bleiben.
    In der Schublade (Handy, Tablet) steht keine zweite Glocke: Dort ist sie schon in der Kopfzeile, und ihre Liste
    ginge in der schmalen Schublade nicht auf (Prüfung 07.12.2026).
    Es hängt immer nur eine Glocke im Baum (ab 64rem in der Seitenleiste, darunter in der Kopfzeile): eine Anfrage
    je Laden, und „gelesen“ gilt sofort für die sichtbare Glocke.
  - Führungskräfte: abgegebene Selbstreflexionen eigener und geteilter Mitarbeiter (abgeleitet aus `teamAppraisals`,
    Zeitpunkt `submittedAt`, sonst `createdAt`; Link in den Leser mit Jahr).
  - Mitarbeitende mit bestätigter Adresse: die eigene Beurteilung wurde freigegeben (`sharedWithEmployee`,
    `sharedWithEmployeeAt`; Link nach „Mein Bereich“).
  - Alle: Teilen begonnen und beendet, mit dem Namen der Person, die gehandelt hat. Ist die Person nicht mehr im
    eigenen Team, bleibt der Eintrag ohne Link.
- Teilen beenden in allen Richtungen:
  - die geteilte Führungskraft: Menüeintrag „Teilen mit mir beenden“ (vorher „Aus meiner Ansicht entfernen“; Funktion
    unverändert, nur die eigene Adresse verlässt `sharedWith`, erlaubt durch die vorhandene Regel `sharedManagerLeaves()`);
  - die zuständige Führungskraft: wie bisher je Adresse; neu „Teilen mit allen beenden“ in der Liste „… ist geteilt mit“
    (schreibt `sharedWith: []`, dieselbe Regel wie das Beenden je Adresse);
  - HR: wie bisher in „Teams der Führungskräfte“ und „Berichtslinien“.
  - Die Mitteilung geht an jede betroffene Adresse und an die zuständige Führungskraft, nie an die handelnde Person.
- Neue Sammlungen (nur der Server liest und schreibt sie; ohne Firestore-Regel bleiben sie für den Browser gesperrt,
  es ist also keine Regel einzuspielen):
  - `notifications/<auto>`: `{ to, kind ('share_started' | 'share_ended'), role ('added' | 'removed' | 'owner'), memberId,
    memberName, byEmail, byName, others, othersNames, at }`. Wer schreibt: die Route `POST /api/mitteilungen` im Namen der
    handelnden Person, nachdem die App `sharedWith` geschrieben hat. Der Server prüft vorher, dass die Datenbank den
    gemeldeten Stand schon zeigt (sonst 409) und dass die Person das darf (HR, zuständige Führungskraft, beim Beenden auch
    die geteilte Führungskraft für ihre eigene Adresse; sonst 403). Namen kommen aus `registeredUsers.fullName`.
  - `notificationState/<uid>`: `{ seenAt, email }`. Wer schreibt: dieselbe Route beim Öffnen der Glocke.
- Neue Aktionen im bestehenden `auditLog`: `member_shared` und `member_unshared` mit dem Textfeld `emails`, geschrieben
  vom Server, wenn eine Führungskraft teilt oder beendet (HR schreibt wie bisher `member_shared_by_hr` und
  `member_unshared_by_hr` in der App). Das Protokoll zeigt sie unter „Personen“.
- Vorhandene Felder und Unterlagen: unverändert. `sharedWith` wird mit denselben Funktionen geschrieben wie vorher; die
  Glocke liest Unterlagen nur (Feldauswahl), sie schreibt nichts daran.
- Schalter `NEXT_PUBLIC_NW_GLOCKE=on`, standardmäßig aus (im Teststand zusätzlich der Browser-Schlüssel `nw_web_glocke`,
  nur ohne echte Daten). Ohne Schalter: keine Glocke, keine Mitteilungen, kein Protokolleintrag durch den Server; Teilen
  und Beenden funktionieren wie vorher (nur die Texte sind neu). In der Leseprobe immer aus.
  **In Produktion an seit 07.12.2026** (Freigabe des Auftraggebers; Vercel-Variable für Production gesetzt, neu gebaut
  mit Stand 75d3586, danach geprüft: Glocke einmal sichtbar bei 1440 und 390 px, Abruf 200, ohne Anmeldung 401, keine
  Konsolenfehler). Zurücknehmen: Variable entfernen und neu bauen. Kein zusätzlicher Datenbank-Index nötig, die
  Abfragen nutzen nur einzelne Felder.
- Grenzen: Je Person werden höchstens 300 gespeicherte Mitteilungen gelesen; ältere als 60 Tage erscheinen nicht mehr,
  bleiben aber gespeichert. Teilen in der bisherigen App erzeugt keine Mitteilung (dort nur Fehlerbehebungen).
- Code: `web/src/domain/notices.ts` (Einträge, Reihenfolge, Links; Test `notices.test.ts`), `web/src/server/noticeRules.ts`
  (wer darf, wer bekommt; Test `noticeRules.test.ts`), Route `web/src/app/api/mitteilungen/route.ts`, Lesehilfen
  `readDoc` und `queryDocs` in `web/src/server/google.ts`, Browser-Teil `web/src/data/notices.ts`, Meldung beim Teilen in
  `web/src/data/members.ts`, Glocke `web/src/features/shell/Bell.tsx` (eingebunden in `AppShell.tsx`), „Teilen mit
  allen beenden“ in `TeamActions.tsx`, Protokoll-Texte in `domain/auditView.ts`, Texte `bell` und `team.actions` in de,
  it, en. Tests: `tests/web/glocke.spec.mjs` (ohne Schalter nichts; neue Selbstreflexion mit Zähler, Besuch gemerkt,
  „Früher“, Link mit Jahr; Teilen und Beenden durch Besitzerin und durch die geteilte Führungskraft, Mitteilungen mit
  Namen bei Bernd, Protokoll; HR beendet und „Teilen mit allen beenden“; Server lehnt falsche und unberechtigte Meldungen
  ab; Layout Seitenleiste, 390 und 320 px, axe). Angepasst mit Begründung (neuer Menütext):
  `tests/web/team-aktionen.spec.mjs`, `tests/web/akte.spec.mjs`.

## Vorjahr und Selbstreflexion je Abschnitt ein- und ausblenden (07.12.2026, Wunsch des Auftraggebers, nur Anzeige)

Meldung vom 07.12.2026: Im Beurteilungsbogen ließ sich das Vorjahr nur oben im Dokument ein- und ausblenden. Ist alles
eingeblendet, ist es zu viel auf einmal; blendet man es aus, muss man für jeden Blick wieder ganz nach oben. Gleiches in
der Selbstreflexion.

- Jeder Abschnitt hat oben rechts im Kasten eigene Knöpfe (`data-testid="section-tools"`, Knöpfe `hint-prev` und
  `hint-self`, `aria-pressed`, Name mit Abschnitt, z. B. „Vorjahr 2025: Kompetenzen“):
  - Beurteilung: „Vorjahr 2025“ (Beurteilung des Vorjahres) in Kompetenzen, Stärken und Entwicklung, Karriere;
    „Selbstreflexion“ (Angaben aus der Selbstreflexion) in Ziele, Kompetenzen (Kommentare), Stärken und Entwicklung,
    Karriere (Wunsch zum Übernehmen).
  - Selbstreflexion: „Vorjahr 2025“ (eigene Selbstreflexion des Vorjahres) in Ziele, Kompetenzen, Stärken, Karriere und
    Feedback.
  - Ein Knopf erscheint nur, wenn es in diesem Abschnitt etwas zu zeigen gibt.
  - Am Handy im Ablauf „Schritt für Schritt“ stehen die Knöpfe als eigene Zeile über dem Inhalt (mindestens 44 px hoch).
    Im Druck erscheinen sie nicht.
- Beim Öffnen ist alles ausgeblendet. Der Schalter oben bleibt und blendet alle Abschnitte auf einmal ein oder aus; er
  steht auf „an“, wenn in allen Abschnitten mit Inhalt eingeblendet ist. In der Beurteilung kommt ein zweiter Schalter
  „Selbstreflexion im Bogen einblenden“ dazu. Die Leiste „Selbstreflexion danebenlegen“ bleibt unverändert.
- Immer sichtbar: die Selbsteinschätzung an der Stufenwahl und der Hinweis bei großer Abweichung (wie bisher) sowie die
  vereinbarten Entwicklungsziele aus der Zielvereinbarung (in der Beurteilung hingen sie bisher am Vorjahres-Schalter;
  sie gehören aber zum laufenden Jahr).
- Ein Knopf erscheint nur für Inhalte, die der Bogen auch zeigt. Bei den Kompetenzen zählen dieselben Kennungen wie in
  der Anzeige: Eine Vorjahres-Selbstreflexion aus dem Link der bisherigen App mit Werten unter `c1` bis `c5` zeigt der Bogen
  nicht an (wie bisher), deshalb gibt es dort auch keinen leeren Knopf. Ohne etwas zum Zeigen erscheint auch der
  Kasten mit den Schaltern oben nicht.
- Rundgang der Beurteilung: Der Schritt „Aus der Selbstreflexion“ (zeigte auf die beim Öffnen nun ausgeblendeten
  Ziele aus der Selbstreflexion) heißt jetzt „Je Abschnitt einblenden“ und zeigt auf die Knöpfe im ersten Abschnitt mit
  Hinweisen. Beim Überfahren sagt jeder Knopf „In diesem Abschnitt einblenden“ bzw. „ausblenden“.
- Nur Anzeige: Die Wahl gilt für den geöffneten Bogen und wird nirgends gespeichert (kein neues Feld, keine neue Sammlung,
  kein neuer Browser-Schlüssel). Der Bogen gilt durch Ein- und Ausblenden nicht als geändert. Kein Schalter, da es
  eine Verbesserung der Bedienung auf Wunsch des Auftraggebers ist; vorhandene Daten und Speichern sind unberührt.
- Code: `Section` mit `tools` in `web/src/features/forms/parts.tsx`, `HintToggle` und `useSectionHints` in
  `web/src/features/forms/LastYear.tsx`, eingebunden in `ReviewForm.tsx` und `SelfForm.tsx`, Texte `lastYear.section`,
  `selfPeek.section`, `selfPeek.toggleAll` in de, it, en. Tests: `tests/web/bogen-hilfen.spec.mjs` (Knöpfe nur mit
  Inhalt, je Abschnitt getrennt, Tastatur, Schalter oben für alle, nichts gespeichert, Druck, Handy Schritt für Schritt,
  axe) und `tests/web/selbst.spec.mjs` (Selbstreflexion je Abschnitt). Angepasst mit Begründung (Hinweise beim Öffnen
  aus): `beurteilung.spec.mjs`, `bogen-hilfen.spec.mjs`, `bogen-details.spec.mjs`, `link.spec.mjs`, `selbst.spec.mjs`;
  `rundgang-alle.spec.mjs` (der Rundgang der Beurteilung zeigt jetzt eine Stelle mehr, weil die Knöpfe je Abschnitt
  immer da sind, die Ziele aus der Selbstreflexion beim Öffnen aber nicht).

## Sonderaufstockung zum Bonus (07.12.2026, Wunsch des Auftraggebers, hinter Schalter)

Die Führungskraft kann zur errechneten Bonus-Auszahlung einen freiwilligen Zusatzbetrag für besonderes Engagement
eintragen, mit Begründung. Der Betrag hat keine Verbindung zu den Zielen: Er kommt zur „Auszahlung laut Zielen“ hinzu
und ergibt einen neuen Auszahlungswert. Ohne geplanten Bonus steht er allein, als Sonderbonus. GPS, WAS, WIE und die
Zielerreichung bleiben unverändert.

Stand: erste Fassung vom 07.12.2026, danach ausgebaut nach den Entscheidungen des Auftraggebers vom 07.12.2026 in acht
Schritten (Commits „Sonderaufstockung P1“ bis „Sonderaufstockung P8“, je mit Nachbesserung nach Prüfung).

**Entscheidungen des Auftraggebers (07.12.2026, ersetzen die frühere Liste „Bewusst offen“):**

1. Die beurteilte Person sieht Aufstockung und Begründung (in der freigegebenen Fassung, siehe „Wo sie angezeigt wird“).
2. Keine Obergrenze. Die Grenze von sechs Stellen (bis 999.999 €) fängt nur Tippfehler ab.
3. Auch ohne geplanten Bonus erlaubt, dann als Sonderbonus.
4. Nur die Führungskraft darf aufstocken. HR und Mitbeurteilende sehen die Aufstockung nur lesend.
5. Überall anzeigen, wo Bonus-Beträge stehen, auch in der Gehaltsrunde und für den HR-Export.
6. Im Bogen über einen Knopf „Sonderaufstockung hinzufügen“ einschalten.
7. Danach live einschalten (`NEXT_PUBLIC_NW_SONDERBONUS=on` in Production). Gesetzt am 08.12.2026 nach vollen Tests
   (neue App 317 bestanden, bisherige App 179 bestanden), steht so in `docs/GO-LIVE.md`.

Aus der ersten Fassung bleibt: keine Freigabe durch HR (nachvollziehbar über Protokoll und Vermerk) und keine Kürzungen,
nur Beträge ab 0.

Festlegungen zur Umsetzung (der Schutzbereich bleibt unberührt):

- R1: Der HR-Export (`HR_Dashboard_Export`, `web/src/domain/hrCsv.ts`, 26 Spalten, PROTECTED.md) bleibt Zeichen für
  Zeichen. Statt einer neuen Spalte gibt es eine eigene, zusätzliche CSV-Datei „Sonderaufstockungen“.
- R2: In der Gehaltsrunde eine zusätzliche Spalte nur zur Anzeige, nur für HR.
- R3: Die beurteilte Person sieht Betrag und Begründung, nie eine Auszahlung (weder laut Zielen noch als Summe).
- R4: „Nur die Führungskraft“ setzt die neue App im Bogen durch (Oberfläche und Speicherpfad). Firestore-Regeln,
  bisherige App und das Wiederherstellen aus einer Sicherung bleiben unverändert (siehe „Grenzen“).
- R5: Mehr als sechs Stellen werden nicht still gekürzt, sondern nicht übernommen, mit Hinweis.
- R6: HR oder Mitbeurteilende dürfen eine Beurteilung mit Betrag ohne Begründung abschließen: nur Hinweis, keine Sperre
  (es sperrt nur, wer ergänzen kann).

**Felder und Ergänzungen (nach „Datenmodell erweitern“, nur Beurteilungen, `type: 'review'`):**

Die beiden Felder kamen mit der ersten Fassung. Der Ausbau P1 bis P8 bringt **keine neuen Felder und keine neuen
Sammlungen**, nur eine neue Exportdatei und eine neue Anzeige-Spalte; beide schreiben nichts in die Datenbank.

| Was | Wo | Wer schreibt |
|---|---|---|
| `formData.bonusTopUp`: ganze Euro als Ziffern-Text (z. B. `"500"`), dasselbe Format wie `plannedBonus` in der bisherigen App; leer oder fehlend heißt „keine Aufstockung“ | `teamAppraisals/<id>.formData` | nur die Führungskraft, also der Besitzer des Team-Eintrags (`teamMembers.userId`), im Beurteilungsbogen der neuen App. HR und Mitbeurteilende (`sharedWith`) lesen nur; ist ein HR-Konto zugleich die Führungskraft, darf es eintragen. Wiederherstellen aus einer Sicherung (HR) ersetzt beide Felder mit der ganzen Unterlage (siehe „Grenzen“) |
| `formData.bonusTopUpReason`: Text | `teamAppraisals/<id>.formData` | wie oben |
| Protokoll-Aktion `bonus_topup_changed` (vorher, nachher, Begründung) | `auditLog` (vorhandene Sammlung, neue Einträge) | die Führungskraft beim Speichern; lesen nur HR. Speichert ein anderes Konto, bleibt das gespeicherte Paar, es entsteht kein Eintrag |
| `fd:bonusTopUp`, `fd:bonusTopUpReason` im Vermerk „eingetragen von“ | `appraisalAuthors` (vorhandene Sammlung) | die Führungskraft; wirkt erst mit den Regeln ab Stufe 2 |
| Neu (P8): CSV-Datei „Sonderaufstockungen“ | nur Download im Browser, `Sonderaufstockungen_<Jahr>_<Datum>.csv`; nichts wird gespeichert | niemand; HR lädt sie im HR-Bereich herunter |
| Neu (P7): Spalte „Sonderaufstockung (einmalig)“ in der Gehaltsrunde | nur Anzeige; nie in `salaryReviewData`, Summen, Kennzahlen oder Budget | niemand; nur HR sieht sie |

- Kein gespeicherter Gesamtbetrag. Er wird immer aus Auszahlung laut Zielen plus Aufstockung angezeigt, damit er nach
  einer Änderung der Ziele nicht veraltet. Die Altfelder `totalBonus` und `totalPayout` (PROTECTED.md) werden nicht
  angefasst und nicht wiederverwendet, `plannedBonus` ebenso wenig.
- Warum in `formData`: Beide Apps speichern bestehende Unterlagen mit `merge`; die bisherige App schickt `formData` nie
  leer, die Schlüssel bleiben also beim Speichern dort stehen (Test `sonderbonus.spec.mjs`). Sie stehen in jeder Version
  des Verlaufs, und die KI-Hilfe lässt sie weg (Schlüssel mit „bonus“ im Namen gehen nie an die KI).
- Alte Unterlagen: Der Bogen übernimmt die Schlüssel nur, wenn sie gespeichert sind. Eine Unterlage ohne Aufstockung
  bekommt beim erneuten Speichern keine neuen Schlüssel, auch nicht nach „Sonderaufstockung hinzufügen“ ohne Eingabe
  (Unit-Test und Browser-Test).
- Frühere Fassung zurückholen (nur die Führungskraft mit Schalter holt die Aufstockung mit zurück): Eine Fassung ohne Aufstockung
  lässt die aktuelle Aufstockung stehen; sie hängt nicht an den Zielen. Trägt die Fassung eine Aufstockung, kommen
  Betrag und Begründung als Paar zurück (fehlt in der Fassung die Begründung, wird sie geleert, statt die neuere zu
  behalten). Für HR und Mitbeurteilende, ohne Schalter auch für die Führungskraft, bleibt beim Zurückholen immer die
  aktuelle Aufstockung im Bogen.

**Wer eintragen darf (P2):**

- Eintragen und ändern: nur die Führungskraft (`isSupervisorOf` in `domain/roles.ts`), mit Schalter, nicht im
  gesperrten Jahr und nicht in der Leseprobe.
- HR und Mitbeurteilende sehen den Kasten lesend mit dem Satz „Eintragen und ändern kann nur die Führungskraft.“ Fehlt
  bei einem Betrag die Begründung, steht dort zusätzlich „Begründung fehlt, nur die Führungskraft kann sie ergänzen.“
  Abschließen bleibt möglich (R6). Einen Knopf „Sonderaufstockung hinzufügen“ sehen sie nicht.
- Speicherpfad: Für alle ohne Eingaberecht (HR, Mitbeurteilende, ohne Schalter auch die Führungskraft) speichert die
  neue App das Aufstockungs-Paar aus dem gespeicherten Stand (`topUpFromStored` in `data/documents.ts`,
  `withStoredTopUp` in `domain/documents.ts`; ist die Unterlage inzwischen gelöscht, aus dem Stand beim Öffnen,
  `topUpSource`; das gilt nur noch ohne Schalter `NEXT_PUBLIC_NW_GELOESCHT`, mit Schalter wird eine inzwischen
  gelöschte Unterlage nicht mehr neu angelegt, siehe „Inzwischen gelöscht“). So schreiben weder „Fassung zurückholen“ noch „Trotzdem speichern“ einen alten Betrag zurück, und das
  Protokoll meldet nichts. Danach zeigt der Bogen das gespeicherte Paar; als Autor der Aufstockung wird dabei niemand
  vermerkt. Alles andere am Speichern bleibt.
- Steht am Team-Eintrag eine veraltete `userId` (das Konto der Führungskraft gibt es nicht mehr), kann niemand
  aufstocken, bis HR die Person neu zuordnet („Neu zuordnen“ unter Berichtslinien).

**Bedienung (Abschnitt „Ziele“ der Beurteilung):**

- Die Bonus-Berechnung selbst bleibt Zeichen für Zeichen, wie sie ist, auch die Zeile „Tatsächliche Auszahlung“.
- Für die Führungskraft steht darunter (ohne Bonus-Berechnung am Ende des Abschnitts) der Knopf „Sonderaufstockung
  hinzufügen“ (P3). Er schreibt nichts und setzt den Fokus ins Betragsfeld. Der Kasten „Sonderaufstockung“ steht offen,
  sobald ein Betrag oder eine Begründung gespeichert ist; jede Eingabe hält ihn offen, auch wenn die Führungskraft einen
  gespeicherten Betrag ohne Begründung leert.
- „Sonderaufstockung entfernen“: Mit Werten fragt der Bogen nach und setzt dann Betrag und Begründung auf leer (`''`,
  weil `merge` fehlende Schlüssel stehen ließe); das Protokoll vermerkt z. B. 400 € → 0 €. Ohne Werte schließt der
  Kasten nur. Danach steht der Fokus wieder auf dem Knopf. Knopf und Entfernen erscheinen nicht im Druck, sind am Handy
  mindestens 44 px hoch und brechen dort um, statt die Seite seitlich rollen zu lassen (Italienisch ist am längsten).
- Betrag in ganzen Euro (Komma und Cent werden wie beim geplanten Bonus der bisherigen App nicht angenommen). Mehr als
  sechs Stellen übernimmt das Feld nicht; ein Hinweis nennt die Grenze (R5, `topUpTooLong`). Hinweis unter dem Feld:
  „unabhängig von den Zielen … Auch ohne geplanten Bonus möglich (dann als Sonderbonus). Ändert weder die Zielerreichung
  noch den GPS. Die beurteilte Person sieht Betrag und Begründung, sobald die Beurteilung freigegeben ist.“ Der letzte
  Satz steht auch im Lesezweig; so weiß die Führungskraft vor dem Schreiben, dass die Begründung nicht intern bleibt.
  Platzhalter und Freigabe-Dialoge bleiben, wie sie sind.
- Mit Bonus-Berechnung (geplanter Bonus und Ziele, dieselbe Bedingung wie die Tabelle) stehen bei einem Betrag drei
  Zeilen untereinander: Auszahlung laut Zielen, Sonderaufstockung, Auszahlung inkl. Sonderaufstockung. Ohne
  Bonus-Berechnung steht nur die Zeile „Sonderaufstockung“, keine „Auszahlung laut Zielen 0 €“ und keine Summe (P4);
  lesend (HR, Mitbeurteilende, ohne Schalter, Lesemodus) entfällt auch diese Zeile, der Betrag steht dann nur einmal
  oben im Kasten, wie in der PDF-Ansicht.
- Begründung: Pflicht bei einem Betrag über 0, mindestens 10 Zeichen (wie bei Begründungen für HR-Änderungen). Für die
  Führungskraft ist „Abschließen“ ohne sie gesperrt; „Verstanden“ führt direkt zum Feld, auch im geführten Ablauf am
  Handy, und der Schritt „Ziele“ ist in der Gliederung und im Handy-Ablauf als offen markiert. Als Entwurf speichern
  geht immer. Für HR und Mitbeurteilende nur der Hinweis (R6).
- Liegt die Aufstockung über dem geplanten Bonus, erscheint ein Hinweis zum Prüfen, aber keine Sperre. Ohne geplanten
  Bonus gibt es diesen Hinweis nicht.
- Abgeschlossen, Jahr gesperrt, Leseprobe: wie beim übrigen Bogen (nur lesen, Speichern gesperrt).
- Protokoll: Verglichen wird mit dem Stand direkt vor dem Speichern, also auch richtig nach „Trotzdem speichern“.
- Keine KI-Formulierungshilfe an der Begründung, kein Kommentar-Anker.

**Wo sie angezeigt wird:**

- Beurteilungsbogen: der Kasten wie oben; ohne Schalter und für HR und Mitbeurteilende nur lesend.
- Lese- und PDF-Ansicht aus dem Bogen (Führungskraft, HR, Mitbeurteilende): Betrag und Begründung im Block „Ziele“,
  ohne benannte Ziele in einem eigenen Block. Gibt es eine Bonus-Berechnung, stehen darunter dieselben drei Zeilen wie
  im Bogen, auch im Druck (P6, Prop `showPayout` an `DocReader`, nur der Bogen setzt ihn). Die Zeile „Geplanter Bonus“
  bleibt, wie sie ist.
- „Mein Bereich“ der beurteilten Person (P5): Betrag und Begründung aus der freigegebenen Fassung (`sharedSnapshot`),
  daneben wie bisher der geplante Bonus, falls vorhanden; nie eine Auszahlung (R3). Die Lese-Ansicht zeigt die
  Aufstockung bei Beurteilungen immer, auch ohne Schalter. Weicht der Bogen von der freigegebenen Fassung ab, sieht nur
  die Führungskraft im Kasten einen Hinweis, z. B. „Die freigegebene Fassung zeigt 400 €. Damit die Person den neuen Stand
  sieht: Freigabe zurücknehmen und erneut freigeben.“ Im Entwurf oder mit ungespeicherten Änderungen nennt er zuerst
  „speichern und abschließen“, weil neu freigeben erst bei einer abgeschlossenen Beurteilung geht.
- Gehaltsrunde (P7): Spalte „Sonderaufstockung (einmalig)“ am Ende der Tabelle, nur für HR, nur wenn der Schalter an ist
  oder eine Zeile eine gespeicherte Aufstockung hat. Werte aus `topUpByName` über die Beurteilungen, die HR dort ohnehin
  lädt; je Person dieselbe Beurteilung, die „Aus Beurteilungen übernehmen“ nimmt (GPS über 0, abgeschlossen vor
  Entwurf, sonst die jüngste). Die Zelle zeigt Betrag, Jahr der Beurteilung, „Entwurf“ bei Entwürfen und die
  Begründung (auf zwei Zeilen gekürzt, voller Text beim Überfahren); ohne Betrag einen Strich, dazu das Jahr der
  herangezogenen Beurteilung, falls es eine gibt. Nicht sortierbar; ein Hinweis unter der Tabelle sagt, dass der Betrag
  nicht zu Budget, Summen und Kennzahlen zählt und nicht gespeichert wird.
- HR-Bereich (P8): Neben „CSV exportieren“ der Knopf „Sonderaufstockungen exportieren (CSV)“, nur wenn der Schalter an
  ist oder im gewählten Geschäftsjahr eine Aufstockung gespeichert ist. Die Datei hat elf Spalten: Mitarbeiter;
  Position; Führungskraft; Geschäftsjahr; Status; Geplanter Bonus €; Auszahlung laut Zielen €; Sonderaufstockung €;
  Auszahlung inkl. Sonderaufstockung €; Begründung; Zuletzt geändert. BOM, Semikolon, Dezimalkomma (Englisch: Punkt),
  Formel-Schutz wie der HR-Export (`csvCell` aus `hrCsv.ts`). Zeilen: digitale Beurteilungen des gewählten Jahres (Typ
  `review` oder ohne Typ, kein PDF) mit geplantem Bonus oder Aufstockung über 0; Suche und Filter der Tabelle wirken
  nicht darauf. Ohne passende Beurteilung kommt statt einer leeren Datei ein Hinweis. Bei geplantem Bonus ohne Ziele
  bleiben „Auszahlung laut Zielen“ und „Auszahlung inkl.“ leer, wie die Summe im Bogen.
- Nicht betroffen: Zielvereinbarung (nur Planwerte), Suche.

**Schalter:** `NEXT_PUBLIC_NW_SONDERBONUS=on`, standardmäßig aus. Er gibt der Führungskraft den Knopf und die Eingabe
frei und zeigt HR die Spalte in der Gehaltsrunde und den Knopf für die eigene CSV-Datei auch dann, wenn noch nichts
gespeichert ist. Im Teststand zusätzlich der Browser-Schlüssel `nw_web_sonderbonus` (nur ohne echte Daten). Der Wert
wird beim Bauen eingesetzt, Einschalten und Ausschalten heißt neu veröffentlichen. Ohne Schalter bleibt eine schon
gespeicherte Aufstockung überall nur lesend sichtbar (Bogen, Lese- und PDF-Ansicht, „Mein Bereich“, Spalte und
CSV-Knopf, sobald ein Betrag gespeichert ist), damit kein Betrag unbemerkt in der Unterlage steht. Auch „Fassung
zurückholen“ und „Trotzdem speichern“ ändern sie dann nicht, auch nicht für die Führungskraft. Ohne Schalter sperrt
auch eine fehlende Begründung nicht, weil man sie dann nicht eintragen könnte.

**Grenzen:**

- Die beurteilte Person sieht den Stand der Freigabe, nicht den Arbeitsstand: Die freigegebene Fassung entsteht beim
  Teilen. Ändert die Führungskraft danach die Aufstockung, sieht die Person den neuen Stand erst, wenn die Freigabe in
  der Team-Liste zurückgenommen und erneut erteilt wird (nur bei einer abgeschlossenen Beurteilung). Der Hinweis im
  Kasten erinnert daran; ein eigenes „Freigabe erneuern“ gibt es nicht.
- „Nur die Führungskraft“ gilt nur in der neuen App, in Oberfläche und Speicherpfad des Bogens (Ausnahme in der neuen
  App selbst: Wiederherstellen aus einer Sicherung, siehe unten). Die eingespielten Firestore-Regeln prüfen keine Felder
  (jedes eigene Konto, nicht der Mitarbeiter-Link, darf jede Beurteilung ändern; `tests/rules/vorschlag.rules`,
  eingespielt seit 02.12.2026), und die bisherige App kennt die Regel nicht. Wer an der neuen App vorbei schreibt, wird
  nicht aufgehalten und nicht protokolliert. Eine Prüfung in den Regeln wäre eine Änderung am Schutzbereich (nur nach
  Rückfrage).
- Auch das Lesen ist nur in der Oberfläche begrenzt. Bis die Regeln Stufe 1c und 2 eingespielt sind, liest jede
  Anmeldung, auch eine anonyme über den Mitarbeiter-Link, über direkte Anfragen Betrag und Begründung aller
  Beurteilungen, und zwar den Arbeitsstand, nicht nur die freigegebene Fassung (`docs/SICHERHEIT.md`, Befund 1). „Nur
  die freigegebene Fassung“ und „keine Auszahlung“ (R3) gelten also nur in der Oberfläche. Auch nach Stufe 2
  (`tests/rules/vorschlag-2.rules`) lesen HR, wer zur Gehaltsrunde eingeladen ist, Mitbeurteilende und die beurteilte
  Person einer freigegebenen Beurteilung die ganze Unterlage samt Arbeitsstand, und Mitbeurteilende dürfen sie weiter
  schreiben. Für die übrigen Felder der Beurteilung (geplanter Bonus, Ziele, Bewertungen, Freitexte) gilt das schon heute
  genauso; die Aufstockung kommt als weiteres Feld dazu.
- Für die Auszahlung gleicht HR die Datei „Sonderaufstockungen“ mit dem Protokoll ab (HR → Protokoll, Eintrag
  „Sonderaufstockung zum Bonus geändert“, `bonus_topup_changed`). Fehlt zu einem Betrag ein Eintrag, kam er aus einer
  Sicherung, aus einer zurückgeholten Fassung der bisherigen App oder wurde an der neuen App vorbei geschrieben; dann
  bei der Führungskraft nachfragen. Ein Eintrag beweist umgekehrt nicht sicher, wer den Betrag gesetzt hat: Das
  Protokoll lässt sich über direkte Anfragen ergänzen (`docs/SICHERHEIT.md`, Befund 8).
- Die bisherige App kennt die Felder nicht. Sie zeigt im Bogen und im PDF die „Tatsächliche Auszahlung“ ohne
  Aufstockung und kann sie nicht bearbeiten; sie lässt sie beim Speichern aber stehen.
- Wiederherstellen aus einer Sicherung ersetzt die ganze Unterlage samt Aufstockung, in beiden Apps: in der bisherigen
  App „Backup laden und wiederherstellen“, in der neuen App HR → Sicherung (`/hr/sicherung`, nur HR, einzeln oder
  gesammelt, `restoreAppraisal` in `data/backup.ts`). Die Regel „nur die Führungskraft“ gilt dort auch in der neuen App
  nicht: Betrag und Begründung kommen aus der Sicherung, und eine Aufstockung, die in der Sicherung fehlt, ist danach
  weg (wie bei den anderen neuen Feldern). Die neue App protokolliert dabei nur `appraisal_restored_from_backup`, kein
  `bonus_topup_changed`; die bisherige App protokolliert dabei nichts. Das Wiederherstellen (`backupRestore`, Format
  der Sicherung) ist Schutzbereich und bleibt, wie es ist.
- Der Papierkorb beider Apps überschreibt nie eine vorhandene Unterlage. Eine gelöschte Unterlage kommt mit der
  Aufstockung zurück, die sie beim Löschen hatte. Ohne Schalter `NEXT_PUBLIC_NW_GELOESCHT` (und in der bisherigen
  App) gilt weiter: Speichert jemand vor dem Wiederherstellen einen noch offenen Bogen dieser Unterlage, legt das
  Speichern sie neu an, und das Wiederherstellen überspringt sie dann. Die Aufstockung kommt dabei aus dem Stand beim
  Öffnen mit, auch wenn HR oder Mitbeurteilende speichern (ohne Protokolleintrag). Freigabe und Lesebestätigung trägt
  der Bogen nicht; sie fehlen dann wie schon vorher. Der vollständige Stand bleibt im Papierkorb. Mit Schalter
  speichert der Bogen der neuen App nichts („Inzwischen gelöscht“); nach dem Zurückholen wird mit merge in die
  zurückgeholte Unterlage gespeichert, und die Aufstockung kommt aus dem zurückgeholten Stand.
- Die bisherige App kennt die Pflicht-Begründung nicht: Ein Entwurf mit Betrag ohne Begründung lässt sich dort
  abschließen. Eine Prüfung dort wäre eine Änderung der bisherigen App (nur nach Rückfrage).
- „Wiederherstellen“ einer Fassung in der bisherigen App holt auch die Aufstockung dieser Fassung zurück (wie alle
  anderen Felder der Fassung), ohne sie anzuzeigen und ohne Protokolleintrag; die Regel „nur die Führungskraft“ gilt
  dort nicht. Daten gehen nicht verloren; die neue App zeigt danach den zurückgeholten Betrag.
- HR-Export: `HR_Dashboard_Export` enthält die Aufstockung weiterhin nicht (geschütztes Format, R1). Dafür gibt es die
  eigene Datei „Sonderaufstockungen“; wer beides braucht, lädt beide Dateien.
- Gehaltsrunde: Die Spalte ist nur zur Anzeige und nur für HR. Wer über `salaryReviewAccess` ohne HR in die
  Gehaltsrunde kommt, sieht sie nicht (für diese Konten lädt die Gehaltsrunde keine Beurteilungen). Die Zuordnung läuft
  wie bei „Aus Beurteilungen übernehmen“ über den Namen. Steht die Aufstockung nur in einem Entwurf und ist das Vorjahr
  abgeschlossen, zeigt die Spalte das Vorjahr (ohne Betrag, mit „Beurteilung <Vorjahr>“).
- Eingabe: Wie beim geplanten Bonus der bisherigen App gilt der Punkt als Tausenderzeichen („1.500“ ergibt 1500);
  „1500.50“ ergibt deshalb 150050. Das Feld zeigt den Wert sofort, darunter die Summe und gegebenenfalls den Hinweis
  „höher als der geplante Bonus“. Dass nur ganze Euro gelten, steht im Hinweis unter dem Feld.
- Eine reine Änderung der Aufstockung erzeugt keinen Eintrag im Versionsverlauf (dessen Regeln bleiben wie in der
  bisherigen App: GPS, Ziele oder Kompetenzen). Nachvollziehbar wird sie über den Protokolleintrag.
- Würde in der bisherigen App der Schalter „Begründung für HR-Änderungen“ (`changeReason`, derzeit aus) eingeschaltet,
  fragte sie bei Beurteilungen mit Aufstockung nach einer Begründung, obwohl nichts geändert wurde (sie vergleicht
  `formData` mit ihrem eigenen Bogen-Zustand ohne die neuen Schlüssel).
- Nebenbefund, nicht Teil dieses Auftrags: Der geplante Bonus wird in der neuen App ungefiltert gespeichert und mit
  `parseFloat` gelesen („1.500“ ergibt 1,5 €); die bisherige App filtert auf Ziffern. Das betrifft auch die „Auszahlung
  laut Zielen“ (`bonusPayout`) und damit die Summe inkl. Sonderaufstockung, den Hinweis „höher als der geplante Bonus“
  und die Spalten „Geplanter Bonus €“ und „Auszahlung laut Zielen €“ der eigenen CSV-Datei. Für die Aufstockung gilt
  schon der Filter der bisherigen App. Eine Angleichung beim geplanten Bonus wäre eine Änderung der Validierung
  (Rückfrage).

**Code und Tests:** `web/src/domain/bonusTopUp.ts` (Rechnung, Eingabe, Prüfung, Paar übernehmen, Hinweis zur
Freigabe; `bonusPayout` in `gps.ts` unverändert), `web/src/domain/roles.ts` (`isSupervisorOf`),
`web/src/domain/topUpView.ts` (Gehaltsrunde), `web/src/domain/topUpCsv.ts` (eigene CSV-Datei; `hrCsv.ts` unverändert),
`web/src/data/bonusTopUp.ts` (Schalter), `web/src/features/forms/BonusTopUp.tsx` (Knopf und Kasten), Ergänzungen in
`domain/documents.ts` (Laden, Zurückholen, `withStoredTopUp`), `data/documents.ts` (Protokoll, `topUpFromStored`),
`domain/authors.ts`, `domain/auditView.ts`, `features/reader/DocReader.tsx` (Aufstockung bei Beurteilungen,
`showPayout` nur aus dem Bogen), `ReviewForm.tsx`, `features/salary/SalaryScreen.tsx`, `features/hr/HrScreen.tsx`,
Texte de/it/en.
Tests: `web/src/domain/bonusTopUp.test.ts` (Eingabe wie die bisherige App, Summe, Score gleich, alte Unterlagen,
Zurückholen, Protokoll, Speicherpfad ohne Führungsrolle, sechs Stellen, Hinweis zur Freigabe), `roles.test.ts`,
`topUpView.test.ts` (gleiche Auswahl wie `importFromReviews`), `topUpCsv.test.ts`; `tests/web/sonderbonus.spec.mjs`
(ohne und mit Schalter, nur die Führungskraft, Knopf, Sonderbonus ohne Plan, sechs Stellen, Hinweis zur Freigabe,
Sperre beim Abschließen, Entwurf, Protokoll, lesende Anzeige, PDF mit Summenzeilen, bisherige App lässt die Felder
stehen, Handy), `tests/web/ich.spec.mjs` (freigegebene Fassung, keine Auszahlung), `tests/web/gehalt.spec.mjs` (Spalte,
nichts gespeichert, Budget unverändert), `tests/web/hr.spec.mjs` (eigene CSV-Datei, bisheriger Export unverändert).

## UX der Bereiche, Welle 1: U1 bis U5 (07.12.2026, Auftrag des Auftraggebers, nur Anzeige)

Auftrag: „ok die UX müssen wir in den Bereichen noch weiter verbessern“. Liste und Begründung: `UX-BEREICHE.md`.
Alle fünf Punkte ändern nur die Darstellung. Kein neues Feld, keine neue Sammlung, kein neuer Browser-Schlüssel;
Speichern, Rollen, Adressen und Berechnungen (GPS, WAS, WIE, Bonus) sind unberührt, `index.html` auch. Kein Schalter,
weil es Verbesserungen der Bedienung auf Wunsch des Auftraggebers sind.

- **U1, Textfelder zeigen im geführten Ablauf den ganzen Text.** Ursache: Ein mitwachsendes Feld hat seine Höhe auch
  dann gemessen, wenn sein Schritt ausgeblendet war (Maße 0, das Feld wurde zum Streifen), und die Beurteilung zeichnet
  beim Schrittwechsel nicht neu. Neu: `useGrow` in `parts.tsx` überspringt ausgeblendete Felder, misst nach jedem Wechsel
  von Schritt und Ansicht und, über einen ResizeObserver, wenn sich nur die Breite ändert (Selbstreflexion danebengelegt,
  Tablet gedreht). Im Druck des Bogens steht Text als Absatz in Feldoptik (`PrintText`), damit auch auf schmalerem Papier
  und aus ausgeblendeten Schritten nichts abgeschnitten ist. Gilt für alle Textfelder (`Field`) und die Begründung der
  Sonderaufstockung.
- **U2, nach einem Schrittwechsel beginnt der neue Schritt oben.** `useFlow().go` rollt im nächsten Bild an den Anfang
  des neuen Abschnitts, so dass sein Kopf nicht unter festen Leisten liegt; der Fokus geht auf die Überschrift
  (`tabIndex=-1`, nicht per Tab erreichbar). Gilt für Weiter/Zurück, Schrittleiste, „Alle Schritte“ und die
  Inhaltsleiste, in beiden Bögen. Mit reduzierter Bewegung ohne weiches Rollen. Am Rechner und Tablet bleibt die Leiste
  mit den Schritten im Blick, solange der Abschnitt dann noch im oberen Drittel beginnt.
- **U3, der Ergebnis-Kasten steht im geführten Ablauf erst unter „Feedback“.** Beurteilung unter 1024 px im Ablauf
  „Schritt für Schritt“: in den Schritten 1 bis 5 kein Kasten, in Schritt 6 unter „Feedback“. Ohne geführten Ablauf
  steht er wie bisher nach den Kompetenzen, am Rechner in der Seitenleiste; im Druck genau einmal. Vorbereitet:
  `RESULT_STEPS` in `ReviewForm.tsx`, falls er zusätzlich in Schritt 2 und 3 stehen soll (Entscheidung offen).
- **U4, die Vorjahresstufe steht bei den Kompetenzen nur noch einmal.** Der graue Kasten unter einer Kompetenz
  erscheint nur noch, wenn es im Vorjahr eine Begründung gab; Marke an den Stufenknöpfen und Legende „Vorjahr: N“
  bleiben. Nebenbei behoben: Beide Apps speichern die Führungswerte immer mit, auch bei einer Beurteilung ohne Führung.
  Die Beurteilung zeigte diese Werte bisher als Vorjahresstufe an; jetzt nur, wenn das Vorjahr mit Führung beurteilt
  wurde (dieselbe Prüfung wie die PDF-Ansicht). Gespeichertes bleibt, wie es ist.
- **U5, die Antworten aus der Selbstreflexion stehen an den Feedback-Fragen.** Abschnitt 6 der Beurteilung hat den
  Knopf „Selbstreflexion“ (beim Öffnen aus), wenn die verknüpfte Selbstreflexion dort Antworten hat. Ist er an, steht
  unter jeder Frage die Antwort, bei Frage 7 die gewählte Stufe mit Beschreibung. Nur Anzeige, nichts wird übernommen.
  Neuer Text `selfPeek.feedbackInline` in de, it, en.

**Geändert beim Drucken (bewusst, zur Kenntnis):** Was die Knöpfe „Vorjahr“ und „Selbstreflexion“ einblenden, druckt
der Bogen mit Strg+P nicht mehr mit, auch wenn es am Bildschirm eingeblendet ist. Vorher kamen eingeblendete Hinweise
mit aufs Papier. So zeigt der Druck wie das PDF nur den Bogen. Die vereinbarten Entwicklungsziele aus der
Zielvereinbarung hängen an keinem Knopf und bleiben im Druck.

**Grenzen:** Das Tablet zwischen 640 und 1023 px hat für U2 keinen eigenen Test (gleiche Rechnung wie am Handy).
Die Selbstreflexion blendet das Ergebnis wie bisher nur am Handy bis zum letzten Schritt aus, am Tablet steht es unter
dem Abschnitt. Der Test „Rechner: Inhaltsverzeichnis springt zum Abschnitt“ (`bogen-fuehrung.spec.mjs`) ist als
erster Test eines frischen Laufs gelegentlich zu langsam, auch ohne diese Änderungen.

**Offene Entscheidungen:** U3 Ergebnis zusätzlich in Schritt 2 und 3; U4 Stufe auch im Kastentitel weglassen, wenn es
eine Begründung gibt („Beurteilung 2025: Stufe 4“); U5 Knopf „Übernehmen“ je Frage (nur auf ausdrücklichen Wunsch).

**Code und Tests:** `web/src/features/forms/parts.tsx` (`useGrow`, `PrintText`, `showStep`), `ReviewForm.tsx`,
`SelfForm.tsx`, `LastYear.tsx` (`no-print`, Option `print`), `LevelGuide.tsx` (`data-testid="last-mark"`),
`BonusTopUp.tsx`. Neue Tests: `tests/web/textfeld-hoehe.spec.mjs` (7, Handy, Rechner, Lesemodus, Ansicht wechseln,
Selbstreflexion daneben, Druck), `schritt-oben.spec.mjs`, `ergebnis-ablauf.spec.mjs`, `feedback-selbst.spec.mjs`;
erweitert: `bogen-hilfen.spec.mjs` (U4, Vorjahr ohne Führung, Druck), `selbst.spec.mjs` (Druck). Jeder neue Test war
vor der Änderung rot.

## Kompetenz-Karte (08.12.2026, Entscheidung des Auftraggebers, nur Anzeige)

Wunsch vom 08.12.2026: Der Abschnitt Kompetenzen soll aufgeräumter und intuitiver werden, mit Begründung aus dem
Vorjahr und Erklärung des Mitarbeiters je Kompetenz einzeln einblendbar (Muster als Bild, nicht im Repository).
Umgesetzt in den Commits K1 bis K10 und der Gesamtprüfung danach, nur in der neuen App (`web/`). Die bisherige App
(`index.html`) und das PDF (DocReader) sind unverändert.

**Daten:** kein neues Feld, keine neue Sammlung, kein Browser-Schlüssel, nichts wird geschrieben. Gespeichert wird wie
bisher nur Stufe 1 bis 5 und Begründung über die bisherigen Handler (`rate`, `setLeader`, `onChange`). Was aufgeklappt
ist, lebt nur im offenen Bogen. Berechnungen (GPS, WAS, WIE, Bonus), Prüfungen, Rollen und Routen bleiben, wie sie sind.

**Beurteilung:** Jede Kompetenz ist eine weiße Karte. Links Symbol, Name, „Stufen erklärt“ und der Kurztext der
gewählten Stufe. Rechts hinter einer feinen Linie die fünf Stufen, darunter „Selbsteinschätzung: N“ (grüner Punkt) und
„Beurteilung Vorjahr: N“ (blauer Ring, immer, wenn es eine Vorjahresstufe gibt). Die Karte misst sich selbst: ab
544 px Inhalt stehen die Stufen rechts, sonst darunter (neben der Selbstreflexion oder mit Seitenleiste auch am großen
Bildschirm). Darunter je Kompetenz aufklappbar „Begründung Selbsteinschätzung“ und „Begründung Bewertung Vorjahr“, nur
wenn es Text gibt. Dann das eigene Feld „Begründung“, zuletzt Vermerk und „Kommentieren“. Die Knöpfe im Kopf des
Abschnitts („Vorjahr 2025“, „Begründungen (Selbstreflexion)“) klappen alle Karten auf einmal auf; bei Teilauswahl
melden sie „teilweise“ (`aria-pressed="mixed"`). Kern und Führung zählen dabei zusammen, Führung nur mit
Führungsverantwortung.

**Selbstreflexion:** dieselbe Karte, aber nur mit der eigenen Vorjahres-Selbstreflexion (eigene Stufe und eigener
Kommentar vom letzten Mal). Werte oder Begründungen der Führungskraft erscheinen dort nie; `SelfForm.tsx` liest
`coreScores`, `coreComments`, `leaderScores` und `leaderComments` nicht.

**UX-Punkte für die Kompetenzen:** U6 („Kommentieren“ leise in der Fußzeile), U11 (Schalter „Mit
Führungsverantwortung“ am Anfang des Abschnitts, beide Bögen), U13 (Reihenfolge Hinweise, Feld, Vermerk,
„Kommentieren“; Symbole Person für Selbstreflexion, Uhr für Vorjahr), U17 (leere Begründung bei Stufe 3 eingeklappt),
U21 (Knopf „Begründungen (Selbstreflexion)“). Stand je Punkt: `UX-BEREICHE.md`.

**Druck:** Vorjahresstufe und Vorjahres-Begründungen, „Stufen erklärt“, die Beschreibung je Stufe, „Alle
Verhaltensanker ansehen“ und „Begründung hinzufügen“ drucken nicht. Ein eingeklapptes leeres Feld druckt als leerer
Kasten mit Beschriftung. Selbsteinschätzung und eigene Begründung drucken wie bisher.

**Entscheidungen (08.12.2026):**
- E1: Der Knopf heißt „Begründungen (Selbstreflexion)“, damit Knopf und Zeile dasselbe Wort tragen.
- E2: Texte wie im Muster („Begründung Selbsteinschätzung“, „Begründung Bewertung Vorjahr“, „Beurteilung Vorjahr“).
- E3: Führungswerte der eigenen Vorjahres-Selbstreflexion nur, wenn diese mit Führung war (`isManager`). Fehlt das
  Merkmal, erscheinen nicht leere Werte.
- E4: „Kommentieren“ ohne Kommentar erscheint am Rechner bei Zeiger über der Karte oder Tastatur-Fokus in ihr, am
  Handy und mit Touch immer (Tippfläche 44 px). Mit Kommentar steht die Plakette immer da.
- E5: Vorjahresstufe und Vorjahres-Begründungen drucken nie, wie im PDF.
- E6: U17 steht in eigenen Commits (K9: `7ef3d26`, Nachbesserung `1266056`) und ist einzeln rücknehmbar.

**Geändert gegenüber vorher (zur Kenntnis):**
- Handy: Die leere Begründung der Beurteilung ist nur noch bei Stufe 3 ohne Abweichung von 2 oder mehr eingeklappt
  (vorher jede leere, auch bei Stufe 1, 2, 4 oder 5). Selbstreflexion und Ziele bleiben am Handy wie bisher.
- E3 als neue Anzeige-Regel (siehe oben), E5 für den Druck.
- Feinschliff nach Sichtprüfung (`a0410f9`), in der Gesamtprüfung teils zurückgenommen: „Kommentieren“ steht wieder in
  jeder Karte zuletzt in der Fußzeile (nicht beim Feld oder im Kopf), und die rechte Spalte mit Ergebnis und
  Inhaltsübersicht bleibt auch bei danebengelegter Selbstreflexion (vorher fehlte das Ergebnis dann ab 1280 px in den
  meisten Schritten). Aus dem Feinschliff bleiben: Name 14 px, Gruppen als Zwischenzeile, Lesemodus ohne Hover an den
  Stufen, schmal folgt jeder Zeile ihre Begründung direkt, Hinweis zur Führung, „Stufen erklärt“ nicht im Druck.
- Beim Schrittwechsel erscheint die Karte gleich in der breiten Fassung, ohne Zwischenbild (Messung mit `flushSync`).

**Rückweg für U17:** `git revert 1266056 7ef3d26` (diese Reihenfolge). Am 08.12.2026 auf Stand `c9a84f3` in einer
eigenen Arbeitskopie geprüft: läuft ohne Konflikt. Vor der Gesamtprüfung gab es Konflikte in `parts.tsx` und
`ReviewForm.tsx`, weil der Feinschliff `Field` erweitert hatte; das ist zurückgenommen. Den Feinschliff-Commit
nachträglich zu teilen hätte die schon hochgeladene Geschichte umgeschrieben und ist deshalb unterblieben.

**Grenzen:** Mit danebengelegter Selbstreflexion steht die Karte am Rechner in der schmalen Fassung (bei 1280 px rund
214 px Inhalt). Wer aus der Schritt-Ansicht druckt, kann Karten aus nicht besuchten Abschnitten in der schmalen Fassung
sehen; Inhalt und Werte sind vollständig.

**Offene Entscheidungen:** Rechte Spalte schmaler, solange die Selbstreflexion daneben liegt (220 statt 260 px gibt
der Karte rund 252 px, eine Zeile der Inhaltsübersicht wird dann gekürzt). U6 und U13 für Ziele, Stärken, Karriere
und Feedback.

**Code und Tests:** `web/src/features/forms/CompetencyCard.tsx` (neu), `compIcons.ts` (neu), `LevelGuide.tsx`,
`LastYear.tsx`, `ReviewForm.tsx`, `SelfForm.tsx`, `parts.tsx` (`Field` mit `fold`, `context`), `Comments.tsx` (leise
Marke), `web/src/domain/sectionHints.ts` mit Test, `Icon.tsx`, `Tabs.tsx`, Texte in de, it, en. Tests:
`tests/web/kompetenz-karte.spec.mjs` (neu, 28 Tests), angepasst `bogen-hilfen.spec.mjs`, `selbst.spec.mjs`,
`bogen-details.spec.mjs` (klappt „komm“ vor dem Ausfüllen auf).

## Inzwischen gelöscht (Entscheidung vom 08.12.2026)

Entscheidung des Auftraggebers vom 08.12.2026 (Antwort 2 „ja“): Wird eine offene Unterlage währenddessen gelöscht, legt
Speichern sie nicht mehr still neu an. Stattdessen kommt der Hinweis „Inzwischen gelöscht“. Eingaben dürfen dabei nicht
verloren gehen. Nur in der neuen App (`web/`); die bisherige App bleibt unverändert (Interview Runde 3, Antwort 9).
Umgesetzt in den Schritten G1 (Erkennung beim Speichern), G2 (Hinweis in Beurteilung und Zielvereinbarung), G3
(Selbstreflexion) und G4 (diese Doku, Schalter in `docs/GO-LIVE.md`), dazu Nachbesserungen nach Prüfung und nach der
Gesamtprüfung (Verlauf am Ende). Abschließend am Code geprüft am 09.12.2026 (G4).

**Was sich ändert:**
- Eine als vorhanden geöffnete Unterlage (Beurteilung, Zielvereinbarung, Selbstreflexion), die beim Speichern fehlt,
  wird nicht mehr still neu angelegt. Es wird nichts geschrieben: keine Unterlage, kein Protokoll, kein Termin am
  Mitarbeiter-Eintrag, keine Vermerke „eingetragen von“. Die Eingaben bleiben im Bogen, und der Bogen zeigt den Hinweis
  „Inzwischen gelöscht“ mit dem Weg zurück.
- Das gilt für jeden Weg zum Speichern: „Entwurf speichern“ (auch Strg S), Abschließen, „Wieder öffnen“, „Trotzdem
  speichern“, HR mit Begründung, „Fassung zurückholen“, „Speichern und schließen“, bei der Selbstreflexion auch
  Abschicken und das automatische Speichern.
- Vorher legte die neue App eine gelöschte Beurteilung oder Zielvereinbarung mit derselben ID neu an, nur mit den
  Feldern des Bogens (ohne Freigabe, Lesebestätigung, Zwischenstand und Felder der bisherigen App). Der Papierkorb
  übersprang sie danach („gab es schon“), die vollständige Fassung ließ sich über die Oberfläche nicht mehr zurückholen.
  Die Selbstreflexion wurde auch vorher nie neu angelegt; der Bogen meldete aber „Es ist ein Fehler aufgetreten“ oder
  irreführend „Dir fehlt die Berechtigung“, und das automatische Speichern meldete alle 30 s „Automatisches Speichern
  fehlgeschlagen“.

**Wo im Code:**
- Beurteilung und Zielvereinbarung: `saveDocument` in `web/src/data/documents.ts`. Die reine Entscheidung `saveMode`
  (`web/src/domain/deletedMeanwhile.ts`) liefert `merge` (Unterlage da, wie bisher mit merge), `create` (neue Unterlage,
  andere ID oder Schalter aus: wie bisher ohne merge anlegen) oder `check`. `check` gilt, wenn der Bogen genau diese
  Unterlage geöffnet hatte (`opened.id === built.id`) und sie beim Lesen fehlt oder ihr Stand ohne Netz nur aus dem
  Zwischenspeicher kommt. Dann fragt `saveDocument` beim Server nach (`getDocFromServer`, nur lesen). Gibt es sie dort,
  geht es weiter wie bisher (Prüfung „Inzwischen geändert“, Aufstockung, merge). Fehlt sie auch dort, meldet es in der
  Leseprobe `ReadOnlyError` (wie bisher), sonst `DeletedMeanwhile` (Code `nw/deleted`), und schreibt nichts. Aufrufer
  sind nur die Bögen `GoalsForm.save` und `ReviewForm.save` (beide mit `opened: ctx.existing`); Termin
  (`scheduleFromForm` in `saveDocument`), Vermerke (`saveAuthors`) und `logHrChange` stehen dahinter und laufen nur nach
  gelungenem Speichern.
- Selbstreflexion: `SelfForm.write` speichert wie bisher mit `updateDoc` in die vorhandene Unterlage (`saveSelf`).
  Schlägt das fehl, entscheidet die reine Funktion `selfCheckNeeded`, ob nachgesehen wird: nur mit Schalter, nur mit
  Kennung und nur nach dem Code `not-found` oder `permission-denied` (`mayBeDeleted`; je nach Regel-Stufe kommt bei
  einer fehlenden Unterlage das eine oder das andere). `selfDocState` (`web/src/data/selfDoc.ts`, nur lesen, nur vom
  Server) liest nach der Kennung; fehlt sie, sucht es mit derselben Abfrage wie beim Laden (Mitarbeiter-Eintrag und Art,
  sonst das Konto), ob es für das Zyklusjahr inzwischen eine andere Selbstreflexion gibt (`otherSelfInYear`). Das Urteil
  fällt rein in `selfDeletedVerdict`: `there` (vorhanden, auch „abgelehnt“ für ein Konto), `gone` (gelöscht), `replaced`
  (gelöscht, für das Jahr gibt es eine andere) oder `unknown` (über den Link abgelehnt oder ein anderer Fehler).
- Hinweis: `web/src/features/forms/DeletedDialog.tsx` mit den Fassungen `team` (Beurteilung, Zielvereinbarung), `self`
  und `replaced` (Selbstreflexion). In `GoalsForm.tsx`, `ReviewForm.tsx` und `SelfForm.tsx` nur `save` bzw. `write`
  (Fehler- und Erfolgszweig), die Zeile der Fußleiste und eine Dialogzeile; die Selbstreflexion merkt sich dazu nur im
  Zustand den Stand `deleted` (auch in der Ref `latest`) und `autoRun` (läuft gerade das automatische Speichern). Die
  Kompetenz-Darstellung ist unberührt. `Modal` hat die neue optionale Angabe `describedBy` (`aria-describedby`, für alle
  anderen Dialoge unverändert); in `Toast.tsx` ist der Knopf einer Meldung am Handy mindestens 44 px hoch. Texte
  `form.deleted` in `web/src/i18n/de.ts`, `it.ts`, `en.ts`.
- Schalter: `deletedCheckOn` (rein) in `web/src/domain/deletedMeanwhile.ts`, `deletedNoticeOn` in
  `web/src/data/deletedFlag.ts`.
- Unverändert: `topUpSource`, `withStoredTopUp`, `withSaveMeta`, `buildReviewDoc`, `buildGoalsDoc`, `buildSelfDoc`,
  `saveSelf`, `useLeaveSave`, `data/write.ts`, Zeitgeber und Intervall des automatischen Speicherns (30 s, PROTECTED.md
  §8). Der Rückfall von `topUpSource` auf den Stand beim Öffnen greift nur noch ohne Schalter.

**Schalter `NEXT_PUBLIC_NW_GELOESCHT`:**
- Standardmäßig aus. Mit echten Daten (Vorschauen, Produktion) nur mit `on`; im Teststand ohne echte Daten (Emulator)
  immer an. Kein Browser-Schlüssel. Der Wert wird beim Bauen eingesetzt: Ein- und Ausschalten heißt neu veröffentlichen.
- Ohne Schalter speichert die App genau wie vorher: Eine gelöschte Beurteilung oder Zielvereinbarung wird still neu
  angelegt (samt Aufstockung aus dem Stand beim Öffnen, `topUpSource`), ohne Netz wartet das Speichern in der
  Warteschlange, und die Selbstreflexion zeigt die bisherigen Meldungen (beim automatischen Speichern jedes Mal).
- G1 bis G3 gelten zusammen (G1 allein zeigt nur die allgemeine Meldung ohne Weg zurück). Die Variable wird mit dem
  Ausrollen eingeschaltet (Entscheidung vom 08.12.2026, Interview Runde 2, Antwort 8: sofort live, sobald alle Tests
  grün sind). Der Schalter ist nur ein Notaus: Variable löschen, neu veröffentlichen (Klickweg in `docs/GO-LIVE.md`,
  Abschnitt 5). Eingeschaltet in Production am 09.12.2026 (Stand fe49ef2, Deployment
  dpl_AaZxkyZPVL6ZTc6f6d329BE58PKX; im ausgelieferten Code geprüft, keine Laufzeitfehler).
- Den Aus-Zustand kann kein Browser-Test zeigen (im Teststand ist der Schalter immer an). Ihn belegen Einheitentests:
  `deletedCheckOn` in allen Fällen, `saveMode` ohne Schalter in jeder Kombination aus vorhanden, Zwischenspeicher und
  geöffneter Kennung (nie `check`, sondern der Weg wie vorher), `selfCheckNeeded` ohne Schalter und ohne Kennung (nie
  nachsehen), dazu die vorhandenen Tests von `topUpSource`.

**Wer sieht was:**
- Führungskraft und Mitbeurteilende (Beurteilung, Zielvereinbarung): Titel „Inzwischen gelöscht“, „Diese Unterlage wurde
  gelöscht, während du sie offen hattest. Es wurde nichts gespeichert. Deine Eingaben stehen noch im Bogen.“ Der Weg ist
  vorsichtig formuliert, weil nicht jede Löschung über den Papierkorb geht: „Liegt sie im Papierkorb, kann HR sie
  zurückholen. Sag HR Bescheid und lass dieses Fenster so lange offen. Danach speicherst du einfach erneut.“
- HR: „Liegt sie im Papierkorb, kannst du sie dort zurückholen. Lass dieses Fenster dabei offen und speichere danach
  einfach erneut.“ und der Link „Papierkorb öffnen“ zur vorhandenen Seite `/hr/papierkorb` in einem neuen Fenster (für
  Vorleser „öffnet ein neues Fenster“; der Bogen bleibt offen).
- Mitarbeitende (angemeldet in „Mein Bereich“ und über den Link `/s`): „Deine Selbstreflexion wurde gelöscht, während du
  sie offen hattest. Es wurde nichts gespeichert. Deine Eingaben stehen noch hier.“ und „Liegt sie im Papierkorb, kann
  HR sie zurückholen. Sag HR oder deiner Führungskraft Bescheid und lass dieses Fenster so lange offen. Danach
  speicherst du einfach erneut.“ Kein Papierkorb-Link.
- Fassung `replaced` (nur Selbstreflexion): gelöscht, und für das Jahr gibt es inzwischen eine andere (z. B. über den
  Link der bisherigen App neu angelegt). „Deine Selbstreflexion wurde gelöscht, und für dieses Jahr gibt es inzwischen
  eine andere. …“ und „Druck deine Eingaben jetzt aus oder sichere sie als PDF. Sag dann HR oder deiner Führungskraft
  Bescheid. Lädst du die Seite danach neu, siehst du die andere Fassung; deine Eingaben hier sind dann weg.“ Kein
  „Erneut speichern“ (es gäbe nichts, wohin), „Drucken“ ist der Hauptknopf; die andere Unterlage bleibt unberührt.
- Für alle: „Zurück zum Bogen“ schließt den Hinweis, die Eingaben bleiben (Escape, Schließen und der Schleier wirken
  genauso, nicht während gespeichert wird). „Erneut speichern“ (außer in der Fassung `replaced`) speichert normal, ohne
  „Trotzdem“; bei der Selbstreflexion auf dem gewählten Weg (Entwurf oder Abschicken), bei HR mit Begründung mit
  derselben Begründung (kein zweites Begründungsfenster). Der Hinweis bleibt dabei offen (Ladezustand). Ist die
  Unterlage noch weg, steht über den Knöpfen „Sie wurde noch nicht zurückgeholt. Es wurde wieder nichts gespeichert.“
  (Live-Region, bei jedem Versuch neu angesagt). Bei anderen Fehlern schließt der Hinweis, damit die bisherige Meldung
  zu sehen ist. Darunter abgesetzt „Zur Sicherheit: Druck den Bogen jetzt aus oder sichere ihn als PDF.“ mit „Drucken“:
  schließt den Hinweis und öffnet dann den Druck des Browsers; die vorhandene Druckansicht zeigt auch ungespeicherte
  Texte (Druckfassung der Textfelder, auch Begründungen an den Kompetenzen).
- Fußleiste: „Inzwischen gelöscht, nicht gespeichert“ (Live-Region des Stands), bis wieder gespeichert ist (bei der
  Selbstreflexion auch automatisch), „Inzwischen geändert“ kommt oder sich zeigt, dass die Unterlage da ist.
- Fokus: Beim Öffnen steht er auf „Zurück zum Bogen“ (sicherer Knopf und erster Knopf im Dialog; der Link zählt nicht,
  „Drucken“ steht hinter den Hauptknöpfen). Text und Weg sind als Beschreibung mit dem Dialog verknüpft; Vorleser sagen
  beim Öffnen also auch „Es wurde nichts gespeichert …“ und den Weg an. Nach dem Schließen steht der Fokus wieder im
  Bogen auf „Entwurf speichern“ (sonst dem Hauptknopf der Fußleiste), nicht am Seitenanfang. Gibt der Dialog den Fokus
  an einen noch bedienbaren Auslöser zurück (z. B. „Schließen“ bei „Speichern und schließen“, ein Feld bei Strg S) oder
  hat ein anderer Dialog ihn, bleibt er dort (WCAG 2.4.3). Am Handy sind Knöpfe und Link mindestens 44 px hoch.
- „Speichern und schließen“ beim Verlassen: Die Rückfrage schließt, die Seite bleibt mit allen Eingaben, der Hinweis
  erscheint (unverändert `useLeaveSave`: Speichern liefert `false`).
- Automatisches Speichern der Selbstreflexion: Zeitgeber und Intervall (30 s) sind unverändert. Erkennt ein Lauf die
  Löschung, kommt einmal die Meldung „Automatisch speichern geht gerade nicht: Deine Selbstreflexion wurde inzwischen
  gelöscht. Deine Eingaben stehen noch hier.“ mit dem Knopf „Was kann ich tun?“ (öffnet den Hinweis mit dem Weg; mit
  Knopf steht die Meldung 8 s) und der Stand in der Fußleiste, aber nie ein Dialog aus dem Zeitgeber (der Fokus bleibt
  beim Tippen, wo er ist). Danach sind die Läufe still: keine Meldung, kein erneutes Nachsehen. Ist der Hinweis offen
  (z. B. während HR zurückholt), läuft das automatische Speichern ebenso still weiter und sperrt seine Knöpfe nicht
  (gesperrt nur, solange ausdrücklich gespeichert wird); sonst fiele der Fokus alle 30 s aus dem Hinweis.
- Für den Hinweis selbst gibt es keinen Protokolleintrag. `review_changed_by_hr` steht erst nach dem gelungenen
  Speichern im Protokoll.

**Rückweg ohne Datenverlust:**
- HR holt die Unterlage in `/hr/papierkorb` zurück (`restoreTrash`: gleiche ID, alle Felder wie beim Löschen). Danach
  speichert „Erneut speichern“ mit merge in sie hinein. Freigabe, Lesebestätigung, Zwischenstand, Aufstockung und Felder
  der bisherigen App bleiben; es entsteht keine Dublette. Termin und Vermerke „eingetragen von“ werden erst jetzt
  geschrieben. Die Aufstockung kommt für Konten ohne Eingaberecht aus dem zurückgeholten Stand.
- Die Prüfung „Inzwischen geändert“ gilt wie immer: Hat jemand die zurückgeholte Unterlage inzwischen geändert, kommt
  deren Frage; überschrieben wird nur mit „Trotzdem speichern“.
- Eine frühere Fassung, die vor dem Hinweis in den Bogen geholt wurde („Fassung zurückholen“), bleibt im Bogen; nach dem
  Zurückholen der Unterlage wird sie gespeichert und steht mit Verweis im Verlauf
  (`versionHistory[0].replacedByVersionOf`).
- Selbstreflexion: Nach dem Zurückholen speichert der nächste automatische Lauf von selbst hinein (gleiche Kennung, ohne
  Klick); Hinweis und Stand „gelöscht“ verschwinden, die Fußleiste zeigt „Automatisch gespeichert um …“. Kam der Hinweis
  beim Abschicken und war er noch offen, erscheint statt seiner die bekannte Frage „Selbstreflexion abschicken?“ (Fokus
  auf „Weiter ausfüllen“), damit die bestätigte Abgabe nicht still liegen bleibt; „Jetzt abschicken“ schickt ab (Meldung
  „abgeschickt“, Weiterleitung nach „Mein Bereich“ bzw. Dank über den Link). War er geschlossen, kommt aus dem Zeitgeber
  kein Dialog; abgeschickt wird wie immer über die Fußleiste. „Erneut speichern“ wirkt auch vor dem nächsten Lauf.

**Fälle ohne Hinweis (bisherige Meldung):**
- Leseprobe: `ReadOnlyError` hat Vorrang.
- Fehlende Leserechte: Beurteilung und Zielvereinbarung melden „Dir fehlt die Berechtigung“ wie bisher. Selbstreflexion:
  Wird das Lesen für ein Konto abgelehnt, gilt die Unterlage als vorhanden (`there`; eine fehlende Kennung dürfen Konten
  unter allen Regel-Stufen lesen, „abgelehnt“ heißt also vorhanden ohne Rechte), die bisherige Meldung stimmt dann.
- Netzfehler: Beurteilung und Zielvereinbarung melden „Nicht gespeichert: keine Verbindung …“; ein „gibt es nicht“ oder
  ein Stand aus dem Zwischenspeicher reicht nie allein (siehe „Geändert gegenüber vorher“). Selbstreflexion ohne Netz:
  Das Schreiben wartet wie bisher in der Warteschlange, keine Meldung.
- Neue, noch nie gespeicherte Unterlage (auch ohne Netz) und abweichende ID: wie bisher. Eine neue Unterlage gilt nach
  dem ersten gespeicherten Entwurf als geöffnet; wird sie danach gelöscht, kommt der Hinweis.
- Über den Link ohne eindeutige Antwort (`unknown`: abgelehnt unter künftigen Regel-Stufen oder ein anderer Fehler beim
  Nachsehen): bisherige Meldung.
- Zurückgeholt oder von der bisherigen App neu angelegt: normaler Weg, gegebenenfalls „Inzwischen geändert“.

**Datenmodell:** keine neuen Felder, Sammlungen, Protokoll-Aktionen, Browser-Schlüssel oder Routen. Es fällt nur ein
Schreiben weg; dazu kommen nur lesende Nachfragen beim Server. Neu ist nur die Umgebungsvariable
`NEXT_PUBLIC_NW_GELOESCHT` (wie `NEXT_PUBLIC_NW_GLOCKE` und `NEXT_PUBLIC_NW_SONDERBONUS`). Rechte, Berechnungen,
Firestore-Regeln, Testdaten, `tests/web/helpers.mjs` und die Schutz-Baseline sind unverändert.

**Grenzen:**
- Die bisherige App (`index.html`) bleibt unverändert (Interview Runde 3, Antwort 9) und legt eine inzwischen gelöschte
  Beurteilung oder Zielvereinbarung beim Speichern weiterhin still neu an (`saveTeamAppraisal`). Die neue App sieht sie
  danach als vorhanden und zeigt „Inzwischen geändert“ (andere `lastEditedAt`).
- Endgültig oder ohne Papierkorb gelöscht (bisherige App „Trotzdem endgültig löschen“, Überschreiben der Selbstreflexion
  über den Link der bisherigen App, geleerter Papierkorb): Zurückholen geht nicht. Die Eingaben stehen nur im offenen
  Bogen; „Drucken“ im Hinweis sichert sie (Papier oder PDF).
- Hat inzwischen jemand eine neue Unterlage für Person und Jahr angelegt, schreibt „Erneut speichern“ nicht dort hinein,
  und das Zurückholen durch HR erzeugt eine zweite (`restoreTrash` prüft nur die ID). Die Selbstreflexion erkennt diesen
  Fall und zeigt die Fassung `replaced`.
- Ganzer Mitarbeiter entfernt: HR holt den Eintrag mit allen Unterlagen zurück (derselbe Papierkorb), danach „Erneut
  speichern“.
- Notizen, Kommentare und Vermerke hängen an der ID der Unterlage; nach dem Zurückholen erscheinen sie wieder.
- Restfenster: Löscht jemand genau zwischen dem Lesen und dem Schreiben mit merge in `saveDocument` (Bruchteil einer
  Sekunde), legt das Schreiben die Unterlage weiter als Bogenstand an, wie vorher. Schließen ginge nur mit einer
  Transaktion in `data/write.ts`, der einzigen Schreibstelle (eigene Freigabe nötig).
- Selbstreflexion über den Link: Unter den live eingespielten Regeln liest der Link nach der Kennung und bekommt eine
  eindeutige Antwort (Hinweis wie angemeldet). Unter den künftigen Regel-Stufen 1c, 2 und 2b darf der Link eine fehlende
  Kennung nicht lesen; „abgelehnt“ ist dort mehrdeutig (auch eine fremde Selbstreflexion wird abgelehnt), deshalb bleibt
  es über den Link bei der bisherigen Meldung. Beim Vorbereiten der Stufe 2b wieder aufnehmen.
- Selbstreflexion: Erkannt wird erst beim Speichern, nicht beim bloßen Offenhalten; ohne Netz wie bisher.
- „Inzwischen verschoben“ (Nebenbefund, hier nicht behoben): Führt HR doppelte Einträge zusammen (`hrMergeMembers` in
  `web/src/data/members.ts`; `mergeDocUpdate` ändert `lastEditedAt` nicht), während ein Bogen des alten Eintrags offen
  ist, schreibt Speichern die `employeeId` des entfernten Eintrags zurück (Beurteilung, Zielvereinbarung und
  Selbstreflexion, in beiden Apps). Die Unterlage hängt danach am entfernten Eintrag und ist nicht mehr zu sehen. Das
  gehört nicht in diese Reihe und kommt später als eigener Schritt in der neuen App (Entscheidung vom 08.12.2026,
  Interview Runde 3, Antwort 10). „Neu zuordnen“ ändert keine Unterlagen und ist nicht betroffen.

**Bisherige App (nur beschrieben, bleibt so):**
- Beurteilung und Zielvereinbarung (`saveTeamAppraisal`): legt eine fehlende Unterlage still mit derselben ID neu an,
  ohne merge, nur mit den Feldern des Bogens, ohne Prüfung „Inzwischen geändert“, und setzt `lastEditedAt`. Der
  Papierkorb überspringt sie danach („gab es schon“); die vollständige Fassung bleibt im Papierkorb.
- Selbstreflexion: Das Schreiben (`update`) in die gelöschte Unterlage schlägt fehl; der Bogen meldet „Nicht
  gespeichert: Es ist ein Fehler aufgetreten. Deine Eingaben stehen noch im Bogen. …“ (beim Abschicken „Nicht
  abgeschickt: …“) und behält eine lokale Kopie. Neu angelegt wird nichts.

**Geändert gegenüber vorher (zur Kenntnis, nur mit Schalter):**
- Speichern ohne Netz meldet bei einer geöffneten Beurteilung oder Zielvereinbarung „keine Verbindung“, statt zu warten
  und beim Wiederverbinden zu schreiben. Sonst hätte das wartende Schreiben eine inzwischen gelöschte Unterlage beim
  Wiederverbinden neu angelegt (mit merge, nur mit den Feldern des Bogens). Dieser Weg stand nicht im Plan; er zeigte
  sich im Test „Kein stilles Neuanlegen“ f und ist für „kein stilles Neuanlegen“ nötig.
- Der Browser-Test „Nur die Führungskraft: HR speichert eine inzwischen gelöschte Beurteilung …“ in
  `tests/web/sonderbonus.spec.mjs` prüfte das stille Neuanlegen und ist begründet umgedreht: Der Hinweis erscheint,
  „Zurück zum Bogen“, nichts wird angelegt, kein Protokolleintrag; nach dem Zurückholen kommt die Aufstockung mit. Der
  Weg ohne Schalter ist unveränderter Code (Einheitentests von `topUpSource` und `saveMode` mit ausgeschaltetem
  Schalter; im Browser lässt sich der Schalter nicht ausschalten).

**Tests:**
- Einheitentests `web/src/domain/deletedMeanwhile.test.ts` (10 Tests): `deletedCheckOn`; `saveMode` (vorhanden mit
  merge, fehlend mit Nachfrage, ohne Netz aus dem Zwischenspeicher, ohne Schalter in jeder Kombination, neue Unterlage
  oder andere ID); `mayBeDeleted`; `selfCheckNeeded`; alle Zweige von `selfDeletedVerdict`; `otherSelfInYear`.
- Browser-Tests `tests/web/geloescht.spec.mjs` (27 Tests), je Lauf unter den Regeln Stufe 2 (`NW_RULES=2`) und unter den
  live eingespielten Regeln (`firebase.rules-eingespielt.json`). Löschen per REST an den Regeln vorbei wie in einem
  anderen Fenster, in „Hinweis im Bogen“ a realistisch über `/hr` und `/hr/papierkorb` in einem zweiten Fenster.
  Negativprüfungen erst nach dem sichtbaren Ergebnis, Protokoll über `employeeId` gefiltert, in jedem Test keine
  Konsolenfehler.
  - „Kein stilles Neuanlegen“ a bis f: Beurteilung; Zielvereinbarung mit Abschließen; „Trotzdem speichern“; neue
    Beurteilung nach dem ersten Speichern gelöscht; Rückweg mit fremden Feldern (Freigabe, Lesebestätigung), keine
    Dublette; ohne Netz („keine Verbindung“, kein Hinweis, nichts angelegt, danach mit Netz gespeichert).
  - „Hinweis im Bogen“ a bis j: realistisch mit Zurückholen, Protokoll, Ansage „noch nicht zurückgeholt“ und Fokus nach
    dem Schließen; HR mit Link im neuen Fenster, axe und Handy; Zielvereinbarung abschließen; „Speichern und schließen“;
    Leseprobe; Drucken mit Druckinhalt; barrierefrei (Fokus, Beschreibung, Escape, axe, 390 px, 44 px); HR mit
    Begründung; Fassung zurückholen; Konflikt nach dem Zurückholen. Kein Termin und keine Vermerke bei erkannter
    Löschung (beim ersten Speichern, nach „Erneut speichern“, mit „Trotzdem speichern“, bei HR mit Begründung), mit
    Gegenprobe nach dem Zurückholen (die Vermerke nur unter Regeln, die sie kennen).
  - „Selbstreflexion“ a bis k: angemeldet mit Zurückholen und „Erneut speichern“ in dieselbe Unterlage; über den Link
    mit Abschicken (live eingespielte Regeln: Hinweis; Stufe 2: bewusst die bisherige Meldung); automatisches Speichern
    mit Uhr im Test (über alle Läufe genau eine Meldung mit „Was kann ich tun?“, kein Dialog, nach dem Zurückholen von
    selbst gespeichert); vorhanden ohne Rechte (nur Stufe 2, die Regel-Ablehnung ist dort gewollt; unter den
    eingespielten Regeln übersprungen, weil dort jedes Konto jede Unterlage ändern darf); andere Selbstreflexion im Jahr
    (Fassung `replaced`, die andere bleibt unverändert); axe, Beschreibung und 390 px für beide Fassungen; „Speichern
    und schließen“; Hinweis offen während des automatischen Speicherns; Abschicken mit Zurückholen bei offenem (i) und
    geschlossenem Hinweis (j); „Was kann ich tun?“ öffnet den Hinweis (k).
  - Gegenproben: Gegen den Stand vor der jeweiligen Änderung sind die Fälle rot (G1: die Unterlage wird neu angelegt; G2
    und G3: der Hinweis fehlt, das automatische Speichern meldet sich alle 30 s; Nachbesserungen: der jeweilige Test).
- `tests/web/sonderbonus.spec.mjs`: ein Test begründet umgedreht (siehe oben).
- Stand G4 (09.12.2026): `geloescht.spec.mjs` unter Stufe 2 27 bestanden; unter den live eingespielten Regeln 26
  bestanden, 1 übersprungen („Selbstreflexion“ d, begründet). `npm run check` grün (271 Einheitentests bestanden, 4
  übersprungen), Tests der bisherigen App 179 bestanden, Schutzbereich unverändert, Platz-Prüfung (Selbsttest)
  bestanden.

**Platz-Prüfung:** Gegen die Sicherung nach CLAUDE.md nicht nötig: Es wird nichts zusätzlich geschrieben, Datenmodell,
Jahres-Zuordnung und Status-Logik bleiben unberührt. Der Selbsttest lief in jedem Schritt und besteht. Liegt die
Sicherung vor, kann die Prüfung zusätzlich laufen; für das Einschalten ist sie keine Voraussetzung.

**Verlauf (Nachbesserungen, zur Nachverfolgung):**
- G1: Ohne Netz erst beim Server nachfragen (Zwischenspeicher, `cached` in `saveMode`), im Test f festgestellt. Doku und
  Kommentar zum Schalter präzisiert (G1 bis G3 gelten zusammen).
- G2: Tests prüfen zusätzlich, dass kein Termin und keine Vermerke geschrieben werden.
- G3: Ein automatischer Lauf sperrt einen offenen Hinweis nicht (`autoRun`, Test h); ein automatischer Lauf nach dem
  Zurückholen lässt eine bestätigte Abgabe nicht still liegen (Test i).
- Gesamtprüfung: Aus-Zustand von `saveMode` als Tabelle getestet; `selfCheckNeeded` als reine Funktion; Text der Fassung
  `replaced` sagt, dass Neuladen die Eingaben verwirft; Text und Weg mit dem Dialog verknüpft (`describedBy`); Ansage
  „noch nicht zurückgeholt“; Fokus nach dem Schließen zurück in den Bogen; nach gelungenem automatischem Speichern kein
  „gelöscht“ mehr, statt des offenen Hinweises die Frage zum Abschicken (Tests i, j; der Vorschlag, den offenen
  Hinweis stattdessen umzuschreiben, wurde nicht genommen: die Frage zum Abschicken ist der bekannte Weg); Meldung des
  automatischen Speicherns mit „Was kann ich tun?“ (Test k).

## Nachträgliche Zielvereinbarung durch HR (Entscheidungen vom 08.12.2026, Ziele-Nachtrag)

Auftrag des Auftraggebers vom 08.12.2026: HR soll für eine Person auch nachträglich eine Zielvereinbarung anlegen
können. Umgesetzt in mehreren Schritten (Z1 bis Z10), alle nur in der neuen App (`web/`) und alle hinter dem Schalter
`NEXT_PUBLIC_NW_ZIELE_NACHTRAG` (standardmäßig aus). Die bisherige App bleibt unverändert. Dieser Abschnitt wächst mit
jedem Schritt.

### Z1: Besitzer einer neuen Zielvereinbarung (09.12.2026)

Entscheidungen vom 08.12.2026 (Entscheidung 3 „Führungskraft, immer bei HR“; Interview Runde 1, Antwort 3
Mitbeurteilende; Runde 2, Antwort 5 frühere Jahre; Runde 3, Antwort 11 Altbestand): Legt HR für jemanden eine
Zielvereinbarung an, gehört sie der Führungskraft der Person (`teamMembers.userId`), und deren Name steht im Feld
„Führungskraft“. Das gilt auch für Mitbeurteilende, für den späteren Nachtrag und für den heutigen Weg „Beginnen“ in
der Akte, für jedes Jahr (heutige Führungskraft).

**Was sich ändert (nur mit Schalter):**
- Öffnet HR oder ein Mitbeurteilender (`member.sharedWith`, nicht die Führungskraft selbst) den Bogen einer NEUEN
  Zielvereinbarung, setzt die App `managerId` auf `teamMembers.userId` der Person und den Namen der Führungskraft ins
  Feld „Führungskraft“. Beim ersten Speichern schreibt das unveränderte `withSaveMeta` daraus `userId`, `managerId` und
  `managerName`; `formData.manager` ist der Text im Feld (wie bisher, HR kann ihn ändern).
- Über dem Bogen steht die Infozeile „Du legst diese Zielvereinbarung im Namen von {Name} an. Sie gehört danach
  {Name}.“ (`data-testid="goals-owner-note"`), nach dem ersten Speichern „Diese Zielvereinbarung gehört {Name}.“. Nicht
  in der Leseprobe, nicht im Druck. Öffnet man die gespeicherte Unterlage später wieder, kommt keine Infozeile mehr.
- Name der Führungskraft, in dieser Reihenfolge: `registeredUsers/<uid>` mit `fullName`, dann `name`; dann die jüngste
  Zielvereinbarung oder Beurteilung der Person, die diese Führungskraft besitzt (Feld „Führungskraft“, sonst
  `managerName`); dann ein Name aus der Adresse (Profil, sonst `ownerEmail` am Team-Eintrag); sonst leer. Nicht
  gezählt werden PDFs, andere Arten und Unterlagen, die die bisherige App umgeschrieben hat (`_autoRepairedAt`,
  `_autoRepairedBy`: dort steht oft noch der Name von HR oder der früheren Führungskraft). Ein Name gleich dem eigenen
  zählt nie: nie der HR-Name, nie der Name des Mitbeurteilenden.
- Altbestand ohne verknüpfte Führungskraft (`teamMembers.userId` fehlt): Legt HR an, bleibt der Besitz wie heute bei
  HR, das Feld „Führungskraft“ bleibt aber leer (nie der HR-Name), und der Bogen zeigt den Hinweis „Diese Person hat
  keine verknüpfte Führungskraft. Trag den Namen im Feld „Führungskraft“ ein.“ (`goals-owner-hint`; seit B2 derselbe
  Wortlaut wie im Beurteilungsbogen, vorher „Für diese Person ist keine Führungskraft verknüpft. Trag den Namen im Feld
  „Führungskraft“ selbst ein.“). Legt ein Mitbeurteilender an: wie heute.
- KI-Assistent im Bogen: Im Namen der Führungskraft ersetzt die KI vor dem Aufruf zusätzlich den eigenen Namen (HR oder
  Mitbeurteilender), sonst wie bisher Person und Führungskraft (`kiNames`).

**Was gleich bleibt:**
- Ohne Schalter genau wie heute: Besitzer und Name im Bogen sind das eigene Konto (Einheitentests und Browser-Test „Ohne
  Schalter“).
- Vorhandene Unterlagen werden nie umgeschrieben: Wer eine vorhandene Zielvereinbarung öffnet und speichert, ändert
  `userId`, `managerId` und `managerName` nicht (unverändertes `withSaveMeta`, gespeicherte Werte gehen vor). Einzige
  Ausnahme ist ein leerer `managerName`: Den füllte das Speichern schon bisher; seit der Nachbesserung zu B1 (seit
  22.12.2026 auch ohne Schalter) kommt dort für HR und Mitbeurteilende der Text im Feld hinein statt des eigenen Namens
  (Abschnitt B1, „Erneut öffnen“).
- Die Führungskraft selbst legt wie bisher an, ohne Infozeile. Beurteilungen blieben in Z1 unverändert; seit B1 gilt
  die Korrektur dort nur für HR (Abschnitt „Besitzer bei Beurteilungen, die HR anlegt“). ZV-Wege hängen nie an
  `onBehalf` allein, sondern an `kind === 'goals'`.
- `buildGoalsDoc`, `withSaveMeta`, `saveDocument`, `placement.ts`, Regeln, Testdaten und die Akte (`PersonFileScreen`)
  sind unverändert. Die Anzeige des Namens in der Akte bleibt wie bisher.

**Wo im Code:**
- Reine Funktionen in `web/src/domain/goalsBackfill.ts`: `featureOn` (Schalter), `ownerForNewDoc` (Besitzer und Name;
  `OWNER_FIX_KINDS = ['goals']`, seit B1 `['goals', 'review']`; `CO_ASSESSOR_FIX_KINDS = ['goals']`), `ownerNameOf` (Namenskette mit Filtern),
  `coAssessorOf`, `kiNames`.
- Schalter `zieleNachtragOn` in `web/src/data/goalsBackfillFlag.ts` (Muster `data/bonusTopUp.ts`).
- `fetchOwnerProfile` in `web/src/data/goalsBackfill.ts`: liest nur `registeredUsers/<uid>`, nur wenn die Korrektur
  greift; ein Fehler blockiert das Öffnen nicht.
- `web/src/features/forms/useFormContext.ts`: setzt `managerId` und `managerName` aus `ownerForNewDoc`, dazu die nur zur
  Laufzeit vorhandenen Angaben `onBehalf` und `noOwner` (`FormContext` in `web/src/domain/documents.ts`; `buildGoalsDoc`
  übernimmt sie nicht, sie werden nie gespeichert).
- Infozeile und Hinweis: `web/src/features/forms/OwnerNote.tsx`, eingebunden in `GoalsForm.tsx` (seit B2 auch in
  `ReviewForm.tsx`); Texte `form.owner` in `web/src/i18n/de.ts`, `it.ts`, `en.ts`.

**Schalter `NEXT_PUBLIC_NW_ZIELE_NACHTRAG`:**
- Standardmäßig aus. Mit echten Daten (Vorschauen, Produktion) nur mit genau `on`. Im Teststand ohne echte Daten
  (Emulator) zusätzlich über den Browser-Schlüssel `sessionStorage['nw_web_ziele_nachtrag'] = '1'`; der Schlüssel wirkt
  mit echten Daten nie. Der Wert wird beim Bauen eingesetzt: Ein- und Ausschalten heißt neu veröffentlichen. Die Zeile
  in `docs/GO-LIVE.md` steht seit Z3 dort („geplant, Standard aus“, Zurücknehmen; abschließend Z10).
- Zurücknehmen: Variable löschen und neu veröffentlichen. Bereits gespeicherte Zielvereinbarungen bleiben gültig (es
  gibt keine neuen Felder, nur die vorhandenen sind anders belegt).

**Datenmodell:** keine neuen Felder, Sammlungen, Protokoll-Aktionen oder Routen. Neu ist der Browser-Schlüssel
`nw_web_ziele_nachtrag` (nur Teststand) und die Umgebungsvariable `NEXT_PUBLIC_NW_ZIELE_NACHTRAG`.
- Was anders belegt wird: `userId`, `managerId`, `managerName` und `formData.manager` einer NEUEN Zielvereinbarung.
- Wo: Sammlung `teamAppraisals`, Art `goals`.
- Wer schreibt: die neue App, wenn HR oder ein Mitbeurteilender anlegt (Wert: `teamMembers.userId` der Person und
  deren Name statt des eigenen Kontos und Namens).
- Platz: unverändert. Die Zielvereinbarung steht weiter nach `period` im Zyklus (Ziele für Jahr Y im Zyklus Y-1, in der
  Beurteilung Y als Ziele der Beurteilung). Der Besitz ändert keine Zuordnung zu Person, Jahr oder Art (Zwillings-Test
  in `placement.test.ts`).

**Bisherige App:** Ihre Reparaturen erkennen die neue Unterlage als richtig und lassen sie unverändert. Die
HR-Reparatur (`system_auto_repair_v94`) setzt bei HR-Unterlagen ohnehin die Führungskraft der Person ein, die
Rückfall-Abfrage der Führungskraft (`manager_fallback_query`) greift nur bei fremdem Besitzer (Browser-Test mit
Kontroll-Unterlagen: diese werden repariert, die neue nicht). Auch die Zählung „mit falscher Zuordnung“ im HR-Dashboard
der bisherigen App (Backup & Restore) zählt die neue Unterlage nicht, und „Analyse & Bericht anzeigen“ lässt sie
unverändert.
- Befund beim Test (bisheriges Verhalten, bleibt unverändert): Die automatische HR-Reparatur v94 läuft je Seitenaufruf
  höchstens einmal und entfällt ganz, wenn binnen 2 s nach dem ersten Laden weitere Daten eintreffen (sie wird dann
  abgebrochen und nicht neu gestartet). Im Teststand lief sie nur bei etwa jedem vierten Aufruf. Falsch zugeordnete
  Unterlagen bleiben dann bis zu einem späteren Aufruf oder bis HR „Analyse & Bericht anzeigen“ nutzt. Mit Z1 entstehen
  bei neuen Zielvereinbarungen keine solchen Fälle mehr.

**Grenzen:**
- Keine Glocke: Die Führungskraft erfährt nicht automatisch, dass in ihrem Namen angelegt wurde. Das kommt als nächster
  eigener Schritt nach dem Paket (Interview Runde 1, Antwort 4).
- Legt jemand gleichzeitig in der bisherigen App für Person und Jahr eine Zielvereinbarung an, können zwei entstehen
  (bewusst hingenommen; seit Z2 fragt der Weg im Namen der Führungskraft vor dem Anlegen und vor dem ersten Schreiben
  den Server, Restrisiko siehe Z2).
- Frühere Zielvereinbarungen, die HR vor Z1 angelegt hat, behalten `userId` HR und werden wie bisher von der bisherigen
  App repariert.
- Maßgeblich ist die heutige Führungskraft am Team-Eintrag, auch für frühere Jahre. Ist `teamMembers.userId` veraltet,
  gehört die neue Unterlage dieser Führungskraft (HR korrigiert wie bisher über „Neu zuordnen“).
- Von HR hochgeladene PDFs bleiben bei HR (Interview Runde 2, Antwort 6).
- Die Namenskette der Akte (`PersonFileScreen`) ist nicht auf die neue Funktion umgestellt, weil sich deren Anzeige
  sonst ändern würde.

**Tests:**
- Einheitentests `web/src/domain/goalsBackfill.test.ts` (9 Tests): Schalter; HR (auch selbst in der Teilen-Liste);
  alle Fälle „wie heute“; Mitbeurteilende; Altbestand; Namenskette; Filter (umgeschriebene Unterlagen, PDFs, andere
  Arten, eigener Name); `coAssessorOf`; `kiNames`.
- `web/src/domain/documents.test.ts`: gespeichert über `buildGoalsDoc` und `withSaveMeta` gehört die Unterlage der
  Führungskraft, ohne `onBehalf`/`noOwner`; vorhandene Besitzer bleiben; Altbestand; ohne Schalter wie heute.
- `web/src/domain/placement.test.ts`: Zwilling mit den Originalfunktionen der bisherigen App, nachträglich angelegt
  (März für das Vorjahr) steht die Zielvereinbarung in beiden Apps am selben Platz.
- Browser-Tests `tests/web/ziele-nachtrag.spec.mjs`, Block „Besitzer“ (9 Tests, Regeln Stufe 2): HR über die Akte
  „Beginnen“ (Feld, Infozeile, axe, gespeicherte Werte, nach dem Neuladen keine Infozeile); früheres Jahr mit Name aus
  den Unterlagen; Altbestand mit Hinweis und leerem Feld; vorhandene Unterlage mit fremdem Besitzer bleibt;
  Führungskraft wie bisher; Mitbeurteilende; bisherige App mit Kontroll-Unterlagen; Leseprobe; ohne Schalter. Im Test der
  bisherigen App repariert HR die Kontroll-Unterlage automatisch (v94) oder, wenn v94 nicht lief (Befund oben), über
  „Analyse & Bericht anzeigen“; geprüft wird in beiden Fällen die Zählung „0 mit falscher Zuordnung“.
- Gegenprobe gegen den Stand vor Z1: Einheitentests rot (3 Dateien, 0 bestanden, 3 fehlgeschlagen: Modul fehlt),
  Browser-Block „Besitzer“ rot (5 fehlgeschlagen, 3 bestanden: Führungskraft selbst, vorhandene Unterlage, ohne
  Schalter; diese drei zeigen das unveränderte Verhalten).
- Stand Z1 (09.12.2026): `npm run check` grün (286 Einheitentests, 282 bestanden, 4 übersprungen: die Prüfungen gegen
  die Sicherung). Browser-Tests unter Regeln Stufe 2 `ziele-nachtrag`, `akte`, `zuordnung`, `hr`, `ki`,
  `bogen-details`, `beurteilung`: 61 bestanden; der Test der bisherigen App zusätzlich 6 Mal hintereinander bestanden.
  Tests der bisherigen App 179 bestanden. Schutzbereich unverändert, Platz-Prüfung (Selbsttest) bestanden.
- Nachbesserung nach Prüfung (09.12.2026): Browser-Test „Leseprobe“ ergänzt. Mit Schalter und Leseprobe zeigt der Bogen
  weder die Infozeile noch den Hinweis (Altbestand ohne verknüpfte Führungskraft und verknüpfte Führungskraft), ein
  Speicherversuch meldet „Nicht gespeichert“ und legt nichts an (`teamAppraisals` unverändert). Gegenprobe ohne die
  Abfrage `isReadOnly()` in `OwnerNote`: rot (Hinweis sichtbar). Danach dieselben Browser-Tests 62 bestanden,
  `npm run check` grün (286, 282 bestanden, 4 übersprungen). Tests der bisherigen App 178 bestanden, 1 einmal
  fehlgeschlagen (`e2e/zugaenge.spec.mjs`, Zeitüberschreitung bei der Anmeldung, ohne Bezug zu dieser Änderung), die
  Datei einzeln wiederholt: 3 von 3 bestanden. Am Code nichts geändert.

**Platz-Prüfung gegen die Sicherung (Z1, nur Zahlen):** Arbeitsstand gegen `origin/main`, 219 Unterlagen, 101
Mitarbeiter-Einträge; Unterlagen mit anderem Platz 0, Felder der Team-Übersicht mit anderer Unterlage 0, neu aus allen
Spalten gefallen 0: „Jede Unterlage steht an ihrem Platz.“ `placement.test.ts` mit der Sicherung: 4 von 4 bestanden.

### Z2: Keine doppelte digitale Zielvereinbarung (09.12.2026)

Entscheidungen vom 08.12.2026: Gibt es für Person und Jahr schon eine Zielvereinbarung, wird sie geöffnet statt eine
zweite angelegt (vom Hauptagenten festgelegt, dem Auftraggeber mitgeteilt). Liegt nur ein PDF vor, darf HR trotzdem
eine digitale anlegen und später bearbeiten, das PDF bleibt unverändert (Interview Runde 1, Antwort 1 „ja bzw dann
anpassen auch möglich“; der im Plan vorgesehene PDF-Stopp entfällt).

**Was sich ändert (nur mit Schalter, nur im Zielvereinbarungsbogen, nur im Namen der Führungskraft):**
- Wann: Bogen ohne Kennung (`/team/ziele?m=…&jahr=…`, dahin führen „Beginnen“ und Lesezeichen), Schalter an, und eine
  neue Zielvereinbarung entstünde im Namen der Führungskraft (`goalsServerCheck`, dieselbe Bedingung wie die
  Besitzer-Korrektur aus Z1: HR, auch beim Altbestand ohne verknüpfte Führungskraft, und Mitbeurteilende). Dann kommen
  die Unterlagen der Person vom Server (`findGoalsOnServer`, dieselbe Abfrage wie bisher, aber `getDocsFromServer`)
  statt aus `fetchMemberDocs`.
- Gibt es für Person und Jahr eine digitale Zielvereinbarung, öffnet der Bogen sie (wie bisher, jetzt mit dem Stand vom
  Server) und zeigt die Infozeile „Für {Jahr} gibt es schon eine Zielvereinbarung. Du siehst hier die vorhandene, es
  wird keine zweite angelegt.“ (`data-testid="goals-existing-opened"`, nicht im Druck). Über die Kennung geöffnet: keine
  Infozeile. Die Infozeile steht auch in der Leseprobe (sie sagt nur, was geöffnet ist).
- Liegt nur ein PDF vor: kein Stopp. Über dem Bogen steht der Hinweis „Für dieses Jahr liegt die Zielvereinbarung schon
  als PDF vor. Du kannst sie zusätzlich digital anlegen, das PDF bleibt unverändert.“ (`FormNotice` mit `kind="pdf"`,
  `data-testid="form-notice-pdf"`; die Seite „Bogen nicht geöffnet“ behält `form-notice`). Nicht in der Leseprobe, nicht
  im Druck; er entfällt, sobald die digitale gespeichert ist. Das PDF wird nur gelesen, nie geschrieben, es bleibt
  Feld für Feld unverändert (Browser-Test mit `readDoc` vorher und nachher).
- Vor dem ersten Schreiben einer neuen Zielvereinbarung („Entwurf speichern“, „Abschließen“, „Speichern und schließen“)
  fragt die App den Server noch einmal (`goalsRaceCheck`). Gibt es inzwischen eine digitale für Person und Jahr (z. B.
  aus der bisherigen App), wird nichts geschrieben, und die Rückfrage „Zielvereinbarung gibt es schon“ erscheint
  (`goals-race`): „Vorhandene öffnen“ öffnet sie über die Kennung (der Text sagt, dass die Eingaben hier dabei nicht
  übernommen werden), „Zurück“ lässt die Eingaben im Bogen stehen. Ein PDF stoppt auch hier nicht.
- Lesefehler beim Öffnen: Der Bogen öffnet nicht („Der Bogen konnte nicht geladen werden“), es wird nichts angelegt.
  Lesefehler vor dem ersten Schreiben: Meldung „nicht gespeichert“ bzw. „keine Verbindung“, es wird nichts geschrieben.

**Was gleich bleibt:**
- Ohne Schalter, im Weg der Führungskraft (auch wenn HR selbst den Team-Eintrag besitzt) und beim Öffnen über die
  Kennung genau wie bisher, ohne zusätzliches Lesen vom Server (Einheitentests `goalsServerCheck`, Browser-Tests
  „Führungskraft mit Schalter“ und „Ohne Schalter“).
- Beurteilungsbogen: keine ZV-Logik. Server-Prüfung, PDF-Hinweis und Wettlauf-Prüfung hängen an `kind === 'goals'`,
  nie allein an `onBehalf` (das seit B1 auch im Beurteilungsbogen gesetzt ist). Eine Zielvereinbarung wird nie als
  vorhandene Unterlage in den Beurteilungsbogen geladen und umgekehrt (T11 und T11b in
  `besitzer-beurteilung.spec.mjs`).
- „Abschließen“ ist im Bogen schon der hervorgehobene Knopf, „Entwurf speichern“ bleibt; daran ändert Z2 nichts. Die
  Gewichtsprüfung bleibt.
- Inzwischen gelöscht: unberührt. Die erneute Prüfung läuft nur, solange noch nichts gespeichert ist (`ctx.existing`
  leer); geöffnete Unterlagen speichern wie bisher über `saveDocument` mit `saveMode` (`geloescht.spec.mjs` grün).
- `placement.ts`, `buildGoalsDoc`, `withSaveMeta`, `saveDocument`, Regeln, Testdaten, `DocReader` und `index.html` sind
  unverändert. Den Platz bestimmt weiter `memberStatus` (`goalsFor` ruft es nur auf, keine eigene Logik).

**Wo im Code:**
- `web/src/domain/goalsBackfill.ts`: `goalsFor(docs, member, year, ownId?)` (digitale und PDF-Zielvereinbarung für
  Jahr Y aus `memberStatus(member, Y-1)`, die eigene, noch nicht geschriebene Kennung zählt nicht), `goalsServerCheck`
  und `goalsRaceCheck` (beide nur bei `kind === 'goals'`).
- `web/src/data/goalsBackfill.ts`: `findGoalsOnServer(memberId)`, Fehler werden weitergegeben.
- `web/src/features/forms/useFormContext.ts`: Zweig ohne Kennung; `FormLoad` „ready“ trägt dafür nur zur Laufzeit
  `hint` (`'goals-opened'` oder `'goals-pdf'`), nichts davon wird gespeichert.
- `web/src/features/forms/GoalsForm.tsx`: Hinweise unter der Infozeile aus Z1, erneute Prüfung in `save` vor
  `saveDocument`, Rückfrage `GoalsRaceDialog`.
- `web/src/features/forms/GoalsCheck.tsx` (Infozeile und Rückfrage), `FormNotice` in `web/src/features/forms/parts.tsx`
  (`kind="pdf"`); Texte `form.goalsCheck` in `web/src/i18n/de.ts`, `it.ts`, `en.ts`.

**Datenmodell:** keine neuen Felder, Sammlungen, Protokoll-Aktionen, Browser-Schlüssel oder Routen. Neu ist nur ein
Lesen vom Server (`teamAppraisals` mit `employeeId` der Person) im oben genannten Weg.

**Grenzen:**
- Legt jemand im selben Augenblick in der bisherigen App (oder in einem zweiten Fenster zwischen der zweiten Prüfung
  und dem Schreiben) für Person und Jahr eine Zielvereinbarung an, können weiter zwei entstehen: Es gibt keine
  Transaktion (hingenommen, Entscheidung des Auftraggebers). Eine feste Kennung je Person und Jahr wurde verworfen,
  weil das Kennungsschema `goal_` + Zeit zum Schutzbereich gehört.
- Der Weg der Führungskraft fragt den Server nicht (wie bisher); er findet eine vorhandene Zielvereinbarung nur im
  geladenen Bestand.
- Nach einem Nachtrag stehen PDF und digitale Zielvereinbarung nebeneinander. Die Team-Übersicht zeigt wie bisher die
  digitale als Zielvereinbarung und das PDF in der PDF-Spalte (`memberStatus` unverändert).
- Keine Glocke für die Führungskraft (nächster eigener Schritt nach dem Paket, Interview Runde 1, Antwort 4).

**Tests:**
- Einheitentests `web/src/domain/goalsBackfill.test.ts` (6 neue Tests): `goalsFor` (Treffer Jahr Y, alte Art `goal`;
  kein Treffer bei Y-1, Y+1, Beurteilung, Selbstreflexion, anderer Person und eigener Kennung; PDF getrennt; abgeschlossen
  vor Entwurf); `goalsServerCheck` (HR, Altbestand, Mitbeurteilende ja; ohne Schalter, Führungskraft, HR als Besitzer,
  Unbeteiligte, Beurteilung nein); `goalsRaceCheck` (nur neu, nur im Namen der Führungskraft, nie im Beurteilungsbogen).
- Browser-Tests `tests/web/ziele-nachtrag.spec.mjs`, Block „Doppelt“ (7 Tests, Regeln Stufe 2): vorhandene digitale
  Zielvereinbarung über die Adresse ohne Kennung (Infozeile, axe, nicht im Druck, Speichern in dieselbe Unterlage, über
  die Kennung ohne Infozeile); Mitbeurteilende; nur PDF (Hinweis, axe, nicht im Druck, digitale angelegt, PDF vorher
  und nachher gleich, erneut geöffnet die digitale); Wettlauf (Rückfrage, axe, nichts geschrieben, „Zurück“ behält die
  Eingaben, „Vorhandene öffnen“, die andere Unterlage unverändert); Wettlauf mit PDF (kein Stopp, Wächter);
  Führungskraft mit Schalter und HR ohne Schalter wie bisher. Seit der Nachbesserung zusätzlich (9 Tests): Leseprobe mit
  Schalter (Infozeile zur vorhandenen steht, bei nur einem PDF kein Hinweis, ein Speicherversuch legt nichts an, das PDF
  und alle Unterlagen vorher und nachher gleich) und Italienisch und Englisch (Infozeile, PDF-Hinweis und Rückfrage mit
  Text, Hinweis und Knöpfen in der gewählten Sprache, nichts geschrieben). `tests/web/besitzer-beurteilung.spec.mjs`: T11 prüft
  zusätzlich, dass im Beurteilungsbogen weder PDF-Hinweis noch Infozeile noch Rückfrage erscheinen und keine ZV-Felder
  entstehen; neu T11b (digitale Zielvereinbarung desselben Jahres: neue Beurteilung, Zielvereinbarung unverändert).
- Gegenprobe gegen den Stand nach B2: Einheitentests rot (1 Datei, 0 bestanden, 1 fehlgeschlagen: Exporte fehlen),
  Browser-Tests rot (9 Tests, 5 bestanden, 4 fehlgeschlagen: vorhandene geöffnet, Mitbeurteilende, nur PDF, Wettlauf;
  bestanden die Wächter T11, T11b, Wettlauf mit PDF, Führungskraft, ohne Schalter).
- Stand Z2 (09.12.2026): `npm run check` grün (301 Einheitentests, 297 bestanden, 4 übersprungen: die Prüfungen gegen
  die Sicherung). Browser-Tests unter Regeln Stufe 2 `ziele-nachtrag`, `besitzer-beurteilung`, `akte`, `zuordnung`,
  `beurteilung`, `bogen-details`, `geloescht`: 87 bestanden (davor im ersten grünen Lauf ein Fehler im neuen Test selbst:
  die Seed-Zielvereinbarung hat kein `formData`, Abfrage im Test korrigiert). Tests der bisherigen App: 179 bestanden.
  Schutzbereich unverändert, Platz-Prüfung (Selbsttest) bestanden.
- Nachbesserung nach Prüfung (09.12.2026): zwei Browser-Tests im Block „Doppelt“ ergänzt (Leseprobe; Italienisch und
  Englisch), am Code nichts geändert. Gegenprobe: ohne die Bedingung „nicht in der Leseprobe“ bzw. mit fest deutschem
  PDF-Hinweis schlagen beide fehl (2 Tests, 0 bestanden, 2 fehlgeschlagen). Stand: `npm run check` grün (301
  Einheitentests, 297 bestanden, 4 übersprungen); dieselben Browser-Tests unter Regeln Stufe 2: 89 bestanden. Tests der
  bisherigen App: 178 bestanden, 1 fehlgeschlagen (`zugaenge.spec.mjs`, Anmeldefeld nicht rechtzeitig da), einzeln
  wiederholt 3 von 3 bestanden. Schutzbereich unverändert, Platz-Prüfung (Selbsttest und gegen die Sicherung) bestanden.

**Platz-Prüfung gegen die Sicherung (Z2, nur Zahlen):** Arbeitsstand gegen `origin/main`, 219 Unterlagen, 101
Mitarbeiter-Einträge; Unterlagen mit anderem Platz 0, Felder der Team-Übersicht mit anderer Unterlage 0, neu aus allen
Spalten gefallen 0: „Jede Unterlage steht an ihrem Platz.“ `placement.test.ts` mit der Sicherung: 4 von 4 bestanden.

### Z3: Einstieg „Nachträglich anlegen“ in der Akte (09.12.2026)

Auftrag vom 08.12.2026 („als HR will ich für personen auch im nachhinein ein Zielvereinbarungsdokument anlegen, damit
im beurteilungsbogen die ziele drin stehen“); Interview Runde 1, Antwort 1 (ein PDF ist kein Hindernis) und Antwort 2
(„HR schließt ab“).

**Was sich ändert (nur mit Schalter, nur HR):**
- In der Akte steht in der Zeile „Zielvereinbarung {Jahr}“ eines Beurteilungsjahres der Link „Nachträglich anlegen“
  (`data-testid="file-goals-backfill"`; it „Crea a posteriori“, en „Create retroactively“), wenn alles zutrifft: Konto
  mit HR-Rolle, Schalter an, keine Leseprobe, Jahr bis zum laufenden Zyklusjahr, und für das Jahr gibt es keine
  digitale Zielvereinbarung (`memberStatus(member, Jahr).goalsForReview`; auch ein Entwurf zählt, dann steht wie bisher
  „Öffnen“). Ein PDF verhindert den Einstieg nicht.
- Der Link führt in den Zielvereinbarungsbogen ohne Kennung: `/team/ziele?m={Person}&jahr={Jahr}&von=akte`. Dort gelten
  unverändert Z1 (die Zielvereinbarung gehört der Führungskraft, Infozeile) und Z2 (Prüfung vom Server, PDF-Hinweis,
  erneute Prüfung vor dem ersten Schreiben). Der Parameter `von=akte` ist neu und optional; er merkt den Ausgangspunkt
  für den Rücksprung (Z4) und hat bis dahin keine Wirkung (nach „Abschließen“ und „Schließen“ geht es wie bisher in
  die Team-Liste).
- Am Handy (unter sm) ist der Link wie die übrigen Zeilen-Links eine Tippfläche von mindestens 44 px, am Rechner ein
  einfacher Textlink.
- „Abschließen“ im HR-Weg: Im Bogen ist „Abschließen“ schon der einzige hervorgehobene Knopf (am Rechner in der
  Fußleiste; am Handy im Schritt-für-Schritt-Modus im letzten Schritt, davor im Menü wie in jedem Bogen). „Entwurf
  speichern“ bleibt verfügbar, die Gewichtsprüfung bleibt. Am Bogen ändert sich deshalb nichts; ein Browser-Test sichert
  das im HR-Weg ab.

**Was gleich bleibt:**
- Ohne Schalter, für Führungskräfte und Mitbeurteilende, in der Leseprobe, bei vorhandener digitaler Zielvereinbarung
  und für ein Jahr nach dem laufenden: kein Einstieg, die Akte wie bisher. Die Zielvereinbarung für das kommende Jahr
  läuft weiter über „Beginnen“ (Zeile „Zielvereinbarung {Jahr+1}“).
- „Öffnen“, „Beginnen“, Zwischenstand und alle anderen Links der Akte sind unverändert. Die Akte selbst schreibt nichts
  (Browser-Test: `teamAppraisals` vorher und nachher gleich).
- Beurteilungsbogen, `placement.ts`, `buildGoalsDoc`, `buildReviewDoc`, `withSaveMeta`, `saveDocument`, Regeln,
  Testdaten, `DocReader` und `index.html` sind unverändert.

**Wo im Code:**
- `goalsBackfillEntry` in `web/src/domain/goalsBackfill.ts` (reine Funktion, Bedingung für den Einstieg).
- `web/src/features/team/PersonFileScreen.tsx`: Link in der Zeile `file-goals`, Schalter `zieleNachtragOn`, Leseprobe
  `isReadOnly`.
- Text `file.backfill` in `web/src/i18n/de.ts`, `it.ts`, `en.ts`.
- `docs/GO-LIVE.md`: Schalter-Zeile „geplant, Standard aus“ und Zeile zum Zurücknehmen.

**Datenmodell:** keine neuen Felder, Sammlungen, Protokoll-Aktionen oder Browser-Schlüssel. Neu ist nur der optionale
Adress-Parameter `von` am Zielvereinbarungsbogen (Wert `akte`, wird nie gespeichert); alte Adressen und Lesezeichen
funktionieren unverändert.

**Grenzen:**
- Die Akte zeigt wie bisher frühere Jahre nur, wenn es für sie Unterlagen gibt (`reviewYears`). Für ein früheres Jahr
  ganz ohne Unterlagen bleibt der Weg über die Adresse `/team/ziele?m=…&jahr=…` (mit Z1 und Z2).
- Rücksprung in die Akte nach dem Abschließen folgt mit Z4.
- Keine Glocke: Die Führungskraft erfährt nicht automatisch vom Nachtrag (nächster eigener Schritt nach dem Paket,
  Interview Runde 1, Antwort 4).
- Gleichzeitiges Anlegen in der bisherigen App (keine Transaktion): siehe Z2, hingenommen.

**Tests:**
- Einheitentests `web/src/domain/goalsBackfill.test.ts` (2 neue Tests): `goalsBackfillEntry` nur für HR, nur mit
  Schalter, nicht in der Leseprobe, frühere Jahre ja, kommendes Jahr und ungültige Jahre nein; eine digitale
  Zielvereinbarung des Jahres (abgeschlossen, Entwurf, alte Art `goal`) verhindert den Einstieg, ein PDF, andere Jahre,
  andere Personen und andere Arten nicht (über `memberStatus` wie in der Akte).
- Browser-Tests `tests/web/ziele-nachtrag.spec.mjs`, Block „Einstieg“ (5 Tests, Regeln Stufe 2): HR mit Schalter (Link
  im laufenden und im Vorjahr, Adresse, übrige Links unverändert, axe am Rechner und bei 390 px, 44 px am Handy, die
  Akte schreibt nichts; ein Klick öffnet den Bogen mit Infozeile; „Abschließen“ einziger hervorgehobener Knopf,
  „Entwurf speichern“ verfügbar; Gewichtsprüfung bei 90 % ohne Schreiben; bei 100 % abgeschlossen, gehört Anna, steht
  bei Person und Jahr, keine Laufzeit- oder Z5/Z6-Felder; danach „Öffnen“ statt des Einstiegs); kein Einstieg ohne
  Schalter, bei vorhandener digitaler Zielvereinbarung (abgeschlossen und Entwurf), für ein Jahr nach dem laufenden und
  in der Leseprobe; kein Einstieg für die Führungskraft und für Mitbeurteilende; nur ein PDF (Einstieg da, PDF-Hinweis
  im Bogen, digitale angelegt, PDF vorher und nachher gleich); Italienisch und Englisch.
- Gegenprobe gegen den Stand nach Z2: Einheitentests rot (1 Datei, 0 bestanden, 1 fehlgeschlagen: Export fehlt),
  Browser-Block „Einstieg“ rot (5 Tests, 1 bestanden, 4 fehlgeschlagen; bestanden der Wächter „Führungskraft und
  Mitbeurteilende“, der das unveränderte Verhalten zeigt).
- Stand Z3 (09.12.2026): `npm run check` grün (303 Einheitentests, 299 bestanden, 4 übersprungen: die Prüfungen gegen
  die Sicherung). Browser-Tests unter Regeln Stufe 2 `ziele-nachtrag`, `besitzer-beurteilung`, `akte`, `hr`: 71
  bestanden (im ersten grünen Lauf 70 bestanden, 1 fehlgeschlagen: Fehler im neuen Test selbst, der neue Bogen hat zwei
  vorbelegte Ziele mit 60 % und 40 %; die Gewichtsprüfung im Test darauf angepasst, am Code nichts geändert). Tests der
  bisherigen App: 178 bestanden, 1 fehlgeschlagen (`zugaenge.spec.mjs`, Anmeldefeld nicht rechtzeitig da, wie schon in
  Z1 und Z2), die Datei einzeln dreimal wiederholt: 9 von 9 bestanden. Schutzbereich unverändert, Platz-Prüfung
  (Selbsttest) bestanden.

**Platz-Prüfung gegen die Sicherung (Z3, nur Zahlen):** Z3 ändert weder Besitz noch Speichern noch Status; zur
Sicherheit trotzdem gelaufen. Arbeitsstand gegen `origin/main`, 219 Unterlagen, 101 Mitarbeiter-Einträge; Unterlagen
mit anderem Platz 0, Felder der Team-Übersicht mit anderer Unterlage 0, neu aus allen Spalten gefallen 0: „Jede
Unterlage steht an ihrem Platz.“ `placement.test.ts` mit der Sicherung: 4 von 4 bestanden.

## Besitzer bei Beurteilungen, die HR anlegt (Entscheidung vom 08.12.2026)

Entscheidung des Auftraggebers vom 08.12.2026 nachmittags, Antwort 1 „ja“, dazu Interview Runde 2 (Antwort 5 heutige
Führungskraft, Antwort 6 PDFs bleiben bei HR, Antwort 7 Begründung abfragen) und Runde 3 (Antwort 11 Altbestand): Legt
HR eine NEUE Beurteilung an, gehört sie wie die Zielvereinbarung der Führungskraft der Person
(`teamMembers.userId`), und deren Name steht im Bogen. Nur neue Unterlagen, nur HR. Alles nur in der neuen App
(`web/`) und hinter demselben Schalter `NEXT_PUBLIC_NW_ZIELE_NACHTRAG` wie der Ziele-Nachtrag (standardmäßig aus).
Die bisherige App bleibt unverändert. Umgesetzt in den Schritten B1 bis B3; dieser Abschnitt wächst mit.

### B1: Neue Beurteilung von HR gehört der Führungskraft (09.12.2026)

**Was sich ändert (nur mit Schalter):**
- Öffnet HR den Bogen einer NEUEN Beurteilung (Akte „Beginnen“, Team-Liste, Suche oder direkte Adresse
  `/team/beurteilung?m=…&jahr=…`; alle Wege enden in `useFormContext('review')` ohne vorhandene Unterlage), setzt die
  App `managerId` auf `teamMembers.userId` der Person und deren Namen ins Feld „Führungskraft“. Beim ersten Speichern
  schreiben das unveränderte `buildReviewDoc` und `withSaveMeta` daraus `userId`, `managerId`, `managerName` und
  `formData.manager` (Text im Feld; HR kann ihn ändern, `managerName` bleibt aus der Kette wie heute beim HR-Namen).
- Gilt für jedes Jahr, auch frühere: immer die heutige Führungskraft am Team-Eintrag.
- Name der Führungskraft über dieselbe Kette wie bei der Zielvereinbarung (`ownerNameOf`, keine zweite Namenslogik):
  Profil (`fullName`, `name`), dann die jüngste Zielvereinbarung oder Beurteilung dieser Führungskraft (ohne
  Unterlagen, die die bisherige App umgeschrieben hat, `_autoRepairedAt`/`_autoRepairedBy`; ohne Selbstreflexionen und
  PDFs; nie ein Name gleich dem eigenen), dann ein Name aus der Adresse, sonst leer. Nie der HR-Name.
- Altbestand ohne verknüpfte Führungskraft (`teamMembers.userId` fehlt): Besitz (`userId`, `managerId`) bleibt wie
  heute bei HR, das Feld „Führungskraft“ und `managerName` bleiben aber leer (nie der HR-Name). Trägt HR einen Namen
  ein, steht er wie bisher auch in `managerName`. Der Hinweis im Bogen (`review-owner-hint`) und die Infozeile
  (`review-owner-note`) kommen mit B2 (Abschnitt B2 unten).
- Erneut öffnen (Nachbesserung nach Prüfung): Öffnet HR später eine VORHANDENE Beurteilung oder Zielvereinbarung, deren
  `managerName` leer ist (Altbestand oben, leere Namenskette beim Anlegen), bleibt der Name im Bogen leer; bei
  Zielvereinbarungen gilt das auch für Mitbeurteilende. (Seit 22.12.2026 ohne Schalter und für Mitbeurteilende auch bei
  Beurteilungen, siehe Abschnitt „Name der Führungskraft“ am Ende.) Gespeichert wird dann der Text im Feld „Führungskraft“ (leer
  oder der eingetragene Name), nie der eigene Name. Die Führungskraft selbst, ein gespeicherter Name, Mitbeurteilende
  bei Beurteilungen und alles ohne Schalter bleiben wie heute; der Besitz (`userId`, `managerId`) ändert sich nie.
  Grund: `buildReviewDoc` und `buildGoalsDoc` speichern `managerName` = gespeicherter Name || Name im Bogen || Feld;
  bei einer vorhandenen Unterlage war der Name im Bogen bisher immer der eigene (HR-)Name. Die KI ersetzt in diesem
  Fall weiter den eigenen Namen (`kiNames`).
- KI-Assistent im Beurteilungsbogen: Im Namen der Führungskraft ersetzt die KI zusätzlich den eigenen Namen (HR), sonst
  wie bisher Person und Führungskraft (`kiNames`, jetzt auch in `ReviewFormScreen`).

**Was gleich bleibt:**
- Ohne Schalter genau wie heute (HR besitzt eine selbst angelegte Beurteilung, HR-Name im Bogen).
- Vorhandene Unterlagen werden nie geändert, auch keine Alt-Unterlage ohne `userId` und `managerId`: Sie wird nicht
  als neu behandelt und speichert wie ohne Schalter (heute mit HR). Gespeicherte Besitzer gehen vor.
- Führungskräfte legen wie bisher an. Mitbeurteilende (`member.sharedWith`) bleiben bei Beurteilungen wie heute
  (eigenes Konto, eigener Name; nur bei der Zielvereinbarung gilt Interview Runde 1, Antwort 3). Ist HR selbst Besitzer
  des Team-Eintrags oder steht HR in der Teilen-Liste: HR zählt als HR, Besitzer wie heute bzw. die Führungskraft.
- Art nie vertauscht: `onBehalf` ist jetzt auch im Beurteilungsbogen gesetzt, löst dort aber nur Name und KI-Namen aus.
  In `useFormContext` liest kein Zweig `onBehalf` (Prüfung vom Server, PDF-Hinweis und Wettlauf-Prüfung kamen mit Z2
  und hängen an `kind === 'goals'`: `goalsServerCheck`, `goalsRaceCheck`). Eine Zielvereinbarung wird nie in den Beurteilungsbogen geladen
  (Browser-Test mit einer Zielvereinbarung als PDF: der Bogen erscheint, kein Hinweis, die PDF-Unterlage unverändert).
- `buildReviewDoc`, `withSaveMeta`, `reviewStateFrom`, `saveDocument`, `Form`/`save`/`hrEdit` in `ReviewForm.tsx`,
  `placement.ts`, Regeln, Testdaten, `PersonFileScreen` und die Kompetenz-Darstellung sind unverändert.

**Folgen (gewollt):**
- Ändert HR später eine solche abgeschlossene Beurteilung, fragt die neue App wie bei jeder Beurteilung einer
  Führungskraft nach einer Begründung („Warum änderst du diese abgeschlossene Beurteilung?“, Versionsverlauf und
  Protokoll `review_changed_by_hr`; Interview Runde 2, Antwort 7). Die bisherige App fragt HR standardmäßig nicht
  (`NW_FEATURES.changeReason` aus).
- HR-Listen und Auswertungen (`hrView.ts`, `analytics.ts`, `topUpCsv.ts`) zeigen bei neuen HR-Anlagen die
  Führungskraft statt HR; gerechnet wird nichts anders.
- Die Sonderaufstockung trägt weiter nur die Führungskraft ein, auch in einer HR-Anlage; HR liest nur.
- Die bisherige App repariert diese Unterlagen nicht mehr (HR-Reparatur v94 und Rückfall-Abfrage der Führungskraft
  erkennen sie als richtig). Besitzer wie nach der Reparatur der bisherigen App, zusätzlich der richtige Name.
- Abschluss, Zurücksetzen und Änderungen protokolliert `saveDocument` wie bisher mit `byUid` = HR; `lastEditedBy`
  bleibt die HR-Adresse.

**Grenzen:**
- Frühere Jahre gehören der heutigen Führungskraft (auch wenn damals jemand anderes führte).
- Ist `teamMembers.userId` veraltet (Konto gelöscht), gehört die neue Unterlage diesem Konto, der Name ist dann oft
  leer; HR korrigiert wie bisher über „Neu zuordnen“ (bei der Reparatur der bisherigen App wäre es genauso).
- Eine PDF-Ablage durch HR bleibt bei HR (Interview Runde 2, Antwort 6; `domain/pdf.ts` unverändert).
- Ältere HR-Anlagen (vor B1 oder ohne Schalter) bleiben bei HR und werden von der bisherigen App wie bisher
  umgeschrieben (der Name bleibt dabei der HR-Name).
- Neue HR-Anlagen in der bisherigen App gehören HR, bis deren Reparatur läuft, und behalten den HR-Namen.
- Keine Glocke: Die Führungskraft erfährt nicht automatisch, dass HR in ihrem Namen angelegt hat (eigener Schritt
  nach dem Paket).
- Die bisherige App schreibt beim Speichern einer Unterlage mit leerem `managerName` den Namen der speichernden Person
  hinein (`index.html` Zeilen 5816 und 7820: gespeicherter Name || `teamContext.managerName` || Feld). Speichert HR eine
  solche Beurteilung oder Zielvereinbarung dort, steht danach der HR-Name in `managerName`. Die bisherige App bleibt
  unverändert; die neue App übernimmt einen dann gespeicherten Namen wie jeden anderen.

**Datenmodell:** kein neues Feld, keine neue Sammlung, keine Protokoll-Aktion, kein Browser-Schlüssel, keine Route.
- Was anders belegt wird: `userId`, `managerId`, `managerName` und `formData.manager` einer NEUEN Beurteilung;
  `managerName` einer vorhandenen Beurteilung oder Zielvereinbarung mit leerem `managerName`, wenn HR (ZV: auch
  Mitbeurteilende) sie speichert (Text im Feld statt des eigenen Namens).
- Wo: Sammlung `teamAppraisals`, Art `review`.
- Wer schreibt: die neue App, nur wenn HR anlegt und der Schalter an ist (Wert: `teamMembers.userId` der Person und
  deren Name statt des HR-Kontos und HR-Namens); bei vorhandenen Unterlagen mit leerem Namen nur, wenn HR (ZV: auch
  Mitbeurteilende) mit Schalter speichert.
- Platz: unverändert (Person, Jahr und Art hängen nicht am Besitz; `placement.ts` liest `userId` nicht).

**Wo im Code:**
- `web/src/domain/goalsBackfill.ts`: `OWNER_FIX_KINDS = ['goals', 'review']`; `CO_ASSESSOR_FIX_KINDS = ['goals']`
  bleibt. Die Bedingung (Schalter, HR, neu, `member.userId` gesetzt und nicht das eigene Konto) ist dieselbe reine
  Funktion `ownerForNewDoc` wie bei der Zielvereinbarung. Nachbesserung: `keepEmptyManagerName` (vorhandene Unterlage
  mit leerem `managerName`, Schalter, HR oder bei der ZV Mitbeurteilende, nicht die Führungskraft selbst); `kiNames`
  ersetzt den eigenen Namen auch, wenn der Name der Führungskraft leer ist.
- `web/src/features/forms/useFormContext.ts`: derselbe Zweig wie in Z1, dieselben Unterlagen, einziges zusätzliches
  Lesen `fetchOwnerProfile` (Fehler blockiert nie). Nachbesserung: Name im Bogen leer, wenn `keepEmptyManagerName`
  greift; Besitz unverändert aus `ownerForNewDoc`.
- `web/src/features/forms/ReviewForm.tsx`: nur `ReviewFormScreen` (KI-Namen über `kiNames`).

**Tests:**
- Einheitentests `web/src/domain/goalsBackfill.test.ts`, neuer Block „Besitzer Beurteilung B1“ (4 Tests): HR,
  Schalter aus, vorhandene Unterlage, Führungskraft, Mitbeurteilende, HR als Besitzer, Altbestand, alles leer; gleiche
  Eingaben für Zielvereinbarung und Beurteilung gleich (einzige Ausnahme Mitbeurteilende); Namenskette ohne
  umgeschriebene Unterlagen, Selbstreflexionen und eigenen Namen; `kiNames`. Zwei Z1-Prüfungen angepasst
  (`OWNER_FIX_KINDS` enthält jetzt `'review'`; die Zeile „Beurteilung wie heute“ für HR entfällt, sie prüft jetzt der
  B1-Block).
- `web/src/domain/documents.test.ts` (Absicherung, schon vor B1 grün): `reviewStateFrom` übernimmt den Namen;
  `buildReviewDoc` ohne `onBehalf`/`noOwner`, gleiche Schlüssel wie bisher; `withSaveMeta` ergibt die Führungskraft,
  gespeicherter Besitzer bleibt; vorhandene Beurteilung mit Besitzer bleibt; Alt-Unterlage ohne Besitzer speichert wie
  heute mit HR.
- Browser-Tests `tests/web/besitzer-beurteilung.spec.mjs` (12 Tests, Regeln Stufe 2): T1 Akte „Beginnen“ (Besitzer,
  Name, keine Laufzeit-, ZV- oder Reparatur-Felder, Zielvereinbarung desselben Jahres unverändert, kein ZV-Protokoll,
  erneut speichern); T2 früheres Jahr; T3 ohne Schalter; T4 Führungskraft und Mitbeurteilende; T5 vorhandene
  Unterlage mit fremdem Besitzer; T5b Alt-Unterlage ohne Besitzer mit und ohne Schalter gleich; T6 HR als Besitzer des
  Team-Eintrags; T7 Altbestand (Feld und Name leer, Name selbst eingetragen); T8 Abschluss durch HR, danach verlangt
  die Änderung eine Begründung; T9 bisherige App repariert die neue Beurteilung nicht und zeigt sie bei der
  Führungskraft; T10 Sonderaufstockung (HR liest, Führungskraft trägt ein); T11 Wächter für Z2 (nur eine
  Zielvereinbarung als PDF: Bogen erscheint, Besitzer Bernd, PDF-Unterlage unverändert).
- Gegenprobe gegen den Stand nach Z1: Einheitentests rot (13 Tests, 8 bestanden, 5 fehlgeschlagen: die vier B1-Tests
  und die angepasste Z1-Prüfung), Browser-Tests rot (12 Tests, 5 bestanden, 7 fehlgeschlagen: T1, T2, T7, T8, T9, T10,
  T11; bestanden T3, T4, T5, T5b, T6, das unveränderte Verhalten). Zusätzlich mit zurückgesetztem `OWNER_FIX_KINDS` und
  ohne die Namensprüfung beim Öffnen: T8 und T9 rot.
- Stand B1 (09.12.2026): `npm run check` grün (291 Einheitentests, 287 bestanden, 4 übersprungen: die Prüfungen gegen
  die Sicherung). Browser-Tests unter Regeln Stufe 2 `besitzer-beurteilung`, `ziele-nachtrag`, `beurteilung`, `akte`,
  `pruefung-korrekturen`, `sonderbonus`, `ki`, `hr`, `versionen`: 99 bestanden. Tests der bisherigen App 179
  bestanden. Schutzbereich unverändert, Platz-Prüfung (Selbsttest) bestanden.
- Nachbesserung nach Prüfung (09.12.2026, „Erneut öffnen“ oben): Einheitentests in `goalsBackfill.test.ts` (4 neue
  Tests): `keepEmptyManagerName` (HR bei Altbestand und bei leerer Namenskette, Mitbeurteilende nur bei der ZV;
  Schalter aus, neue Unterlage, gespeicherter Name, Führungskraft selbst, HR als Besitzer des Team-Eintrags, andere
  Konten wie heute), der Weg über `buildReviewDoc`, `buildGoalsDoc` und `withSaveMeta` (gespeichert wird der Text im
  Feld, ohne Schalter wie heute der eigene Name) und `kiNames` bei leerem Namen. Browser-Tests: T7 erweitert (neu laden,
  ohne Eintrag speichern: `managerName` und `formData.manager` leer, kein HR-Name; dann „Lea Leitung“ eintragen: steht in
  `managerName`, Besitz bleibt bei HR, dieselbe Unterlage); Gegenstück in `ziele-nachtrag.spec.mjs` „Person ohne
  verknüpfte Führungskraft“ ebenso erweitert; neu „Mitbeurteilende öffnen eine vorhandene Zielvereinbarung mit leerem
  Namen“ (Anna speichert in Bernds Zielvereinbarung, `managerName` bleibt leer, nie Annas Name). Gegenprobe gegen den
  Stand B1: die drei Browser-Tests rot (gespeichert wurde „HR Test“ bzw. „Anna Testleiterin“), die Einheitentests rot
  (Funktion fehlt). Danach `npm run check` grün (295 Einheitentests, 291 bestanden, 4 übersprungen: die Prüfungen gegen
  die Sicherung). Browser-Tests unter Regeln Stufe 2 `besitzer-beurteilung`, `ziele-nachtrag`, `beurteilung`, `akte`,
  `pruefung-korrekturen`, `sonderbonus`, `ki`, `hr`, `versionen`: 100 bestanden (T3 und T5b grün). Tests der bisherigen
  App 179 bestanden. Schutzbereich unverändert, Platz-Prüfung (Selbsttest) bestanden.

**Platz-Prüfung gegen die Sicherung (B1, nur Zahlen):** Arbeitsstand gegen `origin/main`, 219 Unterlagen, 101
Mitarbeiter-Einträge; Unterlagen mit anderem Platz 0, Felder der Team-Übersicht mit anderer Unterlage 0, neu aus allen
Spalten gefallen 0: „Jede Unterlage steht an ihrem Platz.“ `placement.test.ts` mit der Sicherung: 4 von 4 bestanden.
Nach der Nachbesserung erneut: dieselben Zahlen (219, 101, 0, 0, 0), „Jede Unterlage steht an ihrem Platz.“,
`placement.test.ts` 4 von 4 bestanden.

### B2: Infozeile für HR im Beurteilungsbogen (09.12.2026)

HR sieht beim Anlegen einer Beurteilung, wem sie gehört, wie bei der Zielvereinbarung (Z1). Nur Anzeige, es wird
nichts gespeichert.

**Was sich ändert (nur mit Schalter):**
- Legt HR eine NEUE Beurteilung im Namen der Führungskraft an (`ctx.onBehalf` aus B1, nur HR), steht unter dem Kopf
  des Bogens die Infozeile „Du legst diese Beurteilung im Namen von {Name} an. Sie gehört danach {Name}.“
  (`data-testid="review-owner-note"`), nach dem ersten Speichern „Diese Beurteilung gehört {Name}.“ (`setCtx` behält
  `onBehalf`). Ohne Namen (leere Namenskette): „Du legst diese Beurteilung im Namen der Führungskraft dieser Person an.
  Sie gehört danach der Führungskraft.“ bzw. „Diese Beurteilung gehört der Führungskraft dieser Person.“ Öffnet man die
  gespeicherte Beurteilung später wieder, ist sie eine vorhandene Unterlage: keine Zeile mehr.
- Altbestand ohne verknüpfte Führungskraft (`teamMembers.userId` fehlt): statt der Infozeile der Hinweis „Diese Person
  hat keine verknüpfte Führungskraft. Trag den Namen im Feld „Führungskraft“ ein.“ (`review-owner-hint`), auch nach dem
  Speichern. Nie der HR-Name.
- Eine Komponente für beide Bögen (`OwnerNote`, `kind` `'goals'` oder `'review'`). Der Hinweis lautet in beiden Bögen
  gleich (Wortlaut des Auftraggebers zu B2); in der Zielvereinbarung hieß er bisher „Für diese Person ist keine
  Führungskraft verknüpft. Trag den Namen im Feld „Führungskraft“ selbst ein.“ (Test in `ziele-nachtrag.spec.mjs`
  angepasst). Der Hinweis sieht jetzt in beiden Bögen aus wie die übrigen Warnhinweise (Rahmen `border-warn/30`, weiß,
  Warndreieck), die Infozeile wie bisher hellblau mit Info-Symbol. `role="note"`, Symbol `aria-hidden`, Klasse
  `no-print` (vorher `print:hidden`, gleiche Wirkung). Keine neuen Farben, Schriftgrößen oder Radien, kein Knopf.
- Texte in Deutsch, Italienisch und Englisch: `form.owner.review` und der gemeinsame `form.owner.hint` in
  `web/src/i18n/de.ts`, `it.ts`, `en.ts` (die Infozeilen der Zielvereinbarung unverändert).

**Was gleich bleibt:**
- Nichts wird gespeichert: kein Feld, keine Protokoll-Aktion, kein Browser-Schlüssel. Infozeile und Hinweis lesen nur
  den Bogen-Zustand (`ctx`).
- Keine Zeile ohne Schalter, für die Führungskraft selbst, für Mitbeurteilende (bei Beurteilungen wie heute), bei einer
  vorhandenen Beurteilung und in der Leseprobe (dort wird nichts angelegt). Nicht im Druck, nicht in der Lese-/PDF-Ansicht.
- In `ReviewForm.tsx` nur die Zeile nach dem Block `year-locked` (und der Import). Kompetenz-Darstellung, `save` und
  `hrEdit` sind unverändert; kein ZV-Weg hängt an `onBehalf`.
- Später ändert HR eine solche abgeschlossene Beurteilung: Die App fragt wie bei jeder Beurteilung einer Führungskraft
  nach einer Begründung (gewollt, siehe B1 „Folgen“).

**Datenmodell:** unverändert (nur Anzeige). Platz, Besitz, Speichern und Status sind nicht berührt.

**Nächster Schritt (nicht in dieser Reihe):** Die Glocke für die Führungskraft, wenn HR in ihrem Namen angelegt hat.

**Tests:**
- Browser-Tests `tests/web/besitzer-beurteilung.spec.mjs`, Block „Besitzer Beurteilung B2: Infozeile“ (6 Tests, Regeln
  Stufe 2): HR legt neu an (Text vor und nach dem Speichern, Rolle, Symbol, Druck, axe, nach dem Neuladen keine Zeile);
  Altbestand (Hinweis statt Infozeile, auch nach dem Speichern, Druck, axe); ohne Schalter; Führungskraft,
  Mitbeurteilende und vorhandene Beurteilung (`ap-david-draft` mit und ohne Kennung) mit Gegenprobe; Leseprobe (nichts
  angelegt); Handy 390 px auf Deutsch, Italienisch und Englisch (kein waagrechtes Scrollen, Text umbrochen).
- `tests/web/ziele-nachtrag.spec.mjs` „Person ohne verknüpfte Führungskraft“: erwarteter Hinweis-Text auf den
  gemeinsamen Wortlaut angepasst.
- Gegenprobe gegen den Stand B1: 7 Tests, 5 fehlgeschlagen (die vier B2-Tests mit Zeile und der angepasste Hinweis der
  Zielvereinbarung), 2 bestanden (ohne Schalter, Leseprobe: das unveränderte Verhalten).
- Stand B2 (09.12.2026): `npm run check` grün (295 Einheitentests, 291 bestanden, 4 übersprungen: die Prüfungen gegen
  die Sicherung). Browser-Tests unter Regeln Stufe 2 `besitzer-beurteilung`, `ziele-nachtrag`: 28 bestanden;
  `beurteilung`, `bogen-hilfen`, `rundgang`, `handy`, `leseprobe`, `kompetenz-karte`: 53 bestanden.
  Volle Suite der neuen App (`npm run test:web`, Regeln Stufe 2): 402 Tests, 401 bestanden, 1 übersprungen. Tests der
  bisherigen App 179 bestanden.
  Schutzbereich unverändert, Platz-Prüfung (Selbsttest) bestanden.

**Platz-Prüfung gegen die Sicherung (B2, nur Zahlen, zur Sicherheit, obwohl nur Anzeige):** Arbeitsstand gegen
`origin/main`, 219 Unterlagen, 101 Mitarbeiter-Einträge; Unterlagen mit anderem Platz 0, Felder der Team-Übersicht mit
anderer Unterlage 0, neu aus allen Spalten gefallen 0: „Jede Unterlage steht an ihrem Platz.“ `placement.test.ts` mit
der Sicherung: 4 von 4 bestanden.

Eingeschaltet wird der Schalter erst nach der Prüfung durch den Orchestrator.

## Feedback an die Führungskraft im Beurteilungsbogen (10.12.2026, Wunsch des Auftraggebers, nur Anzeige)

**Was:** Das Feld „Feedback an deine Führungskraft“ (`formData.feedbackManager`) aus der abgeschickten Selbstreflexion
stand bisher nur in der Seitenleiste „Selbstreflexion“. Jetzt steht es zusätzlich als Hinweis am Ende von Abschnitt 6
des Beurteilungsbogens (`web/src/features/forms/ReviewForm.tsx`, Testkennung `self-feedback-manager`), immer sichtbar
und nicht hinter dem Schalter „Selbstreflexion je Abschnitt“. Nur Anzeige: nichts wird übernommen oder gespeichert,
nicht im Druck. Leer oder Selbstreflexion nicht abgeschickt: kein Hinweis. Kein neues Feld, keine neue Sammlung, die
bisherige App bleibt unverändert.

**Tests:** zwei Browser-Tests in `tests/web/feedback-selbst.spec.mjs`. Stand df6c14b: `npm run check` grün (303
Einheitentests, 299 bestanden, 4 übersprungen). Volle Suite der neuen App 419 Tests, 418 bestanden, 1 übersprungen;
Tests der bisherigen App alle bestanden. Schutzbereich unverändert, Platz-Prüfung (Selbsttest) bestanden.

**Ausgeliefert in Production am 11.12.2026** (Stand df6c14b, Deployment dpl_256cMRVcMRGhyyxFGuVHGWp9rtqC; im
ausgelieferten Code geprüft, keine Laufzeitfehler). Mit ausgeliefert, aber in Production unsichtbar, weil
`NEXT_PUBLIC_NW_ZIELE_NACHTRAG` dort nicht gesetzt ist: Ziele-Nachtrag Z1 bis Z3 und Besitzer bei Beurteilungen B1
bis B2.

## Klick-Prüfung: Knöpfe tun, was man erwartet (19.12.2026, Auftrag des Auftraggebers)

**Was:** Acht Fehlerbehebungen in der Darstellung, je mit eigenem Browser-Test (`tests/web/klick-pruefung.spec.mjs`,
K1 bis K8): „Abbrechen“ in Dialogen gesperrt, solange gespeichert wird; Stufen-Vorschlag im Kommentar-Dialog auch im
Lesemodus wählbar; Glocke und KI-Fenster fragen vor dem Verlassen eines ungespeicherten Bogens; Selbstreflexion, die
nicht lädt, führt zurück nach „Mein Bereich“; Rückfrage-Dialog der Gehaltsrunde und „Gelesen und besprochen“ während
des Speicherns gesperrt; × beim Teilen mit einer Führungskraft beendet nur dieses Teilen, das Fenster bleibt offen;
„Jetzt abschicken“ der Selbstreflexion wartet sichtbar auf das automatische Speichern. Kein neues Feld, keine neue
Sammlung, die bisherige App bleibt unverändert.

**Tests:** volle Suite der neuen App 425 bestanden, 1 übersprungen (der eine Fehlschlag in `glocke.spec.mjs` folgte aus
K7 und ist angepasst, danach grün); Tests der bisherigen App 179 bestanden. Schutzbereich unverändert, Platz-Prüfung
(Selbsttest) bestanden.

**Ausgeliefert in Production am 19.12.2026** (Stand 3efe446, Deployment dpl_Dcew7V6xuaEXwXpxSQ42QQz9zmLi; keine
Laufzeitfehler).

### Klick-Prüfung, Entscheidungen D1–D7 ausgeliefert (21.12.2026)

Production-Deploy dpl_7C1pxABxQLmzmmxMJ5PnccssDD5s, Stand 6a50176, READY, keine Laufzeitfehler.
PDF nach dem Tippen speichert selbst (D1), Gehalt-Konflikt verwirft erst nach Rückfrage (D2), „Alle übernehmen“ nur
fehlende Maßnahmen (D3), Zugriff vergeben warnt vor Überschreiben (D4), Gehaltsrunde gleich nach der Eingabe verlassen
speichert zuerst und bleibt bei Konflikt (D5), „Keine Ziele vereinbart“ fragt vorher (D6), „Trotzdem hinzufügen“ legt
beim ersten Klick an (D7). Keine Datenmodell-Änderung; neu nur der flüchtige Schalter `quiet` im Zustand der Hülle.
Tests: neue App 430 grün, bisherige App 179 grün (ein Zugänge-Test im langen Lauf einmal gestört, einzeln grün).

## Nachträgliche Änderung einer freigegebenen Beurteilung (21.12.2026, Wunsch der Führungskräfte, hinter Schalter)

**Was:** Eine Führungskraft kann eine abgeschlossene und für den Mitarbeiter freigegebene Beurteilung nachträglich ändern
(zum Beispiel die Zielerreichung erhöhen) und die Änderung erneut freigeben. Ablauf: Bogen öffnen, ändern, abschließen
(das gab es schon), dann in der Team-Liste unter Aktionen „Änderung freigeben“. Der Dialog zeigt jede Änderung mit alt
und neu und verlangt eine Begründung (mindestens 10 Zeichen). Bis dahin zeigt der Bogen der Führungskraft den Hinweis,
dass der Mitarbeiter noch die bisherige Fassung sieht.

Entscheidungen des Auftraggebers vom 21.12.2026: Der Mitarbeiter sieht alt und neu je geändertem Feld mit Datum und
Namen der Führungskraft; die Begründung ist Pflicht und für ihn sichtbar; frühere Fassungen kann er nur lesen; HR
bekommt ebenfalls eine Mitteilung in der Glocke. Eine Auszahlung erscheint nie in der Liste (R3), nur was auch in der
Lese-Fassung steht.

**Schalter:** `NEXT_PUBLIC_NW_NACHAENDERN=on` (im Test der sessionStorage-Schlüssel `nw_web_nachaendern`). Ohne Schalter
gibt es den Eintrag „Änderung freigeben“ und den Hinweis im Bogen nicht. Ein bereits gespeicherter Änderungsverlauf
bleibt auch ohne Schalter für den Mitarbeiter sichtbar. Die Glocke selbst hängt weiter an ihrem eigenen Schalter.

**Neue optionale Felder in `teamAppraisals`** (nur Beurteilungen, geschrieben von der Führungskraft beim Klick auf
„Änderung freigeben“, `reshareReview` in `web/src/data/members.ts`):

- `sharedChangedAt` (ISO-Zeit), `sharedChangedBy` (E-Mail), `sharedChangedByName` (Anzeigename): letzte nachträgliche
  Freigabe.
- `sharedHistory` (Liste): je nachträgliche Freigabe ein Eintrag `{ at, by, byName, reason, prevAt, prev, changes,
  prevAcknowledgedAt? }`. `prev` ist die bis dahin freigegebene Lese-Fassung (ohne `versionHistory`, `sharedSnapshot`,
  `sharedHistory`, `id`), `changes` die Liste der Unterschiede, `prevAcknowledgedAt` die Bestätigung dieser Fassung.

Dabei wird `sharedSnapshot` (vorhandenes Feld, gleiche Bedeutung) durch die neue Lese-Fassung ersetzt; die alte steht
unverändert in `sharedHistory`. Nicht angefasst werden `sharedWithEmployee`, `sharedWithEmployeeAt`,
`sharedWithEmployeeBy`, `sharedEmployeeEmail`, `employeeAcknowledgedAt`, `employeeAcknowledgedBy` und alle Inhalte der
Beurteilung. Fehlen die neuen Felder (alle bisherigen Unterlagen), verhält sich die App wie vorher. Die bisherige App
liest nur `sharedSnapshot` und zeigt die neue Fassung; die neuen Felder ignoriert sie.

**Mitarbeiter:** In „Mein Bereich“ zeigt der Bogen „Geändert am“, darunter „Nachträgliche Änderungen“ mit Datum, Name,
Begründung, alt und neu und „Fassung vom … öffnen“ (nur lesen). „Gelesen und besprochen“ erscheint wieder, bis er die
neue Fassung bestätigt; die frühere Bestätigung bleibt im Verlauf.

**Glocke:** Mitarbeiter: „Deine Beurteilung … wurde nachträglich geändert von …“ (abgeleitet aus `sharedChangedAt`).
HR-Admins: „Die Beurteilung … von … wurde nachträglich geändert und erneut freigegeben von …“ mit Link zum Bogen; der
Server liest dafür `teamAppraisals` mit `sharedChangedAt` in den letzten 60 Tagen. Nichts davon wird gespeichert.

**Protokoll:** neue Aktion `review_reshared` im zentralen Protokoll (`auditLog`) mit Begründung und Zahl der Änderungen.

**Regeln:** keine Änderung; `teamAppraisals` erlaubt die neuen Felder schon (live eingespielte Regeln vom 23.11.2026).

**Tests:** `web/src/domain/reviewChanges.test.ts` (Unterschiede, Verlauf, Bestätigung), Glocken-Test in
`notices.test.ts`, Browser-Test `tests/web/nachaendern.spec.mjs` (ohne Schalter kein Eintrag; mit Schalter Dialog mit alt
und neu, Begründungspflicht, geschriebene Felder, Glocke und Verlauf der Mitarbeiterin, frühere Fassung, erneute
Bestätigung, Glocke bei HR).

**Produktion (21.12.2026):** Schalter `NEXT_PUBLIC_NW_NACHAENDERN=on` in Vercel für Production gesetzt (Auftrag
„Deploy mit Schalter an“). Deploy `dpl_BaGvXwhfS5ZQ3b9DxQJYJYtrALdj` von Commit `5e60e1f`, Status READY, auf
nw-performance-next.vercel.app; frischer Build, danach keine Laufzeitfehler. Zurücknehmen: Schalter entfernen und neu
deployen, gespeicherte Felder bleiben unverändert.

## Rollen-Durchgang und Abgleich mit dem Personalsystem (21.12.2026, Auftrag des Auftraggebers)

Grundlage: `ANALYSE-ROLLEN-2026-12.md` (Sicht der Mitarbeiter, Führungskräfte und People & Culture). **Kein vorhandenes
Feld ändert sich, es gibt keine neuen Felder und Sammlungen, keine Unterlage wird umgeschrieben.**

### Bögen (nur Anzeige)

- **Selbstreflexion und Vorjahr** stehen zwischen Beschriftung und Feld, jede Quelle mit eigenem Symbol (U13).
- **Ziele der Selbstreflexion** stehen am passenden Ziel; was kein Gegenstück hat, gesammelt unter der Liste (U12,
  Zuordnung in `domain/selfGoals.ts`). **Karriere** zeigt, was die Person angekreuzt und dazu geschrieben hat (U16).
- **Was noch fehlt**, steht am Abschnitt und verschwindet, sobald es eingetragen ist (U15). Die Prüfung beim Abschließen
  und Abschicken bleibt dieselbe.
- **Work-Life-Balance** ist eine Liste zum Anklicken (U7); gespeichert wird derselbe Wert wie bisher. Abschnitt 6
  spricht in der Beurteilung die Führungskraft an (U8).
- **Leiste oben** (U14, U20), **interne Notiz** am Handy als eine Zeile (U9), „Kommentieren“ leise (Rest U6), „keine
  Zielvereinbarung“ ruhig, sobald Ziele da sind (U19), „keine Ziele vereinbart“ unter der Liste, wenn es Ziele gibt (U10),
  nach dem Abschicken ein Kasten statt zwei (M2).

### Startseite, Mein Bereich, HR (nur Anzeige und Verweise)

- **„So geht es weiter“** für alle ohne eigenes Team, sobald die Selbstreflexion abgeschickt ist: Selbstreflexion,
  Beurteilung und Gespräch, Freigabe, Gelesen und besprochen (M1, `domain/myArea.ts` `myPath`). Die Anzeige kommt nur aus
  Unterlagen, die die Person selbst sehen darf. Eine schon abgeschlossene, aber nicht freigegebene Beurteilung verrät sie nicht.
- **Freigegebene Beurteilung** steht unter „Jetzt dran“, bis sie bestätigt ist, auch nach einer nachträglichen Änderung.
  Neuer freiwilliger Teil der Adresse: `/ich?beurteilung=2026` öffnet sie direkt; auch die Glocke führt dorthin (vorher `/ich`).
- **Namen unter „Jetzt dran“** öffnen den Bogen der Person direkt (F1). Die Zeile selbst führt weiter in die gefilterte
  Team-Liste (Entscheidung U10 vom 04.12.2026).
- **Stand je Führungskraft:** Der Name führt zum Team (H1). `/hr/teams?fk=<Konto>` wählt die Führungskraft vor (H2).

### Abgleich mit dem Personalsystem (`/hr/abgleich`, Schalter, Standard aus)

**Schalter:** `NEXT_PUBLIC_NW_ABGLEICH=on` (Ein- und Ausschalten heißt neu veröffentlichen). Ohne Schalter gibt es keinen
Verweis, und die Seite sagt nur, dass sie nicht freigeschaltet ist.

**Was:** HR liest eine Personenliste (CSV) ein. Die App erkennt die Spalten (Deutsch, Italienisch, Englisch, von Hand
änderbar) und zeigt: andere Führungskraft, bitte prüfen, stimmt überein, nicht in der App, nicht in der Liste.

**Regeln** (`domain/personnelList.ts`):

- Eine Person wird nur über ihre E-Mail-Adresse erkannt. Ein gleicher Name ist ein Hinweis zum Prüfen, nie eine Zuordnung.
- Nicht eindeutig (doppelt, Vorgesetzter ohne Konto oder mit mehreren, eigener Vorgesetzter) heißt: nicht übernehmbar.
- Nichts ist vorausgewählt, jede Übernahme wird mit alt und neu bestätigt. Es wird niemand angelegt und niemand entfernt.

**Was gespeichert wird, wo und von wem:** nur nach Bestätigung durch HR, über zwei vorhandene Wege in `teamMembers`:

| Aktion | Weg | Felder (alle schon vorhanden) |
|---|---|---|
| Wechsel übernehmen | `reassignMember` (wie „Neu zuordnen“) | `userId`, `ownerEmail`, `managerHistory`, auf Wunsch `sharedWith` |
| Adresse ergänzen (nur, wenn keine da ist) | `hrEditMember` (wie „Korrigieren“) | `email`, `masterChanges` |

Beides steht im Protokoll. Die Datei bleibt im Browser. **Personalnummer und Gesellschaft werden bewusst nicht
gespeichert:** Das ist erst mit den engeren Datenbankregeln (Stufe 1c) oder einer eigenen Ablage nur für HR sinnvoll
(H8 bleibt offen).

**Tests:** `web/src/domain/personnelList.test.ts`, `myArea.test.ts`, `selfGoals.test.ts`, `hrAreas.test.ts`;
`tests/web/bogen-ruhe.spec.mjs`, `rollen-start.spec.mjs`, `abgleich.spec.mjs`.

**Geprüft (21.12.2026):** `npm run check` 317 bestanden, 4 übersprungen; Browser-Tests der neuen App 459 bestanden,
1 übersprungen; Fingerprint „Schutzbereich unverändert“; Platz-Prüfung gegen die Sicherung: „Jede Unterlage steht an ihrem
Platz“.

**Produktion (21.12.2026):** Freigabe des Auftraggebers, Deploy `dpl_7kRUHdDhm1b2wCFbncGEc8wJPhbm` von Commit `b48d07e`,
Status READY, auf nw-performance-next.vercel.app. Der Schalter `NEXT_PUBLIC_NW_ABGLEICH` ist in Vercel **nicht** gesetzt,
die Abgleich-Seite bleibt aus. Lesend geprüft: Seiten erreichbar, ohne Anmeldung führt jede Adresse zur Anmeldung,
Mitteilungen ohne Anmeldung 401, keine Konsolen- und keine Laufzeitfehler. Zurücknehmen: in Vercel auf den vorherigen
Stand `dpl_BaGvXwhfS5ZQ3b9DxQJYJYtrALdj` (Commit `5e60e1f`) zurückgehen; es sind keine Daten betroffen.

## KI mit Sonnet 5.6, Datenschutz im Chat, breite Zielfelder (21.12.2026, Auftrag des Auftraggebers)

### KI-Assistent

- Alle Funktionen laufen mit `claude-sonnet-5-6`, Haiku wird nirgends mehr benutzt. Neue Anweisungen, mehr Zusammenhang,
  Anschlussfragen, Anhalten, noch einmal versuchen, großes Fenster, fertige Formulierung für ein Ziel. Einzelheiten,
  Grenzen und Kosten: `KI-ASSISTENT.md`, Nachtrag vom 21.12.2026.
- **Niemand kommt über den Chat an Werte anderer.** Mitarbeitende: nur eigene Unterlagen, von der Beurteilung nur die
  freigegebene Fassung. Führungskräfte: nur das eigene und das mit ihnen geteilte Team. HR: was HR in der App sieht. Bonus,
  Aufstockung und Gehalt gehen nie mit, Namen werden immer ersetzt. Geprüft in `tests/web/ki-datenschutz.spec.mjs`.

### Anmeldeseite (Fehlerbehebung)

Wer sich abmeldete und im selben Fenster wieder anmelden wollte, fand Adresse und Passwort der vorigen Person noch im
Formular und einen gesperrten Knopf „Anmelden“; nur Neuladen half. Ursache: Next hält verlassene Seiten im Hintergrund am
Leben. Das Formular leert sich jetzt beim Verlassen. An der Anmeldung selbst ist nichts geändert.

### Breite Zielfelder

- Ziel, Messgröße, Zielkommentar, Entwicklungsziel und Maßnahme nehmen die ganze Breite ein und wachsen mit dem Text, statt
  ihn rechts abzuschneiden. Gewicht, Erreichung, Stufe, Bereich, Verantwortlich und Termin stehen darunter.
- Gespeichert wird wie bisher: dieselben Felder, eine Zeile ohne Umbrüche (Eingabetaste und Einfügen erzeugen keine).
- Zielkommentar, Maßnahme und Ergebnis eines Entwicklungsziels haben jetzt auch die Schreibhilfe (nur mit KI-Schalter).
- Geprüft in `tests/web/ziel-felder.spec.mjs`, am Rechner und am Handy.

**Datenmodell:** keine Ergänzung. **Im Browser:** neuer Schlüssel `nw_web_ki_wide` (großes KI-Fenster ja oder nein).

**Geprüft:** 473 Browser-Tests der neuen App grün, 1 übersprungen, 328 Rechen- und Texttests grün, Schutzbereich
unverändert, Platz-Prüfung bestanden. Zwei Tests suchten das Entwicklungsziel noch als Eingabezeile und sind angepasst
(`bogen-details`, `klick-pruefung`); geprüft wird dasselbe wie vorher. Ein Rundgang-Test (HR, italienisch) war rot,
während andere Prüfungen den Rechner auslasteten; allein wiederholt ist er grün. Die Antworten der KI sind mit einer
Nachbildung geprüft, nicht mit echten Aufrufen beim Anbieter.

**Offen, Entscheidung des Auftraggebers:** engere Datenbankregeln (Stufe 1c, vorbereitet, nicht eingespielt).

**Produktion (22.12.2026):** Freigabe des Auftraggebers, Deploy `dpl_7jsnAEbvu1jzMueuXaz6b2imDnZu` von Commit `4d215ba`,
Status READY, auf nw-performance-next.vercel.app. Lesend geprüft: Seiten erreichbar, KI ohne Anmeldung 401, keine
Laufzeitfehler. Zurücknehmen: in Vercel auf `dpl_7kRUHdDhm1b2wCFbncGEc8wJPhbm` (Commit `b48d07e`) zurückgehen; es sind
keine Daten betroffen.

## Abgeschlossene Beurteilung ändern: Sperre sichtbar gemacht (22.12.2026, Rückmeldung einer Führungskraft)

**Rückmeldung:** „Ich kann die Beurteilung nicht ändern.“ **Befund:** Speichern und Datenbankregeln lassen die Änderung zu
(mit den eingespielten Regeln nachgestellt, auch wenn eine andere Führungskraft den Bogen angelegt hat). Der Bogen öffnet
aber seit 03.12.2026 zum Lesen, und das stand nur klein in der unteren Leiste. Gesperrte Felder sahen aus wie offene,
Klicken und Tippen blieb ohne jede Antwort.

- Oben im Bogen steht jetzt „Diese Beurteilung ist abgeschlossen.“ mit dem Knopf „Beurteilung ändern“. „Bearbeiten“ in
  der unteren Leiste bleibt.
- Gesperrte Felder sind grau hinterlegt (nur am Bildschirm, nicht im Druck).
- Wer trotzdem in ein Feld klickt oder tippt, bekommt eine Meldung mit demselben Knopf.
- Im gesperrten Jahr erscheint der Knopf nicht; dort gilt weiter der Hinweis zum abgeschlossenen Jahr.

**Datenmodell, Speicherweg und Rechte:** unverändert. Entsperren allein schreibt nichts. Geprüft in
`tests/web/lesemodus.spec.mjs`.

**Geprüft (22.12.2026):** 477 Browser-Tests der neuen App grün, 1 übersprungen; 328 Rechen- und Texttests grün; 184 Tests
der bisherigen App grün; Schutzbereich unverändert, Platz-Prüfung bestanden. Unter Last waren fünf Tests erst in der
Wiederholung grün (`bogen-fuehrung`, `besitzer-beurteilung`, `zugaenge`, zweimal `rundgang-alle`). Bei `rundgang-alle` lag
es am Test selbst (Wettlauf beim Start des Rundgangs); er ist angepasst, geprüft wird dasselbe wie vorher.

**Produktion (22.12.2026):** Freigabe des Auftraggebers, Deploy `dpl_pSrkGpm7qJyrL8UX4NX3NqczuXfi` von Commit `b8f1dd4`,
Status READY, auf nw-performance-next.vercel.app. Lesend geprüft: Seiten erreichbar, der neue Hinweis ist ausgeliefert,
keine Laufzeitfehler. Zurücknehmen: in Vercel auf `dpl_7jsnAEbvu1jzMueuXaz6b2imDnZu` (Commit `4d215ba`) zurückgehen; es
sind keine Daten betroffen.

**Gut zu wissen:** „Änderung freigeben“ erscheint nur bei Beurteilungen, die vorher schon einmal für den Mitarbeiter
freigegeben wurden. Ohne erste Freigabe gibt es nichts nachzureichen; dann gilt der normale Eintrag zum Freigeben.

## Name der Führungskraft: nie der eigene Name bei fremden Unterlagen (22.12.2026, Fehlerbehebung, Auftrag des Auftraggebers)

**Fehler:** Fehlt in einer vorhandenen Beurteilung oder Zielvereinbarung der Name der Führungskraft (`managerName`,
Altbestand) und speicherte jemand anderes als die zuständige Führungskraft (Mitbeurteilende, HR), trug die App deren
eigenen Namen ein. Besitz, Bewertungen und Zuordnung waren nie betroffen, nur der angezeigte Name.

**Jetzt:** Der Name bleibt leer, bis die zuständige Führungskraft selbst speichert (dann wird ihr Name wie bisher ergänzt)
oder jemand das Feld „Führungskraft“ ausfüllt. Ein gespeicherter Name bleibt immer, wie er ist. Die App rät keinen Namen:
Bei Unterlagen aus früheren Jahren kann damals jemand anderes zuständig gewesen sein.

- Eine Stelle: `keepEmptyManagerName` in `domain/goalsBackfill.ts` (angewandt in `useFormContext`). Die Regel gab es
  schon, sie hing aber am Schalter `NEXT_PUBLIC_NW_ZIELE_NACHTRAG` (in Produktion aus) und nahm Mitbeurteilende bei
  Beurteilungen aus. Beides ist entfallen; der Schalter regelt weiter nur neu angelegte Unterlagen.
- Daten: keine neuen Felder, keine Umstellung. Es wird nur geschrieben, wenn jemand die Unterlage selbst speichert.
- Die bisherige App ist unverändert und trägt in diesem Fall weiter den eigenen Namen ein.
- Tests: `tests/web/name-fuehrungskraft.spec.mjs` (5, vorher 3 davon rot), `goalsBackfill.test.ts` angepasst (die alten
  Erwartungen „ohne Schalter wie heute“ und „Mitbeurteilende bei Beurteilungen wie heute“ entsprachen dem Fehler).
- Geprüft (22.12.2026): `npm run check` ohne Fehler; Browser-Tests der neuen App 482 bestanden, 1 übersprungen, bisherige
  App 184 bestanden (drei Tests erst in der Wiederholung ohne Last); Schutzbereich unverändert; Platz-Prüfung Selbsttest
  bestanden.
- Produktion (22.12.2026): Freigabe des Auftraggebers, Deploy `dpl_738T1cozQYSbbYVeZp7rnZL66f8K` von Commit `58b98ca`,
  Seiten erreichbar, KI ohne Anmeldung abgewiesen, keine Laufzeitfehler. Rückweg: `dpl_pSrkGpm7qJyrL8UX4NX3NqczuXfi`.
- Zurücknehmen: diesen Commit rückgängig machen und neu ausrollen.

## Änderung begründen und informieren, direkt beim Abschließen (22.12.2026, freigegeben: „So bauen“)

**Wunsch:** Wird eine schon abgeschlossene Beurteilung geändert, soll die App sofort fragen, was geändert wurde und warum,
und der Mitarbeiter soll informiert werden. Entwurf, Tabelle der Fälle und verglichene Wege: `AENDERUNG-BEGRUENDEN.md`.

**So geht es:** Wer eine schon einmal abgeschlossene Beurteilung geändert wieder abschließt, sieht das Fenster „Was hast du
geändert?“: Liste alt und neu, Begründung (Pflicht, mindestens 10 Zeichen).

- Freigegeben: „Abschließen und informieren“. Der Mitarbeiter sieht sofort die neue Fassung, die Änderung und die
  Begründung und bekommt eine Mitteilung in der Glocke, HR ebenfalls. Ein zweiter Schritt in der Team-Liste entfällt.
- Noch nicht freigegeben: Die Führungskraft entscheidet zwischen „Nur abschließen“ und „Abschließen und freigeben“.
- Mitbeurteilende: Begründung ja, informiert wird erst durch die zuständige Führungskraft. Deren Fenster „Änderung
  freigeben“ in der Team-Liste ist mit der Begründung vorbelegt.
- Ohne inhaltliche Änderung kommt keine Frage. Abbrechen speichert nichts, der getippte Grund bleibt stehen.
- HR bei fremden abgeschlossenen Beurteilungen: Fenster wie bisher, neu nur ein Hinweis, wann der Mitarbeiter informiert wird.

**Schalter:** derselbe wie bei der nachträglichen Änderung, `NEXT_PUBLIC_NW_NACHAENDERN`. Aus: alles wie vorher.

**Datenmodell (nur Ergänzungen):**

| Feld | Wo | Wer schreibt | Zweck |
|---|---|---|---|
| `versionHistory[].changeNote` `{ reason, by, byName }` | `teamAppraisals` | wer mit Begründung abschließt | Grund der Änderung bei der früheren Fassung; sichtbar für Führungskraft und HR |
| `sharedHistory[]` mit leerem `prev` | `teamAppraisals` | zuständige Führungskraft bei „Abschließen und freigeben“ | Änderung und Grund für den Mitarbeiter; die nie freigegebene ältere Fassung wird nicht mitgegeben |

- Beurteilung und Freigabe gehen in einem Vorgang in die Datenbank: alles oder nichts.
- Wird eine abgeschlossene Beurteilung wieder Entwurf, kommt ihr Stand jetzt immer in den Versionsverlauf.
- Protokoll wie bisher: `review_reshared` oder `share_with_employee`, mit Begründung und Zahl der Änderungen.
- Datenbankregeln unverändert, geprüft mit den eingespielten Regeln und mit dem Regel-Vorschlag.

**Mitbehoben im Vergleich alt und neu:** Eine geänderte Zielerreichung zeigte zusätzlich „Weitere Angaben geändert“, und bei
alten Unterlagen zählten Vorgabewerte des Bogens als Änderung. An der Sicherung gezählt (nur Zahlen): Von 49 abgeschlossenen
Beurteilungen löst unverändertes Abschließen noch bei einer eine Frage aus; dort ergibt die Neuberechnung einen anderen
GPS als gespeichert, die Liste nennt genau das.

**Grenzen:** Der Versionsverlauf fasst 15 Einträge. Wird eine wieder geöffnete Beurteilung mehr als 15 Mal geändert als
Entwurf gespeichert, fällt die abgeschlossene Fassung heraus und die App fragt nicht mehr. Das Gleiche gilt für Entwürfe,
deren abgeschlossener Stand schon vor dieser Änderung nicht im Verlauf stand. Die App verschickt keine E-Mail.

**Tests:** `recompletion.test.ts` (10), Ergänzung in `reviewChanges.test.ts`, `tests/web/aenderung-begruenden.spec.mjs` (8).

**Geprüft (22.12.2026):** `npm run check` ohne Fehler (339 Rechen- und Texttests grün, 4 übersprungen); 490 Browser-Tests der
neuen App grün, 1 übersprungen; 184 Tests der bisherigen App grün, zwei davon erst in der Wiederholung ohne Last
(`audit:261`, `zugaenge:38`, je dreimal wiederholt); Schutzbereich unverändert; Platz-Prüfung gegen die Sicherung bestanden.
`bogen-fuehrung:10` war auch am Stand davor rot: Vorjahr und Zielvereinbarung kommen kurz nach dem Öffnen nach und schieben
die Seite. Wer genau davor im Inhaltsverzeichnis klickt, landet etwas zu hoch. Der Test wartet jetzt das Nachladen ab
(sechsmal grün), die Anzeige selbst ist unverändert.

**Produktion (22.12.2026):** Freigabe des Auftraggebers, Deploy `dpl_3wmyj7iHk7t6i4z5Et9r5quweVf9` von Commit `cbddb91`,
Status READY, auf nw-performance-next.vercel.app. Lesend geprüft: Seiten erreichbar, das neue Fenster ist ausgeliefert, KI
ohne Anmeldung abgewiesen, keine Laufzeitfehler. Mit einem echten Konto nicht ausprobiert. Zurücknehmen: in Vercel auf
`dpl_738T1cozQYSbbYVeZp7rnZL66f8K` (Commit `58b98ca`) zurückgehen; Beurteilungen, Begründungen und Freigaben bleiben erhalten,
der ältere Stand zeigt `changeNote` nicht an und bietet bei einer Änderung aus der ersten Freigabe einen Knopf
„Fassung öffnen“ ohne Inhalt.

## Seite „Übergabe“: Unterlagen für das Personalsystem vorbereiten (22.12.2026, freigegeben: „Seite Übergabe bauen“)

Entwurf mit Begründung: `UEBERGABE.md`. **Keine neuen Felder, keine neue Sammlung, keine Unterlage wird geändert.** Die
Seite liest nur, merkt sich keinen Stand und sendet nichts. Bisherige App und Datenbankregeln unverändert.

**Schalter:** `NEXT_PUBLIC_NW_UEBERGABE=on` (Ein- und Ausschalten heißt neu veröffentlichen), Standard aus. Ohne Schalter gibt
es keinen Verweis (Werkzeug-Karten, Seitenleiste, Suche, KI-Assistent), und `/hr/uebergabe` sagt nur, dass die Seite nicht
freigeschaltet ist. Mit Schalter sieht sie nur HR.

**Was:** alle abgeschlossenen Beurteilungen, Zielvereinbarungen und Selbstreflexionen mit „Bereit“ oder „Es fehlt etwas“
samt Grund, Hinweise zum Nachsehen, getrennt davon Unterlagen, die es nur als PDF gibt. Je Unterlage eine Vorschau. „Datei
erstellen“ lädt die bereiten Unterlagen der Auswahl (Jahr, Art) als Tabelle für Excel oder als JSON herunter.

**Regeln** (`domain/handover.ts`, `domain/handover.test.ts`):

- Eine Person wird nur über ihre Firmen-Adresse erkannt. Fehlt sie, ist sie fremd oder mehrfach vergeben, ist nichts bereit.
- Kennung und Version je Unterlage. Die Version ist ein Prüfwert über den Inhalt: erneut gespeichert ohne Änderung oder nur am
  Bonus geändert heißt gleiche Version, geänderter Inhalt heißt neue Version.
- **Schutz:** feste Liste erlaubter Felder, nie ein ganzes Objekt. Geplanter Bonus, Auszahlung, Sonderaufstockung samt
  Begründung, Feedback an die Führungskraft, Antworten auf die Fragen zur Zusammenarbeit, Notizen, Verlauf und Zugangscodes
  stehen weder in der Vorschau noch in den Dateien. Eigene Tests prüfen das im Rechenkern und im Browser an der
  heruntergeladenen Datei. Steht „Sonderaufstockung“ in einem Freitext, sperrt das die Unterlage; andere Wörter zu Geld
  geben einen Hinweis.
- Der Gesamtwert wird übergeben, wie er gespeichert ist; weicht die Neuberechnung ab, steht ein Hinweis dabei.
- **Korrektur vom 22.12.2026 („Anzeige korrigieren“):** Eine Beurteilung ist erst bereit, wenn die Person genau diese
  Fassung lesen kann (`isReleased` und `reviewChanges` wie beim erneuten Freigeben). Nicht freigegeben, Freigabe
  zurückgenommen oder danach geändert heißt „Es fehlt etwas“ mit Grund und nicht in der Datei. Vorher war „nicht
  freigegeben“ nur ein Hinweis, eine spätere Änderung fiel gar nicht auf. Keine neuen Felder, es wird nichts geschrieben.

**Grenzen:** Kein gespeicherter Übergabe-Stand („übergeben“, „angekommen“), keine automatische Übertragung und keine
Zuordnung zu Feldern des Personalsystems. Freitexte kann die App nicht vollständig beurteilen, deshalb die Vorschau.

**Zählung gegen die Sicherung vom 08.12.2026 (nur Zahlen):** 126 abgeschlossene digitale Unterlagen, davon 114 bereit. Es
fehlt etwas bei 12: mehrere Unterlagen derselben Art im selben Jahr (7), keine Adresse (3), Gewichte nicht 100 % (2), kein
Ziel (1); eine davon hat zwei Gründe. Dazu 9 Unterlagen nur als PDF. Die Zählung hat keine Unterlage verändert.
Mit der Freigabe-Regel sind es 67 bereite (53 Selbstreflexionen, 14 Zielvereinbarungen, keine Beurteilung) und 59 mit
fehlenden Angaben: An diesem Tag war noch keine Beurteilung freigegeben (49).

**Geprüft (22.12.2026):** neue App 494 Browser-Tests grün, 1 bewusst übersprungen; 355 Rechen- und Texttests; Schutzbereich
unverändert; Platz-Prüfung gegen die Sicherung ohne Abweichung. Nach dem vollständigen Lauf kamen noch die Angaben zur
Unterlage (Stelle, Führungskraft, Datum) in die Excel-Tabelle; danach liefen die Tests dieser Seite und alle Rechentests
erneut. Bisherige App 184 Tests: zwei waren rot und schwankten auch ohne Last, beide wegen des Tests selbst (`audit`: Name
des Knopfs wechselt nach 120 ms von „Löschen“ zu „Entfernen“; `zugaenge`: Datensatz gelesen, bevor der Server ihn bestätigt
hat). Beide Tests warten jetzt richtig und waren sechsmal hintereinander grün; `index.html` ist unverändert. Mit einem echten
Konto ist die Seite nicht ausprobiert.

**Geprüft nach der Freigabe-Regel (22.12.2026):** neue App 495 Browser-Tests, davon zwei erst im zweiten Anlauf grün, und 356
Rechen- und Texttests; bisherige App 184 von 184; Schutzbereich unverändert; Platz-Prüfung gegen die Sicherung ohne
Abweichung. Die zwei Tests hatten nichts mit dieser Seite zu tun und waren zu schnell für die App: `besitzer-beurteilung` T10
klickte auf „Abmelden“, während noch gespeichert wurde (die App fragt dann richtig nach), `klick-pruefung` K10 drückte Escape,
bevor das Fenster den Fokus hatte. Beide warten jetzt darauf und waren unter Last zehnmal hintereinander grün.

**Produktion (22.12.2026):** Freigabe des Auftraggebers („Deploy mit Übergabe an“), Schalter `NEXT_PUBLIC_NW_UEBERGABE=on` in
Production gesetzt, Deploy `dpl_CpEBLYN5zNtBdmpoJZ8qoaVVXCCN` von Commit `831693d`, Status READY, auf
nw-performance-next.vercel.app. Lesend geprüft: Seiten erreichbar, Schalter im ausgelieferten Stand an, KI ohne Anmeldung
abgewiesen, keine Laufzeitfehler. Nur ausschalten: Variable in Vercel löschen und neu veröffentlichen. Zurücknehmen: in Vercel
auf `dpl_3wmyj7iHk7t6i4z5Et9r5quweVf9` (Commit `cbddb91`) zurückgehen; Daten sind in beiden Fällen nicht betroffen.

**Produktion mit Freigabe-Regel (23.12.2026):** Freigabe des Auftraggebers („Deploy in Produktion“), Deploy
`dpl_ELwHwptknUic8HtuuiNtSsJfbJfd` von Commit `b8272f5`, Status READY, auf nw-performance-next.vercel.app. Lesend geprüft:
Seiten erreichbar, Schalter an und neue Regel im ausgelieferten Stand, KI ohne Anmeldung abgewiesen, keine Laufzeitfehler.
Mit einem echten Konto nicht ausprobiert. Zurücknehmen: in Vercel auf `dpl_CpEBLYN5zNtBdmpoJZ8qoaVVXCCN` (Commit `831693d`)
zurückgehen; Daten sind nicht betroffen.

## Zugriffsregeln Stufe 1c fertig vorbereitet (23.12.2026)

Auftrag: „Regeldatei fertig machen“. **Eingespielt ist nichts**, das macht der Auftraggeber in der Firebase-Konsole. An
beiden Apps, am Datenmodell und an den Daten ändert sich dadurch nichts.

- `tests/rules/vorschlag-1c.rules`: Die Regel für „Teilen mit mir beenden“ ist nachgetragen, wortgleich mit der
  eingespielten Stufe 1b. Eine Ausnahme in `allowedAccounts` gilt nur noch, wenn das Feld `email` zur Adresse des Kontos
  passt (auch in Stufe 2 und 2b). Die Apps schreiben diese Sammlung nicht, Ausnahmen legt nur HR in der Konsole an.
- `tests/rules/pruefen.mjs`: neue direkte Anfragen zum Beenden des Teilens, zu ähnlich geschriebenen Adressen und zu
  allen übrigen Sammlungen mit unbestätigten und fremden Konten.
- `tests/web/stufe-1c.spec.mjs` und `tests/e2e/stufe-1c.spec.mjs`: die Umstellung selbst (altes Konto ohne Bestätigung,
  bestätigte Konten, Mitarbeiter-Link). Neuer Befehl `npm run test:web:1c`.

**Geprüft unter Stufe 1c (Emulator, erfundene Daten):** 112 direkte Anfragen wie erwartet; bisherige App 184 Tests grün, 2
bewusst übersprungen; neue App (gleicher Code wie in Produktion) 490 Tests grün, 1 bewusst übersprungen, 8 rot. Die acht
brauchen eine Regel, die es erst ab Stufe 2 gibt: Kommentare (6), ein Dokument je Zugangs-Link (1), Sperre für fremde
Unterlagen (1). Gegenprobe mit den eingespielten Regeln: die ersten sieben sind dort genauso rot, der achte war dort schon
übersprungen. Diese acht laufen jetzt nur ab Stufe 2 (`erstAbStufe2` in `tests/web/helpers.mjs`), also weiter in
`npm run test:web`.

**Üblicher voller Lauf danach (23.12.2026):** neue App unter Stufe 2 495 Browser-Tests grün, 4 bewusst übersprungen (drei davon
laufen nur unter 1c); direkte Anfragen unter Stufe 2 und 2b wie erwartet; bisherige App 184 von 184; Rechen- und Texttests
grün; Schutzbereich unverändert; Platz-Prüfung (Selbsttest) bestanden.

## Januar-Paket: „Noch nicht bewertet“, Gesprächstermin, Alle Personen (24.12.2026, freigegeben: „Januar-Paket bauen“)

Beschreibung und Regeln: `JANUAR-PAKET.md`. Drei Schalter, Standard aus, nur neue App:
`NEXT_PUBLIC_NW_NICHT_BEWERTET`, `NEXT_PUBLIC_NW_GESPRAECHSTERMIN`, `NEXT_PUBLIC_NW_ALLE_PERSONEN` (`data/januaryFlags.ts`).

**Datenmodell, eine Ergänzung:** `ratedLevels` (optional) in `teamAppraisals`, nur bei Beurteilungen.

- Inhalt: Liste der Kompetenzen, bei denen jemand eine Stufe gewählt hat (`core:fach`, `lead:…`).
- Geschrieben wird es beim Speichern des Beurteilungsbogens, von der Person, die speichert, und nur bei Beurteilungen, die mit
  eingeschaltetem Schalter neu angelegt wurden. Bestehende Unterlagen bekommen es nie nachträglich.
- `coreScores`, `leaderScores` und alle Kennzahlen bleiben unverändert (nicht gewählt zählt wie bisher als 3).
- Nicht in der freigegebenen Fassung (`sharedSnapshot`) und nicht im Vergleich „Was wurde geändert“.
- Der Vermerk, wer was eingetragen hat (`appraisalAuthors`), nennt auch eine bewusst gewählte 3.
- Die geltenden Zugriffsregeln und Stufe 1c und 2 lassen das Feld zu, eine Regeländerung ist nicht nötig.

Gesprächstermin und „Alle Personen“ lesen nur vorhandene Felder und schreiben nichts.

**Neue Adresse:** `/hr/personen` mit `jahr`, `fk`, `schritt`, `nur=ueberfaellig`. Bestehende Adressen sind unverändert.

**Umsetzung:** `domain/ratedLevels.ts`, `domain/myMeeting.ts`, `domain/peopleOverview.ts` (je mit Tests),
`features/hr/PeopleScreen.tsx`, `features/common/MeetingWhen.tsx`. Die Plaketten für Stand und Gespräch liegen jetzt in
`features/common/StatusChips.tsx` und werden von „Mein Team“ und „Alle Personen“ gemeinsam benutzt (unverändert herausgelöst).

**Browser-Tests:** `noch-nicht-bewertet.spec.mjs`, `gespraechstermin.spec.mjs`, `alle-personen.spec.mjs`, grün unter den heute
geltenden Regeln, unter Stufe 1c und unter Stufe 2.

**Produktion (25.12.2026):** Freigabe des Auftraggebers („Ja“ auf die Frage nach der Veröffentlichung mit allen drei Schaltern).
Stand `191b27f`, die drei Schalter in Production auf `on`. Nach dem Ausrollen: Schalter im ausgelieferten Programm geprüft,
Hauptseiten antworten, keine Konsolen- und keine Laufzeitfehler. Nicht mit einem echten Konto geprüft. Rückweg: Schalter
löschen und neu veröffentlichen, oder zurück auf den Stand `b8272f5`.
