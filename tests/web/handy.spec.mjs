// Neue App: alle Seiten am Handy ohne seitliches Scrollen und ohne Barrieren (WCAG A/AA).
import { test, expect, seed, USERS, login, axe } from './helpers.mjs';

test.use({ viewport: { width: 390, height: 844 } });
test.beforeEach(async () => { await seed(); });
const PAGES = ['/', '/ich', '/team', '/team/kalibrierung', '/hr', '/hr/zuordnung', '/hr/teams', '/hr/benutzer', '/hr/zugaenge', '/hr/auswertungen', '/hr/versionen', '/hr/sicherung', '/hr/papierkorb', '/gehalt', '/ziele', '/wissen', '/wissen/glossar'];

test('Handy: jede Seite passt in die Breite und ist barrierearm', async ({ page, guard }) => {
  test.setTimeout(180000);
  await login(page, USERS.hr);
  const problems = [];
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0, { timeout: 15000 });
    await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true }).first()).toBeVisible({ timeout: 15000 });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 1) problems.push(`${path}: ${over}px zu breit`);
    const a11y = await axe(page);
    if (a11y.length) problems.push(`${path}: ${a11y.join(', ')}`);
  }
  expect(problems).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Handy: Startseite zeigt vom Ablauf nur den aktuellen Schritt, der Rest klappt auf; der Kopf der Selbstreflexion steht untereinander', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto('/');
  const steps = page.getByTestId('year-cycle').getByRole('listitem');
  await expect(steps.filter({ visible: true })).toHaveCount(1, { timeout: 15000 });
  await page.getByTestId('cycle-all').click();
  await expect(steps.filter({ visible: true })).toHaveCount(5);
  await page.goto('/ich/selbstreflexion');
  const h1 = page.getByRole('heading', { level: 1 }).filter({ visible: true }).first();
  await expect(h1).toBeVisible({ timeout: 15000 });
  expect((await h1.boundingBox()).width).toBeGreaterThan(300);
  expect(guard.errors).toEqual([]);
});
