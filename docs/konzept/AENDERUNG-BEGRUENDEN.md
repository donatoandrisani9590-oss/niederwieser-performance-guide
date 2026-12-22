# Änderung begründen und informieren, direkt beim Abschließen (22.12.2026)

Freigegeben vom Auftraggeber am 22.12.2026 („So bauen“). Nur neue App (`web/`), hinter dem vorhandenen Schalter
`NEXT_PUBLIC_NW_NACHAENDERN`. Baut auf der nachträglichen Änderung vom 21.12.2026 auf (`NEXT-APP-STAND.md`).

## Warum

Bisher waren es zwei Schritte: ändern und abschließen, danach in der Team-Liste „Änderung freigeben“ mit Begründung. Wer
den zweiten vergisst, informiert niemanden. Künftig fragt die App beim erneuten Abschließen sofort nach dem Grund.

## Was passiert

- „Abschließen“ bei einer schon einmal abgeschlossenen, inhaltlich geänderten Beurteilung öffnet ein Fenster: Liste alt
  und neu (von der App), Begründung (Pflicht, mindestens 10 Zeichen). Ohne Änderung keine Frage. Abbrechen speichert nichts.
- Auch nach „Entwurf speichern“ gilt sie als schon einmal abgeschlossen.

| Wer | Beurteilung freigegeben? | Knöpfe | Folge |
|---|---|---|---|
| Zuständige Führungskraft | ja | „Abschließen und informieren“ | neue Fassung, Änderung und Begründung für den Mitarbeiter, Glocke für ihn und HR |
| Zuständige Führungskraft | nein | „Nur abschließen“, „Abschließen und freigeben“ | sie entscheidet; freigegeben sieht der Mitarbeiter die Beurteilung, die Änderung und die Begründung |
| Zuständige Führungskraft, Mitarbeiter ohne E-Mail | nein | „Abschließen“ | nur Begründung im Verlauf |
| Mitbeurteilende | egal | „Abschließen“ | Begründung im Verlauf; informiert wird erst, wenn die zuständige Führungskraft freigibt (Text vorbelegt) |
| HR bei fremden abgeschlossenen Beurteilungen | egal | wie bisher | eigenes Fenster mit Begründung bleibt |

Nicht Teil davon: E-Mail-Versand, bisherige App, Zielvereinbarungen, Datenbankregeln.

## Verglichene Wege

1. **Ein Schreibvorgang mit Inhalt und Freigabe zusammen (gewählt).** Entweder ist alles gespeichert oder nichts.
2. Erst speichern, dann freigeben: Bricht der zweite Schritt ab, ist der Mitarbeiter wieder nicht informiert.
3. Nur an den zweiten Schritt erinnern: löst das Vergessen nicht.

## Daten

Nur Ergänzungen, kein vorhandenes Feld ändert Name, Typ oder Bedeutung; alte Unterlagen werden nicht angefasst.

- `versionHistory[].changeNote` (neu, optional): `{ reason, by, byName }`, Begründung der Führungskraft oder der
  Mitbeurteilenden für die Änderung danach. Eigenes Feld, weil die bisherige App `changeReason` als „von HR geändert“ zeigt.
- `sharedHistory[]` bei der ersten Freigabe mit Änderung: Eintrag mit leerem `prev`. Die nie freigegebene ältere Fassung
  bekommt der Mitarbeiter nicht zu lesen, nur die Liste alt und neu und die Begründung.
- Wird eine abgeschlossene Beurteilung wieder Entwurf, kommt ihr Stand immer in den Versionsverlauf (bisher nur, wenn sich
  Ziele, GPS oder Kompetenzen vom letzten Eintrag unterschieden). Die Grenze von 15 Einträgen bleibt.
- Der Vergleich zählt nicht mehr als Änderung: berechnete Teilwerte (WAS, WIE), Vorgabewerte des Bogens für Felder, die in
  einer alten Unterlage fehlen, einen vom System ergänzten Namen der Führungskraft sowie Name und Position des Mitarbeiters
  (kommen beim Speichern aus den Stammdaten).

## Umsetzung

- [x] `web/src/domain/reviewChanges.ts`: Vergleich ohne falsche Treffer (Tests zuerst)
- [x] `web/src/domain/recompletion.ts` (neu): `mergedDoc`, `completedBase`, `recompletion`, `releaseUpdate`, `pendingReason`
- [x] `web/src/domain/documents.ts`: `changeNote`, abgeschlossener Stand immer im Verlauf
- [x] `web/src/data/documents.ts`: `saveDocument` mit `share`, ein Batch
- [x] `web/src/features/forms/ChangeDialog.tsx` (neu), `ReviewForm.tsx`, `ReviewHistory.tsx`, `TeamActions.tsx`, Texte de/en/it
- [x] `tests/web/aenderung-begruenden.spec.mjs` (neu), auch mit den eingespielten Regeln
- [x] Alle Pflichtprüfungen, dazu Zählung an der Sicherung: unverändert geöffnete Beurteilungen lösen keine Frage aus

Worauf besonders geachtet wird: alte Unterlagen ohne neuere Felder, Freigabe inzwischen zurückgenommen, jemand anderes
hat inzwischen gespeichert, Mitarbeiter ohne E-Mail, Handy-Breite.
