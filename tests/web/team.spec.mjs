// Neue App, Etappe 1: Mein Team (nur lesen). Jede Unterlage steht am selben Platz wie in der bisherigen App.
import { test, expect, seed, USERS, nav, crumbs, login, axe, patchDoc } from './helpers.mjs';
import { YEAR, PREV_YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
// Text je Zelle ohne die Fristzeile (U07): Sie hängt vom heutigen Datum ab und wird im Test „Fristen“ eigens geprüft;
// hier zählt der Stand je Spalte. Ohne Vorlesetext (sr-only, U26): Gezählt wird, was zu sehen ist; der Vorlesetext
// der angefangenen Selbstreflexion wird im Test „Begonnen“ eigens geprüft.
const cells = async (page, id) => (await row(page, id).locator('td:not([data-col="actions"])').evaluateAll((tds) => tds.map((td) => {
  let text = td.innerText;
  for (const note of td.querySelectorAll('[data-testid="due-note"], .sr-only')) text = text.replace(note.innerText, '');
  return text;
}))).map((s) => s.replace(/\s+/g, ' ').trim());
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
async function openTeam(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page).toHaveURL(/\/team$/);
}

test('Führungskraft: Stand je Mitarbeiter im laufenden Jahr, Vorjahr am richtigen Platz, nichts wird geschrieben', async ({ page, guard }) => {
  const before = await snapshot();
  await openTeam(page, USERS.managerA);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Mein Team');
  await expect(page).toHaveTitle('Mein Team · Performance Manager · Niederwieser');
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(4);
  await expect(page.getByTestId('team-table').locator('thead th')).toHaveText(['Mitarbeiter', 'Selbstreflexion', 'Beurteilung', 'Gespräch', `Ziele für ${NEXT_YEAR} (Folgejahr)`, 'Nächster Schritt', 'Aktionen']);

  // Laufendes Jahr
  await expect(row(page, 'tm-clara').locator('[data-col="review"]')).toContainText('3,90');
  expect(await cells(page, 'tm-clara')).toEqual(['Eingereicht Lesen', 'Abgeschlossen Öffnen GPS 3,90', 'Geführt', 'Offen', `Ziele für ${NEXT_YEAR} vereinbaren`]);
  // Je Person ein Hauptschritt: Die Spalte, die zum selben Bogen führt wie „Nächster Schritt“, zeigt nur noch den Stand.
  // Davids Selbstreflexion ist angefangen, aber nicht abgeschickt: „Begonnen“ (U26); seine Beurteilung bleibt der Entwurf der Führungskraft
  expect(await cells(page, 'tm-david')).toEqual(['Begonnen', 'Entwurf', 'Offen', 'Offen Beginnen', 'Beurteilung abschließen']);
  expect(await cells(page, 'tm-emil')).toEqual(['Offen', 'Offen Beginnen', 'Offen', 'Vereinbart Öffnen', 'Selbstreflexion anfordern Beurteilung schon beginnen']);
  // geteilte Mitarbeiterin: sichtbar und gekennzeichnet, mit der Beurteilung der anderen Führungskraft
  await expect(row(page, 'tm-frieda').locator('th')).toContainText('Geteilt');
  expect(await cells(page, 'tm-frieda')).toEqual(['Offen', 'Abgeschlossen Öffnen GPS 3,80', 'Offen', 'Offen Beginnen', 'Gespräch führen']);
  await expect(page.getByTestId('team-stats')).toContainText(/Selbstreflexionen da\s*1\s*von 4/i);
  await expect(page.getByTestId('team-stats')).toContainText(/Beurteilungen abgeschlossen\s*2\s*von 4/i);
  await expect(page.getByTestId('team-stats')).toContainText(/GPS im Schnitt\s*3,85/i); // (3,9 + 3,8) / 2, Entwürfe zählen nicht
  // U17: Am Rechner stehen die Kacheln wie bisher, die Kurzzeile und der Klappknopf gibt es nur am Handy
  await expect(page.getByTestId('team-stats').getByText('Selbstreflexionen da', { exact: true })).toBeVisible();
  await expect(page.getByTestId('team-stats-line')).toBeHidden();
  await expect(page.getByTestId('team-stats-toggle')).toBeHidden();
  expect(await axe(page)).toEqual([]);

  // Vorjahr: Davids Beurteilung wurde im Januar geführt und mit dem Kalenderjahr gespeichert; sie gehört zum Vorjahr
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await expect(page.getByTestId('team-table').locator('thead th').nth(4)).toHaveText(`Ziele für ${YEAR} (Folgejahr)`);
  expect(await cells(page, 'tm-david')).toEqual(['Offen', 'Abgeschlossen Öffnen GPS 3,40', 'Offen', 'Vereinbart Öffnen', 'Gespräch führen']);
  expect(await cells(page, 'tm-clara')).toEqual(['Offen', 'Abgeschlossen Öffnen GPS 3,20', 'Offen', 'Offen Beginnen', 'Gespräch führen']);
  expect(await cells(page, 'tm-emil')).toEqual(['Offen', 'Offen Beginnen', 'Offen', 'Vereinbart Öffnen', 'Selbstreflexion anfordern Beurteilung schon beginnen']);
  await expect(page.getByTestId('team-progress')).toHaveText('33 %');

  // Nur lesen: Die neue App hat an keiner Unterlage etwas verändert
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Andere Führungskraft sieht nur ihr Team; ohne Team gibt es eine klare leere Seite', async ({ page }) => {
  await openTeam(page, USERS.managerB);
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(1);
  await expect(row(page, 'tm-frieda').locator('th')).toContainText('Frieda Geteilt');
  await expect(row(page, 'tm-frieda').locator('th')).not.toContainText('Geteilt Geteilt'); // eigene Mitarbeiterin: kein Kennzeichen
  await expect(page.getByText('Clara Beispiel')).toHaveCount(0);
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await openTeam(page, USERS.hr);
  await expect(page.getByText('Du hast noch kein Team').filter({ visible: true })).toHaveCount(1);
  await expect(page.getByTestId('team-table')).toHaveCount(0);
});

test('Handy: eine Karte je Mitarbeiter, nichts ragt über den Rand', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto('/team');
  const cards = page.getByTestId('team-cards').getByRole('listitem');
  await expect(cards).toHaveCount(4);
  await expect(page.getByTestId('team-table')).toBeHidden();
  await expect(cards.first()).toContainText('Clara Beispiel');
  await expect(cards.first()).toContainText('Abgeschlossen');
  await expect(cards.first()).toContainText(`Ziele für ${NEXT_YEAR} vereinbaren`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await axe(page)).toEqual([]);

  // U17: Die Kennzahlen stehen als eine kurze Zeile („1 von 4“, nicht „1/4“), die Kacheln sind eingeklappt
  const stats = page.getByTestId('team-stats');
  const line = page.getByTestId('team-stats-line');
  const toggle = page.getByTestId('team-stats-toggle');
  const tile = stats.getByText('Selbstreflexionen da', { exact: true });
  await expect(stats).toBeVisible(); // Ziel des Rundgangs
  await expect(line).toBeVisible();
  await expect(line).toContainText('Selbstreflexionen 1 von 4');
  await expect(line).toContainText('Beurteilungen 2 von 4');
  await expect(line).toContainText(`Ziele ${NEXT_YEAR} 1 von 4`);
  await expect(line).toContainText('GPS im Schnitt 3,85');
  await expect(tile).toBeHidden();
  await expect(toggle).toHaveText('Alle Kennzahlen zeigen');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toHaveAttribute('aria-controls', 'team-stats-cards');
  const closedTop = (await cards.first().boundingBox()).y;
  // Aufgeklappt: alle vier Kacheln wie am Rechner, die erste Person rückt entsprechend nach unten
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(toggle).toHaveText('Weniger zeigen');
  await expect(tile).toBeVisible();
  await expect(page.locator('#team-stats-cards')).toContainText(/Beurteilungen abgeschlossen\s*2\s*von 4/);
  await expect(page.locator('#team-stats-cards')).toContainText(/GPS im Schnitt\s*3,85/);
  expect((await cards.first().boundingBox()).y).toBeGreaterThan(closedTop + 100);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await axe(page)).toEqual([]);
  // Wieder zu
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(tile).toBeHidden();
});

test('Die Führungskraft liest die Selbstreflexion eines Mitarbeiters; es wird nichts geschrieben', async ({ page }) => {
  // N3: Eine abgeschickte Selbstreflexion trägt ihr GPS (finalGPS, synthetisch gesetzt wie beim Abschicken)
  await patchDoc('teamAppraisals/ap-clara-self', { finalGPS: 2.7 });
  const before = await snapshot();
  await openTeam(page, USERS.managerA);
  await row(page, 'tm-clara').locator('[data-col="self"]').getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`/team/selbst\\?m=tm-clara&jahr=${YEAR}$`));
  const reader = page.getByTestId('doc-reader');
  await expect(reader.getByRole('heading', { level: 1 })).toHaveText(`Selbstreflexion ${YEAR} von Clara Beispiel`);
  await expect(reader).toContainText('Ich kenne mich gut aus');
  // U25 und N3: Einordnung unter dem GPS auch in der Lese-Ansicht der Selbstreflexion, nur am Bildschirm
  await expect(reader.getByTestId('reader-gps')).toHaveText('2,70');
  await expect(reader.getByTestId('reader-gps-band')).toHaveText('Stufe 3 · Erfüllt die Erwartungen');
  expect(await axe(page)).toEqual([]);
  await page.emulateMedia({ media: 'print' });
  await expect(reader.getByTestId('reader-gps')).toBeVisible();
  await expect(reader.getByTestId('reader-gps-band')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(reader.getByTestId('reader-gps-band')).toBeVisible();
  await reader.getByRole('button', { name: 'Zurück' }).click();
  await expect(page).toHaveURL(/\/team$/);
  // David: Der Entwurf ist als Stand sichtbar, aber nicht lesbar (Entscheidung vom 02.12.2026: Entwurf bleibt verborgen)
  await expect(row(page, 'tm-david').locator('[data-col="self"]').getByRole('link')).toHaveCount(0);
  await page.goto(`/team/selbst?m=tm-david&jahr=${YEAR}`);
  await expect(page.getByTestId('form-notice')).toContainText('Die Selbstreflexion wurde begonnen, aber noch nicht abgeschickt.');
  expect(await snapshot()).toBe(before);
});

// U32 (Entscheidung Auftraggeber 07.12.2026): Die Einordnung unter dem GPS folgt der verbindlichen Note (wie HR-Einzelauswahl
// und Druck der bisherigen App), nicht der gerundeten Anzeige. Im seltenen Bereich x,505 bis x,5099 steht deshalb „1,51“
// mit „Stufe 1“; ab 1,51 ist es Stufe 2. Gerechnet und gespeichert wird nichts.
test('Einordnung folgt der verbindlichen Note: GPS 1,505 steht als 1,51 da und bleibt Stufe 1, 1,51 ist Stufe 2 (U32)', async ({ page, guard }) => {
  // synthetisch gesetzt wie beim Abschicken
  await patchDoc('teamAppraisals/ap-clara-self', { finalGPS: 1.505 });
  const before = await snapshot();
  await openTeam(page, USERS.managerA);
  await row(page, 'tm-clara').locator('[data-col="self"]').getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`/team/selbst\\?m=tm-clara&jahr=${YEAR}$`));
  const reader = page.getByTestId('doc-reader');
  await expect(reader.getByTestId('reader-gps')).toHaveText('1,51');
  await expect(reader.getByTestId('reader-gps-band')).toHaveText('Stufe 1 · Erfüllt die Erwartungen nicht');
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);

  await patchDoc('teamAppraisals/ap-clara-self', { finalGPS: 1.51 });
  await page.reload();
  await expect(reader.getByTestId('reader-gps')).toHaveText('1,51');
  await expect(reader.getByTestId('reader-gps-band')).toHaveText('Stufe 2 · Verbesserungsbedarf');
  expect(guard.errors).toEqual([]);
});

// U26 (Wunsch Auftraggeber 05.12.2026): Hat der Mitarbeiter die Selbstreflexion angefangen, aber nicht abgeschickt, steht
// dort „Begonnen“ statt „Entwurf“ (das Wort für die eigenen Bögen der Führungskraft). Ton und Symbol bleiben, Vorleser
// hören „noch nicht abgeschickt“, der Tooltip sagt dasselbe. Nur Wortlaut: Filter, Zähler und Daten bleiben, wie sie sind.
test('Angefangene Selbstreflexion heißt „Begonnen“ in Tabelle und Karte; die Beurteilung im Entwurf bleibt „Entwurf“', async ({ page, guard }) => {
  const before = await snapshot();
  // sichtbarer Text ohne Vorlesetext
  const shown = (loc) => loc.evaluate((el) => {
    let text = el.innerText;
    for (const sr of el.querySelectorAll('.sr-only')) text = text.replace(sr.innerText, '');
    return text.replace(/\s+/g, ' ').trim();
  });
  await openTeam(page, USERS.managerA);
  const self = row(page, 'tm-david').locator('[data-col="self"]');
  await expect(self).toContainText('Begonnen');
  expect(await shown(self)).toBe('Begonnen');
  await expect(self).not.toContainText('Entwurf');
  // Ton und Symbol wie bisher (Stift)
  await expect(self.locator('svg')).toHaveCount(1);
  // Vorleser: „Begonnen, noch nicht abgeschickt“; der Zusatz ist unsichtbar, die Information steckt nicht nur im Tooltip
  expect(await self.ariaSnapshot()).toMatch(/Begonnen\s*, noch nicht abgeschickt/); // Leerzeichen vor dem Komma: Chromium trennt den absolut positionierten sr-only-Text ab, Vorleser sprechen es gleich
  const sr = self.locator('.sr-only');
  await expect(sr).toHaveText(', noch nicht abgeschickt');
  expect((await sr.boundingBox()).width).toBeLessThanOrEqual(1);
  await expect(self.locator('span[title]')).toHaveAttribute('title', 'Die Selbstreflexion wurde begonnen, aber noch nicht abgeschickt. Den Inhalt siehst du, sobald sie abgeschickt wurde.');
  await expect(self.getByRole('link')).toHaveCount(0);
  // Davids Beurteilung ist ein Entwurf der Führungskraft und heißt weiter so; Claras abgeschickte Selbstreflexion bleibt „Eingereicht“
  const review = row(page, 'tm-david').locator('[data-col="review"]');
  await expect(review).toContainText('Entwurf');
  await expect(review).not.toContainText('Begonnen');
  await expect(row(page, 'tm-clara').locator('[data-col="self"]')).toContainText('Eingereicht');
  // Zähler unverändert: Die angefangene Selbstreflexion zählt nicht als „da“
  await expect(page.getByTestId('team-stats')).toContainText(/Selbstreflexionen da\s*1\s*von 4/i);
  expect(await axe(page)).toEqual([]);

  // Handy: dieselbe Plakette in der Karte (beide aus derselben Zelle)
  await page.setViewportSize({ width: 390, height: 844 });
  const card = page.getByTestId('team-cards').locator('li[data-member="tm-david"]');
  const cardSelf = card.locator('dd').first();
  await expect(cardSelf).toBeVisible();
  expect(await shown(cardSelf)).toBe('Begonnen');
  expect(await cardSelf.ariaSnapshot()).toMatch(/Begonnen\s*, noch nicht abgeschickt/);
  await expect(card.locator('dd').nth(1)).toContainText('Entwurf');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// 03.12.2026: Filter der Übersicht (nur Anzeige). Die Zahlen stehen im Filter, die Auswahl ändert nichts an den Daten.
test('Filter: bei mir offen, wartet auf Mitarbeiter, fertig; leere Auswahl lässt sich zurücksetzen', async ({ page, guard }) => {
  const before = await snapshot();
  await openTeam(page, USERS.managerA);
  const filter = page.getByTestId('team-filter');
  await expect(filter.getByRole('button')).toHaveText(['Alle (4)', 'Bei mir offen (3)', 'Wartet auf Mitarbeiter (1)', 'Fertig (0)']);
  await filter.getByRole('button', { name: 'Wartet auf Mitarbeiter (1)' }).click();
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(1);
  await expect(row(page, 'tm-emil')).toBeVisible();
  await filter.getByRole('button', { name: 'Bei mir offen (3)' }).click();
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(3);
  await expect(row(page, 'tm-emil')).toHaveCount(0);
  await filter.getByRole('button', { name: 'Fertig (0)' }).click();
  await expect(page.getByTestId('team-none')).toContainText('Kein Mitarbeiter passt zu dieser Auswahl.');
  await page.getByTestId('team-none').getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(4);
  // U05: Der Knopf verschwindet, der Fokus geht nicht verloren (kleines Team ohne Suchfeld: auf „Alle“)
  await expect(filter.getByRole('button', { name: 'Alle (4)' })).toBeFocused();
  // die Kennzahlen zählen immer das ganze Team, nicht die Auswahl
  await expect(page.getByTestId('team-stats')).toContainText('von 4');
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U07 (04.12.2026): „Nächster Schritt“ nennt die Frist (Tabelle und Karten), immer außerhalb der Links. Die Uhr des
// Browsers steht fest, damit Datum und Tage nicht vom Testtag abhängen; das Beurteilungsjahr der Testdaten bleibt dasselbe.
// Angepasst für U07b (Anweisung des Auftraggebers vom 04.12.2026: Frist der Selbstreflexion erst ab 2 Tage vor dem
// eingetragenen Gesprächstermin): Emil hat keinen Termin, der Test trägt ihn nacheinander ein. Fristzeilen zählen nur im
// Team-Bereich: Next hält die zuvor besuchte Startseite versteckt im DOM, ihre Fristzeilen zählten sonst mit.
test('Fristen: Datum zum nächsten Schritt, überfällig mit Warnsymbol, kurz davor mit Tagen, nichts im Vorjahr', async ({ page, guard }) => {
  let before = await snapshot();
  await page.clock.setFixedTime(new Date(`${YEAR}-12-04T10:00:00`));
  await openTeam(page, USERS.managerA);
  const due = (id) => row(page, id).locator('[data-col="next"]').getByTestId('due-note');
  const teamNotes = page.locator('[data-testid="team-table"], [data-testid="team-cards"]').getByTestId('due-note');
  // Gesprächstermin für Emil eintragen (nur Testdaten im Emulator) und neu laden; die Spalte Gespräch zeigt ihn an.
  // Bis dahin hat die App nichts geschrieben; danach gilt der neue Stand als Vergleich.
  const termin = async (day) => {
    expect(await snapshot()).toBe(before);
    await patchDoc('teamMembers/tm-emil', { scheduledAt: new Date(`${day}T09:00:00`).toISOString(), scheduledSource: 'manual', scheduledByName: 'Anna Testleiterin' });
    before = await snapshot();
    await page.reload();
    await expect(row(page, 'tm-emil').locator('[data-col="meeting"]')).toHaveText(`Termin ${day.split('-').reverse().join('.')}`, { timeout: 15000 });
  };
  // Beurteilung (Link), Gespräch (Text) und Ziele (Link): weit entfernte Fristen nur mit Datum
  await expect(due('tm-david')).toHaveText(`Frist 31.01.${NEXT_YEAR}`);
  await expect(row(page, 'tm-david').getByTestId('next-step')).toHaveText('Beurteilung abschließen');
  await expect(due('tm-frieda')).toHaveText(`Frist 31.01.${NEXT_YEAR}`);
  await expect(due('tm-clara')).toHaveText(`Frist ${new Date(Number(NEXT_YEAR), 2, 0).getDate()}.02.${NEXT_YEAR}`);
  // Emil: Selbstreflexion fehlt, aber kein Gesprächstermin eingetragen: keine Fristzeile
  await expect(row(page, 'tm-emil').getByTestId('next-early')).toHaveText('Beurteilung schon beginnen');
  await expect(due('tm-emil')).toHaveCount(0);
  await expect(page.getByTestId('team-table').getByText(/überfällig/)).toHaveCount(0);
  // Termin in 5 Tagen: Die Frist (2 Tage davor) liegt noch vor uns, also nichts
  await termin(`${YEAR}-12-09`);
  await expect(due('tm-emil')).toHaveCount(0);
  // Termin in 2 Tagen: heute fällig
  await termin(`${YEAR}-12-06`);
  await expect(due('tm-emil')).toHaveText(`Frist 04.12.${YEAR} · heute fällig`);
  // Termin gestern, die Selbstreflexion fehlt weiter: seit 3 Tagen überfällig (Frist 01.12.)
  await termin(`${YEAR}-12-03`);
  await expect(due('tm-emil')).toContainText(`Frist 01.12.${YEAR}`);
  const chip = due('tm-emil').getByText('seit 3 Tagen überfällig');
  await expect(chip).toBeVisible();
  await expect(chip.locator('svg')).toHaveCount(1); // Warnsymbol statt Stift wie beim Chip „Entwurf“
  await expect(page.getByTestId('team-table').getByText(/überfällig/)).toHaveCount(1);
  await expect(due('tm-david')).toHaveText(`Frist 31.01.${NEXT_YEAR}`);
  expect(await axe(page)).toEqual([]);
  // Vorjahr: keine Fristen (sonst stünde dort „seit 400 Tagen überfällig“)
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await expect(page.getByTestId('team-table').locator('thead th').nth(4)).toHaveText(`Ziele für ${YEAR} (Folgejahr)`);
  await expect(teamNotes).toHaveCount(0);
  // Angepasst für U02: Das gewählte Jahr steht jetzt in der Adresse und bleibt beim Neuladen; deshalb vorher zurück ins
  // laufende Jahr (früher setzte erst das Neuladen das Jahr zurück)
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: YEAR, exact: true }).click();
  await expect(page).toHaveURL(/\/team$/);

  // Kurz vor der Frist der Beurteilung: Tage bis dahin; am Handy (320 px) auch in der Karte, in drei Sprachen ohne Überlauf
  await page.clock.setFixedTime(new Date(`${NEXT_YEAR}-01-26T10:00:00`));
  await page.reload();
  await expect(due('tm-david')).toHaveText(`Frist 31.01.${NEXT_YEAR} · noch 5 Tage`);
  await expect(due('tm-emil').getByText('seit 56 Tagen überfällig')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 720 });
  const card = (id) => page.getByTestId('team-cards').locator(`li[data-member="${id}"]`);
  for (const [lang, text] of [['de', 'seit 56 Tagen überfällig'], ['it', 'in ritardo da 56 giorni'], ['en', '56 days overdue']]) {
    await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
    await page.reload();
    await expect(card('tm-emil').getByTestId('due-note').getByText(text)).toBeVisible({ timeout: 15000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), lang).toBe(0);
  }
  await expect(card('tm-david').getByTestId('due-note')).toHaveText(`Due 31/01/${NEXT_YEAR} · 5 days left`);
  await expect(card('tm-emil').getByTestId('due-note')).toContainText(`Due 01/12/${YEAR}`);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U07c (Entscheidung des Auftraggebers vom 04.12.2026): Fehlt die Selbstreflexion und ergibt der Gesprächstermin keine
// Fristzeile (kein Termin oder Termin weiter als 2 Tage entfernt), steht ab 01.02. die abgelaufene Beurteilungsfrist da,
// mit dem Bezug „Beurteilung:“ und dem Warnsymbol. Feste Uhr wie im Test „Fristen“ (angemeldet am 4. Dezember, dann
// vorgestellt); Fristzeilen zählen nur im Team-Bereich. Termine sind Testdaten, nur im Emulator.
test('Fristen ab 01.02.: offene Selbstreflexion ohne greifende Termin-Frist zeigt die abgelaufene Beurteilungsfrist mit Bezug', async ({ page, guard }) => {
  let before = await snapshot();
  await page.clock.setFixedTime(new Date(`${YEAR}-12-04T10:00:00`));
  await openTeam(page, USERS.managerA);
  const due = (id) => row(page, id).locator('[data-col="next"]').getByTestId('due-note');
  const teamNotes = page.locator('[data-testid="team-table"], [data-testid="team-cards"]').getByTestId('due-note');
  const termin = async (day) => {
    expect(await snapshot()).toBe(before);
    await patchDoc('teamMembers/tm-emil', { scheduledAt: new Date(`${day}T09:00:00`).toISOString(), scheduledSource: 'manual', scheduledByName: 'Anna Testleiterin' });
    before = await snapshot();
    await page.reload();
    await expect(row(page, 'tm-emil').locator('[data-col="meeting"]')).toHaveText(`Termin ${day.split('-').reverse().join('.')}`, { timeout: 15000 });
  };
  // 31.01.: Die Beurteilung ist heute fällig; Emil (Selbstreflexion fehlt, kein Termin) hat noch keine Fristzeile
  await page.clock.setFixedTime(new Date(`${NEXT_YEAR}-01-31T10:00:00`));
  await page.reload();
  await expect(due('tm-david')).toHaveText(`Frist 31.01.${NEXT_YEAR} · heute fällig`, { timeout: 15000 });
  await expect(row(page, 'tm-emil').getByTestId('next-early')).toHaveText('Beurteilung schon beginnen');
  await expect(due('tm-emil')).toHaveCount(0);
  // 01.02.: die abgelaufene Beurteilungsfrist mit Bezug, seit 1 Tag überfällig, mit Warnsymbol
  await page.clock.setFixedTime(new Date(`${NEXT_YEAR}-02-01T10:00:00`));
  await page.reload();
  await expect(due('tm-emil')).toContainText(`Beurteilung: Frist 31.01.${NEXT_YEAR}`, { timeout: 15000 });
  const chip = due('tm-emil').getByText('seit 1 Tag überfällig');
  await expect(chip).toBeVisible();
  await expect(chip.locator('svg')).toHaveCount(1);
  // Ist der nächste Schritt selbst die Beurteilung, bleibt die Zeile ohne Bezug wie bisher
  await expect(due('tm-david')).toContainText(`Frist 31.01.${NEXT_YEAR}`);
  await expect(due('tm-david')).not.toContainText('Beurteilung:');
  expect(await axe(page)).toEqual([]);
  // Vorjahr: keine Fristen
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await expect(page.getByTestId('team-table').locator('thead th').nth(4)).toHaveText(`Ziele für ${YEAR} (Folgejahr)`);
  await expect(teamNotes).toHaveCount(0);
  // Angepasst für U02: Das gewählte Jahr bleibt beim Neuladen (Adresse); deshalb vorher zurück ins laufende Jahr
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: YEAR, exact: true }).click();
  await expect(page).toHaveURL(/\/team$/);
  // Handy (320 px): der Bezug passt auch in die Karte, in drei Sprachen ohne Überlauf
  await page.setViewportSize({ width: 320, height: 720 });
  const card = (id) => page.getByTestId('team-cards').locator(`li[data-member="${id}"]`).getByTestId('due-note');
  for (const [lang, label, text] of [['de', `Beurteilung: Frist 31.01.${NEXT_YEAR}`, 'seit 1 Tag überfällig'], ['it', `Valutazione: scadenza 31/01/${NEXT_YEAR}`, 'in ritardo da 1 giorno'], ['en', `Review: due 31/01/${NEXT_YEAR}`, '1 day overdue']]) {
    await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
    await page.reload();
    await expect(card('tm-emil').getByText(text)).toBeVisible({ timeout: 15000 });
    await expect(card('tm-emil').getByText(label)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), lang).toBe(0);
  }
  expect(await axe(page)).toEqual([]);
  // Termin in 10 Tagen: Dessen Frist liegt noch vor uns, also weiter die Beurteilungsfrist
  await page.evaluate(() => localStorage.setItem('nw_web_lang', 'de'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await termin(`${NEXT_YEAR}-02-11`);
  await expect(due('tm-emil')).toContainText(`Beurteilung: Frist 31.01.${NEXT_YEAR}`);
  await expect(due('tm-emil').getByText('seit 1 Tag überfällig')).toBeVisible();
  // Termin in 2 Tagen: Die Frist aus dem Termin hat Vorrang (U07b), ohne Bezug
  await termin(`${NEXT_YEAR}-02-03`);
  await expect(due('tm-emil')).toHaveText(`Frist 01.02.${NEXT_YEAR} · heute fällig`);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U09 (04.12.2026): Die Tabelle lässt sich nach Mitarbeiter und nach dem nächsten Schritt ordnen (nur Anzeige, nur im
// Arbeitsspeicher). Start ist die bisherige Reihenfolge (Name aufsteigend); den Zustand trägt aria-sort, die Spaltenköpfe
// behalten ihren Text. Die Karten am Handy folgen derselben Reihenfolge.
test('Sortieren: nach Mitarbeiter und nach dem nächsten Schritt, Zustand in aria-sort, Karten in derselben Reihenfolge; nichts wird geschrieben', async ({ page, guard }) => {
  const before = await snapshot();
  await openTeam(page, USERS.managerA);
  const table = page.getByTestId('team-table');
  const head = table.locator('thead th');
  const order = () => table.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => tr.getAttribute('data-member')));
  // Angepasst für U24: Der Knopf heißt wie die Spalte (Screenreader sagen den Spaltenkopf bei jeder Zelle an); „Nach …
  // sortieren“ steht weiter im title
  const byName = table.getByRole('button', { name: 'Mitarbeiter', exact: true });
  const byNext = table.getByRole('button', { name: 'Nächster Schritt', exact: true });
  await expect(table.locator('tbody tr')).toHaveCount(4);
  // nur „Mitarbeiter“ und „Nächster Schritt“ lassen sich sortieren; „Mitarbeiter“ ist es von Anfang an (aufsteigend)
  await expect(table.locator('thead button')).toHaveCount(2);
  await expect(head.nth(0)).toHaveAttribute('aria-sort', 'ascending');
  await expect(head.nth(5)).toHaveAttribute('aria-sort', 'none');
  await expect(head.nth(1)).not.toHaveAttribute('aria-sort', /./);
  await expect(byName).toHaveAttribute('title', 'Nach Mitarbeiter sortieren');
  expect(await order()).toEqual(['tm-clara', 'tm-david', 'tm-emil', 'tm-frieda']);

  // Nächster Schritt: frühester offener Schritt zuerst (Selbstreflexion, Beurteilung abschließen, Gespräch, Ziele)
  await byNext.click();
  await expect(head.nth(5)).toHaveAttribute('aria-sort', 'ascending');
  await expect(head.nth(0)).toHaveAttribute('aria-sort', 'none');
  await expect.poll(order).toEqual(['tm-emil', 'tm-david', 'tm-frieda', 'tm-clara']);
  await expect(head).toHaveText(['Mitarbeiter', 'Selbstreflexion', 'Beurteilung', 'Gespräch', `Ziele für ${NEXT_YEAR} (Folgejahr)`, 'Nächster Schritt', 'Aktionen']);
  expect(await axe(page)).toEqual([]);
  await byNext.click();
  await expect(head.nth(5)).toHaveAttribute('aria-sort', 'descending');
  await expect.poll(order).toEqual(['tm-clara', 'tm-frieda', 'tm-david', 'tm-emil']);

  // Zurück zu „Mitarbeiter“: erst aufsteigend, dann absteigend (auch per Tastatur)
  await byName.click();
  await expect(head.nth(0)).toHaveAttribute('aria-sort', 'ascending');
  await expect(head.nth(5)).toHaveAttribute('aria-sort', 'none');
  await expect.poll(order).toEqual(['tm-clara', 'tm-david', 'tm-emil', 'tm-frieda']);
  await byName.focus();
  await page.keyboard.press('Enter');
  await expect(head.nth(0)).toHaveAttribute('aria-sort', 'descending');
  await expect.poll(order).toEqual(['tm-frieda', 'tm-emil', 'tm-david', 'tm-clara']);

  // Handy: keine Sortiersteuerung, die Karten stehen in derselben Reihenfolge wie die Tabelle
  await page.setViewportSize({ width: 390, height: 844 });
  const cards = page.getByTestId('team-cards').getByRole('listitem');
  await expect(cards).toHaveCount(4);
  expect(await cards.evaluateAll((lis) => lis.map((li) => li.getAttribute('data-member')))).toEqual(['tm-frieda', 'tm-emil', 'tm-david', 'tm-clara']);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U14 (04.12.2026): Zurück in der Team-Liste steht die zuletzt geöffnete Person wieder im Blick (gerollt, Fokus auf dem
// Namen, kurz hinterlegt). Gemerkt wird nur im Arbeitsspeicher und nur bei einem Klick in der Liste; sonst bleibt die Seite oben.
test.describe('Rückkehr in die Liste', () => {
  // Die abgeschlossene Beurteilung bleibt im Lesemodus: „Schließen“ steht dann auch am Handy direkt in der Leiste
  test.use({ readMode: 'keep' });
  // Angepasst für U18a: Die Karte trägt jetzt immer auch „has-[[aria-expanded=true]]:bg-nw-blue-06“ (Markierung bei offenem
  // Menü). Geprüft wird deshalb die Klasse „bg-nw-blue-06“ als eigenes Wort, nicht als Teil eines anderen Klassennamens.
  const FLASH = /(?:^|\s)bg-nw-blue-06(?:\s|$)/;

  test('Handy: nach „Schließen“ steht die unterste Karte wieder im Blick, der Fokus liegt auf ihrem Namen; ohne Klick in der Liste bleibt die Seite oben', async ({ page, guard }) => {
    const before = await snapshot();
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page, USERS.managerA);
    const tabs = page.getByRole('navigation', { name: 'Schnellzugriff' });
    const cards = page.getByTestId('team-cards');
    const card = cards.locator('li[data-member="tm-frieda"]');
    const staysOnTop = async () => {
      await expect(cards.getByRole('listitem')).toHaveCount(4, { timeout: 15000 });
      await page.waitForTimeout(600); // eine Rückkehr hätte jetzt schon gerollt
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await expect(card).not.toBeInViewport();
      expect(await card.evaluate((el) => el.contains(document.activeElement))).toBe(false);
      await expect(card).not.toHaveClass(FLASH);
    };

    // Über die untere Leiste, ohne vorher in der Liste geklickt zu haben: Die Seite steht oben, die unterste Karte liegt darunter
    await tabs.getByRole('link', { name: 'Mein Team', exact: true }).click();
    await expect(page).toHaveURL(/\/team$/);
    await staysOnTop();

    // Beurteilung der untersten Person öffnen und mit „Schließen“ zurück
    await card.getByRole('link', { name: /^Beurteilung: Frieda Geteilt/ }).click();
    await expect(page).toHaveURL(/\/team\/beurteilung\?m=tm-frieda&/);
    await expect(page.getByTestId('form-readonly')).toBeVisible({ timeout: 15000 });
    await page.getByTestId('form-bar').getByRole('button', { name: 'Schließen', exact: true }).click();
    await expect(page).toHaveURL(/\/team$/);
    // kurz hinterlegt (in jedem Bild geprüft, die Hervorhebung dauert nur gut eine Sekunde), ganz zu sehen, Fokus auf dem Namen
    await page.waitForFunction(() => document.querySelector('[data-testid="team-cards"] li[data-member="tm-frieda"]')?.classList.contains('bg-nw-blue-06'), null, { timeout: 15000 });
    await expect(card).toBeInViewport({ ratio: 1 });
    await expect(card.getByTestId('person-link')).toBeFocused();
    expect(await axe(page)).toEqual([]);
    // danach sieht die Karte wieder aus wie die anderen
    await expect(card).not.toHaveClass(FLASH);
    await expect(card).toHaveClass(/bg-white/);

    // Die Rückkehr wirkt nur einmal: über die Leiste weg und wieder her steht die Seite oben
    await tabs.getByRole('link', { name: 'Start', exact: true }).click();
    await expect(page).not.toHaveURL(/\/team$/);
    await tabs.getByRole('link', { name: 'Mein Team', exact: true }).click();
    await expect(page).toHaveURL(/\/team$/);
    await staysOnTop();
    expect(await snapshot()).toBe(before);
    expect(guard.errors).toEqual([]);
  });

  test('Rechner: Menü „Akte“ und über die Brotkrumen zurück; der Fokus liegt wieder auf dem Namen in der Zeile', async ({ page, guard }) => {
    await openTeam(page, USERS.managerA);
    await row(page, 'tm-emil').getByRole('button', { name: 'Aktionen für Emil Probe' }).click();
    await page.getByRole('menuitem', { name: 'Akte', exact: true }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/team\/akte\?m=tm-emil$/);
    await crumbs(page).getByRole('link', { name: 'Mein Team', exact: true }).click();
    await expect(page).toHaveURL(/\/team$/);
    await expect(row(page, 'tm-emil').getByTestId('person-link')).toBeFocused({ timeout: 15000 });
    await expect(row(page, 'tm-emil')).toBeInViewport();
    expect(guard.errors).toEqual([]);
  });

  // U02 (Entscheidung des Auftraggebers vom 04.12.2026): Jahr und Filter stehen als optionale Parameter in der Adresse
  // (/team?jahr=…&filter=…, Standardwerte entfallen, die Suche nie). Zurück aus Bogen, Leser und Akte (Knopf, Wegweiser,
  // Browser-Zurück) und nach dem Neuladen steht dieselbe Auswahl da; der Menüpunkt bleibt ein frischer Einstieg auf /team.
  // Next hält zuvor besuchte Seiten versteckt im DOM: geprüft wird nur das Sichtbare.
  test('Rechner: Jahr und Filter stehen in der Adresse und bleiben auf jedem Rückweg; ungültige Werte zeigen die Standardansicht', async ({ page, guard }) => {
    const before = await snapshot();
    await openTeam(page, USERS.managerA);
    const shown = (testid) => page.getByTestId(testid).filter({ visible: true });
    const filter = shown('team-filter');
    const yearBar = shown('year-bar').getByRole('group', { name: 'Jahr' });
    const table = shown('team-table');
    const rowOf = (id) => table.locator(`tr[data-member="${id}"]`);
    const ids = () => table.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => tr.getAttribute('data-member')));
    const all = filter.getByRole('button', { name: /^Alle \(/ });
    const mine = filter.getByRole('button', { name: /^Bei mir offen \(/ });
    const prevYear = yearBar.getByRole('button', { name: PREV_YEAR, exact: true });
    const thisYear = yearBar.getByRole('button', { name: YEAR, exact: true });
    const inContext = async () => {
      await expect(page).toHaveURL(new RegExp(`/team\\?jahr=${PREV_YEAR}&filter=mine$`));
      await expect(mine).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
      await expect(prevYear).toHaveAttribute('aria-pressed', 'true');
      await expect(all).toHaveAttribute('aria-pressed', 'false');
      await expect.poll(ids).toEqual(['tm-clara', 'tm-david']);
    };

    // Vorjahr und „Bei mir offen“ wählen: Die Adresse trägt beides in fester Reihenfolge. Die Liste wird dabei nicht neu
    // aufgebaut (die Markierung am Element bleibt, kein Platzhalter), der Fokus bleibt auf dem gewählten Knopf.
    await table.evaluate((el) => { el.dataset.probe = 'u02'; });
    await prevYear.click();
    await expect(page).toHaveURL(new RegExp(`/team\\?jahr=${PREV_YEAR}$`));
    await expect(prevYear).toBeFocused();
    await mine.click();
    await inContext();
    await expect(mine).toBeFocused();
    await expect(table).toHaveAttribute('data-probe', 'u02');
    await expect(page.locator('[aria-busy="true"]').filter({ visible: true })).toHaveCount(0);
    expect(await axe(page)).toEqual([]);

    // Bogen öffnen und mit „Schließen“ zurück
    await rowOf('tm-clara').locator('[data-col="review"]').getByRole('link').click();
    await expect(page).toHaveURL(new RegExp(`/team/beurteilung\\?m=tm-clara&jahr=${PREV_YEAR}&id=`));
    await expect(shown('form-readonly')).toBeVisible({ timeout: 15000 });
    await shown('form-bar').getByRole('button', { name: 'Schließen', exact: true }).click();
    await inContext();

    // Browser-Zurück aus dem Bogen
    await rowOf('tm-david').locator('[data-col="review"]').getByRole('link').click();
    await expect(page).toHaveURL(new RegExp(`/team/beurteilung\\?m=tm-david&jahr=${PREV_YEAR}&id=`));
    await expect(shown('form-readonly')).toBeVisible({ timeout: 15000 });
    await page.goBack();
    await inContext();

    // Akte über das Zeilenmenü, zurück über den Wegweiser „Mein Team“: Er trägt dieselbe Adresse
    await rowOf('tm-david').getByRole('button', { name: 'Aktionen für David Muster' }).click();
    await page.getByRole('menuitem', { name: 'Akte', exact: true }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/team\/akte\?m=tm-david$/);
    const crumb = crumbs(page).getByRole('link', { name: 'Mein Team', exact: true });
    await expect(crumb).toHaveAttribute('href', `/team?jahr=${PREV_YEAR}&filter=mine`);
    await crumb.click();
    await inContext();

    // Neuladen behält die Auswahl
    await page.reload();
    await inContext();

    // Laufendes Jahr: jahr fällt aus der Adresse, der Filter bleibt; „Zurück“ aus dem Leser führt genau hierher
    await thisYear.click();
    await expect(page).toHaveURL(/\/team\?filter=mine$/);
    await expect(mine).toHaveAttribute('aria-pressed', 'true');
    await expect(thisYear).toHaveAttribute('aria-pressed', 'true');
    await rowOf('tm-clara').locator('[data-col="self"]').getByRole('link').click();
    await expect(page).toHaveURL(new RegExp(`/team/selbst\\?m=tm-clara&jahr=${YEAR}$`));
    await shown('doc-reader').getByRole('button', { name: 'Zurück' }).click();
    await expect(page).toHaveURL(/\/team\?filter=mine$/);
    await expect(mine).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
    await expect(thisYear).toHaveAttribute('aria-pressed', 'true');

    // Der Menüpunkt ist ein frischer Einstieg: Standardansicht, danach führt auch der Wegweiser dorthin zurück
    await nav(page).getByRole('link', { name: 'Mein Team' }).click();
    await expect(page).toHaveURL(/\/team$/);
    await expect(all).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
    await expect(thisYear).toHaveAttribute('aria-pressed', 'true');
    await expect(table.locator('tbody tr')).toHaveCount(4);
    await rowOf('tm-emil').getByRole('button', { name: 'Aktionen für Emil Probe' }).click();
    await page.getByRole('menuitem', { name: 'Akte', exact: true }).filter({ visible: true }).click();
    await expect(crumb).toHaveAttribute('href', '/team');

    // „Alle anzeigen“ nimmt den Filter aus der Adresse
    await crumb.click();
    await expect(page).toHaveURL(/\/team$/);
    await filter.getByRole('button', { name: 'Fertig (0)' }).click();
    await expect(page).toHaveURL(/\/team\?filter=done$/);
    await shown('team-none').getByRole('button', { name: 'Alle anzeigen' }).click();
    await expect(page).toHaveURL(/\/team$/);
    await expect(all).toBeFocused();

    // Ungültige Werte zeigen die Standardansicht; die Adresse selbst wird dabei nicht umgeschrieben
    await page.goto('/team?filter=xyz&jahr=1800');
    await expect(all).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
    await expect(thisYear).toHaveAttribute('aria-pressed', 'true');
    await expect(table.locator('tbody tr')).toHaveCount(4);
    await expect(page).toHaveURL(/\/team\?filter=xyz&jahr=1800$/);
    expect(await snapshot()).toBe(before);
    expect(guard.errors).toEqual([]);
  });
});
