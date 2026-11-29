// Neue App, Etappe 3: Gehaltsrunde. Dieselbe Unterlage wie in der bisherigen App (salaryReviewData/current),
// dieselbe Rechnung, derselbe Schutz vor Überschreiben; Zugriffe vergibt nur HR.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc, openOldApp } from './helpers.mjs';

test.beforeEach(async () => { await seed(); });
const ACCESS_BERND = 'salaryReviewAccess/test_fk_bernd_niederwiesergroup_com';
async function openSalary(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Gehaltsrunde', exact: true }).click();
  await expect(page.getByTestId('salary-table')).toBeVisible({ timeout: 15000 });
}
const row = (page, id) => page.getByTestId('salary-table').locator(`tr[data-row="${id}"]`);
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).click(); await expect(page).toHaveURL(/\/anmelden$/); };

test('HR: Budget, Rechnung je Zeile, Eingabe speichert automatisch dieselbe Unterlage; Übernahme aus Beurteilungen lässt Gehälter stehen', async ({ page, browser, guard }) => {
  const before = await readDoc('salaryReviewData/current');
  await openSalary(page, USERS.hr);
  await expect(page).toHaveTitle('Gehaltsrunde · Performance Manager · Niederwieser');
  await expect(page.getByTestId('salary-budget')).toContainText('1.460 € geplant (15 %)');
  await expect(page.getByTestId('salary-budget')).toContainText('8.540 € verfügbar');
  await expect(page.getByTestId('salary-count')).toHaveText('1 von 1');
  const clara = row(page, 1);
  await expect(clara.locator('th')).toContainText('Clara Beispiel');
  await expect(clara.locator('[data-col="total"]')).toHaveText('43.000 €');
  await expect(clara.locator('[data-col="newBase"]')).toHaveText('43.260 €');
  await expect(clara.locator('[data-col="newTotal"]')).toHaveText('44.460 €');
  await expect(page.getByTestId('salary-kpis')).toContainText('3,90');
  expect(await axe(page)).toEqual([]);
  expect(await readDoc('salaryReviewData/current')).toEqual(before); // Öffnen schreibt nichts

  // Erhöhung ändern: rechnet sofort, speichert nach kurzer Pause
  await clara.getByLabel('Erhöhung % für Clara Beispiel').fill('5');
  await expect(clara.locator('[data-col="newBase"]')).toHaveText('44.100 €');
  await expect(clara.locator('[data-col="newTotal"]')).toHaveText('45.300 €');
  await expect(page.getByTestId('salary-budget')).toContainText('2.300 € geplant (23 %)');
  await expect(page.getByTestId('salary-state')).toHaveText('Gespeichert', { timeout: 10000 });
  await expect.poll(async () => (await readDoc('salaryReviewData/current')).employees[0].increasePercent).toBe(5);
  let now = await readDoc('salaryReviewData/current');
  expect(now.employees).toEqual([{ ...before.employees[0], increasePercent: 5 }]);
  expect([now.budget, now.lastModifiedBy, Object.keys(now).sort()]).toEqual([10000, USERS.hr.email, ['budget', 'employees', 'lastModifiedAt', 'lastModifiedBy']]);

  // Übernahme: David (3,4) und Frieda (3,8) kommen dazu, Claras Zeile bleibt, wie sie ist
  await page.getByRole('button', { name: 'Aus Beurteilungen übernehmen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Übernommen: 2 neu, 0 GPS aktualisiert' })).toBeVisible();
  await expect(page.getByTestId('salary-count')).toHaveText('3 von 3');
  await expect.poll(async () => (await readDoc('salaryReviewData/current')).employees.length, { timeout: 10000 }).toBe(3);
  now = await readDoc('salaryReviewData/current');
  expect(now.employees[0]).toEqual({ ...before.employees[0], increasePercent: 5 });
  expect(now.employees.slice(1).map((e) => [e.name, e.gpsScore, e.baseSalary, e.currentBonus, e.increasePercent, e.newBonus]).sort()).toEqual([['David Muster', 3.4, 0, 0, 0, 0], ['Frieda Geteilt', 3.8, 0, 0, 0, 0]]);
  await page.getByRole('button', { name: 'Aus Beurteilungen übernehmen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Alles aktuell' })).toBeVisible();

  // Suche und Sortierung
  await page.getByLabel('Nach Name oder Position suchen').fill('einkauf');
  await expect(page.getByTestId('salary-count')).toHaveText('1 von 3');
  await page.getByLabel('Nach Name oder Position suchen').fill('');
  await page.getByRole('button', { name: 'GPS', exact: true }).click();
  await expect(page.getByTestId('salary-table').locator('tbody tr th')).toContainText(['David Muster', 'Frieda Geteilt', 'Clara Beispiel']);

  // Die bisherige App zeigt denselben Stand
  const old = await openOldApp(browser, USERS.hr);
  await old.getByRole('navigation').getByText('Salary Review', { exact: true }).click();
  await expect(old.getByText(/Salary Review \d{4}/)).toBeVisible({ timeout: 15000 });
  await expect(old.getByText('3 von 3')).toBeVisible();
  await expect(old.getByText('44.100 €').first()).toBeVisible();
  expect(old.__blocked).toEqual([]);
  await old.context().close();
  expect(guard.errors).toEqual([]);
});

test('Hat inzwischen jemand anderes gespeichert, wird nachgefragt; „Aktuellen Stand laden“ überschreibt nichts', async ({ page }) => {
  await openSalary(page, USERS.hr);
  await patchDoc('salaryReviewData/current', { budget: 77777, lastModifiedBy: 'kollegin@test.local', lastModifiedAt: '2030-01-01T10:00:00.000Z' });
  const other = await readDoc('salaryReviewData/current');
  await row(page, 1).getByLabel('Erhöhung % für Clara Beispiel').fill('9');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Die Gehaltsdaten wurden inzwischen geändert', { timeout: 10000 });
  await expect(dialog).toContainText('kollegin@test.local');
  await dialog.getByRole('button', { name: 'Aktuellen Stand laden' }).click();
  await expect(page.getByLabel('Budget in €')).toHaveValue('77777');
  await expect(row(page, 1).getByLabel('Erhöhung % für Clara Beispiel')).toHaveValue('3');
  await page.waitForTimeout(2500);
  expect(await readDoc('salaryReviewData/current')).toEqual(other);

  // „Meine Fassung speichern“ schreibt bewusst
  await patchDoc('salaryReviewData/current', { lastModifiedAt: '2031-01-01T10:00:00.000Z' });
  await row(page, 1).getByLabel('Erhöhung % für Clara Beispiel').fill('4');
  await page.getByRole('dialog').getByRole('button', { name: 'Meine Fassung speichern' }).click();
  await expect.poll(async () => (await readDoc('salaryReviewData/current')).employees[0].increasePercent).toBe(4);
  expect((await readDoc('salaryReviewData/current')).budget).toBe(77777);
});

test('Letzte Zeile entfernen: eine leere Liste wird nur nach Rückfrage gespeichert', async ({ page }) => {
  await openSalary(page, USERS.hr);
  const before = await readDoc('salaryReviewData/current');
  await row(page, 1).getByRole('button', { name: 'Clara Beispiel aus der Gehaltsrunde entfernen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Entfernen', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Alle 1 Einträge der Gehaltsrunde entfernen?', { timeout: 10000 });
  expect(await readDoc('salaryReviewData/current')).toEqual(before);
  await page.getByRole('dialog').getByRole('button', { name: 'Aktuellen Stand laden' }).click();
  await expect(row(page, 1)).toBeVisible();
  expect(await readDoc('salaryReviewData/current')).toEqual(before);
});

test('Zugriffe: HR lädt ein und entfernt; die Führungskraft sieht nur zugewiesene Zeilen; ohne Einladung gesperrt', async ({ page }) => {
  await openSalary(page, USERS.hr);
  await expect(page.getByTestId('salary-access').locator('li')).toHaveCount(1);
  await page.getByRole('button', { name: 'Person einladen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Einladen', exact: true })).toBeDisabled();
  // Anna ist schon eingeladen und steht nicht mehr zur Wahl
  await expect(dialog.getByLabel('Konto').locator('option')).toHaveCount(3);
  await dialog.getByLabel('Konto').selectOption(USERS.managerB.email);
  await dialog.getByLabel('Ziel-Dashboard').uncheck();
  await dialog.getByLabel('Clara Beispiel').check();
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Einladen', exact: true }).click();
  await expect(page.getByTestId('salary-access').locator('li')).toHaveCount(2);
  await expect.poll(async () => await readDoc(ACCESS_BERND)).not.toBeNull();
  const { grantedAt, ...entry } = await readDoc(ACCESS_BERND);
  expect(entry).toEqual({ email: USERS.managerB.email, role: 'manager', teamMemberIds: [1, 'tm-clara'], accessSalary: true, accessGoals: false, grantedBy: USERS.hr.email });
  expect(new Date(grantedAt).getTime()).toBeGreaterThan(Date.now() - 60000);
  await logout(page);

  // Bernd: Menüpunkt da, nur Claras Zeile, kein Budget-Feld, keine Zugriffe
  await openSalary(page, USERS.managerB);
  await expect(page.getByTestId('salary-count')).toHaveText('1 von 1');
  await expect(page.getByLabel('Budget in €')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Person einladen' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Aus Beurteilungen übernehmen' })).toHaveCount(0);
  await row(page, 1).getByLabel('Bonus neu für Clara Beispiel').fill('1500');
  await expect.poll(async () => (await readDoc('salaryReviewData/current')).employees[0].newBonus, { timeout: 10000 }).toBe(1500);
  expect((await readDoc('salaryReviewData/current')).lastModifiedBy).toBe(USERS.managerB.email);
  await logout(page);

  // Anna ist eingeladen, aber ohne Gehaltsrunde: kein Menüpunkt, Seite gesperrt
  await login(page, USERS.managerA);
  await expect(nav(page).getByRole('link', { name: 'Gehaltsrunde' })).toHaveCount(0);
  await page.goto('/gehalt');
  await expect(page.getByTestId('salary-denied')).toBeVisible({ timeout: 15000 });
  await page.goto('/');
  await logout(page);

  // HR entfernt Bernds Zugriff wieder (mit Rückfrage)
  await openSalary(page, USERS.hr);
  await page.getByRole('button', { name: `Zugriff von ${USERS.managerB.email} entfernen` }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Zugriff entfernen' }).click();
  await expect.poll(async () => await readDoc(ACCESS_BERND)).toBeNull();
  expect(await readDoc('salaryReviewAccess/test_fk_anna_niederwiesergroup_com')).not.toBeNull();
});
