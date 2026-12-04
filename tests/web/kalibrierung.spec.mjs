// Neue App, Etappe 3: Kalibrierung des eigenen Teams (nur lesen). Gleiche Regeln wie in der bisherigen App.
import { test, expect, seed, USERS, nav, login, axe, patchDoc } from './helpers.mjs';
import { YEAR, PREV_YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

test('Kennzahlen, Verteilung, Stufen je Kompetenz und Hinweise für das gewählte Jahr', async ({ page, guard }) => {
  // Clara: Stufe 1 bei Kommunikation trotz GPS 3,9
  await patchDoc('teamAppraisals/ap-clara-review', { coreScores: { fach: 4, komm: 1, prob: 4, adapt: 3, orga: 5 } });
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByRole('link', { name: 'Kalibrierung' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/team\/kalibrierung$/);
  await expect(page).toHaveTitle('Kalibrierung · Performance Manager · Niederwieser');
  await expect(page.getByTestId('crumbs')).toHaveText(/Mein Team\s*Kalibrierung/);
  // laufendes Jahr: Clara (3,9) und die geteilte Frieda (3,8); Davids Entwurf hat kein Ergebnis
  const heat = page.getByTestId('cal-heat').locator('tbody tr');
  await expect(heat).toHaveCount(2, { timeout: 15000 });
  await expect(heat.nth(0)).toContainText('Clara Beispiel');
  await expect(heat.nth(0).locator('td').first()).toHaveText('3,90');
  await expect(page.getByTestId('cal-stats')).toContainText(/GPS im Schnitt\s*3,85/i);
  await expect(page.getByTestId('cal-warnings').getByRole('listitem')).toHaveText(['Clara Beispiel: GPS 3,90 trotz Stufe 1 bei Kommunikation & Zusammenarbeit. Der GPS sollte höchstens 2,5 sein.']);
  await expect(page.getByTestId('cal-dist').getByRole('listitem').filter({ hasText: 'Stufe 4' })).toContainText('2');
  expect(await axe(page)).toEqual([]);

  // Vorjahr: Davids im Januar geführte Beurteilung (mit Führung) und Claras Vorjahr, keine Hinweise
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await expect(heat).toHaveCount(2);
  await expect(page.getByTestId('cal-heat').locator('tr[data-review="ap-david-review-legacy"] td').first()).toHaveText('3,40');
  await expect(page.getByTestId('cal-heat').locator('thead th')).toHaveCount(12); // mit Führungskompetenzen
  await expect(page.getByTestId('cal-ok')).toBeVisible();
  expect(guard.errors).toEqual([]);
  void YEAR;
});

test('Kalibrierung: Tabelle lässt sich sortieren', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto('/team/kalibrierung');
  const names = () => page.getByTestId('cal-heat').locator('tbody th').allInnerTexts();
  await expect(page.getByTestId('cal-heat')).toBeVisible({ timeout: 15000 });
  const byGps = await names();
  // Angepasst für U24: Der Knopf heißt wie die Spalte; „Nach … sortieren“ steht weiter im title. Gekürzte Köpfe tragen
  // den vollen Namen der Kompetenz, er beginnt mit dem sichtbaren Text
  const byName = page.getByTestId('cal-heat').getByRole('button', { name: 'Mitarbeiter', exact: true });
  await expect(byName).toHaveAttribute('title', 'Nach Mitarbeiter sortieren');
  const comm = page.getByTestId('cal-heat').getByRole('button', { name: 'Kommunikation & Zusammenarbeit', exact: true });
  await expect(comm).toHaveText('Kommunikation');
  await expect(comm).toHaveAttribute('title', 'Nach Kommunikation & Zusammenarbeit sortieren');
  await byName.click();
  const desc = await names();
  expect(desc).toEqual([...desc].sort((a, b) => b.localeCompare(a, 'de')));
  await byName.click();
  expect(await names()).toEqual([...desc].reverse());
  expect(byGps.length).toBe(desc.length);
});
