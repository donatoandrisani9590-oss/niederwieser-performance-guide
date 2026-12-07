// Neue App, Etappe 2: Selbstreflexion über den Mitarbeiter-Link (ohne Konto) und das Kopieren der Einladung.
import { test, expect, seed, USERS, nav, login, axe, readDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs, setDoc } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const selfIds = async () => (await listDocs('teamAppraisals')).filter((d) => /^self/.test(d.fields.type?.stringValue || '')).map((d) => d.name.split('/').pop()).sort();

test('Mitarbeiter-Link: ohne Konto ausfüllen und abschicken; eine Unterlage am Mitarbeiter-Eintrag; die Führungskraft sieht sie', async ({ page, browser, guard }) => {
  const before = await selfIds();
  await page.goto('/s?accessCode=CODE-tm-emil');
  // Willkommensseite vor dem ersten Ausfüllen
  await expect(page.getByTestId('guest-welcome')).toContainText('Willkommen, Emil Probe', { timeout: 15000 });
  await expect(page.getByTestId('guest-welcome').locator('ol li')).toHaveCount(4);
  await page.getByRole('button', { name: 'Selbstreflexion starten' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Selbstreflexion ${YEAR}`, { timeout: 15000 });
  await expect(page.getByTestId('sec-about').getByLabel('Mitarbeiter')).toHaveValue('Emil Probe');
  await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveCount(0); // kein Menü, nur der eigene Bogen
  await expect(page.getByRole('button', { name: 'Schließen', exact: true })).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Anlagen im Griff');
  await page.getByTestId('self-core').locator('[data-comp="fach"]').getByRole('button', { name: /: 4$/ }).click();
  await page.getByRole('button', { name: 'Abschicken' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
  await expect(page.getByTestId('self-thanks')).toContainText('Danke, deine Selbstreflexion ist abgeschickt');
  const created = (await selfIds()).filter((id) => !before.includes(id));
  expect(created).toHaveLength(1);
  const doc = await readDoc('teamAppraisals/' + created[0]);
  const anna = (await readDoc('teamMembers/tm-emil')).userId;
  expect([doc.type, doc.status, doc.employeeId, doc.userId, doc.isSelfAssessment, doc.employeeName, doc.selfCoreScores.fach, doc.formData.strengths1, doc.createdByUid])
    .toEqual(['self_assessment', 'completed', 'tm-emil', anna, true, 'Emil Probe', 4, 'Anlagen im Griff', undefined]);

  // derselbe Link noch einmal: dieselbe Unterlage, als abgeschickt erkannt
  await page.goto('/s?accessCode=CODE-tm-emil');
  await expect(page.getByTestId('self-submitted')).toContainText('Abgeschickt am', { timeout: 15000 });
  await expect(page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ })).toHaveValue('Anlagen im Griff');
  expect((await selfIds()).filter((id) => !before.includes(id))).toEqual(created);

  // mit dem Link kommt man nirgendwo sonst hin
  await page.goto('/team');
  await expect(page).toHaveURL(/\/anmelden$/);

  const old = await openOldApp(browser, USERS.managerA);
  await expect(old.getByText('4 Mitarbeiter')).toBeVisible();
  await expect(oldMemberRow(old, 'Emil Probe')).toContainText('Eingegangen');
  await old.context().close();
  expect(guard.errors).toEqual([]);
});

test('Unbekannter Code öffnet nichts; ohne Code ebenso; am Handy ohne Überlauf', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const before = JSON.stringify(await listDocs('teamAppraisals'));
  await page.goto('/s?accessCode=gibt-es-nicht');
  await expect(page.getByTestId('bad-link')).toContainText('Dieser Link ist ungültig oder abgelaufen', { timeout: 15000 });
  await page.goto('/s');
  await expect(page.getByTestId('bad-link')).toBeVisible();
  await page.goto('/s?accessCode=CODE-tm-david');
  await expect(page.getByTestId('sec-about').getByLabel('Mitarbeiter')).toHaveValue('David Muster', { timeout: 15000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(JSON.stringify(await listDocs('teamAppraisals'))).toBe(before);
});

test('Einladung: die Führungskraft kopiert den persönlichen Link aus dem Menü', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-emil"]').getByRole('button', { name: 'Aktionen für Emil Probe' }).click();
  await page.getByRole('menuitem', { name: 'Link zur Selbstreflexion kopieren' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Link kopiert' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('http://127.0.0.1:5174/s?accessCode=CODE-tm-emil');
});

test('Mitarbeiter-Link: die eigene Selbstreflexion des Vorjahres steht zum Nachlesen an den Feldern und lässt sich ausblenden', async ({ page }) => {
  const member = await readDoc('teamMembers/tm-emil');
  await setDoc('teamAppraisals/ap-emil-self-prev', {
    type: 'self_assessment', status: 'completed', isSelfAssessment: true, employeeId: 'tm-emil', employeeName: 'Emil Probe', userId: member.userId, period: PREV_YEAR,
    createdAt: `${PREV_YEAR}-11-10T10:00:00.000Z`, updatedAt: `${PREV_YEAR}-11-12T10:00:00.000Z`, submittedAt: `${PREV_YEAR}-11-12T10:00:00.000Z`,
    goals: [{ id: 1, name: 'Ausschuss halbieren', weight: 100, achievement: 80 }], selfCoreScores: { fach: 3, komm: 3, prob: 3, adapt: 3, orga: 3 }, selfCoreComments: { fach: 'Solide im Tagesgeschäft' },
    formData: { employee: 'Emil Probe', date: `${PREV_YEAR}-11-10`, strengths1: 'Genauigkeit', wishesNextYear: 'Staplerschein' },
  });
  await page.goto('/s?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: 'Selbstreflexion starten' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Selbstreflexion ${YEAR}`, { timeout: 15000 });
  // der neue Bogen ist leer, das Vorjahr steht nur daneben
  await expect(page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ })).toHaveValue('');
  // Hinweise je Abschnitt sind beim Öffnen aus (Wunsch des Auftraggebers vom 07.12.2026); der Schalter oben blendet alle ein und wieder aus
  await expect(page.getByTestId('last-goals')).toHaveCount(0);
  await page.getByTestId('context-bar').getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(page.getByTestId('last-goals')).toContainText('Ausschuss halbieren · Erreichung 80 %');
  await expect(page.getByTestId('self-core').locator('[data-comp="fach"]').getByTestId('last-comp')).toContainText('Solide im Tagesgeschäft');
  await expect(page.getByTestId('sec-strengths').getByTestId('last-year').first()).toContainText('Genauigkeit');
  await page.getByTestId('context-bar').getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(page.getByTestId('last-goals')).toHaveCount(0);
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
});
