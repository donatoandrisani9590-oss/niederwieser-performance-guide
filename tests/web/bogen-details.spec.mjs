// Neue App: Details der Bögen. Bonus je Ziel, SMART-Hinweise, Wünsche aus der Selbstreflexion, Hinweis bei großer Abweichung.
import { test, expect, seed, USERS, login, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, NEXT_YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

test('Zielvereinbarung: Bonus je Ziel bei 100 % und SMART-Hinweise nur, wo etwas fehlt', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}&id=ap-emil-goals-next`);
  await expect(page.getByTestId('goal-rows').locator('> li')).toHaveCount(2, { timeout: 15000 });
  await expect(page.getByTestId('smart-0')).toHaveCount(0); // „Neue Anlage einfahren“, Messgröße „Q2“, Gewicht 50: nichts zu ergänzen
  await expect(page.getByTestId('goal-bonus-0')).toHaveCount(0);
  await page.getByLabel(/Bonus/).first().fill('5000');
  await expect(page.getByTestId('goal-bonus-0')).toHaveText('Bonus bei 100 %: 2.500 €');
  await page.getByRole('button', { name: 'Ziel hinzufügen', exact: true }).click();
  await page.getByTestId('goal-rows').locator('> li').nth(2).getByLabel('Ziel', { exact: true }).fill('x');
  await expect(page.getByTestId('smart-2')).toHaveText('Tipp: Ziel konkretisieren · Kennzahl ergänzen · Gewichtung setzen · Termin angeben');
});

test('Beurteilung: Bonus-Berechnung, Wünsche aus der Selbstreflexion übernehmen, Hinweis bei Abweichung; gespeichert wird das bisherige Feld', async ({ page }) => {
  const self = await readDoc('teamAppraisals/ap-clara-self');
  await patchDoc('teamAppraisals/ap-clara-self', { formData: { ...(self.formData || {}), wishesNextYear: 'Mehr Projektarbeit' } });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('sec-goals')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('bonus-calc')).toHaveCount(0);
  await page.getByTestId('sec-talk').getByLabel(/Bonus/).fill('5000');
  // 60 % bei 110 % erreicht: voller Anteil 3.000 €; 40 % bei 90 %: 1.800 €
  await expect(page.getByTestId('bonus-calc')).toContainText('3.000 €');
  await expect(page.getByTestId('bonus-total')).toHaveText('Tatsächliche Auszahlung: 4.800 € (96 %)');

  // Abweichung: Selbsteinschätzung Fachkompetenz 4, Führungskraft wählt 1
  const fach = page.locator('[data-comp="fach"]');
  await expect(fach.getByTestId('deviation')).toHaveCount(0);
  await fach.getByRole('button', { name: /: 1$/ }).click();
  await expect(fach.getByTestId('deviation')).toHaveText('Weicht um 3 Stufen von der Selbsteinschätzung ab. Sprecht im Gespräch darüber.');

  // Wünsche übernehmen und speichern. Hinweise je Abschnitt sind beim Öffnen aus (Wunsch des Auftraggebers vom 07.12.2026); der Knopf im Abschnitt Karriere blendet den Wunsch aus der Selbstreflexion ein
  await expect(page.getByTestId('self-wish')).toHaveCount(0);
  await page.getByTestId('sec-career').getByTestId('hint-self').click();
  await expect(page.getByTestId('self-wish')).toContainText('Mehr Projektarbeit');
  await page.getByTestId('self-wish').getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByLabel('Wünsche für das kommende Jahr')).toHaveValue('Mehr Projektarbeit');
  await expect(page.getByTestId('self-wish')).toHaveCount(0);
  await expect(page.getByTestId('sec-career').getByTestId('hint-self')).toHaveCount(0); // nichts mehr zu übernehmen
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  const ask = page.getByRole('dialog');
  if (await ask.count()) await ask.getByRole('button').last().click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-clara-review')).formData.wishesNextYear, { timeout: 10000 }).toBe('Mehr Projektarbeit');
  expect((await readDoc('teamAppraisals/ap-clara-review')).formData.plannedBonus).toBe('5000');
});

test('Zielvereinbarung: Maßnahmen aus der letzten Beurteilung als Entwicklungsziele übernehmen', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/ziele?m=tm-clara&jahr=${NEXT_YEAR}`);
  const box = page.getByTestId('take-measures');
  await expect(box).toContainText('Schulung SAP MM · Verantwortlich: HR', { timeout: 15000 });
  await box.getByRole('button', { name: 'Alle übernehmen' }).click();
  await expect(page.getByRole('status').filter({ hasText: '1 Maßnahme übernommen' })).toBeVisible();
  const dev = page.getByTestId('sec-dev');
  // Angepasst (21.12.2026): Das Entwicklungsziel ist jetzt ein mitwachsendes Textfeld statt einer Eingabezeile, deshalb über die Beschriftung
  await expect(dev.getByLabel('Entwicklungsziel', { exact: true }).first()).toHaveValue('Schulung SAP MM');
});

test('HR ändert eine abgeschlossene Beurteilung: Begründung ist Pflicht und steht im Versionsverlauf', async ({ page }) => {
  await login(page, USERS.hr);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('sec-goals')).toBeVisible({ timeout: 15000 });
  const complete = async () => {
    await page.getByRole('button', { name: 'Abschließen' }).first().click();
    const d = page.getByRole('dialog');
    await d.getByRole('button').last().click();
  };
  // Kompetenz-Karte K9 (U17): komm steht auf Stufe 3 mit leerer Begründung und gleicher Selbsteinschätzung, das Feld ist
  // deshalb eingeklappt und wird erst aufgeklappt (Plan 14.1). Gespeichert wird weiter dasselbe Feld.
  await page.locator('[data-comp="komm"]').getByTestId('field-unfold').click();
  await page.locator('[data-comp="komm"]').getByLabel(/Begründung/).fill('Klar und verbindlich im Lieferantengespräch');
  await complete();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Warum änderst du diese abgeschlossene Beurteilung?');
  await dialog.getByLabel('Begründung (mindestens 10 Zeichen)').fill('zu kurz');
  await expect(dialog.getByRole('button', { name: 'Mit Begründung speichern' })).toBeDisabled();
  await dialog.getByLabel('Begründung (mindestens 10 Zeichen)').fill('Begründung der Stufe nachgetragen');
  await dialog.getByRole('button', { name: 'Mit Begründung speichern' }).click();
  await expect.poll(async () => ((await readDoc('teamAppraisals/ap-clara-review')).versionHistory || []).length, { timeout: 10000 }).toBe(1);
  const d = await readDoc('teamAppraisals/ap-clara-review');
  expect([d.status, d.coreComments.komm, d.versionHistory[0].changeReason, d.versionHistory[0].changedBy, d.versionHistory[0].changedByRole, d.versionHistory[0].coreComments.komm])
    .toEqual(['completed', 'Klar und verbindlich im Lieferantengespräch', 'Begründung der Stufe nachgetragen', USERS.hr.email, 'hr', '']);
  // im Bogen sichtbar
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await page.getByTestId('review-versions').locator('summary').filter({ visible: true }).first().click();
  await expect(page.getByTestId('version-reason').filter({ visible: true }).first()).toHaveText(`Danach von HR geändert (${USERS.hr.email}): Begründung der Stufe nachgetragen`);
  // ohne inhaltliche Änderung: keine Begründung nötig
  await complete();
  await expect(page).toHaveURL(/\/team$/, { timeout: 15000 });
  // (der Verlauf darf dabei wie bisher einen weiteren Stand sichern, aber ohne Begründung)
  const again = await readDoc('teamAppraisals/ap-clara-review');
  expect(again.versionHistory.filter((v) => v.changeReason)).toHaveLength(1);
  expect(again.status).toBe('completed');
});
