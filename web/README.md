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
