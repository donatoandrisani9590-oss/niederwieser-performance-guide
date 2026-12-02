# Ablösung der bisherigen App (Etappe 5)

Freigabe des Auftraggebers: 30.11.2026. Die bisherige App (`index.html`) bleibt während der ganzen Ablösung
unverändert erreichbar und ist der Rückfall. Daten werden nicht umgezogen: Beide Apps lesen dieselbe Datenbank.

## Drei Schalter, drei Stufen

| Stufe | `NEXT_PUBLIC_NW_BACKEND` | `NEXT_PUBLIC_NW_WRITE` | Was die neue App tut |
|---|---|---|---|
| Teststand (heute) | nicht gesetzt | egal | spricht nur mit dem lokalen Emulator |
| **1 Leseprobe** | `live` | nicht gesetzt | liest die echten Daten, schreibt nichts (jede schreibende Aktion ist gesperrt) |
| **2 Pilot und Betrieb** | `live` | `on` | liest und schreibt wie die bisherige App |

Die Sperre sitzt an einer einzigen Stelle (`web/src/data/write.ts`); eine Prüfregel verhindert, dass an ihr vorbei
geschrieben wird. Ein Browser-Test belegt: Mit Sperre ändert sich in keiner Sammlung etwas.

## Ablauf

### Stufe 1: Leseprobe (nichts kann kaputtgehen)

1. Zweites Vercel-Projekt für den Ordner `web/` mit `NEXT_PUBLIC_NW_BACKEND=live` (ohne `NEXT_PUBLIC_NW_WRITE`).
   **Erledigt am 30.11.2026:** Projekt `nw-performance-next`, Adresse `https://nw-performance-next.vercel.app`.
   Solange der Vercel-Zugriffsschutz des Projekts an ist, öffnet sich die Seite nur für Mitglieder des Vercel-Teams.
   Für den Pilot (Stufe 2) braucht es deshalb eine eigene Domain oder der Schutz wird für dieses Projekt gelockert.
2. Anmeldung dort ausprobieren. Lehnt Firebase sie ab (Meldung zu nicht erlaubter Domain oder gesperrtem Schlüssel):
   in der Firebase-Konsole unter Authentication → Einstellungen → Autorisierte Domains die Adresse eintragen und,
   falls der API-Schlüssel in der Google-Cloud-Konsole auf Webseiten eingeschränkt ist, sie auch dort ergänzen.
3. Anmelden mit dem eigenen Konto und vergleichen, Seite für Seite, mit der bisherigen App:
   - Mein Team: dieselben Personen, je Jahr dieselben Stände.
   - Eine Beurteilung, eine Zielvereinbarung, eine Selbstreflexion öffnen: dieselben Inhalte, derselbe GPS.
   - HR: Anzahl der Unterlagen je Jahr, Gehaltsrunde (Zeilen, Summen), Papierkorb.
4. Abweichung gefunden: nicht weitergehen, melden. Es wurde nichts geschrieben.

### Stufe 2: Pilot

1. Datenbankregeln einspielen (`tests/rules/vorschlag.rules`, Stufe 1b mit Austragen-Regel und den Abschnitten
   `managerNotes` und `cycleLocks`). Sie gelten für beide Apps;
   alle Tests beider Apps laufen unter diesen Regeln.
2. Vorher eine Sicherung ziehen (bisherige App oder neue App, HR → Sicherung).
3. `NEXT_PUBLIC_NW_WRITE=on` setzen und neu ausrollen.
4. Ein bis zwei Führungskräfte arbeiten zwei Wochen mit der neuen App, alle anderen mit der bisherigen. Beides
   gleichzeitig ist möglich, weil beide dieselben Unterlagen im selben Format schreiben.
5. Rückfall jederzeit: `NEXT_PUBLIC_NW_WRITE` wieder entfernen. Die bisherige App war nie abgeschaltet.

### Stufe 3: Umschalten

1. Die Haupt-Adresse zeigt auf die neue App; die bisherige App bleibt unter einer zweiten Adresse erreichbar.
2. Hinweis an alle: neue Adresse für die Selbstreflexion per Link ist `/s?accessCode=…` (für 2026 ist noch nichts
   versendet).
3. Nach einem ruhigen Monat: bisherige App nur noch lesend aufbewahren.

## Was vor Stufe 2 erledigt sein muss

| Was | Wer |
|---|---|
| PR 7 bis 17 prüfen und zusammenführen | Auftraggeber |
| Datenbankregeln einspielen | Auftraggeber (ich habe keinen Zugriff auf die Produktion) |
| Autorisierte Domain in Firebase eintragen | Auftraggeber |
| Pilot-Personen benennen; Betriebsrat und Datenschutz informieren | Auftraggeber |
| Jede Person bestätigt einmal ihre E-Mail-Adresse (sonst bleibt „Mein Bereich“ ohne Ziele und Beurteilungen) | alle, beim ersten Besuch; der Hinweis mit Knopf steht in „Mein Bereich“ |
| Dateispeicher (PDF über 500 KB) einmal mit echter Datei prüfen | im Pilot; im Teststand gibt es keinen Dateispeicher |

## Server-Teil (Etappe 4)

Die neue App hat eine Server-Adresse (`/api/konten`) für Aktionen, die der Browser nicht darf: zuerst „Konto löschen“.

- Ohne Dienst-Schlüssel oder ohne Schreib-Schalter tut der Server-Teil nichts; der Menüpunkt fehlt dann.
- Einschalten: In Vercel beim Projekt `nw-performance-next` die Umgebungsvariable `NW_SERVICE_ACCOUNT` als
  **Secret** anlegen. Inhalt ist die JSON-Datei eines Dienstkontos aus der Firebase-Konsole (Projekteinstellungen →
  Dienstkonten → Neuen privaten Schlüssel generieren). Die Datei nie in den Chat, in eine E-Mail oder ins Repository.
- Der Server prüft bei jedem Aufruf das Anmelde-Token (Unterschrift von Google, Projekt, Ablauf) und die Rolle.
- Kein zusätzliches Paket: Der Zugriff läuft über die Web-Schnittstellen von Google mit Bordmitteln von Node.

## Bekannte Unterschiede zur bisherigen App

- Strenger: Entfernen und Löschen nur über den Papierkorb; gesammeltes Wiederherstellen überschreibt nichts Neueres.
- Neu: Berichtslinien mit Verlauf (`managerHistory`), Austragen der geteilten Führungskraft, Begründungspflicht bei
  HR-Änderungen, Jahreswahl in den Auswertungen.
- Neu seit 30.11.2026 (neue Felder und Sammlungen, siehe `NEXT-APP-STAND.md`): Zwischenstand je Ziel, messbare Ziele,
  Status der Entwicklungsmaßnahmen, interne Notiz, Jahr abschließen, überfällige Schritte mit Erinnerung.
- Entfallen (entschieden): HR-Werkzeuge „Versionshistorie für alle anlegen“ und „Zuordnung reparieren“; Ausnahmen für
  Konten ohne Firmen-Adresse; HR-Copilot; Versand von E-Mails durch die App (stattdessen Entwurf in Outlook).
- Die bisherige App gleicht beim Öffnen durch HR die Kennung der Führungskraft in Unterlagen an den aktuellen Besitzer
  an. Solange beide Apps laufen, geschieht das nach einem Neu-Zuordnen weiterhin.
