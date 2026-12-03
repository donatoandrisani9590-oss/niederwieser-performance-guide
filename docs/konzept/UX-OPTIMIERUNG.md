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
| 10 | Am Handy stehen unter Mein Team Jahr, Werkzeuge und vier Kacheln vor dem ersten Mitarbeiter. | Mein Team (Handy) | Kacheln am Handy einklappbar oder unter die Liste. | Schneller bei den Personen. | klein | klein | offen |
| 11 | In der Tabelle wiederholt sich die Plakette „Offen“ sehr oft. | Mein Team | Offene Stände ohne Plakette, nur mit der Aktion („Beginnen“). Braucht Anpassung mehrerer Tests. | Weniger Wiederholung, Blick fällt auf das Erledigte und das Nächste. | mittel | mittel | offen, Entscheidung nötig |
| 12 | Kopfzeile der Tabelle scrollt weg. | Mein Team | Feste Kopfzeile. Technisch erst möglich, wenn die Tabelle nicht mehr seitlich scrollt. | Orientierung in langen Listen. | mittel | mittel | offen |
| 13 | Ab etwa 100 Personen wird die Seite lang. | Mein Team | Seitenweise laden oder Gruppierung nach Stand. | Geschwindigkeit und Übersicht. | mittel | mittel | offen, erst mit echten Teamgrößen prüfen |
| 14 | Zwei Hinweistexte über und unter der Tabelle sagen fast dasselbe. | Mein Team | Den unteren Text streichen. Ein Test stützt sich darauf. | Weniger Text. | klein | klein | offen |
| 15 | Der Hinweis auf übernommene Inhalte aus der Selbstreflexion hat drei Formen (Kasten bei den Zielen, Zeile bei Stärken und Entwicklung, Fließtext bei den Wünschen). | Beurteilung | Eine einheitliche Kennzeichnung „Aus der Selbstreflexion“. | Klarheit, was vom Mitarbeiter stammt. | mittel | klein | offen |
| 16 | Darstellung des GPS im Ergebnis-Kasten. | Beurteilung | Geprüft, keine Änderung: Die Zahl erscheint erst, wenn etwas eingeschätzt ist; darunter stehen WAS und WIE und ein Link zur Erklärung. | | | | geprüft |
| 17 | Menü: Reihenfolge und Trennung nach Rolle. | Navigation | Geprüft, keine Änderung: Start, Mein Bereich, Mein Team, HR-Punkte, Wissen. Die Stelle ist im Menü und im Wegweiser immer markiert. Gruppentitel brächten bei fünf bis sieben Punkten keinen Vorteil. | | | | geprüft |

## Geprüft und unverändert gelassen

- Bögen: Wahl „Alles auf einer Seite“ oder „Schritt für Schritt“, Inhaltsleiste rechts, Fortschritt am Handy. Am
  03.12. neu gebaut, bleibt.
- Dialoge, Menüs, Tooltips, leere Zustände, Fehlermeldungen: kommen bereits aus je einem Baustein.
- Glas-Effekt: nur an der unteren Leiste der Bögen (leicht durchscheinend), sonst nirgends.
