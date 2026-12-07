// Neue App, Etappe 3: Versionen (nur HR). Frühere Fassungen ansehen und exportieren; nichts wird geschrieben.
import { test, expect, seed, USERS, nav, login, axe, patchDoc } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const snapshot = async () => JSON.stringify(await listDocs('teamAppraisals'));

test('Versionen: Kennzahlen, Liste, Fassung im Detail, Export; ohne HR-Rechte gesperrt', async ({ page, guard }) => {
  await patchDoc('teamAppraisals/ap-clara-review', { versionHistory: [{
    savedAt: '2025-11-10T09:30:00.000Z', savedStatus: 'draft', gpsScore: 3.5, wasScore: 3, wieCoreScore: 3.6, wieLeaderScore: 0,
    goals: [{ id: 1, name: 'Lieferantenquote senken', weight: 100, achievement: 95 }], coreScores: { fach: 4, komm: 3 }, coreComments: { fach: 'Sehr sicher im Einkauf' }, leaderScores: {}, leaderComments: {},
    formData: { employee: 'Clara Beispiel', manager: 'Anna Testleiterin' }, changedBy: USERS.hr.email, changeReason: 'Tippfehler im Ziel',
  }] });
  const before = await snapshot();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Versionen' }).click();
  await expect(page).toHaveTitle('Versionen · Performance Manager · Niederwieser');
  const list = page.getByTestId('versions-list').locator('> li');
  await expect(list).toHaveCount(5, { timeout: 15000 });
  await expect(page.getByTestId('versions-kpis')).toContainText('Mit Versionen1');
  await expect(page.getByTestId('versions-kpis')).toContainText('Versionen gesamt1');
  const clara = page.getByTestId('versions-list').locator('li[data-doc="ap-clara-review"]');
  await expect(clara).toContainText('1 Version');
  await clara.locator('summary').click();
  await expect(clara).toContainText('GPS 3,50');
  await expect(clara).toContainText(`Danach von HR geändert (${USERS.hr.email}) · Grund: Tippfehler im Ziel`);
  expect(await axe(page)).toEqual([]);
  await clara.getByRole('button', { name: /^Details der Fassung von Clara Beispiel/ }).click();
  const detail = page.getByTestId('version-detail');
  await expect(detail).toContainText('1. Lieferantenquote senken');
  await expect(detail).toContainText('Gewicht: 100 % · Erreichung: 95 %');
  await expect(detail).toContainText('Sehr sicher im Einkauf');
  await expect(detail).toContainText('Entwurf');
  await expect(detail).toContainText('Anna Testleiterin');
  expect(await axe(page)).toEqual([]);
  const download = page.waitForEvent('download');
  await page.getByRole('dialog').getByRole('button', { name: 'Als JSON exportieren' }).click();
  expect((await download).suggestedFilename()).toBe('Version_Clara_Beispiel_2025-11-10.json');
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen', exact: true }).last().click();
  // ohne Versionen: Hinweis statt leerer Liste
  const frieda = page.getByTestId('versions-list').locator('li[data-doc="ap-frieda-review"]');
  await frieda.locator('summary').click();
  await expect(frieda).toContainText('Noch keine Version gespeichert');
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);

  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.managerA);
  await page.goto('/hr/versionen');
  await expect(page.getByTestId('hr-denied')).toBeVisible();
});
