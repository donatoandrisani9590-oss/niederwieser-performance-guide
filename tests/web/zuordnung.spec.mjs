// Neue App, Etappe 3: Berichtslinien. HR ordnet einen Mitarbeiter neu zu; der Wechsel steht im Verlauf,
// keine Unterlage wird verändert, und alles erscheint bei der neuen Führungskraft am selben Platz.
import { test, expect, seed, USERS, nav, login, axe, readDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const appraisals = async () => JSON.stringify(await listDocs('teamAppraisals'));
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const cells = async (page, id) => Promise.all(['self', 'review', 'goals', 'meeting'].map((c) => row(page, id).locator(`[data-col="${c}"]`).innerText()));
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).click(); await expect(page).toHaveURL(/\/anmelden$/); };
async function openTeam(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
}
async function openLines(page) {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Berichtslinien' }).click();
  await expect(page).toHaveURL(/\/hr\/zuordnung$/);
  await expect(page.getByTestId('lines-table')).toBeVisible({ timeout: 15000 });
}
const line = (page, id) => page.getByTestId('lines-table').locator(`tr[data-member="${id}"]`);

test('HR ordnet neu zu: Besitzer wechselt, Verlauf entsteht, keine Unterlage ändert sich, neuer Platz in beiden Apps', async ({ page, browser, guard }) => {
  // So sieht Anna Emil vor dem Wechsel
  await openTeam(page, USERS.managerA);
  const emilBefore = await cells(page, 'tm-emil');
  await logout(page);
  const docsBefore = await appraisals();
  const before = await readDoc('teamMembers/tm-emil');
  const bernd = (await readDoc('teamMembers/tm-frieda')).userId;

  await openLines(page);
  await expect(page).toHaveTitle('Berichtslinien · Performance Manager · Niederwieser');
  await expect(page.getByTestId('lines-table').locator('tbody tr')).toHaveCount(4);
  await expect(line(page, 'tm-emil').locator('[data-col="manager"]')).toHaveText('Anna Testleiterin');
  await expect(line(page, 'tm-frieda').locator('[data-col="shared"]')).toHaveText(USERS.managerA.email);
  await line(page, 'tm-emil').getByRole('button', { name: 'Emil Probe neu zuordnen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Bisherige Führungskraft: Anna Testleiterin.');
  await expect(dialog.getByRole('button', { name: 'Zuordnen', exact: true })).toBeDisabled();
  // die bisherige Führungskraft steht nicht zur Wahl
  await expect(dialog.getByLabel('Neue Führungskraft').locator('option')).toHaveCount(3);
  await dialog.getByLabel('Neue Führungskraft').selectOption({ label: `Bernd Testmann (${USERS.managerB.email})` });
  await dialog.getByLabel('Grund').fill('Wechsel in die Fertigung');
  await dialog.getByRole('checkbox').check();
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Zuordnen', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Emil Probe gehört jetzt zum Team von Bernd Testmann' })).toBeVisible();
  await expect(line(page, 'tm-emil').locator('[data-col="manager"]')).toHaveText('Bernd Testmann');
  await expect(line(page, 'tm-emil').locator('[data-col="last"]')).toContainText('vorher Anna Testleiterin');

  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).userId).toBe(bernd);
  const after = await readDoc('teamMembers/tm-emil');
  expect(after.managerHistory).toHaveLength(1);
  const { at, ...change } = after.managerHistory[0];
  expect(new Date(at).getTime()).toBeGreaterThan(Date.now() - 60000);
  expect(change).toEqual({ fromUserId: before.userId, fromEmail: USERS.managerA.email, fromName: 'Anna Testleiterin', toUserId: bernd, toEmail: USERS.managerB.email, toName: 'Bernd Testmann', by: USERS.hr.email, reason: 'Wechsel in die Fertigung', keptAccess: true });
  // am Eintrag hat sich sonst nichts geändert
  expect(after).toEqual({ ...before, userId: bernd, ownerEmail: USERS.managerB.email, sharedWith: [USERS.managerA.email], managerHistory: after.managerHistory });
  // und keine einzige Unterlage wurde angefasst
  expect(await appraisals()).toBe(docsBefore);

  // Verlauf im Dialog
  await line(page, 'tm-emil').getByRole('button', { name: 'Emil Probe neu zuordnen' }).click();
  await expect(page.getByTestId('lines-history').locator('li')).toHaveCount(1);
  await expect(page.getByTestId('lines-history')).toContainText('Anna Testleiterin → Bernd Testmann');
  await expect(page.getByTestId('lines-history')).toContainText(`geändert von ${USERS.hr.email} · Wechsel in die Fertigung · Einblick behalten`);
  await page.keyboard.press('Escape');
  await logout(page);

  // Bernd sieht Emil als eigenen Mitarbeiter, mit denselben Ständen wie vorher Anna
  await openTeam(page, USERS.managerB);
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(2);
  await expect(row(page, 'tm-emil').locator('th')).not.toHaveText(/Geteilt(?! mit)/); // gehört jetzt Bernd; „Geteilt mit 1“ nennt die frühere Führungskraft
  expect(await cells(page, 'tm-emil')).toEqual(emilBefore);
  await logout(page);
  // Anna hat weiter Einblick (geteilt), wie gewählt
  await openTeam(page, USERS.managerA);
  await expect(row(page, 'tm-emil').locator('th')).toContainText('Geteilt');
  expect(await cells(page, 'tm-emil')).toEqual(emilBefore);

  // Die bisherige App zeigt Emil ebenfalls bei Bernd
  const old = await openOldApp(browser, USERS.managerB);
  await expect(oldMemberRow(old, 'Emil Probe').first()).toBeVisible({ timeout: 15000 });
  expect(old.__blocked).toEqual([]);
  await old.context().close();
  expect(guard.errors).toEqual([]);
});

test('Zweiter Wechsel hängt an, der erste Eintrag bleibt; ohne HR-Rechte gesperrt', async ({ page }) => {
  await openLines(page);
  const assign = async (label) => {
    await line(page, 'tm-emil').getByRole('button', { name: 'Emil Probe neu zuordnen' }).click();
    await page.getByRole('dialog').getByLabel('Neue Führungskraft').selectOption({ label });
    await page.getByRole('dialog').getByRole('button', { name: 'Zuordnen', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  };
  await assign(`Bernd Testmann (${USERS.managerB.email})`);
  await expect.poll(async () => ((await readDoc('teamMembers/tm-emil')).managerHistory || []).length).toBe(1);
  const first = (await readDoc('teamMembers/tm-emil')).managerHistory[0];
  await assign(`Anna Testleiterin (${USERS.managerA.email})`);
  await expect.poll(async () => ((await readDoc('teamMembers/tm-emil')).managerHistory || []).length).toBe(2);
  const m = await readDoc('teamMembers/tm-emil');
  expect(m.managerHistory[0]).toEqual(first);
  expect([m.managerHistory[1].fromName, m.managerHistory[1].toName, m.managerHistory[1].keptAccess]).toEqual(['Bernd Testmann', 'Anna Testleiterin', false]);
  expect(m.ownerEmail).toBe(USERS.managerA.email);
  // Suche
  await page.getByLabel('Nach Mitarbeiter oder Führungskraft suchen').fill('bernd');
  await expect(page.getByTestId('lines-table').locator('tbody tr')).toHaveCount(1);
  await logout(page);

  await login(page, USERS.managerA);
  await page.goto('/hr/zuordnung');
  await expect(page.getByTestId('hr-denied')).toBeVisible();
});
