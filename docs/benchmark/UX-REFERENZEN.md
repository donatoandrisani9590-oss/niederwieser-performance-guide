# UX-Referenzen: sechs Open-Source-Projekte und was davon in unsere App passt

Stand: 04.12.2026. Gilt für die neue App (`web/`). Die bisherige App (`index.html`) bekommt nach der Regel vom
29.11.2026 nur noch Fehlerbehebungen.

## Worum es geht

Auftrag: Die Projekte twentyhq/twenty, dubinc/dub, makeplane/plane, shadcn-ui/ui, cosscom/ui und TanStack/table als
Vorbilder für Bedienung und Oberfläche lesen. Daraus eine Prioritätenliste für unsere App machen, jede Verbesserung nach
Nutzen, Aufwand und Risiko bewerten und nur die sinnvollsten umsetzen.

Rahmen: keine Neuentwicklung, Architektur, Funktionen, Datenmodell und Geschäftslogik bleiben. Vorhandene Bausteine
werden weiterentwickelt. Keine übertriebenen Animationen, kein Glas-Effekt, ein einheitliches Bild über alle Bereiche.

Dieses Papier ergänzt `docs/benchmark/BENCHMARK.md` (fachlicher Vergleich mit drei Performance-Management-Projekten) und
`docs/konzept/UX-OPTIMIERUNG.md` (Feinschliff aus eigener Nutzung). Was dort schon erledigt ist, steht hier nicht noch
einmal.

## Vorgehen

1. Sechs Prüfer haben je ein Projekt im Quellcode gelesen (lokale Klone, Stand siehe unten), gegliedert nach den zehn
   Fragen des Auftrags. Ergebnis: 216 belegte Muster mit Dateipfad.
2. Ein Prüfer hat den Ist-Stand unserer App je Frage erfasst, ebenfalls mit Dateipfad und Zeile.
3. Drei Prüfer haben unabhängig voneinander Vorschläge gebildet: aus Sicht der Nutzer (Führungskraft, HR, Mitarbeiter),
   aus Sicht von Aufwand und Risiko und aus Sicht der Einheitlichkeit. 44 Vorschläge, zusammengeführt zu 22 Kandidaten,
   17 verworfen.
4. Jeder Kandidat wurde am Code gegengeprüft: Gibt es das schon? Berührt es den Schutzbereich? Braucht es ein neues
   Paket? Welche Tests sind betroffen? Was verlangt das Designsystem? Dabei wurden fast alle Vorschläge verkleinert und
   präzisiert.

Übernommen werden nur Muster, kein Code. twenty, dub und plane stehen unter AGPL (dub und twenty teils zusätzlich unter
kommerzieller Lizenz). Code daraus zu übernehmen, würde unsere App unter die AGPL stellen und ist deshalb ausgeschlossen.
shadcn-ui, cosscom/ui und TanStack/table stehen unter MIT. Neue Pakete (TanStack Table, cmdk, react-hook-form und
ähnliche) kommen nicht dazu.

## Die Referenzen in Kürze

| Projekt | Was es ist | Lizenz | Was wir mitnehmen |
|---|---|---|---|
| twentyhq/twenty | CRM, ruhige, dichte Arbeitsfläche, stark über Tastatur bedienbar | AGPL-3.0, Teile kommerziell | Rückkehr an die letzte Stelle einer Liste, Leerzustände nach Ursache, Fristen dezent, Kürzel nur in der obersten Ebene |
| dubinc/dub | Kurzlink-Verwaltung mit Analyse, Next.js | AGPL-3.0, Teile kommerziell | Filter und Kontext beim Navigieren behalten, Speicherleiste nur bei Änderungen, Strg+S, sichtbare Kürzel |
| makeplane/plane | Projektmanagement (Alternative zu Jira) | AGPL-3.0 | Zeile ist ein echter Link (Strg-Klick), Fälligkeitsfarbe, Rückfrage mit „Als Entwurf speichern“, Erfolgs-Toast mit Folgeaktion |
| shadcn-ui/ui | Sammlung von Bausteinen auf Radix und Tailwind | MIT | Gruppierte Seitenleiste, Kbd-Baustein, Name öffnet die Detailansicht, Leerzustand mit nächstem Schritt |
| cosscom/ui | Designsystem von Cal.com | MIT | Datentabelle mit aria-sort und Zählfuß, Spanning Trigger (nur der Titel ist Link), Tastenhinweise |
| TanStack/table | Tabellen-Logik ohne Oberfläche | MIT | Vorhersehbarer Sortierzyklus, leere Werte ans Ende, zugängliche Sortierköpfe, Listenzustand in der Adresse |

Geprüfte Stände: twenty 2643b9dd, dub d491d09, plane 3ad2c27, shadcn-ui 9c96bbc, cosscom/ui 106c20b, TanStack/table
6d48b56.

## Bewertung

- **Nutzen**: 1 (kaum spürbar) bis 5 (spart täglich Zeit oder verhindert Fehler), nach der Gegenprüfung.
- **Aufwand**: S (bis ein halber Tag), M (ein bis zwei Tage), L (mehr).
- **Risiko**: niedrig, mittel, hoch. Gemeint ist die Gefahr, Bestehendes zu stören (Daten, Abläufe, Tests).
- **Punkte**: Nutzen × 2 (× 0,8, wenn es die Funktion schon teilweise gibt), minus Aufwand (S 1, M 2, L 4), minus
  Risiko (niedrig 0, mittel 1,5, hoch 4), plus 0,5 für jeden weiteren Blickwinkel, der den Vorschlag ebenfalls genannt
  hat. Ein Eingriff in den Schutzbereich oder ein neues Paket hätte den Vorschlag gesperrt. Das kam nicht vor.

## Prioritätenliste

| Rang | Nr. | Verbesserung | Bereich | Nutzen | Aufwand | Risiko | Punkte | Entscheidung |
|---|---|---|---|---|---|---|---|---|
| 1 | U01 | Name in den Personenlisten öffnet direkt die Akte | Akte, Kontextaktion, Navigation | 4 | S | niedrig | 6,4 | Welle 1 |
| 2 | U14 | Zurück in der Team-Liste: zuletzt geöffnete Person wieder im Blick | Navigation, Tabellen | 3 | S | niedrig | 5,5 | Welle 1 |
| 3 | U07 | Fristen und Überfälligkeit bei „Jetzt dran“ und „Nächster Schritt“ | Dashboard, Geführt | 4 | S | niedrig | 5,4 | Welle 1 |
| 4 | U08 | HR-Unterseiten als Unter-Navigation in der Seitenleiste | Navigation, Handy | 4 | M | niedrig | 5,4 | Welle 1 |
| 5 | U05 | Leere und gefilterte Listen: Ursache, Ausweg, Trefferzahl | Tabellen, Geführt | 3 | S | niedrig | 4,8 | Welle 1 |
| 6 | U09 | Gemeinsamer Sortierkopf; Team-Tabelle nach nächstem Schritt sortierbar | Tabellen, Tastatur | 3 | S | niedrig | 4,8 | Welle 1 |
| 7 | U10 | „Jetzt dran“ öffnet die passend gefilterte Team-Liste | Dashboard, Tabellen | 3 | S | niedrig | 4,8 | Welle 2 (braucht U02) |
| 8 | U15 | HR-Unterlagen und Benutzer sortierbar | Tabellen | 3 | S | niedrig | 4,8 | Welle 1 |
| 9 | U03 | Nach dem Abschließen direkt weiter zur nächsten offenen Person | Geführt, Kontextaktion | 4 | M | niedrig | 4,4 | Welle 2 |
| 10 | U04 | Strg+S (Mac ⌘+S) löst „Entwurf speichern“ aus | Tastatur, Formulare | 3 | S | niedrig | 4,3 | Welle 1 |
| 11 | U13 | Suche: Kürzel sichtbar, Strg+K öffnet zuverlässig wieder | Tastatur, Navigation | 3 | S | niedrig | 4,3 | Welle 1 (ohne „/“) |
| 12 | U17 | Handy: Team-Kennzahlen als eine kompakte Zeile, aufklappbar | Handy, Dashboard | 3 | S | niedrig | 4,3 | Welle 1 |
| 13 | U20 | Auswahlfelder in Filterleisten gleich hoch und gleich gestaltet | Tabellen, Handy | 3 | S | niedrig | 3,8 | Welle 2 |
| 14 | U02 | Team-Liste behält Jahr und Filter (optionale Adress-Parameter) | Navigation, Tabellen | 4 | M | mittel | 3,4 | Welle 2 |
| 15 | U06 | Akte: Kopf mit Stand des laufenden Jahres und nächstem Schritt | Akte, Dashboard | 3 | M | niedrig | 3,3 | Welle 2 |
| 16 | U18 | Breite Tabellen: angeheftete Namensspalte, Kantenhinweis | Handy, Tabellen | 3 | M | niedrig | 3,3 | Welle 2 |
| 17 | U19 | Rückfrage beim Verlassen mit drittem Weg „Entwurf speichern und wechseln“ | Dialoge | 4 | M | mittel | 2,9 | Welle 2 |
| 18 | U11 | Gespräch planen oder als geführt markieren direkt in der Spalte | Kontextaktion | 3 | M | niedrig | 2,8 | Welle 2 |
| 19 | U12 | Startseite für HR: überfällige Schritte je Führungskraft | Dashboard, Geführt | 3 | M | niedrig | 2,8 | Welle 2 |
| 20 | U16 | Bögen zeigen, in welchen Abschnitten noch etwas fehlt | Geführt, Formulare | 3 | M | niedrig | 2,8 | Welle 2 |
| 21 | U22 | Schalter im Aus-Zustand mit ausreichendem Kontrast (WCAG AA) | Details | 2 | S | niedrig | 2,7 | Welle 1 |
| 22 | U21 | Akte: Aktionen im Seitenkopf | Akte, Kontextaktion | 3 | M | mittel | 1,3 | später |

**Welle 1** wird jetzt umgesetzt: klarer Nutzen, kleiner Aufwand, niedriges Risiko, jede Verbesserung ein eigener
Commit, einzeln rücknehmbar. U22 steht trotz niedriger Punktzahl drin, weil es eine Pflichtlücke (WCAG AA, Regel aus
CLAUDE.md) mit einem Ein-Wort-Tausch schließt.

**Welle 2** ist geprüft und machbar, aber größer oder näher an den Speicher- und Abschlussabläufen. Gerade läuft die
Jahresrunde mit echten Eingaben. Diese Punkte kommen erst auf Wunsch des Auftraggebers.

## Welle 1 im Einzelnen

### U22 Schalter mit ausreichendem Kontrast
- Heute: Die Schiene im Aus-Zustand hat 1,6:1 gegen Weiß. Die Knopfposition, die den Zustand zeigt, ist kaum zu sehen.
  WCAG 1.4.11 verlangt 3:1.
- Änderung: In `Field.tsx` wird das feste `bg-[#D2CCC3]` durch das vorhandene Token `bg-ink-40` ersetzt (3,2:1). Wirkt
  an allen sieben Schaltern. Keine neue Farbe, ein festes Hex fällt weg.
- Vorbild: Zustand nie nur über schwache Farbe (shadcn-ui, cosscom/ui).

### U01 Name öffnet die Akte
- Heute: Der Name ist reiner Text. Zur Akte kommt man nur über „Aktionen ▾ → Akte“ oder Strg+K, ohne Strg-Klick und
  ohne neuen Tab.
- Änderung: Der Name wird ein echter Link auf die vorhandene Route `/team/akte?m=…`, in der Team-Liste (Tabelle und
  Karten), in den HR-Unterlagen (nur wenn die Person noch existiert) und in der Zuordnung. Plaketten, „geteilt“ und
  Position bleiben außerhalb des Links. Die Rechte prüft weiter die Akte selbst. Der Menüeintrag „Akte“ bleibt.
- Vorbild: plane (Zeile ist echter Link), cosscom/ui (nur der Titel ist Link), shadcn-ui (Name öffnet Detail).

### U14 Zurück in der Team-Liste
- Heute: Nach Bogen, Akte oder Lese-Ansicht landet man oben in der Liste. Am Handy passen nur drei Personen auf den
  Schirm.
- Änderung: Die zuletzt geöffnete Person wird nur im Arbeitsspeicher gemerkt (kein Browser-Speicher, kein neuer
  Schlüssel). Bei der Rückkehr steht ihre Zeile in der Mitte, der Fokus liegt auf ihrem Namen, eine kurze dezente
  Markierung zeigt, wo man war. Ohne Bewegung bei `prefers-reduced-motion`.
- Vorbild: twenty (letzte Stelle in der Liste wiederfinden).

### U07 Fristen und Überfälligkeit
- Heute: Die Fristen gibt es nur in der HR-Sicht. Führungskräfte sehen auf Startseite und Team-Liste nicht, was
  überfällig ist, obwohl der freigegebene Plan „Jetzt dran … mit Frist“ vorsieht.
- Änderung: Unter „Jetzt dran“ und beim „Nächsten Schritt“ steht die Frist als Text („Frist 31.01.2027“), kurz davor
  „noch 5 Tage“, danach ein Hinweis „seit 4 Tagen überfällig“ mit Warn-Symbol. Die Fristen kommen aus der vorhandenen
  Fristlogik, die unverändert bleibt. Neu ist nur ein lesender Helfer mit Unit-Tests.
- Vorbild: plane (Fälligkeitsfarbe: heute dezent, überfällig deutlich, erledigt nie), twenty, dub.

### U05 Leere und gefilterte Listen
- Heute: In sieben Listen fehlt im Leerzustand ein Ausweg. Die Sicherung meldet „Kein Eintrag passt zur Suche“, auch
  wenn gar nicht gesucht wurde.
- Änderung: Der vorhandene Leerzustand bekommt den Knopf „Alle anzeigen“, der Suche und Filter zurücksetzt und den Fokus
  ins Suchfeld gibt. Bei aktiver Suche oder Auswahl steht „n von gesamt“ wie schon in der Gehaltsrunde. Die
  bisherigen Texte bleiben wörtlich.
- Vorbild: dub, plane, twenty (keine Daten oder kein Treffer unterscheiden), shadcn-ui (Leerzustand mit nächstem
  Schritt).

### U09 Gemeinsamer Sortierkopf
- Heute: Nur Kalibrierung und Gehaltsrunde sind sortierbar, die Richtung zeigen Textpfeile. Die Team-Tabelle lässt sich
  nicht nach dem nächsten Schritt ordnen.
- Änderung: Ein Darstellungsbaustein `SortHeader` (aria-sort, echter Knopf, Pfeil-Symbol aus dem vorhandenen
  Icon-Satz). Die Kalibrierung nutzt ihn ohne Änderung ihrer Sortierlogik. Die Team-Tabelle wird nach Name oder
  nächstem Schritt sortierbar, Standard bleibt Name aufsteigend wie heute. Die Gehaltsrunde bleibt ausgenommen.
- Vorbild: TanStack/table (zugängliche Sortierköpfe, vorhersehbarer Zyklus), cosscom/ui (aria-sort).

### U15 HR-Listen sortierbar
- Heute: Die HR-Unterlagen (300 bis 440 Zeilen je Jahr) und die Benutzer sind fest nach Name sortiert. „Älteste offene
  Unterlage“ ist nicht mit einem Klick zu finden.
- Änderung: Derselbe Sortierkopf in den HR-Unterlagen (Mitarbeiter, Art, Stand, GPS, Führungskraft, zuletzt geändert)
  und bei den Benutzern. Leere Werte stehen am Ende, bei Gleichstand entscheidet der Name. Die Wahl gilt nur für die
  geöffnete Seite. CSV-Export und Druck bleiben unverändert.
- Vorbild: TanStack/table (leere Werte ans Ende, stabile Reihenfolge).

### U04 Strg+S speichert den Entwurf
- Heute: Strg+S öffnet in den Bögen den Browser-Dialog „Seite speichern“. Beurteilung und Zielvereinbarung haben kein
  automatisches Speichern.
- Änderung: Strg+S (Mac ⌘+S) löst denselben Ablauf aus wie der Knopf „Entwurf speichern“, nur wenn es etwas zu
  speichern gibt und kein Dialog offen ist. Der Knopf zeigt das Kürzel an. Keine neue Speicherlogik.
- Vorbild: dub (Speichern per Tastatur), cosscom/ui (Bestätigung am Knopf).

### U13 Suche per Tastatur
- Heute: Strg+K funktioniert, man sieht es aber nicht. Direkt nach dem Schließen öffnet Strg+K die Suche nicht wieder
  (Befund U-05 aus der Nutzer-Simulation vom 01.12.).
- Änderung: Am Suchknopf steht das Kürzel (Windows „Strg K“, Mac „⌘K“, auf Touch-Geräten ausgeblendet). U-05 wird
  behoben. Die Listensuche mit „/“ kommt später.
- Vorbild: shadcn-ui und cosscom/ui (Kbd-Baustein), twenty (Suchfeld mit Kürzel-Hinweis).

### U17 Handy: kompakte Kennzahlen
- Heute: Am Handy stehen unter „Mein Team“ rund 240 px Kacheln vor der ersten Person (offener Punkt 10 in
  UX-OPTIMIERUNG.md).
- Änderung: Unter 768 px eine Zeile „Selbstreflexionen 5 von 12 · …“ mit „Alle Kennzahlen zeigen“. Ab Tablet bleibt
  alles pixelgleich. Zahlen und Rechnung unverändert.
- Vorbild: plane, shadcn-ui (Bedienelemente schrumpfen gestaffelt).

### U08 HR-Unter-Navigation
- Heute: Zwischen den neun HR-Werkzeugen gibt es keinen dauerhaften Querweg. Der Rückweg über die HR-Übersicht lädt
  jedes Mal alle HR-Daten.
- Änderung: Auf HR-Unterseiten erscheint in der Seitenleiste unter der Hauptnavigation eine eigene Navigation
  „HR-Bereiche“ mit denselben drei Gruppen, Texten und Symbolen wie auf der HR-Übersicht. Die Hauptnavigation bleibt
  unverändert. Die Seitenleiste scrollt, damit „Abmelden“ immer erreichbar bleibt.
- Vorbild: dub (zweistufige Seitenleiste), shadcn-ui (gruppierte Seitenleiste), cosscom/ui (Verwaltungsbereich als
  eigener Kontext).

## Welle 2: geprüft, kommt auf Wunsch

| Nr. | Warum noch nicht |
|---|---|
| U02, U10 | Jahr und Filter in der Adresse brauchen wegen der Seiten-Zwischenspeicherung von Next.js sorgfältige Tests (Risiko mittel). U10 baut darauf auf. |
| U03 | Weiter zur nächsten Person nach dem Abschließen greift in den Abschluss-Ablauf ein. Erst nach der Jahresrunde. |
| U19 | Dritter Weg „Entwurf speichern und wechseln“ verbindet Rückfrage und Speichern. Wertvoll, aber mitten in der Runde nicht ohne ausführliche Abnahme. |
| U06, U21 | Akte-Kopf mit nächstem Schritt, danach Aktionen in der Akte. Bei U21 muss die Rechtefrage für HR geklärt werden. |
| U11 | Gespräch direkt in der Spalte: kein Klick gespart, Gewinn nur bei der Auffindbarkeit. |
| U12 | HR-Startseite mit überfälligen Schritten: die Daten gibt es auf der HR-Seite schon. |
| U16 | Offene Abschnitte im Bogen: Zuordnung der Prüfungen je Abschnitt braucht eine fachliche Abnahme. |
| U18 | Angeheftete Spalte: Nutzen vor allem in der Kalibrierung am Tablet. |
| U20 | Einheitliche Höhe der Auswahlfelder: reine Optik, viele Dateien. |

## Verworfen

- **Hover-Zoom an Knöpfen entfernen**: steht so im n.Org-Designsystem. Nur auf ausdrücklichen Wunsch.
- **Feste Hex-Werte durch Tokens ersetzen**: die Werte sind im Designsystem dokumentiert, kein sichtbarer Nutzen. Ausnahme
  Schalter (U22).
- **Deckende statt leicht durchscheinender Leisten**: bei 95 % Deckkraft ist kein Glas-Effekt sichtbar.
- **Feste Regel für Kennzahlkarten, einheitliches Zeilenaktions-Muster, gemeinsame Tabellen-Bausteine,
  Disclosure-Baustein, Lade- und Fehlerzustand gebündelt, Info-Dialoge vereinheitlicht**: Umbau ohne klaren Nutzerwert,
  widerspricht „vorhandene Bausteine weiterentwickeln statt ersetzen“.
- **Zentrales Datums- und Zahlenformat**: Risiko für CSV- und Druckformate, die geschützt sind.
- **Details im Seitenpanel statt Modal, Tooltip auf Radix umstellen**: ersetzt funktionierende Bausteine.
- **„Weitere hinzufügen“ im Dialog Mitarbeiter hinzufügen**: seltener Ablauf.
- **HR-Unter-Navigation zusätzlich als Reiterleiste am Handy**: doppelt zur Schublade.
- **Sortierung der Gehaltsrunde ändern**: Ausnahme des Auftraggebers.

## Rückfrage an den Auftraggeber

- **GPS-Stellenzahl**: entschieden am 04.12.2026, auf dem Bildschirm überall zwei Nachkommastellen (U23). CSV, Druck und
  KI-Texte bleiben unverändert.
- **Sechs Rückfragen vom 05.12.2026**: beantwortet am 07.12.2026 („Bitte vollständig umsetzen“), umgesetzt als U27 bis
  U32, jeweils nur Anzeige:
  - U27: Auch im Beurteilungsbogen, daneben und beim Lesen heißt die angefangene Selbstreflexion „Begonnen“.
  - U28: „Name entwurf“ (bozza, draft) findet die angefangene Selbstreflexion weiter, „Name begonnen“ auch.
  - U29: Tippflächen der Team-Karten bis 767 px (Handy quer) 44 px hoch, Name und „Geteilt mit“ eingeschlossen; Links
    in den Jahreszeilen der Akte am Handy ebenso.
  - U30: Akte und Suche verlinken eine nur begonnene Selbstreflexion für Führungskräfte nicht mehr in den Leser (dort
    stünde nur die Sperre). Der Suchtreffer führt in die Akte und sagt das dazu. HR liest den Zwischenstand wie bisher.
  - U31: Italienisch heißt die Selbstreflexion überall „autovalutazione“ (wie überwiegend in der bisherigen App). Die
    bisherige App und Server-Texte sind unverändert.
  - U32: Die Einordnung unter dem GPS folgt der verbindlichen Note (wie HR-Einzelauswahl und Druck der bisherigen App).
    Ein GPS von 1,505 steht als „1,51 · Stufe 1“ da. Die Berechnung selbst ist geschützt und unverändert.
- **Hinweis zur verbindlichen Note (07.12.2026, nicht geändert)**: Beide Apps vergleichen den ungerundeten GPS mit den
  Schwellen 1,51 / 2,51 / 3,51 / 4,51. Durch die Rechengenauigkeit des Rechners kann ein rechnerisch genau x,51
  betragender GPS knapp darunter liegen (z. B. 1,5099999999999998) und damit eine Stufe tiefer eingeordnet werden. Bei
  zwei Zielen und fünf Kompetenzen ohne Führung sind das 6 von 311.850 möglichen Kombinationen. Die Berechnung ist
  geschützt; eine Änderung nur nach Entscheidung des Auftraggebers.

## Stand der Umsetzung

Wird mit jedem Commit ergänzt.

| Nr. | Commit | Stand |
|---|---|---|
| U22 | 50ed2bf | Schalter im Aus-Zustand deutlich sichtbar. Live seit 04.12.2026. |
| U01 | 440616b | Name in der Team-Liste öffnet die Akte. Live seit 04.12.2026. |
| U14 | 483b8f0 | Rückweg in die Liste: zuletzt geöffnete Person wieder im Blick. Live seit 04.12.2026. |
| U07 | b6e3cc6 | Frist und Überfälligkeit beim nächsten Schritt. Live seit 04.12.2026. |
| U05 | 4143b35 | Leere Treffer mit „Alle anzeigen“, Trefferzahl n von gesamt. Live seit 04.12.2026. |
| U09 | 4a0b196 | Team und Kalibrierung nach nächstem Schritt sortierbar, gemeinsamer Sortierkopf. Live seit 04.12.2026. |
| U15 | f1bf49a | HR-Unterlagen und Benutzer nach jeder Spalte sortierbar. Live seit 04.12.2026. |
| U04 | 71cb4b0 | Strg/⌘+S speichert den Entwurf, Speicherstand wird angesagt. Live seit 04.12.2026. |
| U13 | 3b13865 | Suchkürzel am Knopf, Strg K öffnet nach Esc direkt wieder. Live seit 04.12.2026. |
| U17 | 1205f7a | Kennzahlen am Handy als eine Zeile, Kacheln aufklappbar. Live seit 04.12.2026. |
| U08 | 5c8e445 | HR-Unterseiten als Unter-Navigation in der Seitenleiste. Live seit 04.12.2026. |
| U07b | ac44a80, 18c8044 | Frist der Selbstreflexion erst 2 Tage vor dem Gesprächstermin. Live seit 04.12.2026. |
| U08b | 17a573a, 4aea360 | Aktiver Unterpunkt beim Öffnen sichtbar. Live seit 04.12.2026. |
| U24 | eae9854 | Barrierefreiheit: Navigation, Trefferzahl, Sortierköpfe, Kürzel-Hinweis. Live seit 07.12.2026. |
| U07c | 477635e | Ab 01.02. abgelaufene Beurteilungsfrist auch bei offener Selbstreflexion. Live seit 07.12.2026. |
| U23 | eb68eed | GPS auf dem Bildschirm überall mit zwei Nachkommastellen. Live seit 07.12.2026. |
| U20 | 10e5922 | Filterzeilen gleich hoch, am Handy 44 px. Live seit 07.12.2026. |
| U02 | 8858af4 | Team-Liste behält Jahr und Filter auf dem Rückweg. Live seit 07.12.2026. |
| U10 | bbc6210 | „Jetzt dran“ öffnet die passend gefilterte Team-Liste. Live seit 07.12.2026. |
| U06 | cdf37d8 | Akte: Kopf nennt Stand und nächsten Schritt. Live seit 07.12.2026. |
| U11 | 440f685 | Gespräch direkt in der Spalte „Gespräch“ planen oder vermerken. Live seit 07.12.2026. |
| U21 | a46eb55 | Akte: Aktionen im Kopf, Stand ohne Neuladen aktuell. Live seit 07.12.2026. |
| U12 | af8b773 | HR sieht überfällige Schritte je Führungskraft. Live seit 07.12.2026. |
| U16 | b8dc957 | Bögen: offene Abschnitte in Schrittleiste und Inhalt. Live seit 07.12.2026. |
| U18a–c | 760984f, a8d8eb8, 315cba3 | Zeile bleibt markiert, Hinweis auf weitere Spalten, Namensspalte bleibt stehen. Live seit 07.12.2026. |
| U19 | 2109424 | Rückfrage beim Verlassen bietet „Speichern und schließen“. Live seit 07.12.2026. |
| N2a–c | f219991, 649bfb4, 8740704 | Nachbesserungen aus der Prüfung von Welle 2. Live seit 07.12.2026. |
| U25 | 47c906e | Unter dem GPS steht die Einordnung (Stufe und Bedeutung), nur Bildschirm. Wunsch vom 04.12.2026. Live seit 07.12.2026. |
| U26 | c733eb6 | Angefangene Selbstreflexion heißt in Team, Akte und Suche „Begonnen“. Wunsch vom 05.12.2026. Live seit 07.12.2026. |
| N3, N3b | c6a58c9, 3beb548 | Meldung nur bei offener Rückfrage, Baustein für die GPS-Einordnung, Zielgrößen in den Karten, Kommentare. Live seit 07.12.2026. |
| U32 | b8f4911 | GPS-Einordnung im Bogen folgt der verbindlichen Note (ungerundet, wie HR und Druck). Entscheidung vom 07.12.2026. Live seit 07.12.2026. |
| U27 | bbfc095 | Angefangene Selbstreflexion heißt auch im Beurteilungsbogen und in der Lese-Ansicht „Begonnen“. Live seit 07.12.2026. |
| U28 | b988405 | Suche: „Name entwurf“ findet die begonnene Selbstreflexion weiter. Live seit 07.12.2026. |
| U30 | f8189af | Akte und Suche: begonnene Selbstreflexion führt Führungskräfte nicht mehr in die Sperre. Live seit 07.12.2026. |
| U29 | df39468 | Team und Akte: Tippflächen auch am Handy quer (bis 767 px) 44 px hoch. Live seit 07.12.2026. |
| U31 | 7b856b1 | Italienisch sagt überall „autovalutazione“. Live seit 07.12.2026. |
| N4, N4b | 82447d6, d72a9c7 | Nachbesserungen nach der Gesamtprüfung: Plakette und Druckkopf, HR-Liste, eine Lese-Regel, Hinweis „öffnet die Akte“, eigene Vorschau bleibt „Entwurf“. Live seit 07.12.2026. |
