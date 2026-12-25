# Niederwieser Performance Manager – Regeln für jede Sitzung

Die App ist eine einzelne Datei `index.html` (React 18 ohne Build, Firebase compat SDK 10.7.1, Tailwind Play CDN).
Echte Nutzer arbeiten damit. **Daten dürfen nie verloren gehen, verschoben oder vertauscht werden.**
Wer sich mit seinem bisherigen Konto anmeldet, muss alle alten Daten und Eingaben unverändert wiederfinden.

## Schutzbereich – darf NICHT verändert werden

Konkrete Liste: **`docs/PROTECTED.md`** (vor jeder Änderung lesen).

- Bestehende Daten: vorhandene Felder und ihre Typen, gespeicherte Dateiformate, die Zuordnung einer Unterlage zu
  Person, Jahr und Art. Das Datenmodell darf wachsen, siehe „Datenmodell erweitern“.
- API-Endpunkte, Request-/Response-Formate, Backend- und Server-Code
- Anmeldung: Auth-Provider, Konfiguration, Redirect-URIs, Rollen und Rechte, Session-Logik
- Schlüssel in localStorage/sessionStorage/Cookies, Umgebungsvariablen, Secrets
- URLs und Routen (Lesezeichen und Links müssen weiter funktionieren, Dateiname `index.html` bleibt)
- Import/Export-Formate, Geschäftslogik, Berechnungen, Validierungen
- Bestehende Funktionen: nichts entfernen, nichts stillschweigend weglassen

**Würde eine Änderung einen Eingriff in diesen Bereich verlangen: STOPP, dem Auftraggeber erklären und auf seine
Entscheidung warten.**

## Zwei Apps nebeneinander (Entscheidung des Auftraggebers vom 29.11.2026)

- **Bisherige App** (`index.html`): bleibt in Betrieb. Nur noch Fehlerbehebungen, keine neuen Funktionen.
- **Neue App** (`web/`, Next.js): entsteht parallel nach `docs/konzept/NEXT-APP-PLAN.md`. Sie löst die bisherige App
  erst ab, wenn der Auftraggeber das freigibt (Etappe 5). Neue Fachfunktionen entstehen nur hier.
- Beide lesen dieselbe Datenbank. Die neue App verbindet sich nur mit den echten Daten, wenn
  `NEXT_PUBLIC_NW_BACKEND=live` gesetzt ist, und schreibt dort nur mit `NEXT_PUBLIC_NW_WRITE=on` (sonst Leseprobe).
  Die Ablösung ist seit 30.11.2026 freigegeben; Ablauf und Stufen: `docs/konzept/ABLOESUNG.md`.
- Prüfungen der neuen App: `cd web && npm run check` und `cd tests && npm run test:web`.
- Alle Schutzregeln dieser Datei gelten für beide Apps.

## Datenmodell erweitern (Regel des Auftraggebers vom 29.11.2026)

Das Datenmodell darf verändert werden, **wenn historische Daten unverändert bleiben und immer wieder an ihrem
eigentlichen Platz auftauchen** (dieselbe Person, dasselbe Jahr, dieselbe Art, dieselbe Spalte).

- Erweitern heißt ergänzen: neue Felder und Sammlungen optional; vorhandene Felder nie umbenennen, löschen oder
  umdeuten; keine Umstellung, die alte Unterlagen überschreibt.
- Fehlt ein neues Feld in einer alten Unterlage, verhält sich die App wie vorher.
- Neue Felder und neue Sammlungen dürfen ohne Rückfrage ergänzt werden, solange bestehende und historische Daten
  unberührt bleiben (Entscheidung des Auftraggebers vom 30.11.2026). Jede Ergänzung wird danach benannt: was kommt
  dazu, wo wird geschrieben, wer schreibt (`docs/konzept/NEXT-APP-STAND.md`).
- Weiterhin nur nach Rückfrage: alles, was ein vorhandenes Feld ändert, umbenennt, umdeutet oder löscht, und jede
  Umstellung, die alte Unterlagen anfasst. Die Schutzbereich-Baseline wird nur nach ausdrücklicher Freigabe
  fortgeschrieben.
- Vor und nach jeder Änderung an Datenmodell, Jahres-Zuordnung oder Status-Logik läuft die Platz-Prüfung gegen die
  Sicherung. Meldet sie eine Abweichung: STOPP und klären.

## Pflichtprüfungen vor jedem Commit

```bash
node tests/protected/fingerprint.mjs
```

```bash
cd tests && npm install && npm test
```

```bash
node tests/tools/platz-pruefung.mjs --selbsttest
```

Bei Änderungen an Datenmodell, Jahres-Zuordnung oder Status-Logik zusätzlich gegen die Sicherung (liegt nur lokal,
nie einchecken; Ausgabe sind nur Zahlen):

```bash
node tests/tools/platz-pruefung.mjs --sicherung <pfad>/firestore_readable.json --basis origin/main
```

- `platz-pruefung.mjs` muss „Jede Unterlage steht an ihrem Platz“ melden.
- `fingerprint.mjs` muss „Schutzbereich unverändert“ melden. Die Baseline (`tests/protected/baseline.txt`) wird nur
  nach ausdrücklicher Freigabe mit `--update` neu geschrieben.
- Alle E2E-Tests grün (mindestens so grün wie in `docs/BASELINE.md`), keine neuen Konsolenfehler.
- Nie gegen Produktivdaten arbeiten. Tests laufen nur gegen den Firebase-Emulator mit synthetischen Testdaten;
  echte Firebase-Server sind im Test blockiert. Keine echten Zugangsdaten verwenden oder speichern.

## Arbeitsregeln

- Redesign: nur die Darstellungsschicht ändern. Komponenten bekommen dieselben Daten und Props wie vorher;
  Datenabrufe, Zustände (useState/useEffect mit Daten), Handler bleiben, wie sie sind.
- IDs und Texte, auf die sich Tests stützen (`#add-name`, `#add-pos`, `#add-email`, Navigationstexte,
  Button-Texte wie „Entwurf speichern“, „Abschließen“), bleiben erhalten oder die Tests werden mit Begründung angepasst.
- Kleine Commits, je Commit ein abgegrenzter Schritt, einzeln rücknehmbar. Nie direkt auf `main` arbeiten.
- Keine Abhängigkeiten aktualisieren oder entfernen, außer es ist für das Design nötig (dann vorher fragen).
- Designsystem: `docs/design-transfer/` (n.Org). Regeln: keine neuen Hex-Farben, keine Schriftgrößen außerhalb der
  Skala, kein neuer Radius, Überschriften NW-Blau, kein Orange, `prefers-reduced-motion` respektieren, WCAG AA.

## Neue Features (nach dem Redesign)

Jeweils eigener Branch. Datenänderungen nach „Datenmodell erweitern“: neue Felder optional, bestehende Felder nie
umbenennen oder löschen, Migrationen umkehrbar, bestehende Daten müssen unverändert laden und an ihrem Platz bleiben. Neue Funktionen wenn
möglich hinter einem Schalter, der standardmäßig aus ist.

## Notfall

Sicherungen und Wiederherstellung: `NOTFALL-BACKUP.md`.
