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

// U18b (Entscheidung des Auftraggebers vom 04.12.2026): Breite Tabellen zeigen am rechten Rand einen Verlauf, solange
// rechts noch Spalten verborgen sind. Die Hülle bleibt per Tab erreichbar und rollbar; der Verlauf liegt im Rahmen
// der Hülle, fängt keine Klicks ab, ist für Screenreader verborgen und erscheint nicht im Druck.
test('Tablet: Hinweis am rechten Rand, solange rechts Spalten verborgen sind', async ({ page, guard }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await login(page, USERS.managerA);
  await page.goto('/team/kalibrierung');
  await expect(page.getByTestId('cal-heat')).toBeVisible({ timeout: 15000 });
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await expect(page.getByTestId('cal-heat').locator('thead th')).toHaveCount(12); // breiter als das Tablet
  const hull = page.getByTestId('cal-heat').locator('xpath=..');
  const hint = hull.locator('xpath=following-sibling::*[@data-testid="edge-end"]');
  await expect(hull).toHaveAttribute('tabindex', '0');
  await expect(hull).toHaveAttribute('data-edge-end', '');
  await expect(hull).not.toHaveAttribute('data-edge-start');
  await expect(hint).toBeVisible();
  await expect(hint).toHaveAttribute('aria-hidden', 'true');
  // genau am rechten Rand der Hülle, von oben bis zur waagrechten Bildlaufleiste (im Test ohne Leiste, also über die
  // volle Höhe), nicht klickbar; fokussierte Zellen rollen nicht darunter
  const [h, b] = [await hull.boundingBox(), await hint.boundingBox()];
  expect(Math.round(b.x + b.width)).toBe(Math.round(h.x + h.width));
  expect(Math.round(b.width)).toBe(24);
  expect(Math.round(b.y)).toBe(Math.round(h.y));
  expect(Math.round(b.height)).toBe(await hull.evaluate((el) => el.clientHeight));
  expect(await hint.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  expect(await hull.evaluate((el) => getComputedStyle(el).scrollPaddingRight)).toBe('24px');
  expect(await axe(page)).toEqual([]);

  // Per Tastatur nach rechts rollen: links ist jetzt etwas verborgen, rechts noch
  await hull.focus();
  await page.keyboard.press('ArrowRight');
  await expect(hull).toHaveAttribute('data-edge-start', '');
  await expect(hull).toHaveAttribute('data-edge-end', '');
  // Die Pfeiltaste rollt animiert. Erst wenn die Bewegung steht (zwei Messungen im Abstand von 100 ms gleich), zu den
  // Rändern springen, sonst rollt sie danach weiter
  const still = () => hull.evaluate((el) => new Promise((done) => {
    const at = el.scrollLeft;
    setTimeout(() => done(el.scrollLeft === at), 100);
  }));
  await expect.poll(still).toBe(true);
  // ganz rechts: kein Hinweis mehr; zurück am Anfang wieder (Sprünge ohne Animation)
  await hull.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }));
  await expect(hull).not.toHaveAttribute('data-edge-end');
  await expect(hint).toBeHidden();
  await hull.evaluate((el) => el.scrollTo({ left: 0, behavior: 'instant' }));
  await expect(hull).toHaveAttribute('data-edge-end', '');
  await expect(hull).not.toHaveAttribute('data-edge-start');
  await expect(hint).toBeVisible();

  // Druck: kein Verlauf auf dem Papier
  await page.emulateMedia({ media: 'print' });
  await expect(hint).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(hint).toBeVisible();

  // Laufendes Jahr am großen Bildschirm: Die Tabelle passt, der Hinweis verschwindet ohne Neuladen
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: YEAR }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(hull).not.toHaveAttribute('data-edge-end');
  await expect(hull).not.toHaveAttribute('data-edge-start');
  await expect(hint).toBeHidden();
  expect(guard.errors).toEqual([]);
});
