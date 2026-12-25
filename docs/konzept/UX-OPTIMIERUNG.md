# Gezielte UX/UI-Optimierung der neuen App (Auftrag vom 03.12.2026)

Kein Redesign. Farben, Schrift, Radien und Bausteine bleiben, wie sie sind. Keine neue Abhängigkeit, keine Änderung
an Daten, Rechten, Berechnungen oder Server. Grundlage der Analyse: alle Hauptseiten im Emulator mit Testdaten,
am Rechner (1440 px) und am Handy (390 px), als Führungskraft, Mitarbeiter und HR.

Aufwand und Risiko: klein, mittel, groß. Stand: erledigt (mit Datum) oder offen.

## Priorisierte Liste

| Nr. | Problem | Seite | Verbesserung | Nutzen | Aufwand | Risiko | Stand |
|---|---|---|---|---|---|---|---|
| 1 | Kennzahlen und KI-Kachel standen über den Aufgaben. Die Seite wirkte wie eine Zahlensammlung. | Start | Reihenfolge: Begrüßung mit Hauptaktion, dann „Jetzt dran“, erst danach Kennzahlen, KI-Kachel, Ablauf, Bereiche. | Der nächste Schritt ist ohne Scrollen sichtbar. | klein | klein | erledigt 03.12. |
| 2 | Die Begrüßung sagte nur „Das steht für dich an“, ohne Zahl. | Start | Unter dem Namen steht die Zahl der offenen Punkte oder „Im Moment steht nichts für dich an“. | Stand auf einen Blick. | klein | klein | erledigt 03.12. |
| 3 | Die KI-Kachel war farbig hinterlegt und damit auffälliger als die Aufgaben. | Start | Weiße Karte wie die Bereichs-Kacheln, unter den Aufgaben. | KI bleibt erreichbar, drängt sich nicht vor. | klein | klein | erledigt 03.12. |
| 4 | Bei vielen Mitarbeitern keine Möglichkeit, nur die Fälle mit Handlungsbedarf zu sehen. | Mein Team | Filter mit Zahlen: Alle, Bei mir offen, Wartet auf Mitarbeiter, Fertig. Ab 8 Personen zusätzlich ein Suchfeld (Name oder Position). Nur Anzeige; die Kennzahlen zählen weiter das ganze Team. | Mit 50 bis 300 Personen bleibt die Übersicht bedienbar. | mittel | klein | erledigt 03.12. |
| 5 | Nach „Entwurf speichern“ in Beurteilung und Zielvereinbarung verschwand die Bestätigung nach wenigen Sekunden. Danach war nicht erkennbar, ob gespeichert ist. | Beurteilung, Zielvereinbarung | In der unteren Leiste steht dauerhaft „Entwurf gespeichert · Uhrzeit“, bis wieder etwas geändert wird (dann wie bisher „Nicht gespeicherte Änderungen“). | Sicherheit beim Arbeiten an langen Bögen. | klein | klein | erledigt 03.12. |
| 6 | Unterlagen und Kontoeinstellungen gingen optisch ineinander über. | Mein Bereich | Zwei beschriftete Abschnitte: „Meine Unterlagen“ und „Konto und Anmeldung“, mit mehr Abstand. Kein eigener Menüpunkt, weil das die Wege verlängern würde. | Klare Trennung ohne Umbau. | klein | klein | erledigt 03.12. |
| 7 | Links, die wie Knöpfe aussehen, waren an fünf Stellen von Hand gebaut, mit drei verschiedenen Höhen. | Start, Mein Team, Mein Bereich | Eine gemeinsame Quelle (`linkButton` im Button-Baustein). | Einheitliche Knöpfe, weniger Pflege. | klein | klein | erledigt 03.12. |
| 8 | Am Handy brachen die Titel der Kennzahl-Kacheln mitten im Wort um; der Filter lief zweizeilig. | Start, Mein Team (Handy) | Silbentrennung statt hartem Umbruch, Symbol am Handy ausgeblendet, Filter einzeilig mit seitlichem Wischen. | Lesbarkeit am Handy. | klein | klein | erledigt 03.12. |
| 9 | Karten lagen flach auf dem Hintergrund. | alle | Vorhandener leichter Schatten (`shadow-card`) auf allen Karten. | Ruhigere Tiefe, bessere Trennung. | klein | klein | erledigt 03.12. |
| 10 | Am Handy stehen unter Mein Team Jahr, Werkzeuge und vier Kacheln vor dem ersten Mitarbeiter. | Mein Team (Handy) | Kacheln am Handy einklappbar oder unter die Liste. Umgesetzt: einklappbar, darüber eine Kurzzeile mit denselben Zahlen (U17). | Schneller bei den Personen. | klein | klein | erledigt 04.12. |
| 11 | In der Tabelle wiederholt sich die Plakette „Offen“ sehr oft. | Mein Team | Offene Stände ohne Plakette, nur mit der Aktion („Beginnen“). Braucht Anpassung mehrerer Tests. | Weniger Wiederholung, Blick fällt auf das Erledigte und das Nächste. | mittel | mittel | offen, Entscheidung nötig |
| 12 | Kopfzeile der Tabelle scrollt weg. | Mein Team | Feste Kopfzeile. Technisch erst möglich, wenn die Tabelle nicht mehr seitlich scrollt. | Orientierung in langen Listen. | mittel | mittel | offen |
| 13 | Ab etwa 100 Personen wird die Seite lang. | Mein Team | Seitenweise laden oder Gruppierung nach Stand. | Geschwindigkeit und Übersicht. | mittel | mittel | offen, erst mit echten Teamgrößen prüfen |
| 14 | Zwei Hinweistexte über und unter der Tabelle sagen fast dasselbe. | Mein Team | Den unteren Text streichen. Ein Test stützt sich darauf. | Weniger Text. | klein | klein | offen |
| 15 | Der Hinweis auf übernommene Inhalte aus der Selbstreflexion hat drei Formen (Kasten bei den Zielen, Zeile bei Stärken und Entwicklung, Fließtext bei den Wünschen). | Beurteilung | Eine einheitliche Kennzeichnung „Aus der Selbstreflexion“. | Klarheit, was vom Mitarbeiter stammt. | mittel | klein | umgesetzt am 21.12.2026 mit UX-BEREICHE U13 |
| 16 | Darstellung des GPS im Ergebnis-Kasten. | Beurteilung | Geprüft, keine Änderung: Die Zahl erscheint erst, wenn etwas eingeschätzt ist; darunter stehen WAS und WIE und ein Link zur Erklärung. | | | | geprüft |
| 17 | Menü: Reihenfolge und Trennung nach Rolle. | Navigation | Geprüft, keine Änderung: Start, Mein Bereich, Mein Team, HR-Punkte, Wissen. Die Stelle ist im Menü und im Wegweiser immer markiert. Gruppentitel brächten bei fünf bis sieben Punkten keinen Vorteil. | | | | geprüft |

## Geprüft und unverändert gelassen

- Bögen: Wahl „Alles auf einer Seite“ oder „Schritt für Schritt“, Inhaltsleiste rechts, Fortschritt am Handy. Am
  03.12. neu gebaut, bleibt.
- Dialoge, Menüs, Tooltips, leere Zustände, Fehlermeldungen: kommen bereits aus je einem Baustein.
- Glas-Effekt: nur an der unteren Leiste der Bögen (leicht durchscheinend), sonst nirgends.

## Befunde des Auftraggebers vom 03.12.2026 (aufgenommen, noch nicht nachgestellt)

Wortlaut des Auftraggebers, nur sortiert und mit Art der Änderung versehen. „Darstellung“ heißt: nur Anzeige und
Texte. „Ablauf“ heißt: Die Bedienung ändert sich, gespeicherte Daten und Rechte nicht. „Rückfrage“ heißt: berührt
Speichern, Status oder echte Daten und wird erst nach Entscheidung des Auftraggebers geändert.
Alle Punkte: Stand offen.

### Kritisch

| Nr. | Befund | Seite | Art |
|---|---|---|---|
| K1 | Eine abgeschlossene Beurteilung lässt sich weiter bearbeiten: alle Felder sind offen, unten stehen „Entwurf speichern“ und „Abschließen“. | Beurteilung | Ablauf, Rückfrage zur Lösung (Vorschlag: abgeschlossen öffnet nur lesbar, Bearbeiten erst nach „Wieder öffnen“) |
| K2 | In der Kalibrierung sind Stufe 1 und Stufe 3 nach dem Kürzen gleich: beide „Erfüllt die Erwa…“, bei Stufe 1 fehlt das „nicht“. | Kalibrierung | Darstellung |
| K3 | Für dieselbe Skala gibt es drei verschiedene Namen (Wissen / Auswertungen / Gehaltsrunde), mal „Stufe“, mal „Note“. | Wissen, Auswertungen, Gehaltsrunde | Darstellung (Texte in drei Sprachen) |
| K4 | Der Zurück-Knopf des Browsers springt aus der Zielvereinbarungs-Ansicht zur Startseite statt zu „Mein Bereich“. | Mein Bereich | Ablauf |
| K5 | Gehaltsrunde: speichert sich beim Tippen von selbst, ohne Rückgängig und ohne „Gespeichert“-Hinweis. | Gehaltsrunde | Hinweis: Darstellung. Rückgängig oder Speichern per Knopf: Rückfrage |
| K6 | Gehaltsrunde: Eingabefelder sind nicht von festen Werten zu unterscheiden, Zahlen roh („100000“) neben formatierten („100.000 €“). | Gehaltsrunde | Darstellung |
| K7 | Widersprüchlicher Stand: Selbstreflexion „Entwurf“, aber nächster Schritt „Alles erledigt“. | Mein Team | Darstellung (die Regel dahinter bleibt: Nach abgeschlossener Beurteilung wird keine Selbstreflexion nachgefordert) |
| K8 | Im Bogen steht „Inhalt siehst du nach dem Abschicken“, darunter werden trotzdem Zitate aus der Selbstreflexion gezeigt. | Beurteilung | Zuerst prüfen: Wird ein Entwurf angezeigt, ist das ein Fehler im Sichtschutz und wird sofort behoben |

### Bedienung

| Nr. | Befund | Seite | Art |
|---|---|---|---|
| B9 | Die Seitentour öffnet sich auf jeder neuen Seite als Fenster mitten im Bild, auch auf leeren Seiten („Schritt 1 von 1“). | Rundgang | Ablauf |
| B10 | Das Tour-Fenster springt zwischen den Schritten an eine andere Stelle, die Knöpfe wandern mit. | Rundgang | Darstellung |
| B11 | Mein Team: „Beginnen“ steht sechsmal in drei Zeilen, überall graues „Offen“, kein klarer Hauptschritt. | Mein Team | Darstellung (entspricht Punkt 11 oben, damit entschieden) |
| B12 | Mein Bereich: „Ansehen“ und „› Ziele ansehen“ in einer Zeile, „Weiter ausfüllen“ doppelt (Banner und Zeile). | Mein Bereich | Darstellung |
| B13 | Der Hinweistext steht über und unter der Tabelle doppelt, am Handy ist er falsch („Rechts steht je Person…“). | Mein Team | Darstellung (entspricht Punkt 14 oben) |
| B14 | Die Startseite wiederholt in „Bereiche“ nur die Navigation der Seitenleiste. | Start | Darstellung |
| B15 | Die HR-Seite ist ein sehr langer Schlauch: Kennzahlen, rund 20 Führungskräfte, Freigabe und Unterlagen untereinander. | HR | Darstellung (Reiter oder Abschnitte) |
| B16 | „Jahr 2026 abschließen“ sieht aus wie ein normaler Knopf, obwohl die Aktion folgenreich ist. | HR | Darstellung |
| B17 | Berichtslinien: drei gestapelte Knöpfe pro Zeile (Teilen / Neu zuordnen / Korrigieren), die Spalte „Letzter Wechsel“ ist leer. | HR, Zuordnung | Darstellung |
| B18 | Das Aktionen-Menü in Mein Team hat elf Einträge und mischt Status, Navigation und Löschen. | Mein Team | Darstellung (gruppieren, nichts entfernen) |
| B19 | „WAS / WIE im Schnitt“ versteht ohne Erklärung niemand. | Auswertungen, Kalibrierung | Darstellung |
| B20 | Der Geschäftsjahr-Umschalter ist je Seite anders (2025+2026 / „Alle Jahre“ / nur 2026 / gar keiner). | mehrere | Darstellung, Jahres-Zuordnung bleibt unberührt |
| B21 | Im Jahr 2026 steht plötzlich „Zielvereinbarung 2027“, das verwirrt. | Mein Team | Darstellung (erklären, Zuordnung bleibt) |
| B22 | KI-Assistent: „Meine Unterlagen mitsenden“ ist standardmäßig eingeschaltet. | KI-Assistent | Ablauf (Vorgabe aus) |
| B23 | Kompetenz-Radar: lange Liste mit Häkchen ohne Suchfeld. | Auswertungen | Darstellung |

### Design

| Nr. | Befund | Seite | Art |
|---|---|---|---|
| D24 | Textwände bei Zielen: Aufzählungen und Zeilenumbrüche gehen verloren, alles läuft als ein Absatz. | Ziele, Lese-Ansicht | Darstellung |
| D25 | Namen in unterschiedlichen Formaten („Krasteva, Pavlina“, „a.secchi“, „Alessia“, „Ohne Namen“, „–“). | mehrere | Anzeige vereinheitlichen: Darstellung. Echte Namen korrigieren: nur HR, Rückfrage |
| D26 | „Donato Andrisani“ steht zweimal als Führungskraft in der HR-Übersicht. | HR | Zuerst Ursache prüfen (zwei Konten oder Anzeige). Daten zusammenführen: Rückfrage |
| D27 | Textfelder im Bogen schneiden den Inhalt ab und brauchen eigenes Scrollen. | Bögen | Darstellung |
| D28 | „Selbsteinschätzung: 3“ steht pro Kompetenz doppelt (als Chip und als Beschriftung). | Beurteilung | Darstellung |
| D29 | Die Karte „Hinweise“ in der Kalibrierung ist halb leer, unten auf den Seiten bleibt viel Leerraum. | Kalibrierung | Darstellung |
| D30 | „Sicherung erstellen“ ist ein Knopf zwischen lauter Links und wirkt fehl am Platz. | HR | Darstellung |
| D31 | Der aufklappbare Pfeil bei „Ziele ansehen“ ist ein Textzeichen statt eines sauberen Icons. | Mein Bereich | Darstellung |
| D32 | Der Papierkorb ist in jeder Zeile immer sichtbar (Unterlagen, Gehaltsrunde). | HR, Gehaltsrunde | Darstellung (ins Zeilen-Menü, Funktion bleibt) |
| D33 | GPS-Farben uneinheitlich: mal blau/gelb, in der Gehaltsrunde grün/rot. | mehrere | Darstellung |
| D34 | Schwacher Kontrast beim gelblichen GPS-Chip („2,45“) und beim blassen Knopf „0 Beurteilungen freigeben“. | mehrere | Darstellung (WCAG AA) |
| D35 | Positionsbezeichnungen in der Gehaltsrunde werden abgeschnitten („Head of Product- & Sustainab…“). | Gehaltsrunde | Darstellung |

### Vorgeschlagene Reihenfolge

1. Paket Kritisch ohne Rückfrage: K8 (zuerst, möglicher Sichtschutz-Fehler), K2, K7, K4, K3, K6.
2. Paket Mein Team und Mein Bereich: B11, B13, B18, B21, B12, D31.
3. Paket Bögen: D27, D28, D24, K1 nach Entscheidung.
4. Paket HR und Gehaltsrunde: B15, B16, B17, D30, D32, D35, D33, D34, K5 nach Entscheidung.
5. Paket Rest: B9, B10, B14, B19, B20, B22, B23, D29, D25, D26.

## Stand der Umsetzung (03.12.2026)

Alle Änderungen betreffen nur die Darstellungsschicht. Fingerprint „Schutzbereich unverändert“, Platz-Prüfung (Selbsttest)
bestanden. Kein Feld, keine Berechnung, keine Route, kein Schlüssel im Browser-Speicher wurde geändert.

| Punkt | Stand | Commit | Anmerkung |
|---|---|---|---|
| 1 Abgeschlossene Beurteilung im Lesemodus | erledigt | b355a1b, d545cec | „Bearbeiten“ öffnet den Bogen bewusst; gesperrtes Jahr bleibt gesperrt |
| 2 Kalibrierung: Stufen nicht gekürzt | erledigt | 0ced0c6 | |
| 3 Eine Bezeichnung für die Skala („Stufe“) | erledigt | 0ced0c6 | Gehaltsrunde ausgenommen |
| 4 Zurück aus der Ziel-Ansicht führt zu „Mein Bereich“ | erledigt | 0bba568 | |
| 5, 6 Gehaltsrunde | übersprungen | – | laut Auftraggeber |
| 7 Nächster Schritt passt zum Stand | erledigt | 7ac15c2 | nur Anzeige, Regel unverändert |
| 8 Hinweis und Inhalt der Selbstreflexion stimmen | erledigt | b355a1b | |
| 9 Rundgang nur als Hinweis, nie mit einem Schritt | erledigt | 75c847c | Schlüssel `nw_web_tour_seen` unverändert |
| 10 Rundgang-Karte an festen Plätzen | erledigt | 75c847c | |
| 11 Mein Team: ein Hauptschritt je Person | erledigt | b7de563 | |
| 12 Mein Bereich: eine Zeile, „Weiter ausfüllen“ nur einmal | erledigt, braucht Blick | 164f179 | Der Link in der Zeile ist entfallen (Banner bleibt). Einzeln rücknehmbar |
| 13 Hinweistext einmal und je Layout | erledigt | b7de563 | |
| 14 Startseite ohne doppelte Bereiche | erledigt | b02b9dc | am Handy bleiben sie (dort gibt es keine Seitenleiste) |
| 15 HR-Seite mit Sprungmarken | erledigt | 75634c2 | Reiter wären ein größerer Umbau |
| 16 „Jahr abschließen“ als folgenreiche Aktion | erledigt | 75634c2 | |
| 17 Berichtslinien: ein Hauptknopf und Menü | erledigt | 57c0371 | |
| 18 Aktionen-Menü in Gruppen | erledigt | 4b63b71 | nichts entfernt |
| 19 WAS und WIE erklärt | erledigt | 0d106d6 | |
| 20 Jahres-Umschalter | geprüft, unverändert | – | überall derselbe Baustein `YearBar`; die Unterschiede kommen aus den Daten der Seite |
| 21 „Zielvereinbarung 2027“ | erledigt | b7de563 | Spalte heißt „Ziele für 2027 (Folgejahr)“. Nur Text |
| 22 KI: Unterlagen mitsenden | nur berichtet | – | Vorgabe ist „an“. Vorschlag: so lassen, weil die KI sonst den Stand nicht kennt; der Schalter steht sichtbar am Eingabefeld |
| 23 Kompetenz-Radar mit Suche | erledigt | fbf30f8 | ab fünf Personen |
| 24 Zeilenumbrüche in Zielen | erledigt | 164f179, 95f9588 | |
| 25 Namen einheitlich anzeigen | teilweise | b02b9dc | Anzeige aus einer Quelle. Gespeicherte Namen („Nachname, Vorname“) bleiben, wie sie sind: Entscheidung nötig |
| 26 Name doppelt in der HR-Übersicht | Ursache berichtet | 75634c2 | Zwei verschiedene Konten (uid) mit demselben Namen. Nichts zusammengeführt; die Adresse steht jetzt darunter |
| 27 Textfelder wachsen mit | erledigt | 6ce4132 | |
| 28 Selbsteinschätzung nicht doppelt | erledigt | 6ce4132 | |
| 29 Hinweise-Karte nicht halb leer | erledigt | 0d106d6 | |
| 30 „Sicherung erstellen“ als Zeile | erledigt | 75634c2 | |
| 31 Pfeil als Icon | erledigt | 164f179 | |
| 32 Papierkorb erst bei Zeiger oder Fokus | erledigt | 75634c2 | am Handy bleibt er sichtbar; Gehaltsrunde ausgenommen |
| 33 GPS-Farben einheitlich | erledigt | b88d347 | Gehaltsrunde ausgenommen |
| 34 Kontrast, Grund statt blassem Knopf | erledigt | b88d347, 75634c2 | |
| 35 Gehaltsrunde | übersprungen | – | laut Auftraggeber |

### Nachträge vom 03.12.2026

- **PDF als Unterlage für die Personalakte** (Commit 95f9588): Der Druck der Lese-Ansicht hat Briefkopf mit Logo,
  Stammangaben (Mitarbeiter:in, Stelle, Führungskraft, Jahr, Gesprächsdatum, Stand), Unterschriftsfelder, Seitenzahl
  und den Vermerk „Vertraulich“. Der Browser schlägt als Dateinamen Art, Jahr und Person vor. Der PDF-Knopf im Bogen
  ist nie ausgegraut; ohne gespeicherten Stand sagt er, was fehlt.
- **KI-Assistent sichtbarer und mit Wissen über den Stand**: Knopf unten rechts auf jeder Seite, Eintrag in der
  Seitenleiste hervorgehoben, Kachel direkt unter der Begrüßung. Im Fenster steht „Das steht bei dir an“ mit Links und
  der Frage „Was muss ich als Nächstes tun?“. Mit der Frage geht der Stand als Text mit (eigene Selbstreflexion, je
  Person im Team: Selbstreflexion, Beurteilung, Gespräch, Zielvereinbarung, nächster Schritt), gelesen mit den Rechten
  der Person und über dieselbe Zuordnung wie „Mein Team“ (`web/src/domain/kiStatus.ts`). Namen werden wie bisher vor
  dem Senden ersetzt. Der Server-Teil der KI ist unverändert.

### Nachträge vom 04.12.2026

- **„Mit Führungsverantwortung“ vorbelegt**: Hat die Person ein Team (Mitarbeiter-Einträge, die ihrem Konto gehören,
  gezählt wie unter „Mein Team“), ist der Schalter in einer neuen Selbstreflexion und in einer neuen Beurteilung schon
  eingeschaltet. Er bleibt abschaltbar. Gespeicherte Bögen werden nie still geändert: Dort steht nur ein Hinweis mit
  dem Knopf „Einschalten“. Nur gelesen wird zusätzlich (`web/src/data/leads.ts`); kein neues Feld, die Berechnung ist
  unverändert. Per Mitarbeiter-Link (ohne Konto) bleibt alles wie bisher.
- **Work-Life-Balance mit beschriebenen Stufen**: Statt „1 = sehr schlecht, 5 = sehr gut“ stehen fünf ausgeschriebene
  Stufen unter der Frage (de/en/it), die gewählte ist markiert. Gespeichert bleibt die Zahl 1 bis 5 im Feld
  `feedbackQ7`; Lese-Ansicht, Seitenleiste und PDF zeigen Zahl und Beschreibung. Die bisherige App ist unverändert.
