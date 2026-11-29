# Konzept: „Mein Bereich“ – eigene Selbstreflexionen und Beurteilungen sehen

Stand 29.11.2026. Anlass: Wer selbst beurteilt wird, kommt über „Meine Selbstreflexion“ direkt in einen leeren Bogen
für das laufende Jahr. Die Selbstreflexion des Vorjahres ist nirgends zu finden. Dazu der Wunsch der Inhaber: Die
beurteilte Person soll auch die Beurteilung des Vorjahres sehen können.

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

## 3. So sieht es aus

Der Menüpunkt „Meine Selbstreflexion“ wird zu „Mein Bereich“ (gleiche Stelle im Menü, gleiches Lesezeichen).

```
Mein Bereich                                                    Julia Beispiel

┌─ Jetzt dran ───────────────────────────────────────────────────────────────┐
│ Selbstreflexion 2026                                                        │
│ Noch nicht begonnen. Dauert etwa 20 Minuten, du kannst jederzeit            │
│ unterbrechen.                                  [ Selbstreflexion starten ]  │
└─────────────────────────────────────────────────────────────────────────────┘

2026  (laufendes Jahr)
  Selbstreflexion     Noch nicht begonnen                    Starten
  Beurteilung         Noch nicht freigegeben                 –
  Zielvereinbarung    Noch nicht freigegeben                 –

2025
  Selbstreflexion     Abgeschickt am 12.01.2026              Ansehen · PDF
  Beurteilung         Freigegeben am 03.02.2026              Ansehen · PDF
  Zielvereinbarung    Freigegeben am 03.02.2026              Ansehen · PDF
```

Regeln der Ansicht:

- **Oben steht immer genau ein nächster Schritt** für das laufende Jahr: „starten“, „weiter ausfüllen“ oder
  „Abgeschickt am …“. Nie ein leerer Bogen ohne Erklärung.
- **Darunter eine Zeile je Jahr und Unterlage,** neuestes Jahr oben. Jahre ohne jede Unterlage erscheinen nicht.
- **Status der Selbstreflexion:** Noch nicht begonnen · Entwurf (zuletzt gespeichert am …) · Abgeschickt am ….
  Im laufenden Jahr lässt sich Abgeschicktes ändern und erneut abschicken (wie seit dem 28.11.2026). Frühere Jahre
  sind nur zum Lesen, mit PDF.
- **Status von Beurteilung und Zielvereinbarung:** „Noch nicht freigegeben“ oder „Freigegeben am …“. Ob es einen
  Entwurf gibt, verrät die Ansicht nicht. Freigegebenes ist nur zum Lesen, mit PDF und dem Knopf „Gelesen und
  besprochen“.
- **Gezeigt wird die freigegebene Fassung** (der Schnappschuss vom Zeitpunkt der Freigabe), nicht ein späterer
  Arbeitsstand der Führungskraft.
- **Das Jahr** kommt aus derselben Zuordnung wie in der Team-Übersicht (Beurteilungsjahr Juli bis Juni). Führungskraft
  und Mitarbeiter sehen dieselbe Unterlage unter demselben Jahr.

Für Führungskräfte entsteht damit eine klare Trennung im Menü: **Team-Übersicht** = die, die ich beurteile.
**Mein Bereich** = ich selbst.

## 4. Wie die richtigen Daten zur richtigen Person kommen

Das ist der Teil, an dem es schiefgehen kann. Deshalb gilt: lieber nichts zeigen als das Falsche.

| Unterlage | Zeigt „Mein Bereich“, wenn … | Warum das sicher ist |
|---|---|---|
| Selbstreflexion über den Menüpunkt | sie von genau diesem Konto angelegt wurde (`createdByUid`) | fester Schlüssel, kein Abgleich nötig |
| Selbstreflexion über den Link | die E-Mail im Mitarbeiter-Eintrag gleich der **bestätigten** E-Mail des Kontos ist **und** diese Adresse an keinem anderen Eintrag mit anderem Namen steht | die Adresse ist bestätigt (seit 28.11.2026 möglich); doppelt vergebene Adressen werden nicht geraten, sondern HR gemeldet |
| Beurteilung, Zielvereinbarung | die Führungskraft oder HR sie **aktiv freigegeben** hat und die beim Freigeben festgehaltene Adresse gleich der bestätigten E-Mail des Kontos ist | beim Freigeben sieht die Führungskraft, an welche Adresse sie freigibt; die Adresse wird mit der Freigabe gespeichert und ändert sich nicht still |

Dazu:

- **Nie nach Namen zuordnen.** 17 Namen kommen mehrfach vor.
- **Mehrere Fassungen im selben Jahr** (7 Fälle) werden nicht still zusammengelegt. „Mein Bereich“ zeigt die
  abgeschickte Fassung; gibt es mehrere, alle mit Datum und Status, damit nichts verschwindet.
- **Vor dem Einschalten räumt HR auf:** Liste „E-Mail fehlt“ (43) und „E-Mail mehrfach vergeben“ (8). Die Liste baue
  ich in die HR-Ansicht ein.
- **Die 7 Selbstreflexionen ohne Konto** lassen sich niemandem sicher zuordnen. Sie bleiben, wie sie sind. Damit keine
  neuen entstehen, führt „Mein Bereich“ ohne Anmeldung zur Anmeldung bzw. zum Hinweis „Du hast einen Link von deiner
  Führungskraft bekommen? Dann öffne bitte den Link.“
- **Bestehende Daten werden nicht verändert.** Neu sind nur optionale Felder (Kenntnisnahme „Gelesen am …“).

## 5. Die Beurteilung des Vorjahres sichtbar machen (Wunsch der Inhaber)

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

## 6. Voraussetzungen

1. **Datenbankregeln Stufe 2.** Heute kann jede Anmeldung alle Unterlagen lesen (Befund X2 im Auditbericht). Solange
   das so ist, wäre „nur Freigegebenes sehen“ eine reine Anzeige-Regel. Stufe 2 muss vorher oder zusammen kommen.
2. **Bestätigte E-Mail-Adressen** (seit 28.11.2026 in der App, Regeln Stufe 1c).
3. **Betriebsrat und Datenschutz:** Ein Mitarbeiterzugang zu Beurteilungen kann mitbestimmungspflichtig sein
   (Deutschland und Italien). Bitte vor dem Einschalten klären.

## 7. Umsetzung in drei Schritten (jeweils eigener Branch, hinter Schalter, einzeln abnehmbar)

| Schritt | Inhalt | Braucht | Nutzen |
|---|---|---|---|
| **A** | „Mein Bereich“ für angemeldete Personen: Übersicht der eigenen Selbstreflexionen aller Jahre, nächster Schritt für das laufende Jahr, Vorjahre zum Lesen mit PDF | nichts Neues an Daten oder Regeln | behebt sofort, was dir aufgefallen ist |
| **B** | Selbstreflexionen über den Link dem Konto zuordnen (bestätigte, eindeutige Adresse); HR-Liste „E-Mail fehlt / mehrfach“ | bestätigte Adressen | vollständige eigene Historie |
| **C** | Beurteilung und Zielvereinbarung in „Mein Bereich“: Freigabe einschalten, Sammel-Freigabe für HR, Lese-Ansicht, „Gelesen und besprochen“ | Regeln Stufe 2, Klärung Betriebsrat/Datenschutz | Wunsch der Inhaber |

Tests je Schritt, auch Gegenproben: „sieht keine Unterlage einer anderen Person“, „sieht Ungeteiltes nicht“, „doppelt
vergebene Adresse zeigt nichts“, „Vorjahr ist nur lesbar“, „Jahr stimmt mit der Team-Übersicht überein“.

## 8. Entscheidungen, die ich von dir brauche

1. **Ein Menüpunkt „Mein Bereich“** (Empfehlung) oder zwei getrennte Punkte „Meine Selbstreflexion“ und
   „Meine Beurteilungen“?
2. **Freigabe der Beurteilungen:** aktiv durch die Führungskraft plus Sammel-Freigabe durch HR (Empfehlung), oder
   automatisch sichtbar, sobald eine Beurteilung abgeschlossen ist?
3. **Was sieht die Person von der Beurteilung:** den ganzen Bogen einschließlich Bonus, oder ohne bestimmte Teile?
4. **Mitarbeiter ohne Firmen-Adresse** (43 ohne E-Mail): PDF von der Führungskraft (Empfehlung), oder Konto mit
   privater Adresse als von HR freigegebene Ausnahme?
