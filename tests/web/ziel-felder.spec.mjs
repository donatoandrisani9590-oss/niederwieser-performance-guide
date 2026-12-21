// Breite Zielfelder (Auftrag vom 21.12.2026: „bei den zielen breitere eingabefelder“). Ziel, Messgröße, Entwicklungsziel und
// Maßnahme nehmen die ganze Breite ein und wachsen mit dem Text, statt ihn rechts abzuschneiden. Gespeichert wird genau
// dasselbe wie vorher: eine Zeile ohne Umbrüche, in denselben Feldern.
import { test, expect, seed, login, USERS, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, NEXT_YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const LONG = 'Lieferantenbasis im Bereich Verpackung bis Ende September um drei geprüfte Anbieter erweitern, damit kein Material mehr nur von einer Quelle abhängt und Ausfälle innerhalb von fünf Arbeitstagen aufgefangen werden können';
const area = (el) => el.evaluate((e) => ({ tag: e.tagName, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, cut: e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 }));
const inner = (el) => el.evaluate((e) => { const s = getComputedStyle(e); return e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); });
/** Feld nimmt die ganze Breite seiner Karte ein, und der ganze Text ist zu sehen. */
async function wideAndWhole(card, field) {
  const box = await area(field);
  expect(box.w).toBeGreaterThan(await inner(card) - 2);
  expect(box.cut).toBe(false);
  return box;
}

for (const [name, viewport] of [['Rechner', { width: 1280, height: 900 }], ['Handy', { width: 390, height: 844 }]]) {
  test(`${name}: Zielvereinbarung, Ziel, Messgröße und Entwicklungsziel zeigen den ganzen Text; gespeichert wird eine Zeile`, async ({ page }) => {
    // als Entwurf: Bei einer abgeschlossenen Zielvereinbarung fragt „Entwurf speichern“ erst nach, ob sie wieder aufgehen soll
    await patchDoc('teamAppraisals/ap-emil-goals-next', { status: 'draft' });
    await page.setViewportSize(viewport);
    await login(page, USERS.managerA);
    const before = await readDoc('teamAppraisals/ap-emil-goals-next');
    await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}&id=ap-emil-goals-next`);
    const card = page.getByTestId('goal-rows').locator('> li').first();
    // am Handy öffnet der geführte Ablauf: Die Ziele sind Schritt 2
    if (name === 'Handy') { await expect(page.getByTestId('step-count')).toContainText('Schritt 1', { timeout: 20000 }); await page.getByTestId('step-next').click(); }
    const goal = card.getByLabel('Ziel', { exact: true });
    await expect(goal).toBeVisible({ timeout: 15000 });
    const small = await area(goal);
    await goal.fill(LONG);
    const box = await wideAndWhole(card, goal);
    expect(box.h).toBeGreaterThanOrEqual(small.h);
    // Einfügen mit Umbrüchen und die Eingabetaste ändern nichts daran, dass es eine Zeile bleibt
    const target = card.getByLabel('Messgröße oder Zielwert', { exact: true });
    await target.fill('drei Anbieter\ngeprüft bis 30.09.');
    await expect(target).toHaveValue('drei Anbieter geprüft bis 30.09.');
    await target.press('End');
    await target.press('Enter');
    await target.pressSequentially(', Ausfall unter 5 Tagen');
    await expect(target).toHaveValue('drei Anbieter geprüft bis 30.09., Ausfall unter 5 Tagen');
    if (name === 'Rechner') expect((await area(target)).w).toBeGreaterThan((await area(goal)).w * 0.75);
    else expect((await area(target)).h).toBeGreaterThanOrEqual(44);
    // ein einzeiliger Text ist genau so hoch wie das Zahlenfeld daneben
    const flat = page.getByTestId('goal-rows').locator('> li').last();
    expect((await area(flat.getByLabel('Messgröße oder Zielwert', { exact: true }))).h).toBe((await area(flat.getByLabel('Gewicht in %', { exact: true }))).h);
    if (name === 'Rechner') {
      await page.getByRole('button', { name: 'Entwicklungsziel hinzufügen' }).click();
      const devCard = page.locator('li', { has: page.getByLabel('Entwicklungsziel', { exact: true }) }).last();
      await devCard.getByLabel('Entwicklungsziel', { exact: true }).fill(LONG);
      await wideAndWhole(devCard, devCard.getByLabel('Entwicklungsziel', { exact: true }));
      await devCard.getByLabel('Maßnahme oder Ergebnis', { exact: true }).fill(LONG);
      await wideAndWhole(devCard, devCard.getByLabel('Maßnahme oder Ergebnis', { exact: true }));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    if (name === 'Handy') { await page.getByRole('button', { name: 'Weitere Aktionen' }).click(); await page.getByRole('menuitem', { name: 'Entwurf speichern' }).click(); }
    else await page.getByTestId('form-bar').getByRole('button', { name: 'Entwurf speichern' }).click();
    await expect.poll(async () => (await readDoc('teamAppraisals/ap-emil-goals-next')).goals[0].name, { timeout: 15000 }).toBe(LONG);
    const after = await readDoc('teamAppraisals/ap-emil-goals-next');
    expect(after.goals[0].target).toBe('drei Anbieter geprüft bis 30.09., Ausfall unter 5 Tagen');
    // alles andere an den Zielen steht unverändert da
    expect({ ...after.goals[0], name: '', target: '' }).toEqual({ ...before.goals[0], name: '', target: '' });
    expect(after.goals.slice(1)).toEqual(before.goals.slice(1));
  });
}

test('Beurteilung: Ziel und Maßnahme in voller Breite, Zahlen darunter; der gespeicherte Text ist Zeichen für Zeichen derselbe', async ({ page }) => {
  await patchDoc('teamAppraisals/ap-clara-review', { status: 'draft' });
  const before = await readDoc('teamAppraisals/ap-clara-review');
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Ziel hinzufügen' }).click();
  const card = page.getByTestId('goal-rows').locator('> li').last();
  const goal = card.getByLabel('Ziel', { exact: true });
  await goal.fill(LONG);
  await wideAndWhole(card, goal);
  const weight = await card.getByLabel('Gewicht in %', { exact: true }).boundingBox();
  const box = await goal.boundingBox();
  expect(weight.y).toBeGreaterThan(box.y + box.height);
  await page.getByRole('button', { name: 'Maßnahme hinzufügen' }).click();
  const measure = page.getByTestId('measures').locator('> li').last();
  await measure.getByLabel('Maßnahme', { exact: true }).fill(LONG);
  await wideAndWhole(measure, measure.getByLabel('Maßnahme', { exact: true }));
  await page.getByTestId('form-bar').getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-clara-review')).goals.at(-1).name, { timeout: 15000 }).toBe(LONG);
  const after = await readDoc('teamAppraisals/ap-clara-review');
  expect(after.goals.slice(0, -1)).toEqual(before.goals);
  expect(after.devPlan.at(-1).measure).toBe(LONG);
  expect(after.devPlan.slice(0, -1)).toEqual(before.devPlan || []);
});
