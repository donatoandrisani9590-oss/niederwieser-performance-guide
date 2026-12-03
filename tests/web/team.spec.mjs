// Neue App, Etappe 1: Mein Team (nur lesen). Jede Unterlage steht am selben Platz wie in der bisherigen App.
import { test, expect, seed, USERS, nav, login, axe } from './helpers.mjs';
import { YEAR, PREV_YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const cells = async (page, id) => (await row(page, id).locator('td:not([data-col="actions"])').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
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
  await expect(row(page, 'tm-clara').locator('[data-col="review"]')).toContainText('3,9');
  expect(await cells(page, 'tm-clara')).toEqual(['Eingereicht Lesen', 'Abgeschlossen Öffnen GPS 3,9', 'Geführt', 'Offen', `Ziele für ${NEXT_YEAR} vereinbaren`]);
  // Je Person ein Hauptschritt: Die Spalte, die zum selben Bogen führt wie „Nächster Schritt“, zeigt nur noch den Stand.
  expect(await cells(page, 'tm-david')).toEqual(['Entwurf', 'Entwurf', 'Offen', 'Offen Beginnen', 'Beurteilung abschließen']);
  expect(await cells(page, 'tm-emil')).toEqual(['Offen', 'Offen Beginnen', 'Offen', 'Vereinbart Öffnen', 'Selbstreflexion anfordern Beurteilung schon beginnen']);
  // geteilte Mitarbeiterin: sichtbar und gekennzeichnet, mit der Beurteilung der anderen Führungskraft
  await expect(row(page, 'tm-frieda').locator('th')).toContainText('Geteilt');
  expect(await cells(page, 'tm-frieda')).toEqual(['Offen', 'Abgeschlossen Öffnen GPS 3,8', 'Offen', 'Offen Beginnen', 'Gespräch führen']);
  await expect(page.getByTestId('team-stats')).toContainText(/Selbstreflexionen da\s*1\s*von 4/i);
  await expect(page.getByTestId('team-stats')).toContainText(/Beurteilungen abgeschlossen\s*2\s*von 4/i);
  await expect(page.getByTestId('team-stats')).toContainText(/GPS im Schnitt\s*3,8/i); // (3,9 + 3,8) / 2, Entwürfe zählen nicht
  expect(await axe(page)).toEqual([]);

  // Vorjahr: Davids Beurteilung wurde im Januar geführt und mit dem Kalenderjahr gespeichert; sie gehört zum Vorjahr
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await expect(page.getByTestId('team-table').locator('thead th').nth(4)).toHaveText(`Ziele für ${YEAR} (Folgejahr)`);
  expect(await cells(page, 'tm-david')).toEqual(['Offen', 'Abgeschlossen Öffnen GPS 3,4', 'Offen', 'Vereinbart Öffnen', 'Gespräch führen']);
  expect(await cells(page, 'tm-clara')).toEqual(['Offen', 'Abgeschlossen Öffnen GPS 3,2', 'Offen', 'Offen Beginnen', 'Gespräch führen']);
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
});

test('Die Führungskraft liest die Selbstreflexion eines Mitarbeiters; es wird nichts geschrieben', async ({ page }) => {
  const before = await snapshot();
  await openTeam(page, USERS.managerA);
  await row(page, 'tm-clara').locator('[data-col="self"]').getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`/team/selbst\\?m=tm-clara&jahr=${YEAR}$`));
  const reader = page.getByTestId('doc-reader');
  await expect(reader.getByRole('heading', { level: 1 })).toHaveText(`Selbstreflexion ${YEAR} von Clara Beispiel`);
  await expect(reader).toContainText('Ich kenne mich gut aus');
  expect(await axe(page)).toEqual([]);
  await reader.getByRole('button', { name: 'Zurück' }).click();
  await expect(page).toHaveURL(/\/team$/);
  // David: Der Entwurf ist als Stand sichtbar, aber nicht lesbar (Entscheidung vom 02.12.2026: Entwurf bleibt verborgen)
  await expect(row(page, 'tm-david').locator('[data-col="self"]').getByRole('link')).toHaveCount(0);
  await page.goto(`/team/selbst?m=tm-david&jahr=${YEAR}`);
  await expect(page.getByTestId('form-notice')).toContainText('Die Selbstreflexion ist noch ein Entwurf.');
  expect(await snapshot()).toBe(before);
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
  // die Kennzahlen zählen immer das ganze Team, nicht die Auswahl
  await expect(page.getByTestId('team-stats')).toContainText('von 4');
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});
