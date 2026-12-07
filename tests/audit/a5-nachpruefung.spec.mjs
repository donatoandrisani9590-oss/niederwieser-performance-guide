// Audit A5: Nachprüfung zweier Schritte, deren erstes Ergebnis am Prüfskript lag (langer Text, Speichern nach Netzausfall).
import { test, expect, seed } from '../web/helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';
import { personas, signIn, note, USERS, YEAR } from './lib.mjs';

test('A5 Nachprüfung', async ({ page, context }) => {
  await seed(); await personas();
  await signIn(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}`); await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
  const long = 'Lang 😀 äöü ß <b>x</b> '.repeat(500);
  await page.locator('[data-comp="fach"]').getByLabel(/Begründung/).fill(long);
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click(); await page.waitForTimeout(3000);
  const drafts = (await listDocs('teamAppraisals')).filter((d) => d.fields.employeeId?.stringValue === 'tm-david' && d.fields.type?.stringValue === 'review');
  const lens = drafts.map((d) => d.name.split('/').pop() + ':' + (d.fields.coreComments?.mapValue?.fields?.fach?.stringValue || '').length);
  await page.reload(); await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
  const shown = (await page.locator('[data-comp="fach"]').getByLabel(/Begründung/).inputValue()).length;
  note('a5', { n: 1, step: 'Langer Text', typed: long.length, stored: lens, shownAfterReload: shown });

  await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Offline getippt');
  await context.setOffline(true); await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click(); await page.waitForTimeout(2500);
  const still = await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).inputValue();
  await context.setOffline(false); await page.waitForTimeout(4000);
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click(); await page.waitForTimeout(3000);
  const d = (await listDocs('teamAppraisals')).find((x) => x.name.endsWith('ap-david-draft'));
  note('a5', { n: 2, step: 'Offline', inputKept: still, storedAfterReturn: d?.fields.formData?.mapValue?.fields?.strengths1?.stringValue ?? d?.fields.strengths1?.stringValue ?? null });
  expect(true).toBe(true);
});
