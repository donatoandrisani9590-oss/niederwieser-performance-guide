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

## 9. Entscheidungen, die ich von dir brauche

1. **Ein Menüpunkt „Mein Bereich“** (Empfehlung) oder zwei getrennte Punkte „Meine Selbstreflexion“ und
   „Meine Beurteilungen“?
2. **Wann wird etwas sichtbar?** Empfehlung: Die **Zielvereinbarung** ist sichtbar, sobald sie abgeschlossen ist
   (gemeinsam vereinbart). Die **Beurteilung** erst nach aktiver Freigabe durch die Führungskraft, für das Vorjahr mit
   Sammel-Freigabe durch HR. Oder soll beides automatisch bzw. beides nur nach Freigabe sichtbar sein?
3. **Was sieht die Person:** die ganze Beurteilung einschließlich Bonus, oder ohne bestimmte Teile? Und bei den
   Zielen: mit dem vereinbarten Bonus-Betrag (in „Mein Bereich“, nie in der Selbstreflexion) oder ohne?
4. **Mitarbeiter ohne Firmen-Adresse** (43 ohne E-Mail): PDF von der Führungskraft (Empfehlung), oder Konto mit
   privater Adresse als von HR freigegebene Ausnahme?
