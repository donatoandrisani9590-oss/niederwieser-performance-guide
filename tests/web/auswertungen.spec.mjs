// Neue App, Etappe 3: HR-Auswertungen (Verteilung, Rater-Bias, Kompetenz-Radar). Nur lesen.
import { test, expect, seed, USERS, nav, login, axe } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const snapshot = async () => JSON.stringify(await listDocs('teamAppraisals'));

test('Auswertungen: Verteilung mit Hinweisen, Rater-Bias je Führungskraft, Radar ab zwei Unterlagen; nichts wird geschrieben', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Auswertungen' }).click();
  await expect(page).toHaveTitle('Auswertungen · Performance Manager · Niederwieser');

  // Verteilung: vier Beurteilungen mit Ergebnis (3,9 · 3,8 · 3,4 · 3,2)
  const dist = page.getByTestId('stats-dist');
  await expect(dist.getByTestId('dist-summary')).toContainText('Bewertungen4', { timeout: 15000 });
  await expect(dist.locator('li[data-grade="4"]')).toContainText('IST 50 % (2) · SOLL 20 %');
  await expect(dist.locator('li[data-grade="3"]')).toContainText('IST 50 % (2) · SOLL 50 %');
  await expect(dist.locator('li[data-grade="5"]')).toContainText('IST 0 % (0) · SOLL 5 %');
  await expect(dist.getByTestId('dist-findings').locator('li')).toHaveCount(1);
  await expect(dist.locator('li[data-finding="balanced"]')).toContainText('Ausgewogene Verteilung');
  expect(await axe(page)).toEqual([]);

  // Rater-Bias: Anna (3,9 · 3,4 · 3,2) und Bernd (3,8), Durchschnitt des Unternehmens 3,58
  await page.getByRole('group', { name: 'Auswertung' }).getByRole('button', { name: 'Rater-Bias' }).click();
  const bias = page.getByTestId('stats-bias');
  await expect(bias.getByTestId('bias-bench')).toContainText('3,58');
  const rows = bias.getByTestId('bias-table').locator('tbody tr');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Bernd Testmann');
  await expect(rows.nth(0).locator('[data-col="delta"]')).toHaveText('+0,22');
  await expect(rows.nth(1)).toContainText('Anna Testleiterin');
  await expect(rows.nth(1)).toContainText('3 Beurteilungen');
  await expect(rows.nth(1)).toContainText('Neutral');
  await bias.getByLabel('Führungskraft').selectOption('Anna Testleiterin');
  await expect(rows).toHaveCount(1);
  expect(await axe(page)).toEqual([]);

  // Radar: erst ab zwei gewählten Unterlagen
  await page.getByRole('group', { name: 'Auswertung' }).getByRole('button', { name: 'Kompetenz-Radar' }).click();
  const radar = page.getByTestId('stats-radar');
  await expect(radar.getByRole('status')).toHaveText('Bitte wähle mindestens 2 Unterlagen aus (0 von 5 gewählt).');
  const picks = radar.getByTestId('radar-pick').getByRole('checkbox');
  await picks.nth(0).check();
  await expect(radar.getByTestId('radar-chart')).toHaveCount(0);
  await picks.nth(1).check();
  await expect(radar.getByTestId('radar-chart').locator('polygon[data-profile]')).toHaveCount(2);
  await expect(radar.getByTestId('radar-table').locator('tbody tr')).toHaveCount(2);
  await expect(radar.getByTestId('radar-table').locator('thead th')).toHaveCount(8);
  await radar.getByLabel('Führungskompetenzen anzeigen').check();
  await expect(radar.getByTestId('radar-table').locator('thead th')).toHaveCount(13);
  await expect(radar.getByTestId('radar-quality').locator('> li')).toHaveCount(2);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);

  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.managerA);
  await page.goto('/hr/auswertungen');
  await expect(page.getByTestId('hr-denied')).toBeVisible();
});
