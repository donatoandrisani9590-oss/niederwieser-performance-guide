// Neue App, Etappe 3: HR-Übersicht (nur lesen). Stand je Führungskraft und alle Unterlagen eines Jahres.
import { test, expect, seed, USERS, nav, login, axe } from './helpers.mjs';
import { YEAR, PREV_YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);

test('HR: Stand je Führungskraft und Unterlagen des Jahres, Suche und Filter, Öffnen einer Unterlage; nichts wird geschrieben', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page).toHaveTitle('HR · Performance Manager · Niederwieser');
  const process = page.getByTestId('hr-process').locator('tbody tr');
  await expect(process).toHaveCount(2, { timeout: 15000 });
  await expect(page.getByTestId('hr-summary')).toHaveText('2 von 4 Beurteilungen sind abgeschlossen. Oben steht, wo am meisten offen ist.');
  // Anna: 3 Mitarbeiter, 1 Beurteilung abgeschlossen (Clara), David und Emil offen; Bernd: Frieda abgeschlossen
  await expect(process.nth(0)).toContainText('Anna Testleiterin');
  await expect(process.nth(0)).toContainText('3 Mitarbeiter');
  await expect(process.nth(0).locator('td').nth(1)).toContainText('1 von 3');
  await expect(process.nth(0).locator('td').nth(3)).toHaveText('David Muster, Emil Probe');
  await expect(process.nth(1)).toContainText('Bernd Testmann');
  await expect(process.nth(1).locator('td').nth(3)).toHaveText('Niemand');
  await expect(page.getByTestId('hr-process').locator('thead th').nth(3)).toHaveText(`Zielvereinbarung ${NEXT_YEAR}`);
  expect(await axe(page)).toEqual([]);

  const docs = page.getByTestId('hr-docs').locator('tbody tr');
  const all = await docs.count();
  expect(all).toBeGreaterThan(4);
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-clara-review"]')).toContainText('3,9');
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-draft"]')).toContainText('Entwurf');
  // Davids im Januar geführte Vorjahres-Beurteilung steht nicht im laufenden Jahr
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-review-legacy"]')).toHaveCount(0);
  await page.getByLabel('Nach Name suchen').fill('clara');
  await expect(docs.filter({ hasNotText: 'Clara Beispiel' })).toHaveCount(0);
  await page.locator('#hr-kind').selectOption('review');
  await expect(docs).toHaveCount(1);
  await page.getByLabel('Nach Name suchen').fill('');
  await page.locator('#hr-status').selectOption('draft');
  await expect(docs).toHaveCount(1);
  await expect(docs.first()).toContainText('David Muster');

  // Vorjahr
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await page.locator('#hr-status').selectOption('all');
  await expect(page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-review-legacy"]')).toContainText('3,4');

  // Öffnen führt in den Bogen der Unterlage
  await page.getByTestId('hr-docs').locator('tr[data-doc="ap-david-review-legacy"]').getByRole('link').click();
  await expect(page).toHaveURL(/\/team\/beurteilung\?m=tm-david&jahr=\d{4}&id=ap-david-review-legacy$/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText(`Beurteilung ${PREV_YEAR}`);
  await page.getByRole('button', { name: 'Schließen', exact: true }).click();
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
  void YEAR;
});

test('Ohne HR-Rolle: die Seite sagt, dass sie HR vorbehalten ist, und lädt keine Unternehmensdaten', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto('/hr');
  await expect(page.getByTestId('hr-denied')).toContainText('Dieser Bereich ist HR vorbehalten.');
  await expect(page.getByTestId('hr-process')).toHaveCount(0);
  await expect(page.getByText('Frieda Geteilt')).toHaveCount(0);
});
