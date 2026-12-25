// Neue App: frühere Fassung zurückholen, in der Beurteilung und in der Selbstreflexion. Zurückgeholt wird erst in den
// Bogen; übernommen wird mit dem Speichern, und der Stand davor bleibt im Verlauf.
import { test, expect, seed, USERS, nav, login, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, listDocs, createUser } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const visible = (page, id) => page.getByTestId(id).filter({ visible: true }).first();

test('Beurteilung: frühere Fassung zurückholen, speichern, der Stand davor bleibt im Verlauf', async ({ page }) => {
  await login(page, USERS.managerA);
  const url = `/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`;
  await page.goto(url);
  const goals = page.getByTestId('goal-rows').getByRole('listitem');
  await expect(goals.nth(0).getByLabel('Erreichung in %')).toHaveValue('110', { timeout: 15000 });
  const complete = async () => {
    await page.getByRole('button', { name: 'Abschließen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: /abschließen/i }).click();
    await expect(page).toHaveURL(/\/team$/);
  };
  // anders überlegt: Erreichung und Stärke ändern, abschließen
  await goals.nth(0).getByLabel('Erreichung in %').fill('60');
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Doch etwas anderes');
  await complete();
  const changed = await readDoc('teamAppraisals/ap-clara-review');
  expect([changed.goals[0].achievement, changed.versionHistory.length]).toEqual([60, 1]);

  // doch das von vorher: Fassung zurückholen
  await page.goto(url);
  await expect(goals.nth(0).getByLabel('Erreichung in %')).toHaveValue('60', { timeout: 15000 });
  await visible(page, 'review-versions').locator('summary').click();
  await visible(page, 'version-restore').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('zurückholen?');
  await expect(dialog).toContainText('Der jetzige Stand geht nicht verloren');
  await dialog.getByRole('button', { name: 'Fassung zurückholen' }).click();
  await expect(goals.nth(0).getByLabel('Erreichung in %')).toHaveValue('110');
  await expect(page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ })).toHaveValue('Verhandlungsgeschick');
  await expect(visible(page, 'version-pending')).toContainText('noch nicht gespeichert');
  // bis zum Speichern ist nichts geschrieben
  expect((await readDoc('teamAppraisals/ap-clara-review')).goals[0].achievement).toBe(60);
  await complete();
  const after = await readDoc('teamAppraisals/ap-clara-review');
  expect([after.goals[0].achievement, after.formData.strengths1, after.status, after.createdAt, after.period, after.userId])
    .toEqual([110, 'Verhandlungsgeschick', 'completed', changed.createdAt, changed.period, changed.userId]);
  expect(after.versionHistory).toHaveLength(2);
  expect([after.versionHistory[0].goals[0].achievement, after.versionHistory[0].formData.strengths1, !!after.versionHistory[0].replacedByVersionOf]).toEqual([60, 'Doch etwas anderes', true]);
  expect(after.versionHistory[1]).toEqual(changed.versionHistory[0]);
});

test('Selbstreflexion: gespeicherte Stände stehen im Verlauf und lassen sich zurückholen', async ({ page }) => {
  const p = { id: 'tm-david', email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
  await createUser({ email: p.email, password: p.password, name: p.name, verified: true });
  await patchDoc('teamMembers/' + p.id, { email: p.email });
  await login(page, p);
  await nav(page).getByRole('link', { name: 'Mein Bereich' }).click();
  await page.getByTestId('my-next').getByRole('link', { name: 'Weiter ausfüllen' }).click();
  const strength = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(strength).toHaveValue('Planung', { timeout: 15000 });
  await expect(page.getByTestId('self-versions')).toHaveCount(0); // noch nichts zum Zurückholen
  const fach = page.getByTestId('self-core').locator('[data-comp="fach"]');
  await strength.fill('Neu gedacht');
  await fach.getByRole('button', { name: /: 2$/ }).click();
  const saveDraft = async () => {
    await page.getByRole('button', { name: 'Entwurf speichern' }).click();
    await expect(page.getByTestId('self-state')).toHaveText(''); // gespeichert; das Hinweisfenster schließt der Test-Helfer
  };
  await saveDraft();
  const id = (await listDocs('teamAppraisals')).filter((d) => /^self/.test(d.fields.type?.stringValue || '') && d.fields.employeeId?.stringValue === p.id).map((d) => d.name.split('/').pop())[0];
  const saved = await readDoc('teamAppraisals/' + id);
  expect(saved.versionHistory.map((v) => v.formData.strengths1)).toEqual(['Neu gedacht', 'Planung']);

  // der Stand von vorher wird angeboten und zurückgeholt (auch die Stufe einer älteren Unterlage ohne Liste)
  await visible(page, 'self-versions').locator('summary').click();
  await expect(visible(page, 'self-versions').getByTestId('version-row')).toHaveCount(1);
  await visible(page, 'version-restore').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Fassung zurückholen' }).click();
  await expect(strength).toHaveValue('Planung');
  await expect(fach.getByRole('button', { name: /: 4$/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(fach.getByLabel('Kommentar')).toHaveValue('Entwurf-Kommentar');
  await saveDraft();
  const after = await readDoc('teamAppraisals/' + id);
  expect([after.formData.strengths1, after.selfCoreScores.fach, after.status, after.period, after.employeeId]).toEqual(['Planung', 4, 'draft', saved.period, p.id]);
  expect(after.versionHistory.map((v) => v.formData.strengths1)).toEqual(['Planung', 'Neu gedacht', 'Planung']);
});
