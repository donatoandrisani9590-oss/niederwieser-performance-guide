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
