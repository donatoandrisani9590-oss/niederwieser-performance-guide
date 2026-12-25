// Neue App: Abgeschlossene Beurteilung ändern (Rückmeldung einer Führungskraft vom 21.12.2026: „ich kann die
// Beurteilung nicht ändern“). Der Bogen öffnet weiter zum Lesen, sagt das aber oben, zeigt gesperrte Felder als gesperrt
// und erklärt es, wenn jemand trotzdem in ein Feld klickt oder tippt. Speicherweg und Felder sind unverändert.
import { test, expect, seed, USERS, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR } from '../e2e/seed.mjs';

test.use({ readMode: 'keep' });
test.beforeEach(async () => { await seed(); });

const open = async (page) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}`);
  await expect(page.getByTestId('form-edit')).toBeVisible({ timeout: 15000 });
};
const goal = (page) => page.getByLabel(/Erreichung in %/).first();
const hint = (page) => page.getByText('Die Beurteilung ist abgeschlossen und deshalb gesperrt.');
const bg = (loc) => loc.evaluate((el) => getComputedStyle(el).backgroundColor);

test('Hinweis oben: „Beurteilung ändern“ entsperrt, neuer Wert wird mit „Abschließen“ gespeichert', async ({ page, guard }) => {
  await open(page);
  const banner = page.getByTestId('read-banner');
  await expect(banner).toBeInViewport();
  await expect(banner).toContainText('Diese Beurteilung ist abgeschlossen.');
  const locked = await bg(goal(page));
  expect(await axe(page)).toEqual([]);
  const before = await readDoc('teamAppraisals/ap-clara-review');
  await banner.getByRole('button', { name: 'Beurteilung ändern' }).click();
  await expect(banner).toHaveCount(0);
  await expect(page.getByTestId('form-edit')).toHaveCount(0);
  await expect(goal(page)).toBeEditable();
  await expect.poll(() => bg(goal(page))).not.toBe(locked);
  // Entsperren allein schreibt nichts
  expect(await readDoc('teamAppraisals/ap-clara-review')).toEqual(before);
  await goal(page).fill('125');
  await page.getByRole('button', { name: /Abschließen/ }).filter({ visible: true }).last().click();
  const ok = page.getByRole('dialog').getByRole('button', { name: /bschließen/ }).last();
  await ok.click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-clara-review')).goals[0].achievement).toBe(125);
  const after = await readDoc('teamAppraisals/ap-clara-review');
  expect([after.status, after.userId, after.employeeId, after.period, after.goals[1].achievement]).toEqual(['completed', before.userId, before.employeeId, before.period, before.goals[1].achievement]);
  expect(guard.errors).toEqual([]);
});

test('Klick oder Tippen in ein gesperrtes Feld erklärt die Sperre und entsperrt auf Wunsch', async ({ page, guard }) => {
  await open(page);
  // Klick auf Überschrift oder Fläche: keine Meldung
  await page.getByRole('heading', { name: 'Ziele', exact: true }).first().click();
  await expect(hint(page)).toHaveCount(0);
  await goal(page).click();
  await page.keyboard.type('5');
  await expect(hint(page)).toHaveCount(1);
  await expect(goal(page)).toHaveValue('110');
  await page.locator('[data-sonner-toast]').filter({ has: hint(page) }).getByRole('button', { name: 'Beurteilung ändern' }).click();
  await expect(page.getByTestId('read-banner')).toHaveCount(0);
  await goal(page).fill('120');
  await expect(goal(page)).toHaveValue('120');
  expect(guard.errors).toEqual([]);
});

test('Handy: Hinweis mit Knopf in voller Breite, kein Rollen zur Seite', async ({ page, guard }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await open(page);
  const button = page.getByTestId('read-unlock');
  await expect(button).toBeInViewport();
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Entwurf: kein Hinweis, Felder sofort bearbeitbar', async ({ page, guard }) => {
  await patchDoc('teamAppraisals/ap-clara-review', { status: 'draft' });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}`);
  await expect(goal(page)).toBeEditable({ timeout: 15000 });
  await expect(page.getByTestId('read-banner')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});
