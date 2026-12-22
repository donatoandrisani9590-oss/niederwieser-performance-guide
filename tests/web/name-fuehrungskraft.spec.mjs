// Neue App, Fehlerbehebung vom 22.12.2026 (Auftrag des Auftraggebers): Fehlt in einer vorhandenen Unterlage der Name der
// Führungskraft (managerName, Altbestand) und speichert jemand anderes als die zuständige Führungskraft, etwa eine
// Mitbeurteilende oder HR, trägt die App nie deren eigenen Namen ein. Gilt ohne Schalter. Nur synthetische Testdaten.
import { test, expect, seed, USERS, login, readDoc } from './helpers.mjs';
import { YEAR, setDoc } from '../e2e/seed.mjs';

const ID = 'ap-frieda-alt', PATH = `teamAppraisals/${ID}`;
let ids;
// Frieda gehört Bernd und ist mit Anna geteilt. Die Unterlage hat wie im Altbestand kein Feld managerName.
const old = (type, extra = {}) => setDoc(PATH, {
  id: ID, type, status: 'draft', period: YEAR, employeeId: 'tm-frieda', employeeName: 'Frieda Geteilt', employeePosition: 'Controllerin',
  position: 'Controllerin', userId: ids.uidB, managerId: ids.uidB, createdAt: `${YEAR}-11-01T08:00:00.000Z`, updatedAt: `${YEAR}-11-15T08:00:00.000Z`,
  goals: [{ id: 1, name: 'Berichte vereinfachen', weight: 100, achievement: 90, target: 'Ein Bericht je Monat' }],
  formData: { employee: 'Frieda Geteilt', position: 'Controllerin', manager: '', strengths1: 'Genau' }, versionHistory: [], ...extra,
});
test.beforeEach(async () => { ids = await seed(); });

async function editReview(page, text) {
  await page.goto(`/team/beurteilung?m=tm-frieda&jahr=${YEAR}&id=${ID}`);
  const field = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(field).toHaveValue('Genau', { timeout: 15000 });
  await field.fill(text);
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc(PATH)).formData.strengths1, { timeout: 10000 }).toBe(text);
  return readDoc(PATH);
}

for (const [who, user] of [['Mitbeurteilende', 'managerA'], ['HR', 'hr']]) {
  test(`Beurteilung ohne Namen, ${who} speichert: nie der eigene Name, Besitz und Inhalt bleiben`, async ({ page, guard }) => {
    await old('review');
    const before = await readDoc(PATH);
    await login(page, USERS[user]);
    const d = await editReview(page, 'Genau und schnell');
    expect(d.managerName || '').toBe('');
    expect(d.formData.manager).toBe('');
    for (const k of ['id', 'type', 'period', 'employeeId', 'userId', 'managerId', 'createdAt']) expect(d[k]).toEqual(before[k]);
    expect(d.goals.map((g) => [g.name, Number(g.weight), Number(g.achievement)])).toEqual([['Berichte vereinfachen', 100, 90]]);
    expect(guard.errors).toEqual([]);
  });
}

test('Beurteilung ohne Namen, die zuständige Führungskraft speichert: ihr Name wird wie bisher ergänzt', async ({ page, guard }) => {
  await old('review');
  await login(page, USERS.managerB);
  expect((await editReview(page, 'Genau und schnell')).managerName).toBe('Bernd Testmann');
  expect(guard.errors).toEqual([]);
});

test('Beurteilung mit gespeichertem Namen, Mitbeurteilende speichert: der Name bleibt', async ({ page, guard }) => {
  await old('review', { managerName: 'Bernd Testmann' });
  await login(page, USERS.managerA);
  expect((await editReview(page, 'Genau und schnell')).managerName).toBe('Bernd Testmann');
  expect(guard.errors).toEqual([]);
});

test('Zielvereinbarung ohne Namen, Mitbeurteilende speichert: nie der eigene Name', async ({ page, guard }) => {
  await old('goals');
  await login(page, USERS.managerA);
  await page.goto(`/team/ziele?m=tm-frieda&jahr=${YEAR}&id=${ID}`);
  const goal = page.getByTestId('goal-rows').getByRole('listitem').first().getByLabel('Ziel', { exact: true });
  await expect(goal).toHaveValue('Berichte vereinfachen', { timeout: 15000 });
  await goal.fill('Berichte stark vereinfachen');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc(PATH)).goals[0].name, { timeout: 10000 }).toBe('Berichte stark vereinfachen');
  const d = await readDoc(PATH);
  expect([d.managerName || '', d.userId, d.managerId]).toEqual(['', ids.uidB, ids.uidB]);
  expect(guard.errors).toEqual([]);
});
