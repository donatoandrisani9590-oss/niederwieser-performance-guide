// Neue App: Teams der Führungskräfte (nur HR). HR wählt eine Führungskraft, sieht eigene und geteilte Mitarbeiter und
// nimmt einen bestehenden Mitarbeiter dazu, ohne ihn jemandem wegzunehmen. Keine Unterlage ändert sich.
import { test, expect, seed, USERS, nav, login, axe, readDoc } from './helpers.mjs';
import { listDocs, setDoc } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const appraisals = async () => JSON.stringify(await listDocs('teamAppraisals'));
async function openTeams(page) {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Teams der Führungskräfte' }).click();
  await expect(page).toHaveURL(/\/hr\/teams$/);
  await expect(page.getByTestId('teams-screen')).toBeVisible({ timeout: 15000 });
}
const pick = async (page, name) => { const s = page.getByLabel('Führungskraft', { exact: true }); await s.selectOption({ label: await s.locator('option', { hasText: name }).innerText() }); };

test('HR sieht je Führungskraft eigene und geteilte Mitarbeiter und teilt einen dazu, ohne ihn wegzunehmen', async ({ page, guard }) => {
  const docsBefore = await appraisals();
  const emilBefore = await readDoc('teamMembers/tm-emil');
  await openTeams(page);
  await expect(page).toHaveTitle('Teams der Führungskräfte · Performance Manager · Niederwieser');
  await pick(page, 'Anna Testleiterin');
  await expect(page.getByTestId('teams-own').locator('li')).toHaveCount(3);
  await expect(page.getByTestId('teams-shared').locator('li[data-member="tm-frieda"]')).toContainText('Zuständig: Bernd');
  expect(await axe(page)).toEqual([]);

  await pick(page, 'Bernd');
  await expect(page.getByTestId('teams-own').locator('li[data-member="tm-frieda"]')).toBeVisible();
  const add = page.getByTestId('teams-add');
  const member = add.getByLabel('Mitarbeiter', { exact: true });
  await member.selectOption('tm-emil');
  await expect(add.getByRole('radio', { name: /Allein zuordnen/ })).toBeDisabled();
  await expect(add.getByRole('radio', { name: /Teilen/ })).toBeChecked();
  await add.getByRole('button', { name: 'Dazunehmen' }).click();
  await expect(page.getByTestId('teams-shared').locator('li[data-member="tm-emil"]')).toContainText('Zuständig: Anna Testleiterin', { timeout: 15000 });

  // die Anzeige folgt sofort, der Eintrag auf dem Server einen Moment später
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith, { timeout: 15000 }).toEqual([USERS.managerB.email]);
  const emil = await readDoc('teamMembers/tm-emil');
  expect(emil.userId).toBe(emilBefore.userId);
  expect(emil.ownerEmail).toBe(emilBefore.ownerEmail);
  expect(await appraisals()).toBe(docsBefore);

  // Teilen wieder beenden: Anna bleibt zuständig
  await page.getByRole('button', { name: 'Teilen von Emil Probe beenden' }).click();
  await expect(page.getByTestId('teams-shared')).toHaveCount(0, { timeout: 15000 });
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith, { timeout: 15000 }).toEqual([]);
  expect((await readDoc('teamMembers/tm-emil')).userId).toBe(emilBefore.userId);
  expect(guard.errors).toEqual([]);
});

test('Person ohne zuständige Führungskraft: HR ordnet sie allein zu, der Wechsel steht im Verlauf', async ({ page, guard }) => {
  const emil = await readDoc('teamMembers/tm-emil');
  await setDoc('teamMembers/tm-emil', { ...emil, userId: 'konto-gibt-es-nicht', ownerEmail: '' });
  const docsBefore = await appraisals();
  await openTeams(page);
  await pick(page, 'Bernd');
  const add = page.getByTestId('teams-add');
  await add.getByLabel('Mitarbeiter', { exact: true }).selectOption('tm-emil');
  await expect(add.getByRole('radio', { name: /Allein zuordnen/ })).toBeChecked();
  await add.getByRole('button', { name: 'Dazunehmen' }).click();
  await expect(page.getByTestId('teams-own').locator('li[data-member="tm-emil"]')).toBeVisible({ timeout: 15000 });
  const bernd = (await readDoc('teamMembers/tm-frieda')).userId;
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).userId, { timeout: 15000 }).toBe(bernd);
  const after = await readDoc('teamMembers/tm-emil');
  expect(after.managerHistory).toHaveLength(1);
  expect(after.managerHistory[0].fromUserId).toBe('konto-gibt-es-nicht');
  expect(await appraisals()).toBe(docsBefore);
  expect(guard.errors).toEqual([]);
});

test('Führungskraft ohne HR-Rolle kommt nicht auf die Seite', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto('/hr/teams');
  await expect(page.getByTestId('hr-denied')).toBeVisible({ timeout: 15000 });
});
