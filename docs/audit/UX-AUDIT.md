# UI/UX-Audit (29.11.2026)

Auftrag: die ganze App aus Sicht von Gestaltung, Bedienung und Orientierung prüfen, Schwächen beheben, erneut
testen. Geprüft wurde im Browser gegen den Emulator mit Testdaten, als HR und als Führungskraft, in vier
Bildschirmgrößen. Geändert wurde nur die Darstellungsschicht; die Schutzbereich-Prüfung meldet „unverändert“.

## A. Gesamtbewertung vorher

Die App stand nach dem Redesign (Designsystem n.Org) und dem Funktions-Audit bereits auf gutem Stand: kein
waagrechtes Scrollen in vier Größen, sichtbarer Tastatur-Fokus auf allen geprüften Seiten, einheitliche Knöpfe,
Chips und Dialoge, ruhige Bewegung mit Rücksicht auf „Bewegung reduzieren“. Die Team-Übersicht mit Status-Matrix
war die stärkste Seite.

Die Schwächen lagen in der zweiten Reihe:

| Nr. | Befund | Wo | Schwere |
|---|---|---|---|
| U1 | In Bögen und Einzelansichten war **kein Menüpunkt markiert**, es gab keinen Wegweiser und keine Hauptüberschrift. Man sah nicht, wo man ist und wohin „Abbrechen“ führt. | Beurteilung, Zielvereinbarung, Selbstreflexion ansehen | hoch |
| U2 | **Seitenköpfe uneinheitlich**: fünf Seiten ohne Hauptüberschrift, der Fenstertitel war auf jeder Seite gleich. | Salary Review, Kompetenzen (drei Ebenen), Selbstreflexion, Anmeldung | mittel |
| U3 | **Anklickbare Flächen ohne Tastatur**: Karten und Zeilen, die nur mit der Maus auslösbar waren. | Kompetenzen, Ziel-Dashboard, Versionen, Kalibrierung, sortierbare Spalten (über 20 Stellen im Code) | hoch |
| U4 | **Dialog-Hintergrund 20 px zu tief**: Über dem abgedunkelten Bereich blieb ein heller Streifen, weil eine Abstands-Hilfe des Elterncontainers den Dialog verschob. | Termin planen und alle gleich gebauten Dialoge | mittel |
| U5 | Dialoge, die als Hintergrund plus Karte gebaut sind, hatten **keine Dialog-Rolle** und keinen Namen für Vorleseprogramme. | rund ein Dutzend Dialoge | mittel |
| U6 | **Zu kleine Trefflächen**: Text-Knöpfe in der Status-Matrix 14 px hoch, „Entfernen“ in der Gehaltsrunde 9 × 18 px und als graues × kaum erkennbar. | Team-Übersicht, Salary Review | mittel |
| U7 | Gesperrter Knopf in **Beige** statt im Systemstil. | Termin planen | gering |
| U8 | Reiter nur per Klick, kein Wechsel mit Pfeiltasten; kein Sprunglink am Seitenanfang. | HR Dashboard, ganze App | gering |
| U9 | **Das Menü rutscht kurz nach der Anmeldung**, weil Einträge nachgeladen werden. Ein Klick in genau diesem Moment trifft den Punkt darüber. | Seitenleiste | mittel, offen |
| U10 | Der Kopf des HR Dashboards und der Gehaltsrunde sitzt in einer Karte, auf den anderen Hauptseiten frei über dem Inhalt. | HR Dashboard, Salary Review | gering, offen |

## B. Durchgeführte Verbesserungen

| Befund | Änderung |
|---|---|
| U1 | Wegweiser (Brotkrumen) ab der zweiten Ebene, übergeordneter Menüpunkt bleibt markiert, der Name der Person ist die Hauptüberschrift des Bogens. |
| U2 | Je Seite genau eine Hauptüberschrift; Kompetenzen bekommen den Seitenkopf der anderen Hauptseiten; der Fenstertitel nennt die Seite („Team-Übersicht · Performance Manager · Niederwieser“). |
| U3 | Zentraler Helfer: Jede anklickbare Fläche ist per Tab erreichbar und löst mit Enter oder Leertaste aus, genau wie ein Klick. Wirkt an allen bestehenden Stellen und an künftigen. |
| U4 | Eine Regel für alle flächigen Einblendungen: kein Außenabstand. Der Hintergrund deckt wieder die ganze Fläche. |
| U5 | Zentraler Helfer: Dialog-Rolle, „modal“ und Name aus der Überschrift. Fokus hinein, Tab bleibt drin, Esc schließt, Fokus zurück zum Auslöser gab es schon und gilt jetzt nachweislich für alle. |
| U6 | Text-Knöpfe 24 px hoch, „Entfernen“ als 28-px-Knopf mit Symbol, Namen und rotem Hover. |
| U7 | Gesperrt heißt überall: gleiche Farbe, 45 % Deckkraft. |
| U8 | Pfeil links/rechts, Pos1 und Ende wechseln den Reiter; „Zum Inhalt springen“ als erstes Tab-Ziel. |

Aus dem Vergleich mit drei Open-Source-Projekten (`docs/benchmark/BENCHMARK.md`) kamen dazu:

- **HR: „Stand je Führungskraft“** im HR Dashboard: je Führungskraft die fertigen Selbstreflexionen, Beurteilungen
  und Zielvereinbarungen und die Namen, bei denen die Beurteilung noch offen ist. Die größte Lücke steht oben.
- **Gewichtungs-Balken mit Rest** im Zielbogen: „Rest: 30 %“ oder „20 % zu viel“, grün bei 100 %.

## C. Navigation und Orientierung

- **Drei Zeichen, die zusammenpassen:** markierter Menüpunkt (Hauptbereich), Wegweiser (Weg dorthin), Hauptüberschrift
  (worum es hier geht). Auf Hauptseiten genügen Menü und Überschrift, deshalb erscheint der Wegweiser erst ab der
  zweiten Ebene.
- **Wegweiser je Bereich:** Team-Übersicht › Beurteilung · Team-Übersicht › Zielvereinbarung · Team-Übersicht ›
  Selbstreflexion · HR Dashboard › Reiter · Kompetenzen › Bereich › Kompetenz · Mein Bereich › Meine Beurteilung 2025.
- **Kein Datenverlust durch den Wegweiser:** Er fragt bei ungespeichertem Bogen genauso nach wie die Seitenleiste.
- **Herkunft zählt:** Ein Bogen, den HR aus dem HR Dashboard öffnet, hängt am HR Dashboard; aus der Team-Übersicht
  geöffnet hängt er an der Team-Übersicht.
- **Sackgassen:** Jede Einzelansicht hat Wegweiser, „Zurück“ und einen markierten Menüpunkt. Jeder Dialog schließt
  mit Esc, mit dem ×-Knopf und mit Klick daneben.

Bewusst ohne Namen der Person im Wegweiser: Dafür müsste die Anzeige gespeicherte Bogen-Daten lesen, das wäre ein
Eingriff in den Schutzbereich. Der Name steht als Hauptüberschrift direkt darunter.

## D. Interaktionsdesign

- **Hover, Fokus, aktiv, gesperrt:** Im Hover-Test reagierten alle geprüften Knöpfe sichtbar; die wenigen Treffer
  ohne Reaktion waren ausgewählte Segmente und Filter (gewollt: Ausgewähltes hat keinen Hover).
- **Tooltips:** Fachbegriffe (GPS, WAS, WIE) öffnen per Maus und per Tastatur, bleiben im sichtbaren Bereich.
- **Einblendungen:** Zeilenmenü, Sprachmenü, Konto, HR-Copilot, Navigation am Handy und Dialoge lagen in allen
  geprüften Fällen vollständig im Bild; Esc schließt jede.
- **Rückmeldung:** Gewichtung reagiert beim Tippen (Balken, Rest), Sammel-Läufe zeigen den Fortschritt.
- **Bewegung:** unverändert sparsam; „Bewegung reduzieren“ schaltet sie ab.

## E. Design System

- Neuer Baustein `NwCrumbs` (Wegweiser); `NwPageHeader` jetzt auch auf der Kompetenzen-Seite.
- Drei zentrale Helfer statt Einzel-Lösungen: anklickbare Flächen per Tastatur, Dialog-Rolle und -Name, Reiter mit
  Pfeiltasten. Sie wirken auf bestehende und künftige Stellen.
- Regeln festgeschrieben: gesperrt = 45 % Deckkraft; Treffläche mindestens 24 px; flächige Einblendungen ohne
  Außenabstand.
- Keine neue Farbe, keine neue Schriftgröße, kein neuer Radius.

## F. Tests

| Was | Wie | Ergebnis |
|---|---|---|
| 22 Ansichten (9 Hauptseiten, 9 HR-Reiter, 4 als Führungskraft) × 4 Größen (1440, 1100, 820, 390 px) | Messung: Überlauf, Überschriften, Namen, Trefflächen, Tastaturzugang | kein Überlauf; Befunde U2, U3, U6 |
| Hover an bis zu 45 Knöpfen je Ansicht, Fokus an 28 Tab-Stopps je Ansicht | Vergleich der Darstellung vorher/nachher | sichtbarer Fokus überall |
| 20 tiefe Zustände (Bögen, Dialoge, Menüs, Tooltips, Handy-Navigation, Anmeldung) | Lage im Bild, Esc, Fokus, markierter Menüpunkt | Befunde U1, U4, U5 |
| Neue Tests `tests/e2e/ux.spec.mjs` (9) | Wegweiser, Nachfrage, Tastatur, Dialog, Sprunglink, Reiter, HR-Stand, Gewichtung | siehe Testlauf im PR |
| Gesamte Testreihe | Emulator, Testdaten | siehe Testlauf im PR |

Nicht im Browser geprüft: echte Touch-Geräte (nur Größe und Touch-Emulation), Vorleseprogramme (nur Rollen und
Namen), Safari und Firefox (nur Chromium), Druckansicht über die vorhandenen Tests hinaus.

## G. Offene Punkte

- **U9 Menü rutscht nach der Anmeldung.** Lösung: Menü erst zeigen, wenn Rolle und Team geladen sind (Platzhalter
  bis dahin). Das greift in die Lade-Reihenfolge ein und ist deshalb ein eigener Schritt.
- **U10 Seitenkopf im HR Dashboard und in der Gehaltsrunde** noch in einer Karte statt frei wie auf den anderen
  Hauptseiten.
- **Kopf der Bögen:** Logo, PDF-Knopf und die drei Aktionen stehen über dem eigentlichen Titel des Bogens. Aufräumen
  wäre sinnvoll, betrifft aber auch die Druckansicht.
- **Name der Person im Wegweiser** (siehe C) nur mit Freigabe.
- **Produktions-Kompetenzen** nutzen einen Amber-Ton für Symbol und Etikett; das Designsystem sieht kein Orange vor.
- **Befehlspalette / globale Suche** bewusst nicht gebaut: Für ein Werkzeug, das die meisten ein- bis zweimal im Jahr
  öffnen, bringt sie wenig; die Seitenleiste hat zehn Einträge.
- Einige ältere Bereiche (Kalibrierung, Radar, Versionen) nutzen noch eigene Karten statt der gemeinsamen Bausteine.

## Bewertung (1–10)

| Kriterium | vorher | nachher | Warum nicht 10 |
|---|---|---|---|
| Modernität des Designs | 8 | 8 | Ältere HR-Bereiche und der Kopf der Bögen wirken dichter als der Rest. |
| Visuelle Qualität | 8 | 8 | Zwei Seitenköpfe in Karten (U10), Amber in den Produktions-Kompetenzen. |
| Intuitivität | 7 | 8 | Der Kopf der Bögen hat drei gleich laute Aktionen; Fachbegriffe brauchen weiter den Tooltip. |
| Navigation und Orientierung | 6 | 9 | U9 (Menü rutscht) ist offen; Name der Person fehlt im Wegweiser. |
| Interaktionsqualität | 7 | 8 | Ältere Filter-Knöpfe haben eigene Stile; keine Tastenkürzel außer für den Copilot. |
| Konsistenz des Design Systems | 7 | 8 | Nicht alle Bereiche nutzen die gemeinsamen Bausteine. |
| Responsive Design | 8 | 8 | Breite Tabellen (Gehaltsrunde, HR) scrollen am Handy seitlich; echte Geräte nicht geprüft. |
| Accessibility | 7 | 9 | Kein Test mit Vorleseprogramm; Kontraste nur über die vorhandenen Prüfungen. |
| Gesamte User Experience | 7 | 8 | Summe der Punkte oben; die größten Hebel sind jetzt fachlich (Zwischenstand im Jahr, siehe Benchmark). |
