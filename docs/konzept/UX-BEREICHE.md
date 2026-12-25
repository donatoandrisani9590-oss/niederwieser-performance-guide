# UX der Bereiche in Beurteilung und Selbstreflexion: Vorschläge

Stand 07.12.2026, geprüft auf Commit 617a674 (neue App, `web/`). Auftrag: „ok die UX müssen wir in den Bereichen noch weiter verbessern“, gemeint sind die Abschnitte im Beurteilungsbogen und in der Selbstreflexion.

**Wie geprüft wurde:** Aufnahmen beider Bögen im Teststand mit synthetischen Daten (Rechner 1440 px, Handy, jeweils mit ein- und ausgeblendeten Hinweisen, mit und ohne Führungskompetenzen, geführter Ablauf Schritt für Schritt). Vier Prüfer haben unabhängig aus je einem Blickwinkel bewertet (Orientierung und Ablauf, Informationsmenge, Handy und Bedienung, Barrierefreiheit und Sprache). Jeder Befund wurde danach am Code und an den Aufnahmen gegengeprüft: 38 Befunde, 34 bestätigt oder teilweise bestätigt, 4 verworfen. Ein Vollständigkeits-Prüfer hat drei weitere Punkte gefunden. Die Aufnahmen liegen nur lokal (Dateinamen unten als Beleg), sie sind nicht eingecheckt.

So liest du die Tabellen: **Nutzen** ist hoch, mittel oder gering. **Aufwand** S heißt klein, M heißt mittel. **Risiko** sagt, wie leicht dabei etwas anderes kaputtgehen kann.
Alle Punkte ändern nur die Darstellung. Daten, Felder, Speichern, Rollen, Adressen und Berechnungen (GPS, WAS, WIE, Bonus) bleiben, wie sie sind. Die Sonderaufstockung zum Bonus gehört nicht zu dieser Liste.
Drei Punkte habe ich bei der Prüfung auf Vollständigkeit neu gefunden: U8, U11 und U19.

## Welle 1: schnell und sicher (Nutzen hoch, Aufwand S/M, Risiko gering)

**Umgesetzt am 07.12.2026 (U1 bis U5),** jeder Punkt mit eigenem Test, unabhängiger Prüfung und Nachbesserung.
Einzelheiten, Grenzen und offene Entscheidungen stehen in `NEXT-APP-STAND.md` im Abschnitt „UX der Bereiche, Welle 1“.

| Nr. | Was wird besser | Wo | Nutzen | Aufwand | Risiko |
|---|---|---|---|---|---|
| U1 | Textfelder zeigen im geführten Ablauf wieder den ganzen Text | Beurteilung · „Schritt für Schritt“ (Handy, Tablet, Rechner) | hoch | S | gering |
| U2 | Nach „Weiter“ und „Zurück“ beginnt der neue Schritt oben, der Fokus springt mit | beide Bögen · geführter Ablauf und Inhaltsleiste | hoch | S | gering |
| U3 | Der Ergebnis-Kasten steht nicht mehr vor dem Abschnitt | Beurteilung · geführter Ablauf unter 1024 px | hoch | S | gering |
| U4 | Die Vorjahresstufe steht bei den Kompetenzen nur noch einmal | Beurteilung · Kompetenzen | hoch | S | gering |
| U5 | Die Antworten aus der Selbstreflexion stehen direkt an den Feedback-Fragen | Beurteilung · Feedback des Mitarbeiters | hoch | S | gering |

**U1.** In der Beurteilung schrumpfen die Textfelder ab Schritt 3 auf einen schmalen Streifen. Gespeicherte Texte sind abgeschnitten, und leere Felder sehen nicht mehr wie Felder aus. Das wirkt wie Datenverlust, in der Lese-Ansicht sogar dauerhaft. Es ist ein Rückfall von Punkt 27 („Textfelder wachsen mit“). Künftig misst jedes Feld seine Höhe bei jedem Schrittwechsel neu. Text und Speichern bleiben unverändert.
*Beleg:* review-phone-step3-off.png, review-phone-step4-off.png, review-phone-step6-off.png; zum Vergleich self-phone-step3-off.png. Code: parts.tsx:247-253 und :215/219. ReviewForm.tsx ruft useFlow nicht auf, nur SelfForm.tsx:169 tut das.

**U2.** Wer am Ende eines langen Schritts „Weiter“ tippt, landet im neuen Schritt mitten im Inhalt oder an dessen Ende und muss erst nach oben wischen. Künftig rollt die Seite nach jedem Wechsel an den Anfang des neuen Abschnitts. Der Tastatur-Fokus springt auf dessen Überschrift. Das gilt auch für Sprünge über „Inhalt“ und „Alle Schritte“. Vorher spielen wir den Fall einmal im Browser durch.
*Beleg:* self-phone-step2-off.png. Code: parts.tsx:67, :95, :150-155, :180-184.

**U3.** Im geführten Ablauf steht der große GPS-Kasten in den Schritten 4 bis 6 vor dem eigentlichen Abschnitt und füllt den ganzen ersten Bildschirm. In den Schritten 1 bis 3 hängt er darunter. Künftig läuft es wie in der Selbstreflexion: Das Ergebnis erscheint erst am Ende, unter „Feedback“. Das entscheidest du: Soll es zusätzlich in Schritt 2 und 3 stehen bleiben? Dort ändern sich WAS und WIE beim Eintragen.
*Beleg:* review-phone-step4-off.png, review-phone-step5-off.png, review-phone-step6-off.png. Code: ReviewForm.tsx:474; die Lösung in der Selbstreflexion steht in SelfForm.tsx:210-211 und :418.

**U4.** Ist „Vorjahr 2025“ an, steht die Vorjahresstufe an jeder Kompetenz zweimal. Einmal als Marke an den Stufenknöpfen, darunter noch einmal als grauer Kasten, in dem meist nichts anderes steht. Mit Führungskompetenzen sind das zehn fast leere Kästen. Künftig erscheint der Kasten nur, wenn es im Vorjahr eine Begründung gab. So macht es die Selbstreflexion schon heute.
*Beleg:* review-desk-on-sec-comps.png, review-leader-on-sec-comps.png (Abschnitt rund 2.790 px hoch). Code: ReviewForm.tsx:321 gegenüber SelfForm.tsx:248. Ein Test (bogen-hilfen.spec.mjs:245) wird mit Begründung umgestellt.

**U5.** Im Gespräch trägt die Führungskraft das Feedback zu genau den Fragen ein, die der Mitarbeiter in der Selbstreflexion schon beantwortet hat. Seine Antworten sieht sie heute nur in der Seitenleiste. Künftig hat Abschnitt 6 wie die anderen Abschnitte einen Knopf „Selbstreflexion“, beim Öffnen ausgeschaltet. Ist er an, steht unter jeder Frage die Antwort des Mitarbeiters. Das ist nur Anzeige, übernommen wird nichts. Einen Knopf „Übernehmen“ je Frage bauen wir nur, wenn du das ausdrücklich willst.
*Beleg:* review-desk-on-sec-feedback.png (kein Knopf). Code: ReviewForm.tsx:47 (Abschnitt 6 fehlt in der Liste) und :556-566; SelfPeek.tsx:39-42 und :101-113. Dazu kommt ein neuer Test mit ergänzten Testdaten.

## Welle 2: lohnt sich, mehr Aufwand

**Stand 21.12.2026:** U6 (Rest), U7, U8, U9, U10, U12, U13, U14, U15, U16 sowie U19 und U20 aus Welle 3 sind umgesetzt
(`NEXT-APP-STAND.md`, „Rollen-Durchgang“).

| Nr. | Was wird besser | Wo | Nutzen | Aufwand | Risiko |
|---|---|---|---|---|---|
| U6 | „Kommentieren“ drängt sich nicht mehr vor die Bewertung | Beurteilung · Ziele, Kompetenzen, Stärken | mittel | S | gering |
| U7 | Work-Life-Balance: eine Liste zum Anklicken statt zwei Darstellungen | beide Bögen · Feedback, Frage 7 | mittel | S | gering |
| U8 | Der Feedback-Abschnitt spricht in der Beurteilung die Führungskraft an (neu) | Beurteilung · Feedback des Mitarbeiters | mittel | S | gering |
| U9 | Die interne Notiz hängt nicht mehr groß unter jedem Schritt | Beurteilung · Handy, geführter Ablauf | mittel | S | gering |
| U10 | Der Schalter „keine Ziele vereinbart“ widerspricht nicht mehr dem Hinweis darüber | Selbstreflexion · Ziele | mittel | S | gering |
| U11 | „Mit Führungsverantwortung“ steht am Anfang der Kompetenzen (neu) | beide Bögen · Kompetenzen | mittel | S | gering |
| U12 | Die Selbsteinschätzung steht direkt an jedem Ziel | Beurteilung · Ziele | mittel | M | gering |
| U13 | Hinweise haben überall denselben Platz und eine erkennbare Quelle | beide Bögen · Ziele, Stärken, Karriere, Feedback | mittel | M | gering |
| U14 | Leiste oben und Hinweis-Knöpfe sind klarer und am Handy erreichbar | beide Bögen · Leiste oben, Kopf jedes Abschnitts | mittel | M | gering |
| U15 | Am Abschnitt selbst steht, ob noch etwas fehlt | beide Bögen · Abschnittskopf, Schrittkopf am Handy | mittel | M | gering |
| U16 | Die Karriere-Angaben aus der Selbstreflexion sind sichtbar | Beurteilung · Karriereperspektive | mittel | M | gering |

**U6.** Unter jedem Ziel, jeder Kompetenz und jeder Stärke steht ein umrandeter Knopf „Kommentieren“ in einer eigenen Zeile. Das sind bis zu 14 Knöpfe, auch wenn niemand kommentiert. Sie wiegen optisch so viel wie die eigentliche Bewertung. Ohne Kommentar wird daraus ein leiser Textknopf rechts in der Kopfzeile des Eintrags. Am Rechner erscheint er erst, wenn der Mauszeiger oder der Tastatur-Fokus auf dem Eintrag liegt (wie der Papierkorb in Punkt 32). Am Handy ist er immer zu sehen. Sein Name sagt dazu, dass nur Mitbeurteilende und HR die Kommentare sehen. Mit Kommentar bleibt die gelbe Plakette wie heute.
*Beleg:* review-desk-off-sec-comps.png, review-leader-on-sec-comps.png, review-phone-step2-off.png, review-phone-step3-on.png. Code: Comments.tsx:32-35; ReviewForm.tsx:324, :427, :481, :488. Der Text „Kommentieren“ und die Kennungen bleiben (kommentare.spec.mjs:40/46/61).
*Stand 08.12.2026:* für die Kompetenzen umgesetzt (Kompetenz-Karte K8): leise in der Fußzeile jeder Karte, nicht in der Kopfzeile, damit es in jeder Karte am selben Ort zuletzt steht. Offen für Ziele und Stärken. Einzelheiten: `NEXT-APP-STAND.md`, Abschnitt „Kompetenz-Karte“.

**U7.** Bei Frage 7 gibt es dieselbe Auswahl zweimal: runde Knöpfe ohne Beschreibung und darunter eine Liste mit Beschreibung, die man nicht anklicken kann. Künftig gibt es nur noch die Liste. Man klickt die passende Zeile direkt an. Gespeichert wird weiter die Zahl 1 bis 5.
*Beleg:* review-desk-full-off.png und self-desk-full-off.png (Frage 7). Code: parts.tsx:354-370. Der Test fuehrung-vorbelegt.spec.mjs:123-128 bleibt gültig.

**U8 (neu).** In der Beurteilung schreibt die Führungskraft, aber der Abschnitt spricht den Mitarbeiter an: „Bitte teile deine Einschätzung …“ und bei Frage 7 „Wähle die Stufe, die deine letzten Monate am besten beschreibt“. Nur in der Beurteilung bekommt der Abschnitt einen eigenen Einleitungssatz, etwa „Trag hier ein, was der Mitarbeiter im Gespräch zu diesen Fragen sagt“. Frage 7 bekommt eine passende Zeile dazu. Die Fragen selbst bleiben wörtlich gleich, damit der Vergleich mit der Selbstreflexion stimmt (passt gut zu U5).
*Beleg:* review-desk-full-off.png (Abschnitt 6). Code: ReviewForm.tsx:556 nutzt denselben Satz wie SelfForm.tsx:404 (content/form.json:8); parts.tsx:360 mit de.ts:143. Kein Test prüft diese Sätze. Die neuen Texte kommen in Deutsch, Englisch und Italienisch.

**U9.** Am Handy endet jeder Schritt der Beurteilung mit dem Kasten „Interne Notiz“ und dem Knopf „Notiz speichern“. Das sind rund 330 px, die mit dem Schritt nichts zu tun haben. Im geführten Ablauf wird die Notiz künftig zu einer einzigen Zeile, die man aufklappen kann. Der Inhalt bleibt dabei geladen, damit eine noch nicht gespeicherte Notiz nicht verloren geht.
*Beleg:* review-phone-step2-on.png, review-phone-step3-on.png, review-phone-step5-on.png. Code: ReviewForm.tsx:569. InternalNote.tsx:18 hält die Notiz für sich; weder „Entwurf speichern“ noch die Rückfrage beim Verlassen erfassen sie.

**U10.** In der Selbstreflexion steht direkt unter „Deine Zielvereinbarung enthält 2 Ziele“ der Schalter „Für dieses Jahr wurden keine Ziele vereinbart“. Das widerspricht sich, und der Sonderfall drängt sich vor die eigentliche Aufgabe. Gibt es vereinbarte Ziele, rückt der Schalter künftig als leise Zeile unter die Zielliste. Ohne vereinbarte Ziele bleibt er oben.
*Beleg:* self-desk-off-sec-goals.png, self-desk-full-off.png. Code: SelfForm.tsx:325-331.

**U11 (neu).** Der Schalter „Mit Führungsverantwortung“ steht erst nach der fünften Kompetenz. Dabei ändert er die Gewichtung des ganzen Ergebnisses (Ziele 50 %, Kern 25 %, Führung 25 %) und fügt fünf Kompetenzen hinzu. Auch der Hinweis mit „Einschalten“ bei gespeicherten Bögen steht erst dort unten. Künftig stehen Schalter, Erklärung und Hinweise am Anfang des Abschnitts Kompetenzen. Die Führungskompetenzen folgen wie heute nach den Kernkompetenzen.
*Beleg:* review-desk-full-off.png, self-desk-full-off.png. Code: ReviewForm.tsx:464-471, SelfForm.tsx:342-346. Die Tests finden den Schalter über seinen Namen (fuehrung-vorbelegt.spec.mjs:9-10).
*Stand 08.12.2026:* ganz umgesetzt (Kompetenz-Karte K6), in beiden Bögen.

**U12.** Die Selbsteinschätzung der Ziele steht als Sammelkasten unter allen Zielen und unter der Gewichtsleiste. Die Führungskraft muss jeden Wert im Kopf dem richtigen Ziel zuordnen. Ist „Selbstreflexion“ an, steht künftig an jeder Zielkarte direkt bei der Erreichung eine ruhige Zeile wie „Selbsteinschätzung: 105 %“. Zugeordnet wird über den Zielnamen. Nur Ziele ohne passendes Gegenstück bleiben im Sammelkasten.
*Beleg:* review-desk-on-sec-goals.png, review-phone-step2-on.png. Code: ReviewForm.tsx:428-433 und :150; parts.tsx:298 und :328. Die Zeile bekommt einen eigenen Platz unter Gewicht und Erreichung, nicht am Ende der Karte. Vorgesehen ist der Vergleich schon in NEXT-APP-PLAN.md:92-93. Die Tests bogen-hilfen.spec.mjs:76, :143, :147, :164 und :173 werden mit Begründung umgestellt.

**U13.** Ein Hinweis steht mal über, mal unter dem Feld, mal vor und mal nach „Kommentieren“. Alle Kästen tragen das Uhr-Symbol, auch die aus der Selbstreflexion und die aus der laufenden Zielvereinbarung. Künftig gilt überall dieselbe Reihenfolge: zuerst die Beschriftung, dann die Hinweise (Selbstreflexion vor Vorjahr), dann das Eingabefeld, zuletzt Vermerk und „Kommentieren“. Jede Quelle bekommt ein festes Symbol: Vorjahr eine Uhr, Selbstreflexion eine Person, Zielvereinbarung ein Dokument. Damit ist der offene Punkt 15 aus UX-OPTIMIERUNG erledigt.
*Beleg:* review-desk-on-sec-strengths.png, review-desk-on-sec-career.png, self-desk-on-sec-goals.png, self-phone-step4-off.png. Code: LastYear.tsx:16; ReviewForm.tsx:479-490 und :538-553 gegenüber SelfForm.tsx:393-401; SelfForm.tsx:333-337 (die Vorjahresziele rücken vor die Zielliste). Die Kästen bei den Entwicklungsmaßnahmen bleiben über der Liste. Der gedrückte Knopf zeigt weiter das Auge, damit man den Zustand nicht nur an der Farbe erkennt (LastYear.tsx:28).
*Stand 08.12.2026:* für die Kompetenzen umgesetzt (Kompetenz-Karte K4, K5 und K8): Hinweise je Kompetenz aufklappbar (Selbstreflexion vor Vorjahr), dann Feld, Vermerk und „Kommentieren“; Symbole Person und Uhr. Offen für Ziele (Dokument-Symbol), Stärken, Karriere und Feedback, damit auch Punkt 15 aus UX-OPTIMIERUNG.

**U14.** Ist nur ein Teil der Abschnitte eingeblendet, steht der Schalter oben auf „aus“, obwohl man Hinweise sieht. Die Knöpfe „Vorjahr 2025“ und „Selbstreflexion“ sagen nicht, dass sie etwas einblenden. Am Handy belegt die Leiste vor Schritt 1 rund 180 px, und ab Schritt 2 erreicht man sie nicht mehr. Deshalb ändern wir fünf Dinge:
- Der Schalter zeigt den Zusatz „teilweise“.
- Vor den Knöpfen je Abschnitt steht sichtbar „Einblenden:“.
- Die Leiste sieht in beiden Bögen gleich aus.
- Am Handy schrumpft sie auf eine Zeile.
- „Selbstreflexion danebenlegen“ steht am Handy zusätzlich im Menü „…“ der Fußleiste, also aus jedem Schritt erreichbar.

Knopftexte und Kennungen bleiben.
*Beleg:* review-phone-step1-off.png, review-phone-step3-off.png, review-leader-on-sec-comps.png. Code: LastYear.tsx:33 und :51; ReviewForm.tsx:380-386 gegenüber SelfForm.tsx:298-302; parts.tsx:227-228. Die Tests bogen-hilfen.spec.mjs:118/120/124 bleiben gültig.

**U15.** Ob ein Abschnitt noch offen ist, zeigt heute nur ein Punkt in der Inhaltsleiste rechts (erst ab 1024 px Breite) und im Blatt „Alle Schritte“. Was genau fehlt, erfährt man erst im Dialog beim Abschließen oder Abschicken. Künftig steht der Punkt „noch offen“ auch im Kopf des Abschnitts und am Handy im festen Schrittkopf. Darunter steht leise, was fehlt, mit den Sätzen, die heute schon im Dialog stehen. Es kommen keine Zahlen dazu, und im Lesemodus erscheint nichts.
*Beleg:* self-desk-full-off.png (Punkte nur rechts, „Noch offen: 5 Abschnitte“), review-phone-step2-off.png. Code: parts.tsx:95-104, :139, :186, :211-225, :387-394; SelfForm.tsx:214-215. Die Zeile „Schritt n von 6“ bleibt unverändert.

**U16.** Bei der Karriereperspektive zeigt der Knopf „Selbstreflexion“ heute nur den Wunsch des Mitarbeiters. Was er angekreuzt und erläutert hat, fehlt. Künftig trägt jede Option, die er angekreuzt hat, eine kleine Marke „Selbstreflexion“, wie der grüne Punkt bei den Kompetenzen. Seine Erläuterung steht als Hinweis dabei. Das ist nur Anzeige.
*Beleg:* Code: ReviewForm.tsx:271-276 (Abschnitt 5 zählt nur den Wunsch); SelfPeek.tsx:101-113; LevelGuide.tsx:91. Die Aufnahmen können die Lücke nicht zeigen, weil die Testdaten keine Karriere-Angaben enthalten (seed.mjs:143-147). Dazu kommt ein neuer Test mit ergänzten Testdaten.

## Welle 3: später oder nur nach Entscheidung

| Nr. | Was wird besser | Wo | Nutzen | Aufwand | Risiko |
|---|---|---|---|---|---|
| U17 | Leere Begründungen bei Stufe 3 sind am Rechner eingeklappt (Entscheidung) | Beurteilung · Kompetenzen | mittel | S | mittel |
| U18 | „optional“ und „noch offen“ widersprechen sich nicht mehr (Entscheidung) | Selbstreflexion · Kompetenzen | mittel | S | gering |
| U19 | Der Hinweis „keine Zielvereinbarung“ wird ruhig, sobald Ziele eingetragen sind (neu) | Beurteilung · Ziele | gering | S | gering |
| U20 | Der Satz zur Selbstreflexion steht neben ihrem Knopf | Beurteilung · Leiste oben, Gesprächsdaten | gering | S | gering |
| U21 | Der Knopf „Selbstreflexion“ bei den Kompetenzen sagt genauer, was er zeigt | Beurteilung · Kompetenzen | gering | S | gering |

**U17.** Am Rechner steht unter jeder Kompetenz ein leeres, zweizeiliges Feld „Begründung“, auch bei Stufe 3, wo es meist nichts zu begründen gibt. Am Handy ist das schon als „+ Begründung hinzufügen“ gelöst. Der Vorschlag gilt nur für die Beurteilung: Das Feld ist eingeklappt, wenn es leer ist, Stufe 3 gewählt ist und die Selbsteinschätzung nicht um 2 oder mehr Stufen abweicht. Sonst bleibt es offen wie heute. Das musst du entscheiden, weil die Begründung im Gespräch das wichtigste Feld der Führungskraft ist.
*Beleg:* review-desk-off-sec-comps.png, review-leader-on-sec-comps.png, review-phone-step3-on.png. Code: parts.tsx:239 und :257; ReviewForm.tsx:322; analytics.ts:59-67 (die HR-Prüfung verlangt Begründungen nur bei Stufe ungleich 3). Ein Test (bogen-details.spec.mjs:73) muss das Feld vorher aufklappen. In der Selbstreflexion schlagen wir das nicht vor, weil dort ein fehlender Kommentar als offen zählt.
*Stand 08.12.2026:* umgesetzt nach Entscheidung E6 (Kompetenz-Karte K9), am Rechner und am Handy nach derselben Regel, einzeln rücknehmbar (`git revert 1266056 7ef3d26`).

**U18.** In der Selbstreflexion heißt der Kommentar zur Kompetenz „(optional)“. Trotzdem gilt der Abschnitt als „noch offen“, solange ein Kommentar fehlt. Der Mitarbeiter versteht nicht, warum. Du entscheidest, ob die Markierung bei freiwilligen Feldern weiter „noch offen“ heißen soll oder besser „noch leer“. Die Prüfung selbst bleibt, wie sie ist.
*Beleg:* self-desk-full-off.png, self-phone-step3-on.png. Code: SelfForm.tsx:249; flowOpen.ts:18; selfDoc.ts:209; de.ts:304. U16 aus UX-REFERENZEN.md:191 wurde fachlich abgenommen, deshalb ist hier deine Entscheidung nötig.

**U19 (neu).** Oben in den Zielen bleibt der gelb umrandete Satz „Für 2026 gibt es keine Zielvereinbarung. Trage die Ziele hier ein.“ stehen. Das gilt auch, wenn die Ziele längst eingetragen sind, und sogar in einer abgeschlossenen Beurteilung. Sobald Ziele eingetragen sind oder der Bogen nur gelesen wird, steht dort künftig eine neutrale, kurze Zeile ohne gelben Rahmen, etwa „Für 2026 gab es keine Zielvereinbarung.“
*Beleg:* review-desk-full-off.png (abgeschlossen, zwei Ziele, gelber Kasten), review-phone-step2-off.png. Code: ReviewForm.tsx:418-426, Text in de.ts:277. Die Kennung take-goals bleibt, kein Test prüft diesen Satz. Der neue Text kommt in Deutsch, Englisch und Italienisch.

**U20.** Der Satz „Selbstreflexion vom 10.11.2026 liegt vor …“ steht in Abschnitt 1. Der Knopf, mit dem man sie ansieht, steht eine Ebene höher in der Leiste. Künftig steht der Satz unverändert in der Leiste neben „Selbstreflexion danebenlegen“.
*Beleg:* review-desk-top-off.png. Code: ReviewForm.tsx:380-386 und :410-415.

**U21.** Bei den Kompetenzen ist die Selbsteinschätzung immer zu sehen. Der Knopf „Selbstreflexion“ blendet dort nur die Kommentare dazu ein, deshalb ändert sich nach dem Drücken oft kaum etwas. Nur hier bekommt der Knopf einen genaueren Namen, etwa „Kommentare (Selbstreflexion)“, in Deutsch, Englisch und Italienisch.
*Beleg:* review-desk-off-sec-comps.png gegenüber review-desk-on-sec-comps.png. Code: ReviewForm.tsx:273 und :314-315; LastYear.tsx:31-36. Vorher prüfen wir, ob bogen-hilfen.spec.mjs:118 diesen Knopf betrifft.
*Stand 08.12.2026:* umgesetzt (Kompetenz-Karte K7) mit dem Namen „Begründungen (Selbstreflexion)“ (Entscheidung E1).

**Diese Punkte passen gut zusammen:** U3 mit U9 (Beurteilung am Handy), U5 mit U8 (Feedback), U12 mit U13 (Hinweise).

## Bewusst nicht vorgeschlagen

- Fenster „Als Entwurf gespeichert“ nach jedem Speichern: Das wartet schon auf deine Entscheidung (NEXT-APP-STAND.md) und betrifft nicht die Abschnitte.
- „Weiter“ mit dem Namen des nächsten Schritts: Der Hauptknopf würde am Handy abgeschnitten. Der Schrittkopf zeigt den Titel schon.
- Zusammenfassung mit Abgleich vor dem Abschließen: Sie steht schon im Plan und ist kein Abschnitt. Eingriffe in den Abschluss sind bis nach der Jahresrunde zurückgestellt.
- Gesprächsdaten kürzen: Das Datum, das oft korrigiert werden muss und im PDF steht, wäre versteckt. Außerdem kollidiert es mit der Sonderaufstockung am Bonusfeld.
- Mitlaufende Abschnittsköpfe oder Knopfzeilen: Die Seite würde beim Einblenden springen, und am Handy bliebe zu viel fester Rahmen stehen.
- Zahlen an den Hinweis-Knöpfen und Kurzsummen im Abschnittskopf: Das ist mehr Text statt weniger und doppelt zum Ergebnis-Kasten.
- Anzahl offener Abschnitte in der Zeile „Schritt n von 6“: Sie würde bei jeder Eingabe vorgelesen.
- Ansichtswahl oder Schalter ins Blatt „Alle Schritte“ verlegen: Dort sucht niemand Anzeige-Schalter, es dient nur der Navigation.
- Interne Notiz nur im letzten Schritt: Notizen entstehen mitten im Gespräch, und eine ungespeicherte Notiz könnte verloren gehen.
- Quell-Symbol statt Auge im gedrückten Knopf: Den Zustand würde man dann nur noch an der Farbe erkennen.
- „(empfohlen)“ statt „(optional)“: Das klingt nach Pflicht und widerspricht dem Hinweis „alles freiwillig“ beim Abschicken.
- „+ Begründung hinzufügen“ und „Kommentieren“ am Handy nebeneinander: Auf Italienisch und Englisch reicht die Breite nicht, und zwei verschiedene Dinge würden verschwimmen.
