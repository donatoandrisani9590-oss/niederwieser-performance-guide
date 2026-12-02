// Neue App, Etappe 3: Papierkorb. Entfernen und Wiederherstellen dürfen keine Unterlage verändern oder verlieren.
import { test, expect, seed, USERS, nav, login, axe, readDoc } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const all = async () => {
  const docs = [...(await listDocs('teamMembers')), ...(await listDocs('teamAppraisals'))];
  return Object.fromEntries(docs.map((d) => [d.name.split('/documents/')[1], JSON.stringify(d.fields)]));
};
async function removeDavid(page) {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-david"]').getByRole('button', { name: 'Aktionen für David Muster' }).click();
  await page.getByRole('menuitem', { name: 'Mitarbeiter entfernen' }).click();
  await page.getByRole('dialog').getByLabel(/Zum Bestätigen den Namen eintippen/).fill('David Muster');
  await page.getByRole('dialog').getByRole('button', { name: 'In den Papierkorb' }).click();
  await expect.poll(async () => await readDoc('teamMembers/tm-david')).toBeNull();
  // Das Entfernen läuft in mehreren Schritten: erst weiter, wenn auch alle Unterlagen im Papierkorb sind
  await expect.poll(async () => Object.keys(await all()).some((k) => k.includes('david'))).toBe(false);
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
}

test('Entfernen und Wiederherstellen: danach steht jede Unterlage Feld für Feld wie vorher', async ({ page, guard }) => {
  const before = await all();
  await removeDavid(page);
  expect(Object.keys(await all()).some((k) => k.includes('david'))).toBe(false);

  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Papierkorb' }).click();
  await expect(page).toHaveURL(/\/hr\/papierkorb$/);
  await expect(page).toHaveTitle('Papierkorb · Performance Manager · Niederwieser');
  const row = page.getByTestId('trash-table').locator('tr[data-trash="tm-david"]');
  await expect(row).toContainText('David Muster');
  await expect(row).toContainText(USERS.managerA.email);
  await expect(row).toContainText('Im Papierkorb');
  expect(await axe(page)).toEqual([]);
  await row.getByRole('button', { name: 'David Muster wiederherstellen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Wiederherstellen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Wiederhergestellt: David Muster' })).toBeVisible();
  await expect(row).toContainText('Wiederhergestellt am');
  await expect(row.getByRole('button', { name: 'David Muster wiederherstellen' })).toHaveCount(0);

  // alles wieder da, unverändert
  await expect.poll(async () => Object.keys(await all()).length).toBe(Object.keys(before).length);
  expect(await all()).toEqual(before);
  expect(guard.errors).toEqual([]);
});

test('Wiederherstellen überschreibt nichts Vorhandenes; endgültig löschen verlangt den Namen', async ({ page }) => {
  await removeDavid(page);
  // In der Zwischenzeit gibt es eine der Unterlagen wieder (zum Beispiel aus einer Sicherung) mit anderem Inhalt
  const { setDoc } = await import('../e2e/seed.mjs');
  await setDoc('teamAppraisals/ap-david-goals', { type: 'goals', status: 'completed', employeeId: 'tm-david', marker: 'NICHT ÜBERSCHREIBEN' });
  await login(page, USERS.hr);
  await page.goto('/hr/papierkorb');
  const row = page.getByTestId('trash-table').locator('tr[data-trash="tm-david"]');
  await row.getByRole('button', { name: 'David Muster wiederherstellen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Wiederherstellen' }).click();
  await expect(page.getByRole('status').filter({ hasText: '(1 gab es schon)' })).toBeVisible();
  expect((await readDoc('teamAppraisals/ap-david-goals')).marker).toBe('NICHT ÜBERSCHREIBEN');
  expect((await readDoc('teamMembers/tm-david')).name).toBe('David Muster');

  // endgültig löschen: nur mit dem eingetippten Namen
  await row.getByRole('button', { name: 'David Muster endgültig löschen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Endgültig löschen' })).toBeDisabled();
  await dialog.getByLabel(/Zum Bestätigen den Namen eintippen/).fill('David Muster');
  await dialog.getByRole('button', { name: 'Endgültig löschen' }).click();
  await expect(page.getByTestId('trash-empty')).toBeVisible();
  await expect.poll(async () => (await listDocs('trash')).length).toBe(0);
  // der wiederhergestellte Mitarbeiter bleibt davon unberührt
  expect((await readDoc('teamMembers/tm-david')).name).toBe('David Muster');
});

test('Ohne HR-Rolle bleibt der Papierkorb zu', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto('/hr/papierkorb');
  await expect(page.getByTestId('hr-denied')).toBeVisible();
  await expect(page.getByTestId('trash-table')).toHaveCount(0);
});
