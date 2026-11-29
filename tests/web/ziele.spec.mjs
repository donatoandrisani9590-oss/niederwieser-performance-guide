// Neue App, Etappe 2: Zielvereinbarung. Gespeichert wird in derselben Form wie in der bisherigen App;
// die Unterlage muss in beiden Apps am selben Platz erscheinen.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const goalDocs = async (employeeId) => (await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop()).filter((id) => id.startsWith('goal_') || id.includes(employeeId.replace('tm-', 'ap-') + '-goals'));
const field = (page, section, label) => page.getByTestId(section).getByLabel(label, { exact: true });
async function openTeam(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
}

test('Neue Zielvereinbarung: Entwurf, Sperre bei falschen Gewichten, Abschließen; erscheint in beiden Apps am selben Platz', async ({ page, browser, guard }) => {
  await openTeam(page, USERS.managerA);
  await row(page, 'tm-clara').locator('[data-col="goals"]').getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`/team/ziele\\?m=tm-clara&jahr=${NEXT_YEAR}$`));
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText(`Zielvereinbarung ${NEXT_YEAR}`);
  await expect(page).toHaveTitle('Zielvereinbarung · Performance Manager · Niederwieser');
  await expect(page.getByTestId('crumbs')).toHaveText(/Mein Team\s*Zielvereinbarung/);
  // vorbelegt aus Mitarbeiter-Eintrag und Konto
  await expect(field(page, 'sec-talk', 'Mitarbeiter')).toHaveValue('Clara Beispiel');
  await expect(field(page, 'sec-talk', 'Führungskraft')).toHaveValue('Anna Testleiterin');
  await expect(page.getByTestId('weight-sum')).toHaveText('100 % verteilt');
  expect(await axe(page)).toEqual([]);

  const goals = page.getByTestId('goal-rows').getByRole('listitem');
  await goals.nth(0).getByLabel('Ziel', { exact: true }).fill('Lieferantenbasis erweitern');
  await goals.nth(0).getByLabel('Messgröße oder Zielwert').fill('3 neue Lieferanten bis Q3');
  await goals.nth(1).getByLabel('Ziel', { exact: true }).fill('Durchlaufzeit senken');
  await goals.nth(1).getByLabel('Gewicht in %').fill('30');
  await expect(page.getByTestId('weight-sum')).toHaveText('90 % verteilt, 10 % offen');
  await expect(page.getByTestId('form-dirty')).toBeVisible();

  // Abschließen ist bei 90 % gesperrt, Entwurf geht immer
  await page.getByRole('button', { name: 'Abschließen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Die Zielgewichte ergeben 90 % statt 100 %.');
  await page.getByRole('dialog').getByRole('button', { name: 'Verstanden' }).click();
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'als Entwurf gespeichert' })).toContainText('Zielvereinbarung für Clara Beispiel');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  const ids = (await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop()).filter((id) => id.startsWith('goal_'));
  expect(ids).toHaveLength(1);
  const draft = await readDoc('teamAppraisals/' + ids[0]);
  const anna = (await readDoc('teamMembers/tm-clara')).userId;
  expect([draft.type, draft.status, draft.period, draft.employeeId, draft.employeeName, draft.userId, draft.managerId, draft.managerName, draft.lastEditedBy])
    .toEqual(['goals', 'draft', NEXT_YEAR, 'tm-clara', 'Clara Beispiel', anna, anna, 'Anna Testleiterin', USERS.managerA.email]);
  expect(draft.goals.map((g) => [g.id, g.name, g.weight, g.target, g.type])).toEqual([[101, 'Lieferantenbasis erweitern', 60, '3 neue Lieferanten bis Q3', 'performance'], [102, 'Durchlaufzeit senken', 30, '', 'performance']]);
  expect([draft.gpsScore, draft.wasScore, draft.devGoals.length, draft.devPlan.length]).toEqual([0, 0, 1, 1]);

  // Gewichte richtigstellen und abschließen: dieselbe Unterlage, kein Doppel
  await goals.nth(1).getByLabel('Gewicht in %').fill('40');
  await page.getByRole('button', { name: 'Abschließen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Keine Entwicklungsmaßnahme');
  await page.getByRole('dialog').getByRole('button', { name: 'Trotzdem abschließen' }).click();
  await expect(page).toHaveURL(/\/team$/);
  await expect(row(page, 'tm-clara').locator('[data-col="goals"]')).toContainText('Vereinbart');
  const done = await readDoc('teamAppraisals/' + ids[0]);
  expect([done.status, done.createdAt, done.goals[1].weight]).toEqual(['completed', draft.createdAt, 40]);
  expect((await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop()).filter((id) => id.startsWith('goal_'))).toHaveLength(1);
  // das Gesprächsdatum steht als Termin am Mitarbeiter-Eintrag (wie in der bisherigen App)
  const clara = await readDoc('teamMembers/tm-clara');
  expect([clara.scheduledSource, clara.scheduledByName, clara.scheduledAt.slice(0, 4)]).toEqual(['form', 'Anna Testleiterin', String(new Date().getFullYear())]);

  // Die bisherige App zeigt dieselbe Unterlage am selben Platz
  const old = await openOldApp(browser, USERS.managerA);
  await expect(old.getByText('4 Mitarbeiter')).toBeVisible();
  await expect(oldMemberRow(old, 'Clara Beispiel')).toContainText('Vereinbart · 2 Ziele');
  await old.context().close();
  expect(guard.errors).toEqual([]);
});

test('Bestehende Zielvereinbarung aus der bisherigen App: öffnen, ändern, speichern; unbekannte Felder und Anlagedatum bleiben', async ({ page }) => {
  await patchDoc('teamAppraisals/ap-emil-goals-next', { feldDerAltenApp: 'bleibt stehen', sharedWithEmployee: false });
  const before = await readDoc('teamAppraisals/ap-emil-goals-next');
  await openTeam(page, USERS.managerA);
  await row(page, 'tm-emil').locator('[data-col="goals"]').getByRole('link').click();
  await expect(page).toHaveURL(/id=ap-emil-goals-next$/);
  const goals = page.getByTestId('goal-rows').getByRole('listitem');
  await expect(goals).toHaveCount(2);
  await expect(goals.nth(0).getByLabel('Ziel', { exact: true })).toHaveValue('Neue Anlage einfahren');
  await expect(goals.nth(0).getByLabel('Messgröße oder Zielwert')).toHaveValue('Q2');

  // „Entwurf speichern“ würde die abgeschlossene Unterlage zurücksetzen: Nachfrage, hier abgebrochen
  await goals.nth(0).getByLabel('Messgröße oder Zielwert').fill('Q2, Abnahme durch Kunde');
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.getByRole('dialog')).toContainText('Abgeschlossene Unterlage wieder öffnen?');
  await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
  expect((await readDoc('teamAppraisals/ap-emil-goals-next')).status).toBe('completed');

  await page.getByRole('button', { name: 'Abschließen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /abschließen/i }).click();
  await expect(page).toHaveURL(/\/team$/);
  const after = await readDoc('teamAppraisals/ap-emil-goals-next');
  expect(after.goals[0].target).toBe('Q2, Abnahme durch Kunde');
  expect(after.goals[1]).toEqual(before.goals[1]);
  expect([after.status, after.createdAt, after.period, after.userId, after.employeeId, after.feldDerAltenApp, after.sharedWithEmployee])
    .toEqual(['completed', before.createdAt, before.period, before.userId, before.employeeId, 'bleibt stehen', false]);
  expect((await goalDocs('tm-emil')).sort()).toEqual(['ap-emil-goals', 'ap-emil-goals-next']);
});

test('Falsche Unterlage wird nicht geöffnet; ungespeicherte Eingaben sind beim Seitenwechsel geschützt', async ({ page }) => {
  const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
  const before = await snapshot();
  await login(page, USERS.managerA);
  // eine Beurteilung im Zielvereinbarungs-Bogen
  await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('form-notice')).toContainText('Dieser Bogen wurde nicht geöffnet');
  // die Zielvereinbarung einer anderen Person
  await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}&id=ap-emil-goals-next`);
  await expect(page.getByTestId('form-notice')).toContainText('gehört zu einer anderen Person');
  await page.goto('/team/ziele?m=gibt-es-nicht&jahr=' + NEXT_YEAR);
  await expect(page.getByTestId('form-notice')).toContainText('nicht gefunden');

  await page.goto(`/team/ziele?m=tm-david&jahr=${NEXT_YEAR}`);
  await page.getByTestId('goal-rows').getByRole('listitem').first().getByLabel('Ziel', { exact: true }).fill('Nicht speichern');
  await nav(page).getByRole('link', { name: 'Start' }).click();
  await expect(page.getByRole('dialog')).toContainText('Nicht gespeicherte Änderungen gehen verloren.');
  await page.getByRole('dialog').getByRole('button', { name: 'Weiter bearbeiten' }).click();
  await expect(page).toHaveURL(/\/team\/ziele/);
  await expect(page.getByTestId('goal-rows').getByRole('listitem').first().getByLabel('Ziel', { exact: true })).toHaveValue('Nicht speichern');
  await page.getByRole('button', { name: 'Schließen', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen ohne Speichern' }).click();
  await expect(page).toHaveURL(/\/team$/);
  expect(await snapshot()).toBe(before);
  void YEAR;
});

test('Handy: der Bogen ist bedienbar, nichts ragt über den Rand', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
  await expect(page.getByTestId('goal-rows').getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: 'Ziel hinzufügen', exact: true }).click();
  await expect(page.getByTestId('goal-rows').getByRole('listitem')).toHaveCount(3);
  await page.getByRole('button', { name: 'Ziel 3 entfernen' }).click();
  await expect(page.getByTestId('goal-rows').getByRole('listitem')).toHaveCount(2);
  await expect(page.getByTestId('form-bar').getByRole('button', { name: 'Abschließen' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await axe(page)).toEqual([]);
});
