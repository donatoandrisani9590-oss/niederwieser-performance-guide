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

  // Einzelauswahl: eine Unterlage herausnehmen
  await dist.getByLabel(/Alle einbeziehen/).uncheck();
  await expect(dist.getByTestId('dist-pick').getByRole('checkbox')).toHaveCount(4);
  await dist.getByTestId('dist-pick').getByRole('checkbox').first().uncheck();
  await expect(dist.getByTestId('dist-summary')).toContainText('Bewertungen3');
  await expect(dist.getByLabel(/Alle einbeziehen/)).toBeVisible();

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

  // Mitarbeiter-Auswahl mit Schnellwahl und Detailtabelle
  await bias.getByLabel('Führungskraft').selectOption('all');
  await bias.getByLabel('Alle Mitarbeiter').uncheck();
  await expect(bias.getByTestId('bias-pick').getByRole('checkbox')).toHaveCount(3);
  await bias.getByRole('button', { name: 'Obere 25 %' }).click();
  await expect(bias.getByTestId('bias-pick').getByRole('checkbox', { checked: true })).toHaveCount(1);
  expect(await bias.getByTestId('bias-details').locator('tbody tr').count()).toBeGreaterThan(0);
  await bias.getByRole('button', { name: 'Keine' }).click();
  await expect(bias.getByRole('status')).toHaveText('Ohne Auswahl werden alle Beurteilungen gezeigt.');

  // Radar: erst ab zwei gewählten Unterlagen
  await page.getByRole('group', { name: 'Auswertung' }).getByRole('button', { name: 'Kompetenz-Radar' }).click();
  const radar = page.getByTestId('stats-radar');
  await expect(radar.getByRole('status')).toHaveText('Bitte wähle mindestens 2 Unterlagen aus (0 von 5 gewählt).');
  const picks = radar.getByTestId('radar-pick').getByRole('checkbox');
  // UX-Auftrag vom 03.12.2026, Punkt 23: Suchfeld über der Auswahl (filtert nur die Anzeige)
  const total = await picks.count();
  await radar.getByRole('searchbox').fill('zzz-niemand');
  await expect(picks).toHaveCount(0);
  await expect(radar.getByTestId('radar-none')).toBeVisible();
  await radar.getByRole('searchbox').fill('');
  await expect(picks).toHaveCount(total);
  await picks.nth(0).check();
  await expect(radar.getByTestId('radar-chart')).toHaveCount(0);
  await picks.nth(1).check();
  await expect(radar.getByTestId('radar-chart').locator('polygon[data-profile]')).toHaveCount(2);
  await expect(radar.getByTestId('radar-table').locator('tbody tr')).toHaveCount(2);
  await expect(radar.getByTestId('radar-table').locator('thead th')).toHaveCount(8);
  await radar.getByLabel('Führungskompetenzen anzeigen').check();
  await expect(radar.getByTestId('radar-table').locator('thead th')).toHaveCount(13);
  await expect(radar.getByTestId('radar-quality').locator('> li')).toHaveCount(2);
  await radar.getByTestId('radar-quality').locator('summary').first().click();
  await expect(radar.getByTestId('radar-quality').locator('details').first().locator('li').first()).toBeVisible();
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);

  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.managerA);
  await page.goto('/hr/auswertungen');
  await expect(page.getByTestId('hr-denied')).toBeVisible();
});
