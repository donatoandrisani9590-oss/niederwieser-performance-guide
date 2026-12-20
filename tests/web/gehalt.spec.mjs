// Neue App, Etappe 3: Gehaltsrunde. Dieselbe Unterlage wie in der bisherigen App (salaryReviewData/current),
// dieselbe Rechnung, derselbe Schutz vor Überschreiben; Zugriffe vergibt nur HR.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc, openOldApp } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs } from '../e2e/seed.mjs';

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
  await dialog.getByRole('button', { name: 'Verwerfen und laden' }).click(); // Rückfrage vor dem Verwerfen (20.12.2026)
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
  await page.getByRole('dialog').getByRole('button', { name: 'Verwerfen und laden' }).click(); // Rückfrage vor dem Verwerfen (20.12.2026)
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

// Sonderaufstockung P7: Die einmalige Aufstockung aus der Beurteilung steht für HR als eigene Spalte am Ende der
// Tabelle, nur zur Anzeige (Festlegung R2). Sie kommt nie in die gespeicherten Zeilen (salaryReviewData/current),
// nicht in Erhöhung, Summen, Kennzahlen oder Budget. Werte setzt der Test selbst (keine neuen Felder in den Seeds).
// Schalter wie in sonderbonus.spec.mjs: Browser-Schlüssel nw_web_sonderbonus (nur Emulator).
const topUpOn = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_sonderbonus', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const TOPUP_COL = 'Sonderaufstockung (einmalig)';
const topUpHead = (page) => page.getByTestId('salary-table').getByRole('columnheader', { name: TOPUP_COL });
const topUpCell = (page, id) => row(page, id).locator('[data-col="topUp"]');
const setTopUp = async (id, amount, reason, extra = {}) => {
  const doc = await readDoc(`teamAppraisals/${id}`);
  await patchDoc(`teamAppraisals/${id}`, { ...extra, formData: { ...doc.formData, bonusTopUp: amount, bonusTopUpReason: reason } });
};
const ROW_KEYS = ['baseSalary', 'currentBonus', 'gpsScore', 'id', 'increasePercent', 'name', 'newBonus', 'position'];

test('Sonderaufstockung: HR sieht Betrag, Jahr und Entwurf in einer eigenen Spalte; gespeichert und gerechnet wird damit nie', async ({ page, guard }) => {
  await setTopUp('ap-clara-review', '750', 'Projekt Lieferantenportal zusätzlich übernommen');
  await setTopUp('ap-frieda-review', '300', 'Jahresabschluss allein vorbereitet', { status: 'draft' });
  const before = await readDoc('salaryReviewData/current');
  const historyBefore = (await listDocs('salaryReviewHistory')).length;
  // ohne Schalter: Die gespeicherte Aufstockung ist trotzdem zu sehen (wie im Bogen, nur lesend)
  await openSalary(page, USERS.hr);
  await expect(topUpHead(page)).toBeVisible({ timeout: 15000 });
  await expect(topUpHead(page)).not.toHaveAttribute('aria-sort', /.*/); // nicht sortierbar
  await expect(topUpHead(page).getByRole('button')).toHaveCount(0);
  const clara = topUpCell(page, 1);
  await expect(clara).toContainText('750 €');
  await expect(clara).toContainText(`Beurteilung ${YEAR}`);
  await expect(clara).not.toContainText('Entwurf');
  // Nachbesserung P7: Die Begründung steht sichtbar in der Zelle (vorher nur als title an der Zelle, am Handy und per
  // Tastatur nicht lesbar); gekürzt auf zwei Zeilen, der volle Text im title der Begründung
  const claraReason = clara.getByText('Projekt Lieferantenportal zusätzlich übernommen');
  await expect(claraReason).toBeVisible();
  await expect(claraReason).toHaveAttribute('title', 'Projekt Lieferantenportal zusätzlich übernommen');
  await expect(clara).not.toHaveAttribute('title', /.*/);
  await expect(page.getByTestId('salary-topup-note')).toContainText('nur zur Ansicht');
  // Rechnung, Budget und Kennzahlen wie ohne Aufstockung (siehe erster Test)
  await expect(row(page, 1).locator('[data-col="newTotal"]')).toHaveText('44.460 €');
  await expect(page.getByTestId('salary-budget')).toContainText('1.460 € geplant (15 %)');
  await expect(page.getByTestId('salary-budget')).toContainText('8.540 € verfügbar');
  await expect(page.getByTestId('salary-kpis')).toContainText('44.460 €');
  expect(await axe(page)).toEqual([]);
  expect(await readDoc('salaryReviewData/current')).toEqual(before); // Öffnen schreibt nichts

  // Eine Gehaltseingabe speichert dieselben Zeilenschlüssel wie vorher, ohne Aufstockung
  await row(page, 1).getByLabel('Erhöhung % für Clara Beispiel').fill('5');
  await expect(page.getByTestId('salary-budget')).toContainText('2.300 € geplant (23 %)');
  await expect(page.getByTestId('salary-state')).toHaveText('Gespeichert', { timeout: 10000 });
  let now = await readDoc('salaryReviewData/current');
  expect(now.employees).toEqual([{ ...before.employees[0], increasePercent: 5 }]);
  expect(Object.keys(now.employees[0]).sort()).toEqual(Object.keys(before.employees[0]).sort());
  expect(Object.keys(now).sort()).toEqual(['budget', 'employees', 'lastModifiedAt', 'lastModifiedBy']);

  // Übernahme aus Beurteilungen: neue Zeilen ohne Aufstockung; Frieda (Entwurf) und David (ohne Aufstockung) in der Spalte
  await page.getByRole('button', { name: 'Aus Beurteilungen übernehmen' }).click();
  await expect.poll(async () => (await readDoc('salaryReviewData/current')).employees.length, { timeout: 10000 }).toBe(3);
  await expect(page.getByTestId('salary-state')).toHaveText('Gespeichert', { timeout: 10000 });
  now = await readDoc('salaryReviewData/current');
  for (const e of now.employees) expect(Object.keys(e).sort()).toEqual(ROW_KEYS);
  expect(JSON.stringify(now)).not.toMatch(/bonusTopUp|Lieferantenportal|Jahresabschluss/);
  const byName = Object.fromEntries(now.employees.map((e) => [e.name, e.id]));
  const frieda = topUpCell(page, byName['Frieda Geteilt']);
  await expect(frieda).toContainText('300 €');
  await expect(frieda).toContainText('Entwurf');
  await expect(frieda.getByText('Jahresabschluss allein vorbereitet')).toBeVisible();
  await expect(topUpCell(page, byName['David Muster'])).toHaveText(/^–/);
  await expect(page.getByTestId('salary-budget')).toContainText('2.300 € geplant (23 %)'); // Budget unverändert
  expect((await listDocs('salaryReviewHistory')).length).toBe(historyBefore);

  // Handy: Die Spalte bleibt in der Tabelle, die sich seitlich verschieben lässt; die Seite wird nicht breiter.
  // Nachbesserung P7: Die Namensspalte bleibt dabei stehen (TableScroll pinFirst wie Team und HR), man sieht, wessen
  // Aufstockung es ist; die Zelle liegt rechts neben der Namensspalte, nicht darunter.
  await page.setViewportSize({ width: 390, height: 844 });
  const hull = page.getByTestId('salary-table').locator('xpath=..');
  await expect(hull).toHaveAttribute('data-pin', '');
  await frieda.scrollIntoViewIfNeeded();
  await expect(frieda).toBeVisible();
  await expect.poll(() => hull.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  const friedaName = row(page, byName['Frieda Geteilt']).locator('th');
  await expect(friedaName).toContainText('Frieda Geteilt');
  await expect(friedaName).toBeInViewport();
  // Zelle an den Anfang rollen (scroll-padding der Hülle hält sie rechts neben der Namensspalte): ganz zu sehen, neben dem Namen
  await frieda.evaluate((el) => el.scrollIntoView({ inline: 'start', block: 'nearest' }));
  await expect(friedaName).toBeInViewport();
  const [nameBox, cellBox, hullBox] = [await friedaName.boundingBox(), await frieda.boundingBox(), await hull.boundingBox()];
  expect(nameBox.x).toBeGreaterThanOrEqual(hullBox.x - 1); // am linken Rand der Hülle
  expect(cellBox.x).toBeGreaterThanOrEqual(nameBox.x + nameBox.width - 1); // nicht unter der Namensspalte
  expect(cellBox.x + cellBox.width).toBeLessThanOrEqual(hullBox.x + hullBox.width + 1); // ganz in der Hülle
  await expect(frieda.getByText('Jahresabschluss allein vorbereitet')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Sonderaufstockung: ohne Schalter und ohne gespeicherte Aufstockung keine Spalte; mit Schalter steht sie da, ohne Treffer „–“', async ({ page }) => {
  await openSalary(page, USERS.hr);
  await expect(page.getByTestId('salary-kpis')).toContainText('44.460 €');
  await expect(topUpHead(page)).toHaveCount(0);
  await expect(page.getByTestId('salary-topup-note')).toHaveCount(0);
  await logout(page);
  await topUpOn(page);
  await openSalary(page, USERS.hr);
  await expect(topUpHead(page)).toBeVisible({ timeout: 15000 });
  await expect(topUpCell(page, 1)).toHaveText(/^–/);
  expect(await axe(page)).toEqual([]);
});

// Nachbesserung P7: Die Gehaltsrunde nimmt je Person die abgeschlossene Beurteilung vor dem Entwurf (P1, wie die
// Übernahme). Steht die Aufstockung nur im Entwurf des laufenden Jahres, gilt die abgeschlossene Vorjahres-Beurteilung:
// Die Zelle zeigt „–“, dazu deren Jahr, damit „–“ nicht wie „nirgends eine Aufstockung“ wirkt.
test('Sonderaufstockung: Aufstockung nur im Entwurf, Vorjahr abgeschlossen: „–“ mit dem Jahr der Vorjahres-Beurteilung', async ({ page, guard }) => {
  await setTopUp('ap-clara-review', '750', 'Projekt Lieferantenportal zusätzlich übernommen', { status: 'draft' });
  const before = await readDoc('salaryReviewData/current');
  await topUpOn(page);
  await openSalary(page, USERS.hr);
  await expect(topUpHead(page)).toBeVisible({ timeout: 15000 });
  const clara = topUpCell(page, 1);
  await expect(clara).toHaveText(/^–/);
  await expect(clara).toContainText(`Beurteilung ${PREV_YEAR}`);
  await expect(clara).toContainText('Keine Sonderaufstockung'); // für Screenreader
  await expect(clara).not.toContainText('750 €');
  await expect(clara).not.toContainText('Entwurf');
  await expect(clara).not.toContainText('Lieferantenportal');
  expect(await axe(page)).toEqual([]);
  expect(await readDoc('salaryReviewData/current')).toEqual(before);
  expect(guard.errors).toEqual([]);
});

test('Sonderaufstockung: Wer über salaryReviewAccess ohne HR in die Gehaltsrunde kommt, sieht die Spalte nicht', async ({ page, guard }) => {
  // Anna (Führungskraft von Clara) hat im Seed einen Zugriff ohne Gehaltsrunde; hier mit Gehaltsrunde und Claras Zeile
  await patchDoc('salaryReviewAccess/test_fk_anna_niederwiesergroup_com', { accessSalary: true, teamMemberIds: [1, 'tm-clara', 'tm-david'] });
  await setTopUp('ap-clara-review', '750', 'Projekt Lieferantenportal zusätzlich übernommen');
  await topUpOn(page);
  await openSalary(page, USERS.managerA);
  await expect(row(page, 1)).toBeVisible();
  await expect(page.getByTestId('salary-count')).toHaveText('1 von 1');
  await page.waitForTimeout(1000); // Zeit, in der eine Spalte nachladen könnte
  await expect(topUpHead(page)).toHaveCount(0);
  await expect(page.locator('[data-col="topUp"]')).toHaveCount(0);
  await expect(page.getByTestId('salary-table')).not.toContainText('750 €');
  await expect(page.getByTestId('salary-topup-note')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});
