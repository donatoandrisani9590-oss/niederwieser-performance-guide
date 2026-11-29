# Konzept: „Mein Bereich“ – Ziele, Selbstreflexion und Beurteilung aus Sicht der beurteilten Person

Stand 29.11.2026. Anlass: Wer selbst beurteilt wird, kommt über „Meine Selbstreflexion“ direkt in einen leeren Bogen
für das laufende Jahr. Die Selbstreflexion des Vorjahres ist nirgends zu finden. Dazu der Wunsch der Inhaber: Die
beurteilte Person soll auch die Beurteilung des Vorjahres sehen können. Ergänzt am 29.11.2026: Wer Ziele für das
laufende Jahr vereinbart hat, soll sie sehen und per Knopf in die Selbstreflexion übernehmen können, um selbst
einzuschätzen, wo die Ziele stehen.

Dieses Konzept verfeinert Phase 2 aus `ROLLEN-UND-FREIGABEN.md` (Abschnitt 5 und 6). Umgesetzt ist davon noch nichts.

## 1. Was heute passiert (geprüft am Code und an Zählungen aus der Sicherung vom 08.11.2026)

- **Menüpunkt „Meine Selbstreflexion“** öffnet immer den Bogen des laufenden Beurteilungsjahres. Gibt es dafür noch
  nichts, ist der Bogen leer. Frühere Jahre lädt die App an dieser Stelle nie.
- **Es gibt zwei Wege zu einer Selbstreflexion,** und sie hängen an verschiedenen Schlüsseln:
  - über den Menüpunkt, angemeldet: gehört zum Konto (Feld `createdByUid`);
  - über den Link der Führungskraft: gehört zum Mitarbeiter-Eintrag im Team der Führungskraft (`employeeId`).
- **Beurteilungen und Zielvereinbarungen** hängen nur am Mitarbeiter-Eintrag. Eine Verbindung zum Konto der
  beurteilten Person gibt es nicht, außer über die E-Mail-Adresse im Mitarbeiter-Eintrag.
- **„Mit Mitarbeiter teilen“** ist gebaut und getestet, aber ausgeschaltet (Schalter `shareWithEmployee`). Geteilt
  wurde bisher nichts.

Zahlen, die für die richtige Zuordnung zählen:

| Befund | Zahl |
|---|---|
| Mitarbeiter-Einträge | 110 |
| davon ohne E-Mail-Adresse | 43 |
| E-Mail-Adressen, die an mehr als einem Eintrag stehen | 8 (19 Einträge) |
| Konten | 31 |
| Konten, die auch als Mitarbeiter geführt sind (gleiche Adresse) | 14, davon 11 mit eigenem Team |
| Abgeschlossene Beurteilungen 2025 | 47, je Mitarbeiter genau eine |
| davon: Mitarbeiter hat ein Konto / hat E-Mail, aber kein Konto / hat keine E-Mail | 10 / 23 / 14 |
| Selbstreflexionen über den Menüpunkt | 21, davon 7 ohne Konto angelegt (nicht mehr auffindbar) |
| Zielvereinbarungen 2026, digital | 34 für 33 Mitarbeiter (20 abgeschlossen, 14 Entwurf), 20 mit Bonus-Betrag |
| Zielvereinbarungen 2026, nur als PDF | 7 |
| Selbstreflexionen mit von Hand eingetragenen Zielen / ohne Ziele | 27 / 56 |
| Mitarbeiter mit mehr als einer Selbstreflexion im selben Jahr | 7 |

Daraus folgt: Eine Zuordnung „nach Name“ oder „irgendeine passende E-Mail“ würde falsche Daten zeigen. Die Zuordnung
muss eindeutig und nachvollziehbar sein (Abschnitt 4).

## 2. Die Idee in einem Satz

Ein Menüpunkt **„Mein Bereich“** zeigt je Beurteilungsjahr dieselben drei Dinge, die die Führungskraft in der
Team-Übersicht für ihre Mitarbeiter sieht, nur für mich selbst: **meine Selbstreflexion · meine Beurteilung · meine
Zielvereinbarung**.

Warum ein Menüpunkt statt zwei („Meine Selbstreflexion“ und „Meine Beurteilungen“): Die drei Unterlagen gehören zu
einem Jahr und zu einem Gespräch. Wer nach „2025“ sucht, findet alles an einer Stelle. Zwei Menüpunkte würden dasselbe
Jahr an zwei Orten zeigen.

## 3. Der Jahreskreis: alles greift ineinander

Jedes Jahr läuft derselbe Kreis. „Mein Bereich“ zeigt der beurteilten Person jeden Schritt, die Team-Übersicht zeigt
der Führungskraft denselben Schritt für ihr Team.

| Wann | Schritt | Beurteilte Person (Mein Bereich) | Führungskraft (Team-Übersicht) |
|---|---|---|---|
| Jahresanfang | Zielvereinbarung für das Jahr | sieht ihre Ziele, sobald die Vereinbarung abgeschlossen ist | erstellt und schließt ab (wie heute) |
| unterjährig | Ziele im Blick | „Meine Ziele 2026“ jederzeit lesbar | wie heute |
| Herbst/Winter | Selbstreflexion | **übernimmt die Ziele per Knopf** und schätzt je Ziel selbst ein | lädt ein, sieht den Stand (wie heute) |
| danach | Beurteilung | – | übernimmt dieselben Ziele (gibt es schon) und sieht die Selbsteinschätzung je Ziel daneben (gibt es schon) |
| Gespräch | Ergebnis | sieht die freigegebene Beurteilung, bestätigt „Gelesen und besprochen“ | gibt frei, markiert „Gespräch geführt“ |
| danach | Zielvereinbarung für das Folgejahr | der Kreis beginnt neu | |

Der neue Knopf schließt die Lücke in der Mitte: Heute tippt die Person ihre Ziele in der Selbstreflexion von Hand ab
(27 von 83) oder lässt sie weg (56 von 83). Die Führungskraft vergleicht dann Ziele, die anders heißen als in der
Vereinbarung.

### Ziele in die Selbstreflexion übernehmen

- **Wo:** im Abschnitt „Ziele“ der Selbstreflexion, als Kasten über der Tabelle:
  „Für 2026 hast du mit deiner Führungskraft 4 Ziele vereinbart. **[ Ziele übernehmen ]**“.
  Derselbe Kasten, den die Führungskraft im Beurteilungsbogen schon kennt.
- **Wann der Knopf erscheint:** nur, wenn es für **dasselbe Jahr** wie die Selbstreflexion eine **abgeschlossene**
  digitale Zielvereinbarung dieser Person gibt. Bei einem Entwurf erscheint er nicht (14 Fälle), bei einem PDF steht
  dort „Deine Zielvereinbarung liegt als PDF vor“ mit dem Link zum Ansehen (7 Fälle).
- **Was übernommen wird:** Bezeichnung, Gewichtung und Messgröße jedes Ziels. **Nicht** der Bonus-Betrag und nichts,
  was die Führungskraft später in der Beurteilung einträgt. Die Zielerreichung bleibt leer, genau die schätzt die
  Person selbst ein.
- **Nichts wird still überschrieben:** Ist die Ziel-Tabelle noch unberührt, werden die Ziele direkt eingetragen.
  Stehen schon eigene Einträge darin, fragt die App: „Ersetzen“, „Dazunehmen“ oder „Abbrechen“.
- **Übernommene Ziele bleiben erkennbar:** Bezeichnung und Gewichtung sind gesperrt (sie stammen aus der
  Vereinbarung), Zielerreichung und Kommentar sind frei. Eigene zusätzliche Ziele lassen sich weiter anlegen.
  So stehen später im Beurteilungsbogen Selbsteinschätzung und Einschätzung der Führungskraft Ziel für Ziel
  nebeneinander.
- **Ändert sich die Vereinbarung danach,** zeigt der Kasten: „Deine Zielvereinbarung wurde am … geändert. Neu
  übernehmen?“ Bereits eingetragene Einschätzungen bleiben bei den Zielen erhalten, die es weiter gibt.
- **Die Rechnung bleibt, wie sie ist.** Übernommene Ziele zählen in der Selbstreflexion nach denselben Regeln wie von
  Hand eingetragene.

## 4. So sieht es aus

Der Menüpunkt „Meine Selbstreflexion“ wird zu „Mein Bereich“ (gleiche Stelle im Menü, gleiches Lesezeichen).

```
Mein Bereich                                                    Julia Beispiel

┌─ Jetzt dran ───────────────────────────────────────────────────────────────┐
│ Selbstreflexion 2026                                                        │
│ Noch nicht begonnen. Dauert etwa 20 Minuten, du kannst jederzeit            │
│ unterbrechen.                                  [ Selbstreflexion starten ]  │
└─────────────────────────────────────────────────────────────────────────────┘

2026  (laufendes Jahr)
  Meine Ziele         4 Ziele, vereinbart am 03.02.2026      Ansehen · PDF
  Selbstreflexion     Noch nicht begonnen                    Starten
  Beurteilung         Noch nicht freigegeben                 –

2025
  Meine Ziele         5 Ziele, vereinbart am 14.02.2025      Ansehen · PDF
  Selbstreflexion     Abgeschickt am 12.01.2026              Ansehen · PDF
  Beurteilung         Freigegeben am 03.02.2026              Ansehen · PDF
```

Die Reihenfolge je Jahr folgt dem Ablauf: erst die Ziele des Jahres, dann die Selbstreflexion, dann die Beurteilung.
Die Zielvereinbarung steht unter dem Jahr, **für das** die Ziele gelten (wie in den Daten gespeichert).

Regeln der Ansicht:

- **Oben steht immer genau ein nächster Schritt** für das laufende Jahr: „starten“, „weiter ausfüllen“ oder
  „Abgeschickt am …“. Nie ein leerer Bogen ohne Erklärung.
- **Darunter eine Zeile je Jahr und Unterlage,** neuestes Jahr oben. Jahre ohne jede Unterlage erscheinen nicht.
- **Status der Selbstreflexion:** Noch nicht begonnen · Entwurf (zuletzt gespeichert am …) · Abgeschickt am ….
  Im laufenden Jahr lässt sich Abgeschicktes ändern und erneut abschicken (wie seit dem 28.11.2026). Frühere Jahre
  sind nur zum Lesen, mit PDF.
- **Status der Ziele:** „Noch keine Zielvereinbarung“ oder „n Ziele, vereinbart am …“. Sichtbar, sobald die
  Zielvereinbarung abgeschlossen ist (Vorschlag, siehe Entscheidung 2): Ziele werden gemeinsam vereinbart, die Person
  kennt sie ohnehin.
- **Status der Beurteilung:** „Noch nicht freigegeben“ oder „Freigegeben am …“. Ob es einen Entwurf gibt, verrät die
  Ansicht nicht. Freigegebenes ist nur zum Lesen, mit PDF und dem Knopf „Gelesen und besprochen“.
- **Gezeigt wird die freigegebene Fassung** (der Schnappschuss vom Zeitpunkt der Freigabe), nicht ein späterer
  Arbeitsstand der Führungskraft.
- **Das Jahr** kommt aus derselben Zuordnung wie in der Team-Übersicht (Beurteilungsjahr Juli bis Juni). Führungskraft
  und Mitarbeiter sehen dieselbe Unterlage unter demselben Jahr.

Für Führungskräfte entsteht damit eine klare Trennung im Menü: **Team-Übersicht** = die, die ich beurteile.
**Mein Bereich** = ich selbst.

## 5. Wie die richtigen Daten zur richtigen Person kommen

Das ist der Teil, an dem es schiefgehen kann. Deshalb gilt: lieber nichts zeigen als das Falsche.

| Unterlage | Zeigt „Mein Bereich“, wenn … | Warum das sicher ist |
|---|---|---|
| Selbstreflexion über den Menüpunkt | sie von genau diesem Konto angelegt wurde (`createdByUid`) | fester Schlüssel, kein Abgleich nötig |
| Selbstreflexion über den Link | die E-Mail im Mitarbeiter-Eintrag gleich der **bestätigten** E-Mail des Kontos ist **und** diese Adresse an keinem anderen Eintrag mit anderem Namen steht | die Adresse ist bestätigt (seit 28.11.2026 möglich); doppelt vergebene Adressen werden nicht geraten, sondern HR gemeldet |
| Beurteilung | die Führungskraft oder HR sie **aktiv freigegeben** hat und die beim Freigeben festgehaltene Adresse gleich der bestätigten E-Mail des Kontos ist | beim Freigeben sieht die Führungskraft, an welche Adresse sie freigibt; die Adresse wird mit der Freigabe gespeichert und ändert sich nicht still |
| Zielvereinbarung | sie **abgeschlossen** ist und zum selben Mitarbeiter-Eintrag gehört wie oben (bestätigte, eindeutige Adresse) | gleiche Zuordnung wie bei der Selbstreflexion über den Link; Entwürfe bleiben unsichtbar |
| Ziele im Selbstreflexions-Link (ohne Konto) | der Link zu genau diesem Mitarbeiter-Eintrag gehört | der Link ist schon heute an einen Eintrag gebunden; gelesen werden nur Bezeichnung, Gewichtung und Messgröße, kein Bonus |

Dazu:

- **Nie nach Namen zuordnen.** 17 Namen kommen mehrfach vor.
- **Mehrere Fassungen im selben Jahr** (7 Fälle) werden nicht still zusammengelegt. „Mein Bereich“ zeigt die
  abgeschickte Fassung; gibt es mehrere, alle mit Datum und Status, damit nichts verschwindet.
- **Vor dem Einschalten räumt HR auf:** Liste „E-Mail fehlt“ (43) und „E-Mail mehrfach vergeben“ (8). Die Liste baue
  ich in die HR-Ansicht ein.
- **Die 7 Selbstreflexionen ohne Konto** lassen sich niemandem sicher zuordnen. Sie bleiben, wie sie sind. Damit keine
  neuen entstehen, führt „Mein Bereich“ ohne Anmeldung zur Anmeldung bzw. zum Hinweis „Du hast einen Link von deiner
  Führungskraft bekommen? Dann öffne bitte den Link.“
- **Bestehende Daten werden nicht verändert.** Neu sind nur optionale Felder (Kenntnisnahme „Gelesen am …“, Herkunft
  eines übernommenen Ziels, kleiner Ziel-Auszug für den Link).

## 6. Die Beurteilung des Vorjahres sichtbar machen (Wunsch der Inhaber)

Bisherige Entscheidung (23.11.2026): Sichtbar wird ein Ergebnis erst, wenn die Führungskraft es aktiv teilt. Das
passt zum Wunsch, braucht aber für das Vorjahr einen praktikablen Weg, sonst müssten 47 Beurteilungen einzeln
freigegeben werden:

- **Sammel-Freigabe für HR:** „Alle abgeschlossenen Beurteilungen 2025 freigeben“, mit Vorschau-Liste (wer bekommt
  was, an welche Adresse) und der Möglichkeit, einzelne auszunehmen. Jede Freigabe steht im Protokoll und lässt sich
  zurücknehmen.
- **Wer es dann sieht:** nur Personen mit Konto und bestätigter Adresse. Stand heute: 10 der 47 haben ein Konto,
  23 müssten sich einmal registrieren (Firmen-Adresse, Bestätigung per Link), 14 haben keine E-Mail-Adresse.
- **Mitarbeiter ohne E-Mail-Adresse** bekommen die Beurteilung wie bisher als PDF von der Führungskraft. Über den
  Selbstreflexions-Link zeige ich Beurteilungen bewusst nicht: Der Link wird per E-Mail verschickt und weitergeleitet,
  wer ihn hat, käme ohne Anmeldung an die Beurteilung.

## 7. Voraussetzungen

1. **Datenbankregeln Stufe 2.** Heute kann jede Anmeldung alle Unterlagen lesen (Befund X2 im Auditbericht). Solange
   das so ist, wäre „nur Freigegebenes sehen“ eine reine Anzeige-Regel. Stufe 2 muss vorher oder zusammen kommen.
   Für die Ziele im Selbstreflexions-Link legt die App beim Abschließen der Zielvereinbarung einen kleinen Auszug
   ohne Bonus ab, den genau dieser Link lesen darf. So muss der Link die Zielvereinbarung selbst nie lesen.
2. **Bestätigte E-Mail-Adressen** (seit 28.11.2026 in der App, Regeln Stufe 1c).
3. **Betriebsrat und Datenschutz:** Ein Mitarbeiterzugang zu Beurteilungen kann mitbestimmungspflichtig sein
   (Deutschland und Italien). Bitte vor dem Einschalten klären.

## 8. Umsetzung in vier Schritten (jeweils eigener Branch, hinter Schalter, einzeln abnehmbar)

| Schritt | Inhalt | Braucht | Nutzen |
|---|---|---|---|
| **A** | „Mein Bereich“ für angemeldete Personen: Übersicht der eigenen Selbstreflexionen aller Jahre, nächster Schritt für das laufende Jahr, Vorjahre zum Lesen mit PDF | nichts Neues an Daten oder Regeln | behebt sofort, was dir aufgefallen ist |
| **B** | Selbstreflexionen über den Link dem Konto zuordnen (bestätigte, eindeutige Adresse); HR-Liste „E-Mail fehlt / mehrfach“ | bestätigte Adressen | vollständige eigene Historie |
| **C** | „Meine Ziele“ in „Mein Bereich“ und der Knopf „Ziele übernehmen“ in der Selbstreflexion (angemeldet und über den Link) | Schritt B; für den Link der Ziel-Auszug | Selbsteinschätzung je vereinbartem Ziel, Vergleich Ziel für Ziel |
| **D** | Beurteilung in „Mein Bereich“: Freigabe einschalten, Sammel-Freigabe für HR, Lese-Ansicht, „Gelesen und besprochen“ | Regeln Stufe 2, Klärung Betriebsrat/Datenschutz | Wunsch der Inhaber |

Tests je Schritt, auch Gegenproben: „sieht keine Unterlage einer anderen Person“, „sieht Ungeteiltes nicht“, „doppelt
vergebene Adresse zeigt nichts“, „Vorjahr ist nur lesbar“, „Jahr stimmt mit der Team-Übersicht überein“, „Ziele eines
anderen Jahres werden nicht angeboten“, „Entwurf der Zielvereinbarung wird nicht angeboten“, „Übernehmen überschreibt
nichts ohne Rückfrage“, „Bonus erscheint nicht in der Selbstreflexion“.

## 9. Entscheidungen

Getroffen am 29.11.2026:

- **Beurteilung:** sichtbar erst, wenn die Führungskraft sie **abgeschlossen und geteilt** hat. Die beurteilte Person
  sieht nie einen Entwurf und auch keinen Entwurfs-Status.
- **2025 gilt als geteilt:** Alle abgeschlossenen Beurteilungen 2025 werden einmalig freigegeben (Sammel-Freigabe durch
  HR mit Vorschau-Liste). Entwürfe (Stand der Sicherung: 16) bleiben unsichtbar, bis sie abgeschlossen sind.
- **E-Mail-Adressen:** erster Buchstabe des Vornamens, Punkt, Nachname, `@niederwiesergroup.com`.
- **Konten werden vorbereitet,** die Personen bekommen ihren Zugang zugeschickt (Abschnitt 10).
- **Selbstreflexion:** kann die Person aus eigenem Antrieb starten; die Führungskraft kann weiterhin einladen.
  Beides führt zu derselben Selbstreflexion (Abschnitt 11).

Noch offen:

1. **Ein Menüpunkt „Mein Bereich“** (Empfehlung) oder zwei getrennte Punkte?
2. **Bonus:** Sieht die Person in der freigegebenen Beurteilung und bei „Meine Ziele“ den Bonus-Betrag?
3. **Zielvereinbarung:** sichtbar, sobald abgeschlossen (Empfehlung), oder ebenfalls erst nach Teilen?

## 10. Zugänge für alle einrichten

### Was die Zahlen zur Adress-Regel sagen (Sicherung vom 08.11.2026)

| Befund | Zahl |
|---|---|
| Einträge mit Firmen-Adresse, die genau zur Regel und zum gespeicherten Namen passen | 37 von 63 |
| passen mit kleiner Abweichung (Umlaut, Doppelname, „Nachname Vorname“ gespeichert) | 8 |
| haben die Form `x.nachname`, passen aber **nicht** zum gespeicherten Namen (Rufname, Schreibweise) | 18 |
| Einträge ohne E-Mail, Adresse eindeutig ableitbar | 25 von 43 |
| Einträge ohne E-Mail, abgeleitete Adresse steht schon an einem anderen Eintrag (vermutlich dieselbe Person doppelt) | 14 |
| Einträge ohne E-Mail, nicht ableitbar (Name hat nur ein Wort) | 4 |
| Verschiedene Personen insgesamt (Adressen), davon schon mit Konto | rund 81, davon 19 |

Die Regel stimmt als Form. Aus dem **gespeicherten Namen** lässt sich die Adresse aber bei rund jedem vierten Eintrag
nicht sicher ableiten. Eine falsch abgeleitete Adresse würde die Unterlagen einer anderen Person zuordnen. Deshalb
macht die App Vorschläge und HR bestätigt sie; nichts wird blind eingetragen.

### Ablauf

1. **HR-Ansicht „Zugänge vorbereiten“:** Liste aller Mitarbeiter mit vorhandener oder vorgeschlagener Adresse.
   Markiert sind: „Vorschlag“, „Adresse steht schon an einem anderen Eintrag“, „nicht ableitbar“, „weicht von der
   Regel ab“. HR bestätigt oder korrigiert je Zeile; erst dann wird die Adresse im Mitarbeiter-Eintrag gespeichert.
2. **Konten anlegen:** Die App kann fremde Konten nicht selbst anlegen (das geht nur mit Administrator-Zugang zu
   Firebase). Die HR-Ansicht erzeugt deshalb eine Importdatei mit allen bestätigten Adressen ohne Konto. Du spielst
   sie einmal mit einem Befehl ein (`firebase auth:import`), die Konten gelten damit als bestätigt. Ich habe keinen
   Zugang zur echten Datenbank und lege dort nichts an.
3. **Zugang verschicken, ohne Passwörter zu verschicken:** HR klickt „Einladungen senden“. Jede Person bekommt von
   Firebase eine E-Mail mit einem Link, über den sie ihr eigenes Passwort festlegt. So kennt niemand außer der Person
   ihr Passwort, und nur wer das Postfach hat, kommt hinein.
4. **Sammel-Freigabe 2025** (siehe Entscheidungen).

### Zwingend vorher: Regeln Stufe 2

Heute zählt jedes Konto als Führungskraft und darf über direkte Anfragen alle Unterlagen lesen. Mit rund 80 Konten
für alle Mitarbeiter hätte jeder Mitarbeiter diesen Zugriff. Bevor die Konten angelegt werden, müssen die Regeln
Stufe 2 stehen: Jede Person liest nur ihre eigenen Unterlagen (Selbstreflexion, abgeschlossene Zielvereinbarung,
geteilte Beurteilung), Führungskräfte nur ihr Team. Ein Konto ohne eigenes Team sieht in der App nur „Mein Bereich“
und die Wissens-Seiten, keine Team-Übersicht und keine Kalibrierung.

## 11. Selbstreflexion: selbst starten oder eingeladen werden

- **Selbst starten:** in „Mein Bereich“ → „Selbstreflexion 2026 starten“. Gehört die bestätigte Adresse des Kontos
  zu genau einem Mitarbeiter-Eintrag, wird die Selbstreflexion direkt an diesen Eintrag gehängt. Die Führungskraft
  sieht sie sofort in ihrer Team-Übersicht („Entwurf“, später „Abgeschickt“), ohne dass die Person eine
  Führungskraft-Adresse eintippen muss.
- **Einladung der Führungskraft:** bleibt wie heute (Link kopieren, E-Mail, erinnern). Der Link führt auf dieselbe
  Selbstreflexion desselben Jahres. Es entsteht kein zweites Dokument, egal über welchen Weg die Person kommt.
- **Kein passender Mitarbeiter-Eintrag** (zum Beispiel jemand, der in keinem Team geführt wird): Es gilt der heutige
  Weg mit der Adresse der Führungskraft und Übernahme durch die Führungskraft.
- **Die Führungskraft sieht** in der Team-Übersicht, ob die Selbstreflexion eingeladen oder selbst gestartet wurde.

## 12. Reihenfolge der Umsetzung (ersetzt die Tabelle in Abschnitt 8, wo sie abweicht)

1. Audit-Stand zusammenführen (PR 7).
2. Regeln Stufe 2 mit Umbau der Abfragen und der Rolle „Mitarbeiter“ in der App.
3. „Mein Bereich“: eigene Selbstreflexionen aller Jahre, selbst starten mit direkter Zuordnung.
4. HR-Ansicht „Zugänge vorbereiten“, Importdatei, Einladungen.
5. „Meine Ziele“ und der Knopf „Ziele übernehmen“.
6. Beurteilung in „Mein Bereich“, Sammel-Freigabe 2025, „Gelesen und besprochen“.
7. Konten anlegen und einladen (du), danach einschalten.

## 13. Stand der Umsetzung (29.11.2026)

Entscheidungen vom 29.11.2026, zweite Runde: ein Menüpunkt „Mein Bereich“; der Bonus ist sichtbar; Zielvereinbarungen
2026 gelten als geteilt, sobald sie bestehen.

Gebaut auf dem Branch `claude/mein-bereich`, hinter dem Schalter `employeeArea` (standardmäßig aus), mit 16 Tests in
`tests/e2e/mein-bereich.spec.mjs`:

- **Übersicht je Jahr** mit „Jetzt dran“, Meine Ziele, Selbstreflexion, Beurteilung; am Handy untereinander.
- **Lese-Ansicht** für Ziele (mit Bonus) und für die freigegebene Fassung der Beurteilung, mit PDF und
  „Gelesen und besprochen“.
- **Zuordnung** wie in Abschnitt 5: bestätigte Adresse, eindeutiger Mitarbeiter-Eintrag, sonst Hinweis statt Daten.
  Entwürfe von Beurteilungen und Ungeteiltes werden gar nicht abgefragt.
- **Selbst starten:** Die Selbstreflexion hängt direkt am Mitarbeiter-Eintrag; der Einladungs-Link führt auf
  dasselbe Dokument.
- **Ziele übernehmen** in der Selbstreflexion (angemeldet und über den Link): nur abgeschlossene Vereinbarung
  desselben Jahres, ohne Bonus, Bezeichnung und Gewichtung gesperrt, nie stilles Überschreiben.

Bewusst so umgesetzt, bitte prüfen:

- **Zielvereinbarungen im Entwurf werden nicht gezeigt** (Stand der Sicherung: 14 Entwürfe für 2026). Sichtbar sind
  abgeschlossene Vereinbarungen und PDFs. Sollen auch Entwürfe sichtbar sein, ist das eine Zeile.
- **Über den Link** liest der Knopf „Ziele übernehmen“ die Zielvereinbarung direkt. Unter den strengeren Regeln
  (Stufe 1c) darf der Link das nicht; der Knopf bleibt dann ohne Fehlermeldung weg, bis der Ziel-Auszug aus
  Abschnitt 7 gebaut ist. Für angemeldete Personen funktioniert er unter allen Regel-Stufen.

Noch offen (Reihenfolge wie in Abschnitt 12): Regeln Stufe 2 mit der Rolle „Mitarbeiter“. Eingeschaltet wird erst
danach.

## 14. HR: „Zugänge vorbereiten“ und Sammel-Freigabe (29.11.2026)

Gebaut hinter dem Schalter `userAdmin` (standardmäßig aus), im HR Dashboard unter „Benutzer“ → „Zugänge
vorbereiten“, mit 3 Tests in `tests/e2e/zugaenge.spec.mjs`.

**Ablauf für HR, drei Schritte:**

1. **Adresse prüfen.** Je Mitarbeiter-Eintrag steht die hinterlegte Adresse oder, wenn sie fehlt, ein Vorschlag nach
   dem Firmenmuster (erster Buchstabe des Vornamens, Punkt, Nachname). Umlaute werden zu ae/oe/ue/ss. HR bestätigt
   jeden Vorschlag einzeln und kann ihn vorher ändern. Eine vorhandene Adresse wird nie überschrieben. Ist nur ein
   Namensteil hinterlegt, gibt es keinen Vorschlag.
2. **Konto anlegen.** Einzeln oder für alle bereiten Einträge auf einmal. Dabei wird noch keine E-Mail verschickt.
   Das Konto bekommt ein Zufallspasswort, das niemand kennt und das nirgends gespeichert wird.
3. **Einladung senden.** Die Person bekommt eine E-Mail mit einem Link und legt darüber ihr Passwort selbst fest.
   Gesendet wird nur an Konten, die HR hier angelegt hat; ein Konto, das es schon gab, bekommt keine ungefragte
   E-Mail (einzeln ist das möglich).

**Status je Eintrag:** E-Mail fehlt · Adresse mehrfach vergeben (dieselbe Adresse bei verschiedenen Personen, wird
mit Namen genannt, kein Konto möglich) · Keine Firmen-Adresse · Bereit · Konto vorhanden · Eingeladen am.

**Technik:** Kein Server und keine Importdatei nötig. Das Konto entsteht über eine zweite, getrennte
Anmelde-Instanz im Browser der HR-Person; deren eigene Anmeldung bleibt unberührt (im Test geprüft, auch nach
Neuladen). Die Einladung ist die Passwort-Mail des Anmeldedienstes. Ihr Wortlaut („Passwort zurücksetzen“) lässt
sich in der Firebase-Konsole unter Authentication → Templates anpassen, das sollte vor dem Versand geschehen.
Der Anbieter begrenzt neue Konten und Mails je Stunde; der Lauf bricht dann sauber ab und kann später fortgesetzt
werden.

**Sammel-Freigabe:** „Beurteilungen freigeben“ gibt alle abgeschlossenen Beurteilungen eines gewählten Jahres auf
einmal frei (vorbelegt ist das letzte Jahr vor dem laufenden). Entwürfe, schon Freigegebenes und ausdrücklich
Zurückgenommenes bleiben unberührt; ohne E-Mail-Adresse beim Mitarbeiter ist keine Freigabe möglich, die Zahl wird
vorher genannt. Jede Freigabe steht im Protokoll und lässt sich einzeln zurücknehmen.

**Neue, optionale Felder** (bestehende Felder unverändert): `teamMembers.accountExists`, `accountCreatedAt`,
`accountCreatedBy`, `accountInvitedAt`, `accountInvitedBy`. Protokoll-Aktionen `account_created`, `account_found`,
`account_invited`.

**Vor dem Einsatz mit echten Daten:** Regeln Stufe 2 (sonst könnten neue Konten mehr lesen als ihre eigenen
Unterlagen), Wortlaut der Einladungs-Mail anpassen, Betriebsrat und Datenschutz.

