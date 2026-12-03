# KI-Assistent: Konzept und Stand (Phase 1, Stand 03.12.2026)

**Status (03.12.2026): Phase 1 ist gebaut und ausgeschaltet.** Freigabe des Auftraggebers vom 02.12.2026 für
Phase 1, das Paket `@anthropic-ai/sdk` und die Sammlung `aiUsage`. Es gibt die Server-Route `/api/ki` mit allen
Prüfungen und 8 Tests mit nachgebildetem Anthropic. Es gibt noch **keine Knöpfe in der Oberfläche**, keinen
Schlüssel und keinen echten Aufruf. Solange `NW_KI` bei Vercel nicht auf `on` steht, antwortet die Route wie eine
Adresse, die es nicht gibt. Nächster Haltepunkt: Durchsicht und Entscheidung über Probeaufrufe mit erfundenen Texten.

Stand der Umsetzung:

| Teil | Datei | Stand |
|---|---|---|
| Regeln, Grenzen, Namen ersetzen, feste Anweisungen | `web/src/server/ki.ts` | fertig, geprüft |
| Route | `web/src/app/api/ki/route.ts` | fertig, aus |
| Tageszähler `aiUsage/<uid>_<JJJJ-MM-TT>` | `web/src/server/google.ts` (`readCounters`, `bumpCounter`) | fertig, gegen die Test-Datenbank geprüft |
| Tests | `web/src/server/ki.test.ts` | 8 Tests: Schalter, Anmeldung, Gast, Pilotliste, Eingabe, Namen, Aufruf je Funktion, Limit, Antwort, Protokoll |

Abweichung vom Konzept, bewusst: `claude-haiku-5-5` denkt von sich aus mit. Schreibhilfe und Copilot laufen deshalb
mit Aufwand `low`, damit die Antwort in die Obergrenze passt. Ob 800 und 1.000 Token reichen, zeigt erst ein echter
Probeaufruf (Haltepunkt nach Phase 1).

## 1. Grundsätze

- Die KI unterstützt beim Formulieren und Vorbereiten. Sie speichert nichts, setzt keine Stufe, kein Ziel, keinen
  GPS und keinen Abschluss.
- Jede Übernahme ist ein bewusster Klick der Person. Der Vorschlag steht sichtbar getrennt vom eigenen Text.
- Hinweis an jeder Stelle: **„KI-Vorschlag, bitte prüfen. Die Bewertung triffst du.“**
- Der Browser ruft Anthropic nie direkt auf. Der API-Schlüssel liegt nur als Geheimnis bei Vercel
  (`ANTHROPIC_API_KEY`), nie im Repository, im Chat, in `index.html` oder im Browser-Speicher.
- Gebaut wird nur in der neuen App (`web/`). Die bisherige App bleibt unverändert.

## 2. Drei Funktionen

| Funktion | Für wen | Wo | Modell | Was sie tut |
|---|---|---|---|---|
| Schreibhilfe | alle | Textfelder in Selbstreflexion, Beurteilung, Zielvereinbarung | `claude-haiku-5-5` | Eigenen Text klarer, kürzer oder konkreter fassen; Rechtschreibung; in DE, IT oder EN |
| Copilot | Führungskraft, HR | Seitenleiste im Bogen | `claude-haiku-5-5` | Fragen zum Verfahren beantworten („Was bedeutet Stufe 3 bei Zusammenarbeit?“), SMART-Prüfung eines Ziels, Hinweis auf fehlende Beispiele. Grundlage sind die Inhalte der App (Stufen, Kompetenzen, Ablauf) |
| Coach | Führungskraft | Vorbereitung des Gesprächs | `claude-sonnet-5-5`, Denken adaptiv, Aufwand `medium` | Gesprächsleitfaden aus dem eigenen Entwurf: Einstieg, heikle Punkte, Fragen, Formulierungen ohne Bewertungsfehler |

Der Coach schlägt nie eine Stufe vor. Wird danach gefragt, erklärt er die Verhaltensanker und verweist auf die
Entscheidung der Führungskraft.

## 3. Aufbau

```
Browser (neue App)                Server (Vercel, Route der neuen App)             Anthropic
┌──────────────────┐  POST        ┌──────────────────────────────────────┐  HTTPS  ┌─────────┐
│ Textfeld + Knopf │ ───────────▶ │ /api/ki                              │ ──────▶ │ Claude  │
│ Vorschlag-Karte  │ ◀─────────── │ 1 Schalter an?   2 Anmelde-Token     │ ◀────── │         │
└──────────────────┘   Vorschlag  │ 3 Pilotliste     4 Tageslimit        │         └─────────┘
                                  │ 5 Eingabe prüfen 6 Namen ersetzen    │
                                  │ 7 Aufruf         8 Namen zurücksetzen│
                                  └──────────────────────────────────────┘
                                         │ zählt nur: aiUsage/<uid>_<datum>
```

Anfrage: `{ mode: 'write' | 'copilot' | 'coach', text, context?, names?, lang }`. Andere Werte für `mode` werden
abgelehnt. Die Anweisungen an das Modell (System-Prompts) liegen fest auf dem Server; der Browser kann sie weder
lesen noch ändern.

Prüfungen in dieser Reihenfolge, jede mit eigener, allgemeiner Fehlermeldung:

1. Schalter `NW_KI=on` auf dem Server, sonst 404. Die Oberfläche zeigt die Knöpfe nur mit `NEXT_PUBLIC_NW_KI=on`.
2. Anmelde-Token wie bei den bestehenden Routen (`web/src/server/google.ts`: `callerOf`). Anonyme Gäste (Link ohne
   Konto) werden abgelehnt.
3. Pilotgruppe: Adresse steht in `NW_KI_PILOT` (Liste bei Vercel, nicht im Repository). Leere Liste = niemand.
4. Tageslimit je Person und Funktion.
5. Eingabe: Höchstlänge je Funktion, nur Text.
6. Namen und Kennungen ersetzen (Abschnitt 5).
7. Aufruf mit fester Obergrenze der Antwortlänge je Funktion.
8. Antwort prüfen (`stop_reason`), Platzhalter zurücksetzen, zurückgeben.

| Funktion | Eingabe höchstens | Antwort höchstens (`max_tokens`) | Tageslimit je Person |
|---|---|---|---|
| Schreibhilfe | 4.000 Zeichen | 800 | 40 |
| Copilot | 6.000 Zeichen | 1.000 | 30 |
| Coach | 12.000 Zeichen | 4.000 (einschließlich Denken) | 8 |

Die Werte stehen an einer Stelle auf dem Server und lassen sich ohne Umbau ändern.

## 4. Technik des Aufrufs

- Offizielles Paket `@anthropic-ai/sdk` auf dem Server. **Das ist eine neue Abhängigkeit der neuen App** und braucht
  die Zustimmung des Auftraggebers (Regel „Abhängigkeiten“). Es kommt nichts in den Browser-Code.
- Schreibhilfe und Copilot: `claude-haiku-5-5`. Dieses Modell hat keinen automatischen Ersatz bei einer Ablehnung.
  Meldet es `stop_reason: "refusal"`, zeigt die App: „Dazu kann die KI nichts vorschlagen. Bitte selbst
  formulieren.“ Kein zweiter Versuch mit einem anderen Modell, damit Kosten und Verhalten vorhersehbar bleiben.
- Coach: `claude-sonnet-5-5` mit `thinking: { type: "adaptive" }`, Aufwand `medium`, dazu der serverseitige Ersatz
  bei Ablehnung (`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`). Kein erzwungener
  Werkzeug-Aufruf und kein abgeschaltetes Denken, beides lehnt dieses Modell ab.
- `stop_reason` wird immer ausgewertet: `end_turn` = in Ordnung; `max_tokens` = Antwort als „gekürzt“ kennzeichnen;
  `refusal` = Meldung wie oben; alles andere = allgemeiner Fehler.
- Zwischenspeicher für gleichbleibende Anweisungen (Prompt Caching) ist am System-Prompt gesetzt. Er wirkt erst ab
  einer Mindestlänge; beim Coach und Copilot (mit den Kompetenz-Texten) ist sie erreicht, bei der Schreibhilfe
  voraussichtlich nicht. Das wird in Phase 1 gemessen (`cache_read_input_tokens`), nicht angenommen.
- Protokolle des Servers enthalten nur: Zeitpunkt, Funktion, Dauer, Token-Zahlen, Ergebnis-Art. **Nie** Eingabe
  oder Antwort.

## 5. Datenschutz im Ablauf

- Vor dem Aufruf ersetzt der Server Namen durch Platzhalter (`[Person 1]`, `[Führungskraft]`). Die Namen kommen aus
  dem geöffneten Bogen (`names`) und werden nach der Antwort wieder eingesetzt. Die Zuordnung lebt nur für die Dauer
  der Anfrage im Arbeitsspeicher.
- Zusätzlich entfernt der Server: E-Mail-Adressen, Kennungen der Datenbank, Geldbeträge mit Währung, Personalnummern
  (Muster). Gehaltsdaten sind in keiner der drei Funktionen Teil der Eingabe; die Gehaltsrunde bekommt keinen
  KI-Knopf.
- Grenze, offen gesagt: Freitext kann Personen auch ohne Namen erkennbar machen („unser einziger Schichtleiter in
  Halle 2“). Das lässt sich technisch nicht sicher verhindern. Deshalb der Hinweis im Fenster und die Einweisung der
  Pilotgruppe.
- Gespeichert wird von der KI-Funktion nur der Zähler (Abschnitt 6). Vorschläge, die niemand übernimmt, sind nach
  dem Schließen weg.

## 6. Ergänzung des Datenmodells

Neue Sammlung, sonst nichts. Bestehende und historische Daten bleiben unberührt.

| Was | Wo | Wer schreibt | Inhalt |
|---|---|---|---|
| Tageszähler | `aiUsage/<uid>_<JJJJ-MM-TT>` | nur der Server (Dienstkonto) | `uid`, `date`, `write`, `copilot`, `coach` (Zahlen), `updatedAt` |

Die Regeln brauchen keine Änderung: Was nicht ausdrücklich erlaubt ist, ist für Browser gesperrt. Der Server
schreibt mit dem Dienst-Schlüssel (`NW_SERVICE_ACCOUNT`), der für „Konto löschen“ ohnehin vorgesehen ist. Ohne
diesen Schlüssel bleibt die KI aus.

## 7. Kosten (Schätzung)

Preise laut Anthropic-Unterlagen zum Zeitpunkt des Konzepts; vor einer Budget-Entscheidung auf der Preisseite
gegenprüfen. Haiku 5.5: 0,10 $ je Million Eingabe-Token, 0,50 $ je Million Ausgabe-Token. Sonnet 5.5: 2 $ und 10 $.

| Funktion | je Aufruf etwa | Rechnung |
|---|---|---|
| Schreibhilfe | 0,0005 $ | 1.500 Token hinein, 600 heraus |
| Copilot | 0,001 $ | 4.000 hinein (mit Kompetenz-Texten), 800 heraus |
| Coach | 0,04 $ | 6.000 hinein, 3.000 heraus einschließlich Denken |

Pilot mit 15 Personen, lebhafte Nutzung: unter 5 $ im Monat. Alle 150 Personen an der Obergrenze der Tageslimits,
jeden Arbeitstag: rund 1.100 $ im Monat, fast alles davon Coach. Das ist die theoretische Obergrenze, realistisch
ist ein Bruchteil. **Im Anthropic-Konto ein monatliches Ausgabenlimit setzen** (Vorschlag für den Pilot: 25 $).

## 8. Tests

- Alle Tests mit nachgebildetem Anthropic (kein echter Aufruf, kein Schlüssel nötig): Schalter aus, ohne Anmeldung,
  Gast, nicht in der Pilotliste, Limit erreicht, zu lange Eingabe, unbekannte Funktion, Ablehnung, gekürzte Antwort,
  Namen ersetzt und zurückgesetzt, nichts wird gespeichert außer dem Zähler, Übernahme nur per Klick.
- Echte Aufrufe erst nach Freigabe und nur mit erfundenen Texten.

## 9. Checkliste vor dem Einschalten (Aufgaben außerhalb der Technik)

| Nr. | Punkt | Wer |
|---|---|---|
| 1 | Vertrag zur Auftragsverarbeitung (DPA) mit Anthropic abschließen bzw. prüfen; Konto als Firmenkonto | Auftraggeber |
| 2 | Aufbewahrung der Anfragen bei Anthropic laut Vertrag klären; prüfen, ob „keine Aufbewahrung“ (Zero Data Retention) vereinbart werden kann; Ort der Verarbeitung klären | Auftraggeber, Datenschutz |
| 3 | Datenschutzbeauftragte einbinden, Verzeichnis der Verarbeitungen ergänzen, Folgenabschätzung prüfen (Beschäftigtendaten) | Datenschutz |
| 4 | Betriebsrat (Deutschland) und Arbeitnehmervertretung (Italien) beteiligen; die SharePoint-Seite nennt die Mitbestimmung ausdrücklich | HR |
| 5 | EU-KI-Verordnung: Systeme, die Beschäftigte bewerten oder Entscheidungen über sie beeinflussen, gelten als hochriskant. Dieses Konzept hält die KI aus der Bewertung heraus (nur Formulieren und Vorbereiten). Ob das für die Einordnung genügt, entscheidet eine juristische Prüfung, nicht dieses Papier | Recht, Datenschutz |
| 6 | Einweisung der Pilotgruppe („KI-Kompetenz“): was hinein darf, was nicht, Vorschläge immer prüfen | HR |
| 7 | Information an alle Beschäftigten, bevor die KI für sie sichtbar wird | HR |
| 8 | API-Schlüssel selbst anlegen und direkt bei Vercel als Geheimnis eintragen; Ausgabenlimit setzen | Auftraggeber |

## 10. Phasen und Haltepunkte

| Phase | Inhalt | Haltepunkt |
|---|---|---|
| 0 | Dieses Konzept | **STOPP: Freigabe für Phase 1, neue Abhängigkeit, neue Sammlung `aiUsage`** |
| 1 | Server-Route mit allen Prüfungen, Tests mit nachgebildetem Anthropic, Schalter aus | STOPP: Durchsicht, Entscheidung über echte Probeaufrufe mit erfundenen Texten |
| 2 | Schreibhilfe in der Oberfläche | STOPP: Vorführung |
| 3 | Copilot | STOPP: Vorführung |
| 4 | Coach | STOPP: Vorführung |
| 5 | Pilot: Schlüssel, Pilotliste, Schalter an für die Pilotgruppe | erst nach Checkliste Abschnitt 9 und ausdrücklicher Freigabe |

## 11. Offene Entscheidungen

1. Freigabe für Phase 1 (Route und Tests, alles aus).
2. Zustimmung zur neuen Abhängigkeit `@anthropic-ai/sdk` in der neuen App.
3. Tageslimits und Ausgabenlimit wie vorgeschlagen?
4. Wer gehört zur Pilotgruppe (Liste direkt bei Vercel eintragen, nicht in den Chat)?
