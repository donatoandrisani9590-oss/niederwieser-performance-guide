// Neue App, Ausbau: geführter Ablauf in den Bögen. Wer mag, füllt Schritt für Schritt aus; die Wahl bleibt gemerkt.
// Alle Abschnitte bleiben im Bogen: Eingaben aus einem ausgeblendeten Schritt gehen nicht verloren.
import { test, expect, seed, USERS, login, axe, readDoc } from './helpers.mjs';
import { YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

test('Beurteilung Schritt für Schritt: ein Abschnitt je Bildschirm, Weiter und Zurück, Eingaben bleiben, gespeichert wird der ganze Bogen', async ({ page, guard }) => {
  const before = await readDoc('teamAppraisals/ap-clara-review');
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  const flow = page.getByTestId('step-flow');
  await expect(flow).toBeVisible({ timeout: 15000 });
  // Vorgabe: alles auf einer Seite, wie bisher
  await expect(page.getByTestId('sec-talk')).toBeVisible();
  await expect(page.getByTestId('sec-feedback')).toBeVisible();
  await expect(page.getByTestId('step-nav')).toHaveCount(0);

  await flow.getByRole('group', { name: 'Ansicht des Bogens' }).getByRole('button', { name: 'Schritt für Schritt' }).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6');
  await expect(page.getByTestId('sec-talk')).toBeVisible();
  await expect(page.getByTestId('sec-goals')).toBeHidden();
  await expect(page.getByTestId('sec-feedback')).toBeHidden();
  await expect(page.getByTestId('step-nav').getByRole('button', { name: 'Zurück' })).toBeDisabled();
  expect(await axe(page)).toEqual([]);

  // Weiter bis zu den Stärken, dort etwas eintragen
  await page.getByTestId('step-nav').getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByTestId('sec-goals')).toBeVisible();
  await expect(page.getByTestId('sec-talk')).toBeHidden();
  await flow.getByRole('button', { name: /Stärken/ }).click(); // direkt über die Schritt-Leiste
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 4 von 6');
  const strengths = page.getByTestId('sec-strengths');
  await expect(strengths).toBeVisible();
  await strengths.locator('input, textarea').first().fill('Im Ablauf geändert');
  // zurück zum ersten Schritt und speichern: die Eingabe aus Schritt 4 ist dabei
  await flow.locator('ol button').first().click(); // erster Schritt in der Schritt-Leiste
  await expect(page.getByTestId('sec-strengths')).toBeHidden();
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  const ask = page.getByRole('dialog');
  if (await ask.count()) await ask.getByRole('button').filter({ hasText: /Entwurf|öffnen|Ja|Speichern/ }).first().click();
  await expect.poll(async () => JSON.stringify(await readDoc('teamAppraisals/ap-clara-review')).includes('Im Ablauf geändert'), { timeout: 15000 }).toBe(true);
  const after = await readDoc('teamAppraisals/ap-clara-review');
  expect(after.goals.map((g) => [g.name, g.weight, g.achievement])).toEqual(before.goals.map((g) => [g.name, g.weight, g.achievement])); // nichts aus anderen Schritten verloren
  expect(after.coreScores).toEqual(before.coreScores);

  // Die Wahl bleibt gemerkt, auch im Zielbogen
  await page.goto(`/team/ziele?m=tm-emil&jahr=${YEAR}&id=ap-emil-goals`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 3', { timeout: 15000 });
  await expect(page.getByTestId('sec-goals')).toBeHidden();
  // zurück auf „Alles auf einer Seite“
  await page.getByTestId('step-flow').getByRole('button', { name: 'Alles auf einer Seite' }).click();
  await expect(page.getByTestId('sec-goals')).toBeVisible();
  await expect(page.getByTestId('step-nav')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});
