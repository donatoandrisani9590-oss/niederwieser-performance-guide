// Verbesserungen aus dem Vergleich mit drei Open-Source-Projekten (29.11.2026). Bericht: docs/benchmark/BENCHMARK.md.
// Nur Anzeige aus vorhandenen Daten; Emulator und Testdaten.
import { test, expect, openApp } from './fixtures.mjs';
import { seed, USERS } from './seed.mjs';

const nav = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
const crumbs = (page) => page.getByTestId('crumbs');
const row = (page, name) => page.getByRole('row').filter({ hasText: name });
async function login(page, user) {
  await openApp(page);
  await page.getByText('Team-Übersicht', { exact: true }).first().click();
  await page.locator('input[type="email"]').fill(user.email);
  await page.locator('input[type="password"]').first().fill(user.password);
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByTestId('user-card')).toBeVisible({ timeout: 15000 });
  // Das Menü lädt nach der Anmeldung Einträge nach und rutscht dabei (Befund im UX-Audit): erst klicken, wenn es steht
  await expect(nav(page).getByText(user === USERS.hr ? 'HR Dashboard' : 'Kalibrierung', { exact: true })).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(400);
}
const go = async (page, label) => { await nav(page).getByText(label, { exact: true }).first().click(); };
const h1s = (page) => page.locator('h1:visible');

test.beforeEach(async () => { await seed(); });

test('HR sieht je Führungskraft, wie weit der Prozess ist und bei wem die Beurteilung noch offen ist', async ({ page, consoleErrors }) => {
  await login(page, USERS.hr);
  await go(page, 'HR Dashboard');
  const table = page.getByTestId('hr-process-table');
  await expect(table).toBeVisible();
  const anna = table.getByRole('row').filter({ hasText: /Anna Testleiterin|test\.fk\.anna/ });
  await expect(anna).toContainText('3 Mitarbeiter');
  await expect(anna).toContainText('1/3'); // Beurteilung: nur Clara ist abgeschlossen
  await expect(anna).toContainText('David Muster'); // Entwurf zählt als offen
  await expect(anna).toContainText('Emil Probe');
  await expect(anna.getByRole('cell').last()).not.toContainText('Clara Beispiel');
  const bernd = table.getByRole('row').filter({ hasText: /Bernd Testmann|test\.fk\.bernd/ });
  await expect(bernd.getByRole('cell').last()).toHaveText('Niemand'); // Beurteilung bei niemandem offen
  // Die Führungskraft mit den meisten offenen Beurteilungen steht oben
  await expect(table.locator('tbody tr').first()).toContainText(/Anna Testleiterin|test\.fk\.anna/);
  expect(consoleErrors).toEqual([]);
});

test('Zielbogen: Gewichtungs-Balken nennt den Rest und warnt bei mehr als 100 %', async ({ page }) => {
  await login(page, USERS.managerA);
  await go(page, 'Team-Übersicht');
  await row(page, 'Clara Beispiel').getByRole('button', { name: 'Erstellen' }).click();
  const sum = page.getByTestId('goal-weight-sum');
  await expect(sum).toBeVisible();
  // Der Bogen ist mit zwei Zielen vorbelegt (60 % und 40 %)
  const weights = page.locator('main td input[type="number"]:visible');
  await expect(sum).toContainText('Summe der Gewichtungen: 100 %');
  await expect(page.getByTestId('goal-weight-rest')).toHaveCount(0);
  await weights.first().fill('30');
  await expect(sum).toContainText('Summe der Gewichtungen: 70 %');
  await expect(page.getByTestId('goal-weight-rest')).toHaveText('Rest: 30 %');
  await expect(sum.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '70');
  await weights.first().fill('80');
  await expect(page.getByTestId('goal-weight-rest')).toHaveText('20 % zu viel');
  await expect(sum.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  await weights.first().fill('60');
  await expect(page.getByTestId('goal-weight-rest')).toHaveCount(0);
});
