# Performance Manager 2 (neue App)

Parallel zur bisherigen App (`../index.html`) entsteht hier die Next.js-Anwendung. Plan und Etappen:
`../docs/konzept/NEXT-APP-PLAN.md`. Die bisherige App bleibt unberührt und in Betrieb.

## Sicherheit der Daten

Die App spricht **nur dann** mit den echten Daten, wenn `NEXT_PUBLIC_NW_BACKEND=live` gesetzt ist. In jedem anderen
Fall verbindet sie sich mit dem lokalen Emulator und zeigt das Etikett „Testdaten“. Diese Variable wird erst mit der
Freigabe zur Ablösung (Etappe 5) gesetzt.

## Befehle

```bash
npm run dev          # Entwicklung (Emulator muss laufen: cd ../tests && npm run emulators)
```

```bash
npm run check        # Typprüfung, Lint, Rechenkern gegen die bisherige App
```

```bash
cd ../tests && npm run test:web    # Browser-Tests gegen den Emulator
```

## Aufbau

- `src/app/` Seiten nach Adresse · `src/features/` je Bereich · `src/ui/` Bausteine aus `docs/design-transfer/kit`
- `src/domain/` Fachlogik ohne Oberfläche (Rechenkern), geprüft gegen die Funktionen der bisherigen App
- `src/data/` Verbindung zur Datenbank · `src/i18n/` Texte

## Stand

Etappe 1 (nur lesen): Mein Team, Mein Bereich, Startseite „Jetzt dran“, Wissen (GPS, Stufen, Kompetenzen, Ablauf),
Deutsch/Italienisch/Englisch.

- `src/domain/placement.ts`: Jahr, Art und Team-Status einer Unterlage. `placement.test.ts` vergleicht jedes Ergebnis mit
  den Originalfunktionen aus `../index.html`; mit `NW_SICHERUNG=<pfad>/firestore_readable.json` zusätzlich über die
  lokale Sicherung (Ausgabe nur Zahlen).
- `src/content/competencies.<sprache>.json`: per `npm run content` aus der bisherigen App erzeugt. `npm run check`
  schlägt fehl, wenn die Dateien nicht mehr zur bisherigen App passen.
- `src/i18n/{de,it,en}.ts`: alle Texte. `it` und `en` haben den Typ von `de`; fehlt ein Text, bricht die Typprüfung.

## Echte Daten: Leseprobe und Betrieb

| Schalter | Wirkung |
|---|---|
| `NEXT_PUBLIC_NW_BACKEND=live` | verbindet mit den echten Daten; ohne den zweiten Schalter nur lesend (Leseprobe) |
| `NEXT_PUBLIC_NW_WRITE=on` | erlaubt das Schreiben in den echten Daten |

Geschrieben wird ausschließlich über `src/data/write.ts`. Ablauf der Ablösung: `docs/konzept/ABLOESUNG.md`.

## Server-Teil

`src/server/` und `src/app/api/`: Aktionen mit Prüfung auf dem Server (zuerst: Konto löschen durch HR).
Mit echten Daten nur aktiv mit `NEXT_PUBLIC_NW_WRITE=on` und dem Geheimnis `NW_SERVICE_ACCOUNT` (JSON eines
Dienstkontos). Ohne `NEXT_PUBLIC_NW_BACKEND=live` spricht der Server-Teil nur mit dem lokalen Emulator.
