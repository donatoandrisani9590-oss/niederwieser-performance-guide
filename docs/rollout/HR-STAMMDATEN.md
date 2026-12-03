# HR-Stammdaten: Bedienung und Rückweg

Ort: HR → Berichtslinien. Nur für HR. Die Werkzeuge sind erst sichtbar, wenn der Schalter gesetzt ist.

## Einschalten und ausschalten

- Einschalten: Vercel → Projekt `nw-performance-next` → Settings → Environment Variables →
  `NEXT_PUBLIC_NW_STAMMDATEN` = `on` (Production) → Redeploy.
- Ausschalten: Variable löschen → Redeploy. Die Seite sieht dann wieder aus wie vorher. Schon gemachte Wechsel
  bleiben bestehen und stehen im Verlauf.

## Mehrere Personen einer Führungskraft zuordnen

1. Häkchen bei den Personen setzen (das Häkchen im Tabellenkopf wählt alle angezeigten).
2. „Auswahl neu zuordnen“, neue Führungskraft wählen. Die Liste zeigt je Person, was sich ändert, und wie viele
   Unterlagen aus wie vielen Jahren mitwandern.
3. Optional Grund eintragen und „Bisherige Führungskraft behält Einblick“ ankreuzen.
4. Bestätigen. Jede Person wird einzeln umgehängt; am Ende steht, wie viele es waren.

## Zuordnung aus einer Datei

Datei im Format CSV, zwei Spalten, getrennt durch Semikolon:

```
Mitarbeiter;Führungskraft
vorname.nachname@niederwiesergroup.com;fuehrungskraft@niederwiesergroup.com
```

- Mitarbeiter: E-Mail-Adresse (sicherer) oder Name genau wie in der App.
- Führungskraft: E-Mail-Adresse ihres Kontos.
- Die Datei wird nur im Browser gelesen, nicht hochgeladen und nicht gespeichert. Bitte nicht per E-Mail an Dritte
  schicken und nicht im Repository ablegen.
- Vor dem Ausführen zeigt die App jede Zeile mit ihrem Stand:

| Stand | Bedeutung | Was tun |
|---|---|---|
| Wird zugeordnet | eindeutig, wird ausgeführt | nichts |
| Schon dort | Person gehört schon zu dieser Führungskraft | nichts |
| Mitarbeiter nicht gefunden | Adresse oder Name passt zu niemandem | Schreibweise prüfen |
| Name mehrfach vorhanden | zwei Personen mit diesem Namen | E-Mail-Adresse verwenden |
| Führungskraft hat noch kein Konto | Adresse ist kein Konto in der App | Konto unter HR → Zugänge anlegen, Datei erneut einlesen |
| Adresse der Führungskraft fehlt oder ist ungültig | Tippfehler | Datei korrigieren |
| Person steht mehrfach in der Datei | keine der Zeilen wird ausgeführt | Datei bereinigen |

## Rückweg

- **Einzelner Wechsel:** bei der Person „Neu zuordnen“ öffnen → „Letzten Wechsel zurücknehmen“. Die Person gehört
  wieder zur vorherigen Führungskraft. Der Verlauf zeigt beide Schritte.
- **Viele Wechsel:** eine Datei mit den alten Führungskräften einlesen (der Verlauf je Person nennt sie).
- **Stammdaten:** HR → Protokoll, Eintrag „Stammdaten geändert“ nennt den alten Wert; über „Stammdaten“ wieder
  eintragen.
- Unterlagen sind bei keinem dieser Schritte betroffen. Es gibt dort nichts zurückzuholen.

## E-Mail-Adresse einer Person ändern

Über die Adresse findet die Person ihre Unterlagen in „Mein Bereich“. Nur ändern, wenn die bisherige falsch ist oder
sich die Adresse geändert hat. Das Anmelde-Konto der Person ändert sich dadurch nicht.
