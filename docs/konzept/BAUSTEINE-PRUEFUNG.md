# Prüfung der Bausteine der neuen App (01.12.2026)

Auftrag: Fundament und Verhalten der Oberflächen-Bausteine prüfen und, wo eine bewährte Bibliothek stabiler ist,
ersetzen. Gestaltung bleibt unser Designsystem; die Bibliotheken liefern nur Verhalten.

Maßstab: Ersetzt wird, wo die Bibliothek ein konkretes Problem löst. Ein eigener Baustein, der geprüft ist und mehr
kann als der Ersatz, bleibt.

## Neu aufgenommen

| Paket | Version | Wofür |
|---|---|---|
| `radix-ui` | 1.8.1 | Tooltip (Stufen-Beschreibung), Menü (Sprachwahl) |
| `sonner` | 2.0.8 | Meldungen (Toast) |
| `vaul` | 1.1.2 | Schublade am Handy (Menü), Blatt von unten (Selbstreflexion danebenlegen) |
| `@number-flow/react` | 0.6.2 | rollende Zahl im Ergebnis (GPS, WAS, WIE) |

Keine vorhandene Abhängigkeit wurde verändert.

## Ersetzt, mit Grund

| Baustein | Vorher | Problem | Jetzt |
|---|---|---|---|
| Meldungen | eigener Toast, genau eine Meldung | eine neue Meldung verdrängte die alte ungelesen; kein Wegwischen, Zeit lief beim Lesen weiter | Sonner: stapelt bis drei, wischbar, hält beim Überfahren an. Karte im eigenen Design, Aufruf unverändert (`showToast`) |
| Stufen-Beschreibung | eigene Einblendung, fest rechts ausgerichtet | konnte aus dem Bild laufen; schloss beim Hinüberfahren; Esc nur mit Fokus | Radix Tooltip: bleibt im Bild, hält beim Hinüberfahren offen, Esc schließt immer |
| Sprachwahl | eigenes Aufklappmenü | Tastatur nur teilweise (kein Home/Ende, kein Anfangsbuchstabe), keine Ausrichtung am Bildrand | Radix Menü mit Auswahlgruppe |
| Menü am Handy | eigenes Feld mit `role="dialog"` | kein Fokus-Fang, Seite dahinter bedienbar und rollbar | Vaul: Fokus bleibt in der Schublade, Seite gesperrt, Wischen schließt |
| Selbstreflexion daneben (Handy) | Leiste über dem Bogen | Fokus blieb im verdeckten Bogen | Vaul: Blatt von unten, Fokus darin |
| Ergebnis-Zahlen | Text | Sprung ohne Übergang | NumberFlow; der Wert steht zusätzlich als Text für Screenreader und Tests |

## Bewusst nicht ersetzt

| Baustein | Warum er bleibt |
|---|---|
| Dialog (`Modal`) | Geprüft und reicher als Radix Dialog allein: gestapelte Dialoge schließen Ebene für Ebene, „beschäftigt“ sperrt Schließen während einer Übernahme, Eingabetaste löst den Hauptknopf aus. Ein Tausch brächte Risiko ohne Gewinn |
| Aktionsmenü (`Menu`) | Gesperrte Einträge bleiben mit der Tastatur erreichbar und nennen ihren Sperrgrund. Radix überspringt gesperrte Einträge; das wäre ein Rückschritt |
| Auswahlfelder | Natives `select`: am Handy die Auswahl des Geräts, kein eigener Fehlerweg |
| Suchfeld mit Liste, Reiter, Schalter | Klein, getestet, kein bekanntes Problem |

## Aceternity UI, 21st.dev und ähnliche Sammlungen

Nicht übernommen. Gründe:

- Die Bausteine sind Schaustücke für Werbeseiten (Lichtkegel, laufende Ränder, 3D-Karten) und setzen eine
  Animationsbibliothek voraus. Für ein Werkzeug, in dem Beurteilungen geschrieben werden, lenken sie ab.
- Das Designsystem verbietet neue Farben, Radien und Schriftgrößen; die Vorlagen bringen eigene mit.
- Bewegung muss „Bewegung reduzieren“ achten und darf keine Bedienung verzögern.

Was aus der Richtung sinnvoll war, ist ohne Fremdcode umgesetzt: ruhige Tiefe auf der Anmeldeseite, Zeitleiste des
Jahres, Suche als Befehlsleiste, rollende Zahlen.

## Offen

- Erledigt am 02.12.2026: `npm audit` meldete vier Befunde in `@grpc/grpc-js` (kommt mit `firebase`). `firebase` war
  schon aktuell; das Unterpaket ist jetzt über `overrides` auf 1.14.7 festgelegt, `npm audit` meldet 0 Befunde.
- Dialoge am Handy als Blatt von unten (Vaul) wären möglich, sind aber nicht umgesetzt: Der Dialog ist getestet, der
  Gewinn wäre rein optisch.
