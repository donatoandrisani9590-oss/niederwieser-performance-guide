// Neue App, Ausbau: Akte je Person. Alles zu einem Mitarbeiter auf einer Seite, Jahr für Jahr. Nur lesen.
import { test, expect, seed, USERS, nav, login, axe, patchDoc } from './helpers.mjs';
import { YEAR, PREV_YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);

test('Akte: Jahre mit Stand, GPS, Zielen und Zwischenstand; jede Zeile führt in den Bogen; nichts wird geschrieben', async ({ page, guard }) => {
  await patchDoc('teamAppraisals/ap-emil-goals', { goalCheckins: [{ goalId: '1', at: `${YEAR}-06-10T08:00:00.000Z`, by: 'x', byUid: 'x', light: 'red', note: '' }] });
  await patchDoc('teamMembers/tm-clara', { managerHistory: [{ at: `${PREV_YEAR}-03-01T08:00:00.000Z`, fromUserId: 'b', fromEmail: 'bernd@x', fromName: 'Bernd Testmann', toUserId: 'a', toEmail: USERS.managerA.email, toName: 'Anna Testleiterin', by: USERS.hr.email, reason: 'Umzug in den Einkauf', keptAccess: false }] });
  const before = await snapshot();
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team', exact: true }).click();
  await page.locator('tr[data-member="tm-clara"]').getByRole('button', { name: 'Aktionen für Clara Beispiel' }).click();
  await page.getByRole('menuitem', { name: 'Akte', exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-clara$/);
  await expect(page).toHaveTitle('Akte · Performance Manager · Niederwieser');
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Clara Beispiel');
  await expect(page.getByTestId('file-line')).toContainText(USERS.managerA.email);
  await expect(page.getByTestId('file-line')).toContainText('von Bernd Testmann zu Anna Testleiterin');
  await expect(page.getByTestId('file-line')).toContainText('Umzug in den Einkauf');

  const cur = page.getByTestId('file-year-' + YEAR), prev = page.getByTestId('file-year-' + PREV_YEAR);
  await expect(cur.getByTestId('file-gps')).toHaveText('3,9');
  await expect(cur.getByTestId('file-review')).toContainText('Abgeschlossen');
  await expect(cur.getByTestId('file-review')).toContainText('Gespräch geführt am 20.11.' + YEAR);
  await expect(cur.getByTestId('file-self')).toContainText('Eingereicht');
  await expect(cur.getByTestId('file-goals-next')).toContainText('Offen');
  await expect(cur.getByTestId('file-goals-next').getByRole('link', { name: 'Beginnen' })).toHaveAttribute('href', `/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
  await expect(prev.getByTestId('file-gps')).toHaveText('3,2');
  expect(await axe(page)).toEqual([]);
  await cur.getByTestId('file-review').getByRole('link', { name: 'Öffnen' }).click();
  await expect(page).toHaveURL(new RegExp(`/team/beurteilung\\?m=tm-clara&jahr=${YEAR}&id=ap-clara-review$`));

  // Emil: Ziele des laufenden Jahres mit Zwischenstand, Ziele des Folgejahres vereinbart, Beurteilung noch offen
  await page.goto('/team/akte?m=tm-emil');
  const emil = page.getByTestId('file-year-' + YEAR);
  await expect(emil.getByTestId('file-goals')).toContainText('Wartungsquote 95 %', { timeout: 15000 });
  await expect(emil.getByTestId('file-goals')).toContainText('Kritisch');
  await expect(emil.getByTestId('file-goals-next')).toContainText('Vereinbart');
  await expect(emil.getByTestId('file-review').getByRole('link', { name: 'Beginnen' })).toBeVisible();
  await expect(emil.getByTestId('file-gps')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Akte: fremdes Team gesperrt; HR sieht jede Person; am Handy ohne Querlauf', async ({ page }) => {
  await login(page, USERS.managerB);
  await page.goto('/team/akte?m=tm-clara');
  await expect(page.getByTestId('file-blocked')).toContainText('Dieser Mitarbeiter gehört nicht zu deinem Team.', { timeout: 15000 });
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.hr);
  await page.goto('/team/akte?m=tm-clara');
  await expect(page.getByTestId('file-year-' + YEAR)).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);
});
