# Analyse der neuen App aus drei Rollen (21.12.2026)

Auftrag: Vor weiteren Verbesserungen prüfen, was fehlt und was noch nicht fertig ist, aus Sicht von Führungskraft,
People & Culture und beurteilter Person. Geprüft wurde mit erfundenen Testdaten im Emulator, am Rechner (1280 px) und am
Handy (390 px), dazu der Code und alle Konzepte in `docs/konzept/`. Echte Daten wurden nicht geöffnet.

**Kurz:** Die Bögen selbst sind vollständig. Lücken gibt es an den Rändern: Nach dem Abschicken weiß der Mitarbeiter
nicht, wie es weitergeht. People & Culture sieht den Stand je Führungskraft, kommt von dort aber nicht weiter. Und die
Zuordnung Mitarbeiter zu Führungskraft wird von Hand gepflegt, obwohl das Personalsystem sie künftig kennt.

Legende Stand: **umgesetzt** (in diesem Durchgang), **offen** (gebaut werden kann es ohne Rückfrage),
**Entscheidung** (braucht den Auftraggeber), **wartet** (braucht Dritte).

## 1. Mitarbeiter

| Nr. | Was fehlt oder stört | Vorschlag | Stand |
|---|---|---|---|
| M1 | Nach dem Abschicken steht auf der Startseite „Im Moment steht nichts für dich an“. Was als Nächstes kommt, steht nirgends. | „So geht es weiter“ mit den Schritten Selbstreflexion, Beurteilung, Gespräch, Freigabe und dem eigenen Stand | umgesetzt |
| M2 | Nach dem Abschicken stehen im Bogen zwei fast gleiche Kästen „Abgeschickt am …“ übereinander. | Ein Kasten | umgesetzt |
| M3 | „Für dieses Jahr wurden keine Ziele vereinbart“ steht direkt unter „Deine Zielvereinbarung enthält 2 Ziele“ (U10). | Schalter unter die Zielliste, wenn es Ziele gibt | umgesetzt |
| M4 | Bei der Work-Life-Balance gibt es dieselbe Auswahl zweimal (U7). | Eine Liste, die man direkt anklickt | umgesetzt |
| M5 | Was in einem Abschnitt noch fehlt, erfährt man erst beim Abschicken (U15). | Im Kopf des Abschnitts sagen, was fehlt | umgesetzt |
| M6 | „(optional)“ und „noch offen“ widersprechen sich beim Kommentar zur Kompetenz (U18). | Wort ändern in „noch leer“ | Entscheidung |
| M7 | Der geplante Gesprächstermin ist gespeichert, der Mitarbeiter sieht ihn aber nicht. | In „Mein Bereich“ zeigen | gebaut 24.12.2026 (`JANUAR-PAKET.md`, Schalter) |
| M8 | Das Feld „Führungskraft“ im Bogen ist leer, obwohl bekannt ist, wer die Selbstreflexion bekommt. | Vorbelegen | Entscheidung (neuer Inhalt in der Unterlage) |
| M9 | Bonus und abgeschlossene Zielvereinbarung: Was der Mitarbeiter sehen darf, ist in `MEIN-BEREICH.md` noch offen. | Entscheiden, dann bauen | Entscheidung |

## 2. Führungskraft

| Nr. | Was fehlt oder stört | Vorschlag | Stand |
|---|---|---|---|
| F1 | „Jetzt dran“ führt immer in die gefilterte Liste, auch bei einer einzigen Person. | Die Namen unter der Zeile öffnen den Bogen direkt; die Zeile führt weiter in die gefilterte Liste (Entscheidung U10) | umgesetzt |
| F2 | Abschnitt 6 der Beurteilung spricht den Mitarbeiter an („Bitte teile deine Einschätzung …“), obwohl die Führungskraft schreibt (U8). | Eigener Einleitungssatz | umgesetzt |
| F3 | Die Selbsteinschätzung der Ziele steht als Sammelkasten unter allen Zielen (U12). | Direkt an jedem Ziel | umgesetzt |
| F4 | Bei der Karriere fehlt, was der Mitarbeiter angekreuzt hat (U16). | Marke „Selbstreflexion“ an der Option, Erläuterung daneben | umgesetzt |
| F5 | Hinweise aus Vorjahr und Selbstreflexion stehen mal über, mal unter dem Feld und tragen alle eine Uhr (Rest U13). | Gleiche Reihenfolge, festes Symbol je Quelle | umgesetzt |
| F6 | Die Leiste „Selbstreflexion / Vorjahr“ sagt nicht, dass sie etwas einblendet, und zeigt „aus“, wenn nur ein Teil an ist (U14). Der Satz zur Selbstreflexion steht woanders als ihr Knopf (U20). | Leiste aufräumen | umgesetzt |
| F7 | Am Handy endet jeder Schritt mit dem großen Kasten „Interne Notiz“ (U9). | Eine Zeile zum Aufklappen | umgesetzt |
| F8 | „Keine Zielvereinbarung“ bleibt gelb, auch wenn die Ziele eingetragen sind (U19). | Neutrale Zeile | umgesetzt |
| F9 | „Kommentieren“ ist bei Zielen und Stärken so laut wie die Bewertung (Rest U6). | Leise wie bei den Kompetenzen | umgesetzt |
| F10 | Fehlende Ziele, Entwicklungsziele oder Erreichungen meldet erst der Abschluss-Dialog (U15). | Im Kopf des Abschnitts | umgesetzt |
| F11 | Kompetenzen stehen von Anfang an auf Stufe 3, das Ergebnis zeigt trotzdem „–“. Es ist nicht zu erkennen, ob 3 gewählt oder nur vorbelegt ist. | Entscheiden, ob „noch nicht bewertet“ sichtbar werden soll | gebaut 24.12.2026 (`JANUAR-PAKET.md`, Schalter), Rechnung unverändert |

## 3. People & Culture

| Nr. | Was fehlt oder stört | Vorschlag | Stand |
|---|---|---|---|
| H1 | In „Stand je Führungskraft“ sieht man, wer hinterherhinkt, kann den Namen aber nicht anklicken. | Name führt zum Team | umgesetzt |
| H2 | Die Seite „Teams“ ist leer, bis man jemanden auswählt. Eine Adresse für ein bestimmtes Team gibt es nicht. | Vorauswahl über die Adresse, damit Verweise dorthin führen | umgesetzt |
| H3 | Die Zuordnung zur Führungskraft wird Person für Person von Hand geändert. Bei einer Umstrukturierung fällt nicht auf, wer falsch hängt. | Abgleich mit dem Personalsystem: Liste einlesen, Unterschiede zeigen, nach Auswahl übernehmen | umgesetzt, Schalter aus |
| H4 | „Jahr abschließen“ steht mitten in der täglichen Übersicht. | Eigener Platz unter Einstellungen (HR-BEREICH Etappe 7) | offen |
| H5 | Personen, Konten und Zuordnung liegen auf drei Seiten. | Eine Liste (HR-BEREICH Etappe 6) | offen |
| H6 | Einen Überblick über alle Führungskräfte mit Zahlen je Team und eine Liste „Alle Personen“ gibt es nur als Konzept. | HR-BEREICH Etappen 3 bis 5 | „Alle Personen“ gebaut 24.12.2026 (`JANUAR-PAKET.md`, Schalter), der Rest offen |
| H7 | Protokoll: Einträge sind technisch, Namen fehlen teils. | HR-BEREICH Etappe 1 | offen |
| H8 | Personalnummer, Gesellschaft und Abteilung fehlen in der App. Sie sind der Schlüssel für jede Verbindung. | Erst mit den engeren Datenbankregeln (Stufe 1c) oder einer eigenen Ablage nur für HR | offen |
| H9 | Unterlagen lassen sich nur einzeln über den Druck als PDF speichern. | Sammel-PDF für die Übergabe in die Personalakte | wartet (Format mit dem Anbieter klären) |

## 4. Angefangen, aber nicht fertig

| Was | Stand | Was fehlt |
|---|---|---|
| Ziele nachträglich erfassen (Z1 bis Z3) | gebaut, Schalter in Produktion aus | Z4 halbfertig zur Seite gelegt; Entscheidung, ob eingeschaltet wird |
| Neuer HR-Bereich | nur Etappe 0 gebaut (neues Kennwort) | Etappen 1 bis 9 aus `HR-BEREICH.md` |
| Eigentümer bei Beurteilungen, die HR anlegt | dokumentiert (B1, B2) | mit Z4 zusammen lösen |
| Datenbankregeln Stufe 1c | vorbereitet | Freigabe zum Einspielen |
| Tabellen ab 100 Personen (UX-OPTIMIERUNG 12, 13) | offen | fester Tabellenkopf, Gruppen oder Seiten |

## 5. Was in diesem Durchgang umgesetzt ist

Alles hier ist Anzeige oder ein Verweis. Kein vorhandenes Feld ändert sich, keine Unterlage wird umgeschrieben. Der
laufende Stand steht in `NEXT-APP-STAND.md`, Abschnitt „Rollen-Durchgang und Abgleich mit dem Personalsystem“.

1. Bögen: U6 (Rest), U7, U8, U9, U10, U12, U13 (Rest), U14, U15, U16, U19, U20 sowie M2.
2. Startseite und Mein Bereich: M1, F1.
3. HR: H1, H2.
4. HR: Abgleich mit dem Personalsystem (H3), hinter einem Schalter, der aus ist.

## 6. Reihenfolge danach

1. Entscheidungen M6, M8 und M9 einholen (M7 und F11: Januar-Paket, 24.12.2026).
2. HR-Bereich Etappe 1 (Protokoll) und 3 bis 5 (Überblick), weil People & Culture im Januar die Gespräche nachhalten muss.
3. Übergabe der Runde 2026 in die Personalakte, sobald das Format feststeht.
