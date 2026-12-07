# Nutzer-Simulation und Ende-zu-Ende-Prüfung der neuen App (01.12.2026)

Geprüft wurde die neue App (`web/`, Stand `2edfa09`) im Browser, als jede Rolle, gegen den Firebase-Emulator mit
erfundenen Testdaten. **Während der Prüfung wurde an der App nichts geändert.** Es wurde nicht gegen echte Daten
gearbeitet und kein echtes Konto benutzt.

Prüfskripte: `tests/audit/` (wiederholbar). Belege: `docs/audit/belege-2026-12-01/`.

## Stand nach der Korrektur (02.12.2026)

Freigabe des Auftraggebers vom 02.12.2026 für alle vier Punkte. Der Bericht unten bleibt als Stand der Prüfung stehen.

| Nr. | Stand | Wie |
|---|---|---|
| S-01 | behoben | Bögen und Lese-Ansicht prüfen die Team-Zugehörigkeit; Test je Rolle |
| S-02 | Regeln fertig und geprüft, **noch nicht eingespielt** | `tests/rules/vorschlag-2.rules` (Stufe 2) und `vorschlag-2b.rules` (Stufe 2b, erst nach Ablösung der bisherigen App); Einspielen durch den Auftraggeber, siehe `docs/konzept/FIRESTORE-REGELN.md` |
| D-01 | behoben | Adresse ohne Kennung öffnet die vorhandene Unterlage; Neuladen zeigt den gespeicherten Stand |
| D-02 | behoben | Gewicht 0 bis 100 %, Erreichung 0 bis 300 %, Beträge 0 bis 9.999.999 |
| D-03 | behoben | Dialog „Inzwischen geändert“ vor dem Überschreiben |
| D-04 | behoben | Entfernen nimmt alle Unterlagen der Person mit |
| D-05, D-06 | behoben | sechs neue Protokoll-Einträge (Abschluss, zurück auf Entwurf, Änderung nach Abschluss, Anlegen, Gespräch) |
| D-07 | behoben | neue Unterlagen nur für 2015 bis laufendes Jahr + 2 |
| S-03 | behoben | `firebase` war schon aktuell; Unterpaket festgelegt, `npm audit` meldet 0 Befunde |
| U-04 | behoben | deutsche Seite „Diese Seite gibt es nicht“ |
| D-08 bis D-10, U-02, U-03, U-05 bis U-07 | offen | niedrig; nicht Teil dieser Runde |
| Nachprüfung Handy, Firefox, Safari, IT/EN | offen | Stufe 4 des Fahrplans |

Tests dazu: `tests/web/pruefung-korrekturen.spec.mjs` (7 Tests) und `tests/rules/pruefen.mjs` (Stufe 2 und 2b).

## Zusammenfassung

| Kennzahl | Wert |
|---|---|
| Prüffälle gesamt | 474 |
| ausgeführt | 432 (91 %) |
| bestanden (PASS) | 362 (76 % aller, 84 % der ausgeführten) |
| teilweise (PARTIAL) | 43 |
| fehlgeschlagen (FAIL) | 27 |
| nicht geprüft (NOT TESTED) | 42 |
| Fehler „kritisch“ | 2 |
| Fehler „hoch“ | 3 |
| Fehler „mittel“ | 5 |
| Fehler „niedrig“ | 8 |
| unvollständige Funktionen | 4 |
| nicht vorhanden (außerhalb des Zwecks der App) | 9 Bereiche |

**Urteil: Die App ist nicht bereit für den Schreibbetrieb mit echten Daten.** Der Jahresablauf funktioniert und es
ging in keinem Test eine Unterlage verloren. Aber jedes angemeldete Konto kann über eine direkte Adresse fremde
Beurteilungen lesen, ändern und abschließen. Das muss vor dem Einschalten von `NEXT_PUBLIC_NW_WRITE=on` behoben sein.

Gesamtnote: **58 von 100** (Aufschlüsselung in Abschnitt 9).

Die 27 fehlgeschlagenen Prüffälle gehen auf 10 Ursachen zurück (S-01 allein erklärt 17).

## Umfang und Grenzen

| Geprüft | Nicht geprüft |
|---|---|
| Neue App, 29 Adressen, 7 Sichten | Bisherige App `index.html` (durch 175 automatische Tests abgedeckt, hier nicht erneut von Hand) |
| Emulator, erfundene Daten | Live-Adresse `nw-performance-next.vercel.app` (dort keine Anmeldung durch mich) |
| Chromium, Bildschirm 1440 px | Firefox, Safari, echtes Handy; Handy-Ansicht nur in den vorhandenen automatischen Tests |
| Deutsch | Italienisch und Englisch (nur Umschalter geprüft) |
| | Screenreader, Last mit vielen Nutzern, echter E-Mail-Versand |

Der Auftrag nennt Supabase. Die App nutzt **Firebase (Firestore)**; geprüft wurde dort.

Rollen im Auftrag und in der App:

| Rolle im Auftrag | In der App | Geprüft als |
|---|---|---|
| System Administrator | gibt es nicht getrennt; HR hat alle Verwaltungsrechte | HR |
| Group HR Director, Local HR Manager | eine HR-Rolle (feste Adressliste), keine Trennung nach Standort | HR |
| Department Manager | Führungskraft | Anna (mit Einladung zum Ziel-Dashboard), Bernd (ohne) |
| Employee | Mitarbeiter mit Konto | Emil |
| Payroll Specialist | gibt es nicht; „Gehaltsrunde“ per Einladung durch HR | über HR geprüft |
| weitere | neues Konto ohne Zuordnung, Gast mit Link, abgemeldet | je eigene Sicht |

## 1. Funktionsinventar

| Bereich | Funktion | Status | Nachweis |
|---|---|---|---|
| Anmeldung | Anmelden, Fehlermeldungen, nur Firmen-Adresse | PASS | A4 1–2 |
| Anmeldung | Registrieren und E-Mail bestätigen | PASS | A3 |
| Anmeldung | Sperre nach vielen Fehlversuchen | PARTIAL | A4 3: im Emulator nicht beurteilbar |
| Start | „Jetzt dran“ je Rolle, Geschäftsjahr | PASS | A1, A2 |
| Suche | Seiten, Personen, Aktionen, Begriffe | PASS | A2, `tests/web/suche` |
| Mein Bereich | Ziele, Selbstreflexion, freigegebene Beurteilung, Kenntnisnahme | PASS | A3 |
| Selbstreflexion | ausfüllen, abschicken, per Gast-Link, kein Doppel | PASS | A3, A4 17–18 |
| Team | Übersicht, Jahr, Aktionen je Person | PASS | A2 |
| Team | Mitarbeiter hinzufügen (auch Doppelklick, Sonderzeichen) | PASS | A4 4–6 |
| Zielvereinbarung | anlegen, Gewichte prüfen, abschließen | PASS | A3, A4 7 |
| Zielvereinbarung | Grenzen der Zahlenfelder | FAIL | D-02 |
| Beurteilung | ausfüllen, GPS, Stufen-Hilfe, Selbstreflexion daneben, Vorjahr | PASS | A2, A3 |
| Beurteilung | neu anlegen, speichern, Seite neu laden | FAIL | D-01 |
| Beurteilung | gleichzeitiges Bearbeiten in zwei Fenstern | FAIL | D-03 |
| Beurteilung | Zugriff nur für Berechtigte | FAIL | S-01 |
| Gespräch | „geführt“ setzen, Termin ändern | PASS | A3 |
| Freigabe | mit Mitarbeiter teilen, Sammel-Freigabe | PASS | A3, A2 |
| Akte, Zwischenstand, Kalibrierung | anzeigen, fremdes Team gesperrt | PASS | A1b |
| Kalibrierung als HR | neue Person erscheint | PARTIAL | A3: nicht gelistet, Ursache offen |
| HR | Liste aller Unterlagen, Filter, Suche mit Sonderzeichen | PASS | A3, A4 23 |
| HR | Zuordnung zu neuer Führungskraft, Verlauf | PASS | A3, A3b 3 |
| HR | Papierkorb, Wiederherstellen | PARTIAL | D-04 |
| HR | Protokoll | PARTIAL | D-05 |
| HR | Jahr abschließen und wieder öffnen | PASS | A3, A3b 8 |
| HR | Benutzer: sperren, entsperren, umbenennen | NOT TESTED | Prüfskript fand die Zeile nicht; durch `tests/web/benutzer` abgedeckt |
| HR | sich selbst sperren oder löschen nicht möglich | PASS | A4 19 |
| HR | Sicherung laden (kaputte Datei), Export CSV | PASS | A4 21–22 |
| Gehaltsrunde | erfassen, Budget, bleibt gespeichert | PASS | A3 |
| Gehaltsrunde | Grenzen der Zahlenfelder | FAIL | D-02 |
| Ziel-Dashboard | anzeigen, Zugriff per Einladung | PASS | A1, A3 |
| Wissen | Stufen, Kompetenzen, Ablauf | PASS | A2 |
| Sprache | Umschalter DE/IT/EN | PASS | A2 |
| Unbekannte Adresse | Fehlerseite | PARTIAL | englische Standardseite |

Nicht vorhanden, weil die App ein Performance Manager ist und kein volles Personalsystem (kein Fehler):
Abwesenheit und Urlaub, Onboarding und Offboarding, Verträge, Kostenstellen, Gesellschaften und Standorte als
Rechteebene, Lohn-Export, Recruiting, Benachrichtigungen und E-Mail-Versand (bewusst entschieden am 30.11.2026),
getrennte Rollen für Systemverwaltung und Lohnbüro.
Nachtrag 07.12.2026: Mitteilungen in der App (Glocke) beauftragt und gebaut, siehe `docs/konzept/NEXT-APP-STAND.md`;
E-Mail-Versand weiterhin nicht.

## 2. Rollen- und Rechte-Matrix

Menü je Rolle (alle PASS):

| Rolle | Sichtbare Menüpunkte |
|---|---|
| abgemeldet | keine; jede der 29 Adressen führt zur Anmeldung |
| HR | Start, Mein Bereich, Mein Team, HR, Gehaltsrunde, Ziel-Dashboard, Wissen |
| Führungskraft mit Einladung | Start, Mein Bereich, Mein Team, Ziel-Dashboard, Wissen |
| Führungskraft | Start, Mein Bereich, Mein Team, Wissen |
| Mitarbeiter, neues Konto | Start, Mein Bereich, Wissen |
| Gast mit Link | nur die eigene Selbstreflexion; ungültiger Code wird abgewiesen |

Direkter Aufruf einer Adresse (✔ = richtig gesperrt oder richtig erlaubt, ✘ = Fehler):

| Adresse | Mitarbeiter | neues Konto | fremde Führungskraft |
|---|---|---|---|
| `/hr` und alle 8 Unterseiten | ✔ gesperrt | ✔ gesperrt | ✔ gesperrt |
| `/gehalt`, `/ziele` | ✔ gesperrt | ✔ gesperrt | ✔ gesperrt |
| `/team/akte`, `/team/zwischenstand` fremder Person | ✔ gesperrt | ✔ gesperrt | ✔ gesperrt |
| `/team/beurteilung` fremder Person | ✘ offen, speicherbar | ✘ offen, speicherbar | ✘ offen, speicherbar |
| `/team/ziele` (Bogen der Führungskraft) | ✘ offen, speicherbar | ✘ offen, speicherbar | ✘ offen, speicherbar |
| `/team/selbst` fremder Person | ✘ lesbar | ✘ lesbar | ✘ lesbar |

Ergebnis: 40 von 54 Zugriffsprüfungen bestanden, 14 fehlgeschlagen; 3 von 3 Schreibversuchen auf eine fremde
Beurteilung gelangen (Fehler S-01).

## 3. Abläufe von Anfang bis Ende

Ein Jahr für eine neue Mitarbeiterin, 27 Schritte (A3), dazu 9 Nachweise (A3b):

| Schritt | Ergebnis |
|---|---|
| Führungskraft legt Mitarbeiterin an | PASS |
| Zielvereinbarung fürs Folgejahr anlegen und abschließen | PASS |
| Mitarbeiterin registriert sich, bestätigt E-Mail, sieht ihre Ziele | PASS |
| Selbstreflexion ausfüllen und abschicken | PASS |
| Führungskraft sieht „Eingereicht“, beginnt Beurteilung | PARTIAL (Prüfskript brach an einer Anzeige ab; Folgeschritt lief) |
| Beurteilung abschließen | PASS; ohne ein einziges Ziel möglich nach Warnung „Trotzdem abschließen“ (D-08) |
| Gespräch geführt, Freigabe an Mitarbeiterin | PASS |
| Mitarbeiterin sieht Beurteilung, bestätigt Kenntnisnahme | PASS |
| Mitarbeiterin kommt nicht in Team, HR, Gehalt | PASS |
| HR findet alle drei Unterlagen, Gehaltsrunde bleibt gespeichert | PASS |
| Protokoll zeigt Anlegen und Freigabe | FAIL (D-05) |
| HR ordnet neuer Führungskraft zu, Verlauf und Unterlagen unverändert | PASS |
| Alte Führungskraft hat keinen Zugriff mehr auf Akte | PASS |
| Neue Führungskraft entfernt die Person, alles im Papierkorb | FAIL (D-04) |
| HR stellt wieder her, Feld für Feld gleich | PASS (A3b 7: keine Abweichung, 5 von 5 Unterlagen) |
| Jahr abschließen: Speichern ändert nichts, Meldung erscheint | PASS |
| Jahr wieder öffnen | PASS |
| Konto sperren und entsperren | NOT TESTED in dieser Prüfung |

## 4. Datenbestand

| Prüfung | Ergebnis |
|---|---|
| Geht eine Unterlage verloren? | Nein, in keinem Test |
| Zuordnung Person, Jahr, Art nach Wechsel der Führungskraft | unverändert (A3b 3) |
| Wiederherstellen aus dem Papierkorb | Feld für Feld gleich (A3b 7) |
| Jahressperre | hält: kein Schreiben nach Abschluss |
| Doppelklick auf „Hinzufügen“ und „Entwurf speichern“ | je genau ein Eintrag (A4 6, 13) |
| Skript-Text im Namen | wird als Text gezeigt (A4 4) |
| 11 500 Zeichen mit Emoji | vollständig gespeichert (A5) |
| Doppelte Beurteilung je Person und Jahr | **möglich** (D-01): im Test lagen 3 Beurteilungen für eine Person vor |
| Verwaiste Unterlagen | **möglich** (D-04): 4 Unterlagen blieben liegen, während die Person im Papierkorb war |
| Überschreiben ohne Warnung | **möglich** (D-03) |
| Unsinnige Zahlen | werden gespeichert (D-02) |
| Rundung | GPS als `3.0000000000000004` gespeichert; Anzeige richtig (D-10) |
| Platz-Prüfung gegen die Sicherung (vor der Prüfung) | „Jede Unterlage steht an ihrem Platz“ |

## 5. Bedienung

Gut: klare Meldungen bei der Anmeldung; Nachfrage beim Verlassen mit ungespeicherten Eingaben (auch beim Neuladen);
Abschluss-Prüfung nennt, was fehlt; Hinweis bei fehlendem Netz, Eingaben bleiben stehen; kein Konsolenfehler auf 32
Seiten; gesperrte Bereiche erklären sich in einem Satz.

Auffällig:

| Nr. | Beobachtung | Schwere |
|---|---|---|
| U-01 | 32 von 179 Knopf-Arten ohne messbare Wirkung beim Klick. Meist schon gewählte Umschalter, Sortieren bei einer Zeile, Drucken. Nicht einzeln nachgeprüft | niedrig |
| U-02 | „Ziele übernehmen“ in der Selbstreflexion ist überflüssig, seit die Ziele von selbst übernommen werden | niedrig |
| U-03 | Führungskraft ist in der Selbstreflexion nicht vorbelegt, wenn es nur eine Zielvereinbarung fürs Folgejahr gibt | niedrig |
| U-04 | Unbekannte Adresse zeigt eine englische Standardseite ohne Weg zurück in die App | niedrig |
| U-05 | Strg+K direkt nach dem Schließen der Suche öffnet sie nicht wieder | niedrig |
| U-06 | Namensfeld ohne Längengrenze (299 Zeichen gespeichert; Tabelle bleibt im Bild) | niedrig |
| U-07 | Menü einer neuen Person zeigt „Termin ändern“, obwohl noch kein Gespräch geplant wurde (Termin kommt aus dem Zielbogen) | niedrig |
| U-08 | 27 Knöpfe in langen Bögen hat das Prüfskript nicht erreicht | NOT TESTED |

## 6. Sicherheit und Zugriff

### S-01 Fremde Beurteilungen sind für jedes Konto lesbar und änderbar (kritisch)

- Funktion: Beurteilung, Zielvereinbarung, Lese-Ansicht der Selbstreflexion
- Rolle: Mitarbeiter, neues Konto ohne Zuordnung, Führungskraft eines anderen Teams
- Schritte: anmelden; Adresse `/team/beurteilung?m=tm-clara&jahr=2026&id=ap-clara-review` öffnen; „Fachliche
  Stärken“ ändern; „Abschließen“
- Erwartet: „Dieser Mitarbeiter gehört nicht zu deinem Team.“
- Tatsächlich: Bogen öffnet mit allen Inhalten (39 Felder, 2 Speicher-Knöpfe); Meldung „Beurteilung für Clara
  Beispiel abgeschlossen“; der Text steht geändert in der Datenbank. Dreimal wiederholt, dreimal gelungen
- Ursache: `web/src/features/forms/useFormContext.ts` prüft nur, ob Unterlage und Person zusammenpassen, nicht, ob
  das Konto die Person führen darf. Akte und Zwischenstand prüfen das, die Bögen nicht. Die Lese-Ansicht
  `/team/selbst` hat dieselbe Lücke
- Empfehlung: dieselbe Team-Prüfung wie in der Akte in `useFormContext` und in der Lese-Ansicht; HR bleibt erlaubt;
  Test je Rolle ergänzen
- Belege: `belege-2026-12-01/a1b-schreibversuch-ma.png`, `-neu.png`, `-fkB.png`; `tests/audit/a1b-rechte-nachweis.spec.mjs`

### S-02 Die Datenbank-Regeln lassen dasselbe ohne die App zu (kritisch)

- Funktion: Firestore-Regeln (`tests/rules/vorschlag.rules`)
- Rolle: jedes Konto; beim Lesen auch die anonyme Sitzung eines Gast-Links
- Schritte: `node tests/rules/pruefen.mjs vorschlag`
- Erwartet: Lesen und Schreiben nur für Führungskraft, betroffene Person und HR
- Tatsächlich: Der Regel-Test führt als „derzeit erlaubt“ auf: Gast-Sitzung liest alle Beurteilungen und alle
  Mitarbeiter; fremdes Konto liest und ändert eine Beurteilung; Führungskraft ändert die Beurteilung eines fremden Teams
- Ursache: `teamAppraisals` und `teamMembers` haben `allow read: if isAuthenticated()`, Schreiben `if isAccount()`.
  Bekannte offene „Stufe 2“
- Empfehlung: Stufe 2 umsetzen (Zugriffsliste je Unterlage, Abfragen umstellen). Das fasst alte Unterlagen an und
  braucht deine ausdrückliche Freigabe und die Platz-Prüfung. S-01 schließt nur die Tür in der App; erst S-02
  schließt sie wirklich
- Beleg: Ausgabe des Regel-Tests

Weitere Punkte:

| Nr. | Punkt | Schwere |
|---|---|---|
| S-03 | `npm audit`: 4 Befunde in `@grpc/grpc-js` (kommt mit `firebase`). Behebung nur durch Update, braucht Freigabe | mittel |
| S-04 | Sperre nach Fehlversuchen im Emulator nicht prüfbar | NOT TESTED |
| — | Skript-Text in Eingaben wird nicht ausgeführt; CSV ohne Formel-Zellen; HR kann sich nicht selbst aussperren; abgemeldet ist alles gesperrt | PASS |

## 7. Unvollständige Funktionen

| Funktion | Was fehlt |
|---|---|
| Protokoll | zeichnet Freigabe, „Gespräch geführt“, Abschluss und Anlegen nicht auf (D-05) |
| Papierkorb nach Wechsel der Führungskraft | Unterlagen der früheren Führungskraft bleiben liegen (D-04) |
| Schutz bei gleichzeitigem Bearbeiten | fehlt (D-03) |
| Grenzen der Zahlenfelder | fehlen (D-02) |

## 8. Fehlerliste nach Dringlichkeit

| Nr. | Schwere | Kurz |
|---|---|---|
| S-01 | kritisch | Fremde Bögen für jedes Konto offen und speicherbar |
| S-02 | kritisch | Regeln erlauben Lesen und Ändern fremder Unterlagen |
| D-01 | hoch | Neue Beurteilung: nach Neuladen leerer Bogen, zweites Speichern legt ein Doppel an |
| D-03 | hoch | Zwei Fenster: die spätere Speicherung überschreibt die frühere ohne Hinweis |
| D-04 | hoch | Entfernen nach Wechsel der Führungskraft: Dialog verspricht Papierkorb, Unterlagen bleiben liegen |
| D-02 | mittel | Zahlenfelder nehmen negative und riesige Werte an |
| D-05 | mittel | Protokoll lückenhaft |
| D-06 | mittel | Abgeschlossene Beurteilung lässt sich durch erneutes „Abschließen“ ändern, im Verlauf nur 1 Fassung |
| D-07 | mittel | Jahr 1900 in der Adresse öffnet einen Bogen für 1900 |
| S-03 | mittel | 4 Befunde in einer Abhängigkeit |
| D-08 | niedrig | Beurteilung ohne Ziele abschließbar (nach Warnung), WAS 0,00 |
| D-09 | niedrig | Kalibrierung als HR zeigte neue Person nicht (Ursache offen) |
| D-10 | niedrig | GPS mit Rundungsrest gespeichert |
| U-02 bis U-06 | niedrig | siehe Abschnitt 5 |

### D-01 Neue Beurteilung: Neuladen zeigt leeren Bogen, Doppel entsteht (hoch)

- Funktion: Beurteilung · Rolle: Führungskraft
- Schritte: `/team/beurteilung?m=tm-david&jahr=2026` (ohne `id`) öffnen; Text eingeben; „Entwurf speichern“; Seite neu laden
- Erwartet: der gespeicherte Entwurf erscheint; je Person und Jahr eine Beurteilung
- Tatsächlich: Der Bogen ist leer (0 von 11 500 Zeichen sichtbar). Gespeichert wurde unter einer neuen Kennung
  `appr_…`, obwohl für David schon ein Entwurf bestand: danach 3 Beurteilungen für dieselbe Person
- Ursache: `useFormContext.ts` vergibt ohne `id` bei jedem Laden eine neue Kennung (`'appr_' + Date.now()`), sucht
  nicht nach einer vorhandenen Beurteilung für Person und Jahr und trägt die Kennung nach dem ersten Speichern nicht
  in die Adresse ein
- Empfehlung: ohne `id` zuerst die vorhandene Beurteilung für Person und Jahr suchen und öffnen; nach dem ersten
  Speichern die Adresse um `id` ergänzen. Kein Eingriff in vorhandene Daten
- Beleg: `tests/audit/a5-nachpruefung.spec.mjs`. Einschränkung: Über die Team-Übersicht öffnet die App einen
  vorhandenen Entwurf richtig mit `id`; der Fehler tritt bei neuer Beurteilung plus Neuladen und bei Adressen ohne `id` auf

### D-03 Gleichzeitiges Bearbeiten überschreibt ohne Hinweis (hoch)

- Funktion: Beurteilung · Rolle: Führungskraft, HR
- Schritte: dieselbe Beurteilung in zwei Fenstern öffnen; in Fenster 1 ändern und speichern; in Fenster 2 anderes ändern und abschließen
- Erwartet: Hinweis „Die Unterlage wurde inzwischen geändert“
- Tatsächlich: Fenster 2 meldet Erfolg; die Änderung aus Fenster 1 ist weg
- Ursache: Speichern schreibt den ganzen Bogen, ohne den Stand beim Öffnen mit dem aktuellen Stand zu vergleichen
- Empfehlung: Änderungszeit beim Öffnen merken und vor dem Speichern vergleichen; bei Abweichung nachfragen
- Beleg: A4 Schritt 15

### D-04 Entfernen nach Wechsel der Führungskraft lässt Unterlagen liegen (hoch)

- Funktion: Mitarbeiter entfernen, Papierkorb · Rolle: neue Führungskraft, HR
- Schritte: HR ordnet David von Anna zu Bernd; Bernd entfernt David
- Erwartet: wie der Dialog sagt: „David Muster und alle 4 Unterlagen … kommen in den Papierkorb“
- Tatsächlich: Im Papierkorb steht David mit 0 Unterlagen. Die 4 Unterlagen bleiben in der laufenden Sammlung und
  erscheinen weiter in der HR-Liste. Wiederherstellen meldet „mit 0 Unterlagen“; danach ist alles vollständig (kein Verlust)
- Ursache: Nach der Zuordnung tragen die Unterlagen weiter die Kennung der früheren Führungskraft (gewollt, damit
  Altes unverändert bleibt). Das Entfernen nimmt nur Unterlagen mit, die dem entfernenden Konto gehören
- Empfehlung: beim Entfernen alle Unterlagen der Person mitnehmen, unabhängig vom Eigentümer, oder den Dialog
  ehrlich formulieren. Berührt Papierkorb-Logik, daher mit Platz-Prüfung
- Belege: A3 Schritte 23 und 25, A3b Schritte 5 bis 7, `belege-2026-12-01/a3-23.png`

### D-02 Zahlenfelder ohne Grenzen (mittel)

- Funktion: Zielgewicht, Zielerreichung, Gehaltsrunde · Rolle: Führungskraft, HR
- Schritte: −20 oder 99999 als Gewicht; −5 oder 999 als Erreichung; −5000 oder 99999999999 als Gehalt
- Erwartet: Eingabe wird abgelehnt oder begrenzt
- Tatsächlich: Werte bleiben stehen („100079 % verteilt“, Budget „30.000.002 %“). Abschließen mit Gewichten ≠ 100 %
  wird aufgehalten; die GPS wird bei 999 % auf 4,00 begrenzt. Als Entwurf sind die Werte speicherbar
- Ursache: Felder prüfen nur „ist eine Zahl“
- Empfehlung: Grenzen am Feld (Gewicht 0 bis 100, Erreichung 0 bis 200, Beträge ≥ 0 mit Obergrenze) und Hinweistext.
  Das ist eine Validierung und liegt im Schutzbereich: erst nach deiner Entscheidung
- Beleg: A4 Schritte 8, 11, 20

### D-05 Protokoll lückenhaft (mittel)

- Funktion: HR-Protokoll · Rolle: HR
- Schritte: Mitarbeiter anlegen, „Gespräch geführt“, Beurteilung freigeben; Protokoll öffnen
- Erwartet: alle drei Schritte mit Zeit und Person
- Tatsächlich: 0 Einträge. Aufgezeichnet werden nur: Zuordnung, Entfernen, Wiederherstellen, Jahr abschließen,
  Änderung durch HR, Konto umbenennen und löschen
- Ursache: Diese Schritte schreiben keinen Protokoll-Eintrag
- Empfehlung: Freigabe, Abschluss, Wieder-Öffnen und „Gespräch geführt“ ergänzen (neue Einträge, nichts Altes wird berührt)
- Beleg: A3 Schritt 16, A3b Schritt 1

### D-06 Abgeschlossene Beurteilung ohne Spur änderbar (mittel)

- Funktion: Beurteilung · Rolle: Führungskraft
- Schritte: abgeschlossene Beurteilung öffnen, Feld ändern, „Abschließen“
- Erwartet: neue Fassung im Verlauf, Eintrag im Protokoll; nach Freigabe ein Hinweis an die betroffene Person
- Tatsächlich: Änderung gespeichert; im Verlauf 1 Fassung; kein Protokoll-Eintrag. (Bei „Entwurf speichern“ fragt
  die App vorher nach.)
- Ursache: Fassungen entstehen nicht bei jedem Abschluss; Protokoll siehe D-05
- Empfehlung: bei jeder Änderung einer abgeschlossenen Beurteilung eine Fassung und einen Protokoll-Eintrag schreiben
- Beleg: A4 Schritt 15, A1b

### D-07 Unsinniges Jahr wird angenommen (mittel)

- Schritte: `/team/beurteilung?m=tm-clara&jahr=1900`
- Erwartet: „Dieser Bogen wurde nicht geöffnet“ · Tatsächlich: Bogen „Beurteilung 1900“ öffnet und wäre speicherbar
- Ursache: geprüft wird nur „vier Ziffern“ · Empfehlung: nur Jahre im sinnvollen Bereich zulassen · Beleg: A4 Schritt 16

## 9. Gesamtnote

| Bereich | Gewicht | Note | Begründung |
|---|---|---|---|
| Funktionen im Normalfall | 25 % | 85 | Jahresablauf vollständig, 22 von 27 Schritten ohne Befund |
| Zugriff und Sicherheit | 25 % | 20 | zwei kritische Lücken |
| Datenbestand | 20 % | 60 | kein Verlust, aber Doppel, Überschreiben und liegen gebliebene Unterlagen möglich |
| Bedienung | 15 % | 80 | klar und ruhig; Kleinigkeiten |
| Nachvollziehbarkeit (Protokoll, Fassungen) | 10 % | 45 | wichtige Schritte fehlen |
| Prüf-Abdeckung | 5 % | 70 | 91 % ausgeführt; Handy, weitere Browser und Sprachen offen |
| **Gesamt** | | **58** | |

## 10. Fahrplan

| Stufe | Inhalt | Braucht deine Freigabe? |
|---|---|---|
| 1, vor dem Schreibbetrieb | S-01 (Team-Prüfung in den Bögen), D-01 (kein Doppel), D-07 (Jahr prüfen) | nein, reine Fehlerbehebung in der neuen App |
| 1, vor dem Schreibbetrieb | S-02 (strengere Regeln, Stufe 2) | **ja**, fasst alte Unterlagen an; mit Platz-Prüfung |
| 2 | D-03 (Hinweis bei gleichzeitigem Bearbeiten), D-04 (Entfernen nimmt alles mit), D-05 und D-06 (Protokoll, Fassungen) | D-04 mit Platz-Prüfung; sonst nein |
| 2 | D-02 (Grenzen der Zahlenfelder) | **ja**, Validierung liegt im Schutzbereich |
| 3 | S-03 (`firebase` aktualisieren) | **ja**, Abhängigkeit |
| 3 | U-02 bis U-07, deutsche Fehlerseite, D-08 bis D-10 | nein |
| 4 | Nachprüfung: dieselben Skripte erneut, dazu Handy, Firefox, Safari, IT und EN, Konto sperren, die 27 nicht erreichten Knöpfe | nein |

## Anhang: Prüfläufe

| Lauf | Inhalt | Fälle | PASS | PARTIAL | FAIL | NOT TESTED |
|---|---|---|---|---|---|---|
| A1 | 6 Rollen × 29 Adressen, Gast-Link | 179 | 174 | 5 | 0 | 0 |
| A1b | Zugriff per direkter Adresse | 54 | 40 | 0 | 14 | 0 |
| A1b | Schreibversuche auf fremde Beurteilung | 3 | 0 | 0 | 3 | 0 |
| A2 | jeder Knopf auf 32 Seiten | 179 | 106 | 32 | 0 | 41 |
| A3 | Jahresablauf | 27 | 22 | 2 | 3 | 0 |
| A3b | Nachweise | 9 | 5 | 1 | 2 | 1 |
| A4, A5 | Grenzfälle und Nachprüfung | 23 | 15 | 3 | 5 | 0 |
| **Summe** | | **474** | **362** | **43** | **27** | **42** |

Bei A2 zählen 14 gesperrte und 27 nicht erreichte Knöpfe als nicht geprüft. Zwei Schritte in A3 und zwei in A4
scheiterten zuerst am Prüfskript und wurden in A3b und A5 nachgeprüft; gewertet ist das Ergebnis der Nachprüfung.
