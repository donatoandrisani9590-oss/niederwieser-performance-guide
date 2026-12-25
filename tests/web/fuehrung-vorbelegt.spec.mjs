// Neue App (Wunsch des Auftraggebers vom 04.12.2026):
// 1) Wer ein Team hat, bekommt „Mit Führungsverantwortung“ in neuen Bögen schon eingeschaltet. Es bleibt abschaltbar,
//    und gespeicherte Bögen werden nie still geändert (dort nur ein Hinweis mit Knopf).
// 2) Work-Life-Balance: fünf beschriebene Stufen statt „sehr schlecht bis sehr gut“; gespeichert bleibt die Zahl.
import { test, expect, seed, USERS, login, patchDoc, readDoc } from './helpers.mjs';

test.beforeEach(async () => { await seed(); });
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const leader = (page) => page.getByRole('checkbox', { name: 'Mit Führungsverantwortung' });
const flip = (page) => page.getByText('Mit Führungsverantwortung', { exact: true }).click();

// Schalter (U22, WCAG 1.4.11 Nicht-Text-Kontrast): Farben der Schiene, des Knopfs und der Fläche hinter dem Schalter,
// gemessen erst nach dem Farbübergang. Über eine Zeichenfläche umgerechnet, damit jede CSS-Farbschreibweise als sRGB ankommt.
const lum = (rgb) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
const kontrast = (a, b) => { const [hell, dunkel] = [lum(a), lum(b)].sort((x, y) => y - x); return (hell + 0.05) / (dunkel + 0.05); };
const schalterFarben = (box) => box.evaluate(async (input) => {
  await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const farbe = (css) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1); const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; return { rgb: [r, g, b], a }; };
  const schiene = input.nextElementSibling, knopf = schiene.nextElementSibling;
  let flaeche = [255, 255, 255];
  for (let n = input.closest('label'); n; n = n.parentElement) { const f = farbe(getComputedStyle(n).backgroundColor); if (f.a > 0) { flaeche = f.rgb; break; } }
  return { schiene: farbe(getComputedStyle(schiene).backgroundColor).rgb, knopf: farbe(getComputedStyle(knopf).backgroundColor).rgb, flaeche };
});

test('Schalter: im Aus-Zustand heben sich Schiene und Knopf mit mindestens 3:1 ab, Aus und Ein bleiben unterscheidbar', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('sec-comps')).toBeVisible({ timeout: 20000 });
  await expect(leader(page)).toBeChecked({ timeout: 15000 });
  const ein = await schalterFarben(leader(page));
  await flip(page);
  await expect(leader(page)).not.toBeChecked();
  const aus = await schalterFarben(leader(page));
  expect(kontrast(aus.schiene, aus.flaeche), 'Aus-Schiene gegen die Fläche').toBeGreaterThanOrEqual(3);
  expect(kontrast(aus.knopf, aus.schiene), 'weißer Knopf gegen die Aus-Schiene').toBeGreaterThanOrEqual(3);
  expect(kontrast(ein.schiene, ein.flaeche), 'Ein-Schiene gegen die Fläche').toBeGreaterThanOrEqual(3);
  expect(kontrast(aus.schiene, ein.schiene), 'Aus gegen Ein').toBeGreaterThanOrEqual(3);
  // jeder Schalter der Seite, so wie er gerade steht (hier auch „Für dieses Jahr wurden keine Ziele vereinbart“, aus)
  const boxes = await page.locator('label input[type="checkbox"].peer').all();
  expect(boxes.length).toBeGreaterThan(1);
  for (const box of boxes) {
    const s = await schalterFarben(box);
    expect(kontrast(s.schiene, s.flaeche), 'Schiene gegen die Fläche').toBeGreaterThanOrEqual(3);
    expect(kontrast(s.knopf, s.schiene), 'Knopf gegen die Schiene').toBeGreaterThanOrEqual(3);
  }
});

test('Selbstreflexion: mit Team ist Führungsverantwortung schon an und lässt sich ausschalten; ohne Team bleibt sie aus', async ({ page, browser }) => {
  await login(page, USERS.managerA); // Anna hat ein Team
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('sec-comps')).toBeVisible({ timeout: 20000 });
  await expect(leader(page)).toBeChecked({ timeout: 15000 });
  await expect(page.getByTestId('leader-auto')).toHaveText('Schon eingeschaltet, weil du ein Team hast. Du kannst es ausschalten.');
  await expect(page.getByTestId('sec-comps')).toContainText('Führungskompetenzen');
  await flip(page);
  await expect(leader(page)).not.toBeChecked();
  await expect(page.getByTestId('leader-auto')).toHaveCount(0);
  await expect(page.getByTestId('leader-off')).toHaveCount(0); // bewusst ausgeschaltet: kein Nachfragen
  // Person ohne Team: wie bisher aus
  const ctx = await browser.newContext({ locale: 'de-DE' }); const p2 = await ctx.newPage();
  await patchDoc('teamMembers/tm-frieda', { userId: 'niemand' }); // Bernd hat danach kein Team mehr
  await login(p2, USERS.managerB);
  await p2.goto('/ich/selbstreflexion');
  await expect(p2.getByTestId('sec-comps')).toBeVisible({ timeout: 20000 });
  await p2.waitForTimeout(2500);
  await expect(leader(p2)).not.toBeChecked();
  await expect(p2.getByTestId('leader-auto')).toHaveCount(0);
  await ctx.close();
});

test('Beurteilung: Hat die beurteilte Person ein Team, ist Führungsverantwortung in der neuen Beurteilung schon an; ein Entwurf wird nicht still geändert', async ({ page }) => {
  // Emil und David bekommen die Adresse von Bernd, der ein Team hat (Frieda)
  await patchDoc('teamMembers/tm-emil', { email: USERS.managerB.email });
  await patchDoc('teamMembers/tm-david', { email: USERS.managerB.email });
  await patchDoc('teamAppraisals/ap-david-draft', { includeLeadership: false });
  await login(page, USERS.managerA);
  await page.goto('/team');
  await expect(row(page, 'tm-emil')).toBeVisible({ timeout: 15000 });
  await row(page, 'tm-emil').locator('[data-col="review"]').getByRole('link').first().click(); // neue Beurteilung
  await expect(page.getByTestId('sec-strengths')).toBeVisible({ timeout: 20000 });
  await expect(leader(page)).toBeChecked({ timeout: 15000 });
  await expect(page.getByTestId('leader-auto')).toHaveText('Schon eingeschaltet, weil Emil Probe ein Team hat. Lässt sich ausschalten.');
  await flip(page);
  await expect(leader(page)).not.toBeChecked();
  // Entwurf von David: gespeichert ist „ohne Führungsverantwortung“. Das bleibt so, es gibt nur einen Hinweis.
  const before = JSON.stringify(await readDoc('teamAppraisals/ap-david-draft'));
  await page.goto('/team');
  await page.getByRole('button', { name: /Verlassen|verwerfen/i }).first().click({ timeout: 3000 }).catch(() => {});
  await expect(row(page, 'tm-david')).toBeVisible({ timeout: 15000 });
  await row(page, 'tm-david').getByRole('link', { name: /^Beurteilung: David Muster/ }).click();
  await expect(page.getByTestId('sec-strengths')).toBeVisible({ timeout: 20000 });
  const hint = page.getByTestId('leader-off');
  await expect(hint).toContainText('David Muster hat ein Team, die Führungskompetenzen sind aber nicht eingeschaltet.', { timeout: 15000 });
  await expect(leader(page)).not.toBeChecked();
  expect(JSON.stringify(await readDoc('teamAppraisals/ap-david-draft'))).toBe(before);
  await hint.getByRole('button', { name: 'Einschalten' }).click();
  await expect(leader(page)).toBeChecked();
  await expect(hint).toHaveCount(0);
});

test('Beurteilung ohne Team der Person: Führungsverantwortung bleibt aus (wie bisher)', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto('/team');
  await expect(row(page, 'tm-emil')).toBeVisible({ timeout: 15000 });
  await row(page, 'tm-emil').locator('[data-col="review"]').getByRole('link').first().click();
  await expect(page.getByTestId('sec-strengths')).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(2500);
  await expect(leader(page)).not.toBeChecked();
  await expect(page.getByTestId('leader-auto')).toHaveCount(0);
  await expect(page.getByTestId('leader-off')).toHaveCount(0);
});

test('Work-Life-Balance: fünf beschriebene Stufen, die gewählte ist markiert, gespeichert wird weiter die Zahl', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto('/team');
  await expect(row(page, 'tm-david')).toBeVisible({ timeout: 15000 });
  await row(page, 'tm-david').getByRole('link', { name: /^Beurteilung: David Muster/ }).click();
  const wlb = page.getByTestId('wlb');
  await expect(wlb).toBeVisible({ timeout: 20000 });
  await expect(wlb).toContainText('7. Wie bewertest du deine Work-Life-Balance?');
  await expect(wlb).not.toContainText('sehr schlecht');
  const levels = wlb.getByTestId('wlb-levels').getByRole('listitem');
  await expect(levels).toHaveCount(5);
  await expect(levels.nth(0)).toContainText('Dauerhaft überlastet');
  await expect(levels.nth(4)).toContainText('Dauerhaft im Gleichgewicht');
  await wlb.getByRole('button', { name: /: 4$/ }).click();
  await expect(levels.nth(3)).toHaveAttribute('aria-current', 'true');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect(page.getByTestId('form-dirty')).toHaveCount(0, { timeout: 15000 });
  const saved = await readDoc('teamAppraisals/ap-david-draft');
  expect(JSON.stringify(saved)).toContain('"feedbackQ7":4');
  // Lese-Ansicht und PDF zeigen die Zahl mit ihrer Beschreibung
  await page.getByTestId('form-pdf').click();
  await expect(page.getByTestId('doc-reader')).toContainText('4 – Überwiegend im Gleichgewicht');
});
