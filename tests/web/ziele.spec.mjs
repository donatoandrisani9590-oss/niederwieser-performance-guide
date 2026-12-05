// Neue App, Etappe 3: Ziel-Dashboard. Nur lesen; HR sieht alle Zielvereinbarungen, Eingeladene nur ihre zugewiesenen.
import { test, expect, seed, USERS, nav, login, axe } from './helpers.mjs';
import { NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals'), await listDocs('salaryReviewAccess')]);
const kpi = (page, label) => page.getByTestId('board-kpis').locator('div.rounded-card').filter({ hasText: label });

test('HR: Kennzahlen, Liste aller Zielvereinbarungen, Jahr, Suche, Einzelansicht; nichts wird geschrieben', async ({ page, guard }) => {
  const before = await snapshot();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'Ziel-Dashboard', exact: true }).click();
  await expect(page).toHaveURL(/\/ziele$/);
  await expect(page).toHaveTitle('Ziel-Dashboard · Performance Manager · Niederwieser');
  const list = page.getByTestId('board-list').locator('li');
  await expect(list).toHaveCount(3, { timeout: 15000 });
  await expect(kpi(page, 'Zielvereinbarungen')).toContainText('3');
  await expect(kpi(page, 'Einzelziele')).toContainText('6');
  await expect(kpi(page, 'Ø Gewichtung')).toContainText('50,0');
  await expect(kpi(page, 'Ø Zielerreichung')).toContainText('–');
  await expect(list.nth(0)).toContainText('David Muster');
  await expect(list.nth(0)).toContainText('OEE auf 85 % (50 %) · Team-Schulungen (50 %)');
  expect(await axe(page)).toEqual([]);

  // Jahr: Emils Vereinbarung für das Folgejahr steht als eigener Eintrag
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: NEXT_YEAR }).click();
  await expect(list).toHaveCount(1);
  await expect(kpi(page, 'Einzelziele')).toContainText('2');
  await list.nth(0).getByRole('button', { name: `Ziele von Emil Probe für ${NEXT_YEAR} ansehen` }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByTestId('board-detail').locator('li')).toHaveCount(2);
  await expect(dialog).toContainText('1. Neue Anlage einfahren');
  await expect(dialog).toContainText('Messgröße: Q2');
  await expect(dialog).toContainText('Gewichtung: 50 %');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Schließen', exact: true }).last().click();
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: 'Alle Jahre' }).click();
  await expect(page.getByTestId('list-shown')).toHaveCount(0);
  await page.getByLabel('Mitarbeiter suchen').fill('emil');
  await expect(list).toHaveCount(2);
  await expect(page.getByTestId('list-shown')).toHaveText('2 von 3'); // U05: Kopf zeigt „n von gesamt“
  await page.getByLabel('Stand').selectOption('draft');
  await expect(page.getByText('Keine Zielvereinbarung gefunden.')).toBeVisible();
  // U05: „Alle anzeigen“ setzt Suche und Stand zurück, das Jahr bleibt; der Fokus landet im Suchfeld
  await expect(page.getByTestId('list-shown')).toHaveText('0 von 3');
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(list).toHaveCount(3);
  await expect(page.getByLabel('Stand')).toHaveValue('all');
  await expect(page.getByLabel('Mitarbeiter suchen')).toBeFocused();
  // U20: Suche und Stand stehen gleich hoch nebeneinander (32 px wie im Designsystem)
  const [find, stand] = await Promise.all([page.locator('#board-search').boundingBox(), page.locator('#board-status').boundingBox()]);
  expect([Math.round(find.height), Math.round(stand.height)]).toEqual([32, 32]);
  expect(Math.round(find.y + find.height)).toBe(Math.round(stand.y + stand.height));
  await expect(page.getByTestId('list-shown')).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: 'Alle Jahre' })).toHaveAttribute('aria-pressed', 'true');
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Eingeladene Führungskraft sieht nur zugewiesene Mitarbeiter; ohne Einladung gesperrt', async ({ page }) => {
  await login(page, USERS.managerA); // eingeladen für Clara und David, nur Ziel-Dashboard
  await nav(page).getByRole('link', { name: 'Ziel-Dashboard', exact: true }).click();
  const list = page.getByTestId('board-list').locator('li');
  await expect(list).toHaveCount(1, { timeout: 15000 });
  await expect(list.nth(0)).toContainText('David Muster');
  await expect(kpi(page, 'Zielvereinbarungen')).toContainText('1');
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);

  await login(page, USERS.managerB);
  await expect(nav(page).getByRole('link', { name: 'Ziel-Dashboard' })).toHaveCount(0);
  await page.goto('/ziele');
  await expect(page.getByTestId('board-denied')).toBeVisible({ timeout: 15000 });
});
