# Neue App einschalten: Schritt für Schritt (Stand 02.12.2026)

Adresse der neuen App: `https://nw-performance-next.vercel.app`
Firebase-Projekt: `performance-manager-b0967` · Vercel-Projekt: `nw-performance-next`

Erledigt am 02.12.2026 (durch Claude, auf Wort des Auftraggebers): Die Live-Adresse zeigt den aktuellen Stand, der
Schreibschalter `NEXT_PUBLIC_NW_WRITE=on` ist für die Live-Adresse gesetzt. Zurück zur Leseprobe: die Variable in
Vercel löschen und neu ausrollen.

Reihenfolge einhalten. Nach jedem Teil steht, woran du erkennst, dass es geklappt hat.

## Teil A: Die App für andere erreichbar machen (10 Minuten)

Stand 02.12.2026: Die Live-Adresse ist ohne Vercel-Anmeldung erreichbar. Offen ist nur noch Schritt 3 und die Probe in Schritt 4.

1. Erledigt am 02.12.2026 (durch Claude): Der Vercel-Zugriffsschutz gilt nur noch für Vorschauen; die Live-Adresse ist
   offen. Nachsehen oder zurückstellen: `vercel.com` → Projekt **nw-performance-next** → **Settings** → **Deployment
   Protection** → **Vercel Authentication**.
2. (entfällt)
3. `console.firebase.google.com` → Projekt **performance-manager-b0967** → **Authentication** → Reiter
   **Einstellungen** → **Autorisierte Domains** → **Domain hinzufügen** → `nw-performance-next.vercel.app` → Hinzufügen.
4. Prüfen: Die Adresse in einem privaten Browserfenster öffnen. Es erscheint die Anmeldeseite der App (nicht die von
   Vercel). Mit deinem Konto anmelden: Du siehst „Hallo …“ und deine Daten.

Meldet die Anmeldung „Domain nicht erlaubt“ oder einen gesperrten Schlüssel: Schritt 3 fehlt, oder der API-Schlüssel
ist in der Google-Cloud-Konsole auf Webseiten eingeschränkt (dort unter APIs & Dienste → Anmeldedaten → Schlüssel →
Website-Einschränkungen dieselbe Adresse ergänzen).

## Teil B: Datenbank-Regeln, erste Stufe (5 Minuten, sofort möglich)

Eingespielt ist heute die Fassung vom 23.11.2026. Damit laufen in der neuen App schon: Team, Bögen, Selbstreflexion,
Freigabe, Papierkorb, Protokoll, HR, Gehaltsrunde. **Noch ohne Wirkung** sind: interne Notiz, Jahr abschließen,
„eingetragen von“, Zugangs-Links, Austragen einer eingeladenen Führungskraft.

1. In der neuen App als HR: **HR → Sicherung erstellen**. Die Datei aufheben.
2. Firebase-Konsole → **Firestore Database** → Reiter **Regeln**.
3. Den ganzen Text markieren, kopieren und in eine Textdatei legen (für den Weg zurück).
4. In GitHub die Datei `tests/rules/vorschlag.rules` öffnen (Branch `claude/next-app-ausbau-2`) → **Raw** → alles
   kopieren → in der Konsole den alten Text vollständig ersetzen → **Veröffentlichen**.
5. Prüfen (je 1 Minute): als Führungskraft das Team sehen und einen Entwurf speichern; im Beurteilungsbogen unten
   eine interne Notiz speichern; einen Mitarbeiter-Link öffnen; als HR das HR-Dashboard öffnen. Dasselbe einmal in
   der bisherigen App.

Zurück: den aufgehobenen Text einfügen und veröffentlichen. Daten werden dabei nie verändert.

Diese Stufe sperrt niemanden aus. Sie schließt aber noch nicht die Lücke, dass ein Konto über direkte Anfragen
fremde Unterlagen lesen kann. Das tun erst Teil D und E.

## Teil C: E-Mail-Adressen bestätigen (Voraussetzung für Teil D)

In der Sicherung vom 08.11.2026 ist keines der 143 Konten bestätigt. Ab Teil D zählt ein Konto nur noch mit
bestätigter Firmen-Adresse. Wer dann nicht bestätigt ist, hat keinen Zugriff mehr.

Zwei Wege, beide gelten:

- **Jede Person selbst:** Nach der Anmeldung zeigt die App den Hinweis „Bitte bestätige einmalig deine
  E-Mail-Adresse“ → „Bestätigungs-Mail senden“ → Link in der E-Mail anklicken → „Ich habe bestätigt“.
- **Du als HR für alle (seit 02.12.2026):** Voraussetzung ist der Dienst-Schlüssel aus Teil F. Dann:
  1. Neue App → **HR → Benutzer**. Jede Zeile zeigt „Adresse bestätigt“ oder „Adresse nicht bestätigt“.
  2. Die Liste durchsehen: Kennst du jedes Konto? Ein Konto, das du nicht zuordnen kannst, erst klären
     (oder sperren), nicht bestätigen.
  3. Oben auf **„Alle N Firmen-Adressen bestätigen“** klicken → Liste im Fenster prüfen → **„Als bestätigt
     eintragen“**. Einzeln geht es über „Aktionen“ → „Adresse bestätigen“.
  4. Kontrolle: Der Knopf oben verschwindet, alle Firmen-Konten zeigen „Adresse bestätigt“. Im Protokoll steht je
     Konto ein Eintrag „E-Mail-Adresse durch HR bestätigt“.

  Damit bürgst du dafür, dass die Adresse der Person gehört. Konten ohne Firmen-Adresse lassen sich so nicht
  bestätigen. Die Person muss sich danach einmal neu anmelden (oder bis zu einer Stunde warten), bevor die
  Bestätigung bei ihr wirkt; spiele Teil D deshalb frühestens am nächsten Tag ein.

## Teil D: Regeln Stufe 1c (erst wenn Teil C erledigt ist)

1. Sicherung erstellen wie in Teil B.
2. **Zuerst deine eigene HR-Adresse bestätigen** (sonst sperrst du dich selbst aus).
3. Firebase-Konsole → Firestore → **Daten** → Sammlung `appConfig` (anlegen, falls sie fehlt) → Dokument mit der
   Kennung `access` → Feld `requireVerifiedEmail`, Typ boolean, Wert `true`. Der Schalter wirkt erst mit den neuen
   Regeln; steht er vorher, sieht niemand Fehlermeldungen.
4. Regeln aus `tests/rules/vorschlag-1c.rules` (Fassung vom 23.12.2026 oder neuer, Datum in Zeile 2) einfügen →
   **Veröffentlichen** (wie Teil B, Schritt 2 bis 4).
5. Prüfen wie Teil B, Schritt 5, aber nur ansehen und nichts speichern. Zusätzlich: Ein Konto ohne Bestätigung sieht die Seite „Bitte bestätige deine
   E-Mail-Adresse“.

Zurück: Regeln aus `tests/rules/vorschlag.rules` einfügen, Feld `requireVerifiedEmail` auf `false`.

## Teil E: Regeln Stufe 2 (direkt nach Teil D möglich)

1. Sicherung erstellen.
2. Regeln aus `tests/rules/vorschlag-2.rules` einfügen → **Veröffentlichen**.
3. Prüfen: als Führungskraft Team sehen und eine Beurteilung öffnen; als **zweite** Führungskraft dieselbe Adresse
   der Beurteilung öffnen: „Dieser Mitarbeiter gehört nicht zu deinem Team.“; Mitarbeiter-Link öffnen und einen
   Entwurf speichern; als HR das HR-Dashboard öffnen. Dasselbe einmal in der bisherigen App.

Zurück: Regeln aus `tests/rules/vorschlag-1c.rules` einfügen.

## Teil F: Dienst-Schlüssel (für „Adresse bestätigen“ und „Konto löschen durch HR“; vor Teil C erledigen)

Der Schlüssel ist ein Generalschlüssel für das ganze Firebase-Projekt. Nie in den Chat, in eine E-Mail oder ins
Repository.

1. Firebase-Konsole → Zahnrad → **Projekteinstellungen** → Reiter **Dienstkonten** → **Neuen privaten Schlüssel
   generieren** → bestätigen. Der Browser lädt eine `.json`-Datei herunter.
2. Die Datei mit einem Texteditor öffnen, **alles** markieren und kopieren.
3. `vercel.com` → Projekt **nw-performance-next** → **Settings** → **Environment Variables** → **Add**:
   - Key: `NW_SERVICE_ACCOUNT`
   - Value: den kopierten Inhalt einfügen
   - Environment: nur **Production**
   - **Sensitive** einschalten → **Save**
4. Reiter **Deployments** → beim obersten Eintrag mit „Production“ die drei Punkte → **Redeploy** → bestätigen.
5. Die heruntergeladene Datei vom Rechner löschen (auch aus dem Papierkorb).
6. Prüfen: In der neuen App als HR unter **HR → Benutzer** steht in jeder Zeile „Adresse bestätigt“ oder „Adresse
   nicht bestätigt“, und im Menü eines Kontos erscheint „Konto löschen“.

Geht der Schlüssel verloren oder gerät er in falsche Hände: in der Google-Cloud-Konsole unter IAM → Dienstkonten →
Schlüssel den Schlüssel löschen und einen neuen erzeugen.

## Teil G: Übernahme

1. Pilot: ein bis zwei Führungskräfte arbeiten zwei Wochen mit der neuen App, alle anderen mit der bisherigen. Beide
   schreiben dieselben Unterlagen im selben Format.
2. Danach die Startseite auf die neue App umstellen und die Links in den Einladungen (sie zeigen dann auf
   `…/s?accessCode=…` der neuen App).
3. HR öffnet in der neuen App einmal den HR-Bereich (zieht die Zugangs-Links nach). Kontrolle: Sammlung `accessLinks`
   hat so viele Dokumente wie es Mitarbeiter mit Zugangscode gibt.
4. Erst dann Regeln Stufe 2b (`tests/rules/vorschlag-2b.rules`). Ab da geht der Mitarbeiter-Link der bisherigen App
   nicht mehr.
5. PR 7 bis 20 in GitHub zusammenführen, von unten nach oben (zuerst PR 7 nach `main`, dann jeweils den nächsten).

## Was unter den heutigen Regeln geprüft ist

Neue App unter der eingespielten Fassung vom 23.11.2026 (Emulator, 02.12.2026): 101 von 110 Tests bestanden. Die
neun Ausfälle: sieben Funktionen, die erst Teil B freischaltet (interne Notiz, Jahr abschließen in drei Tests,
Zugangs-Link, Austragen in zwei Tests, „eingetragen von“), dazu die Sicherung (meldet richtig, dass zwei Bereiche
nicht lesbar sind) und ein Zeitproblem im Test „Mitarbeiter anlegen“ (dreimal wiederholt: dreimal bestanden).
