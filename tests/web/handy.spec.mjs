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

test('Handy: Suchfelder und Auswahlfelder der Listen haben eine Tippfläche von 44 px wie die Knöpfe (U20)', async ({ page, guard }) => {
  await login(page, USERS.hr);
  const height = async (loc) => { await expect(loc).toBeVisible({ timeout: 15000 }); return Math.round((await loc.boundingBox()).height); };
  await page.goto('/hr');
  for (const id of ['#hr-search', '#hr-kind', '#hr-status']) expect(await height(page.locator(id)), id).toBeGreaterThanOrEqual(44);
  expect(await height(page.getByRole('button', { name: 'CSV exportieren', exact: true }))).toBeGreaterThanOrEqual(44);
  await page.goto('/ziele');
  expect(await height(page.locator('#board-status'))).toBeGreaterThanOrEqual(44);
  await page.goto('/hr/auswertungen');
  const tabs = page.getByRole('group', { name: 'Auswertung' });
  await tabs.getByRole('button', { name: 'Rater-Bias' }).click();
  expect(await height(page.locator('#bias-manager'))).toBeGreaterThanOrEqual(44);
  await tabs.getByRole('button', { name: 'Kompetenz-Radar' }).click();
  expect(await height(page.getByTestId('stats-radar').getByRole('searchbox'))).toBeGreaterThanOrEqual(44); // SearchField
  await page.goto('/hr/teams');
  expect(await height(page.locator('#teams-manager'))).toBeGreaterThanOrEqual(44);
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
