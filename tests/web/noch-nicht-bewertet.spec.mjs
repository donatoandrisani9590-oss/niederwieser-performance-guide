// „Noch nicht bewertet“ (Januar-Paket, 24.12.2026, docs/konzept/JANUAR-PAKET.md): Eine neue Beurteilung zeigt, bei welchen
// Kompetenzen noch niemand eine Stufe gewählt hat. Gespeicherte Stufen und Kennzahlen bleiben wie bisher, bestehende
// Unterlagen sehen aus wie vorher. Alle Personen sind synthetische Testdaten.
import { test, expect, seed, USERS, login, axe, readDoc } from './helpers.mjs';
import { YEAR, listDocs } from '../e2e/seed.mjs';

const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_nicht_bewertet', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const card = (page, id, group = 'core') => page.getByTestId(`comp-${group}`).locator(`[data-comp="${id}"]`);
const level = (page, id, n, group) => card(page, id, group).getByRole('group').getByRole('button', { name: new RegExp(`: ${n}$`) });
const TEXT = 'Noch nicht bewertet. Zählt bis dahin als Stufe 3.';
const reviews = async () => (await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop()).filter((id) => id.startsWith('appr_'));
async function newReview(page) {
  await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`);
  await expect(page.getByTestId('comp-core')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('take-goals')).toContainText('übernommen');
}

test.beforeEach(async () => { await seed(); });

test('Ohne Schalter: neue Beurteilung wie bisher, Stufe 3 ist markiert und das neue Feld entsteht nicht', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await newReview(page);
  await expect(level(page, 'fach', 3)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('unrated')).toHaveCount(0);
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect.poll(async () => (await reviews()).length).toBe(1);
  expect('ratedLevels' in (await readDoc(`teamAppraisals/${(await reviews())[0]}`))).toBe(false);
  expect(guard.errors).toEqual([]);
});

test('Mit Schalter: nichts vorgewählt, eine bewusste 3 zählt als bewertet; Speichern, erneutes Öffnen und Abschließen', async ({ page, guard }) => {
  await on(page);
  await login(page, USERS.managerA);
  await newReview(page);
  // Beim Öffnen: keine Stufe markiert, der Satz steht an jeder Karte und wird mit der Stufenwahl vorgelesen
  await expect(page.getByTestId('comp-core').getByTestId('unrated')).toHaveText(Array(5).fill(TEXT));
  await expect(page.getByTestId('comp-core').locator('button[aria-pressed="true"]')).toHaveCount(0);
  await expect(card(page, 'fach').getByRole('group')).toHaveAccessibleDescription(new RegExp(TEXT));
  await expect(page.getByTestId('result-unrated')).toHaveCount(0);
  await expect(page.getByTestId('review-gps-empty').filter({ visible: true })).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // Bewusst 3 und einmal 4: Beide gelten als bewertet, das Ergebnis erscheint und nennt den Rest
  await level(page, 'fach', 3).click();
  await expect(level(page, 'fach', 3)).toHaveAttribute('aria-pressed', 'true');
  await expect(card(page, 'fach').getByTestId('unrated')).toHaveCount(0);
  await expect(card(page, 'fach').getByTestId('anchor')).toBeVisible();
  await level(page, 'komm', 4).click();
  await expect(page.getByTestId('result-unrated').filter({ visible: true })).toHaveText('3 Kompetenzen sind noch nicht bewertet und zählen als Stufe 3.');
  // Eine Begründung allein wählt keine Stufe
  await card(page, 'prob').getByRole('button', { name: /Begründung/ }).click();
  await card(page, 'prob').getByRole('textbox').fill('Ruhig und gründlich');
  await expect(card(page, 'prob').getByTestId('unrated')).toBeVisible();

  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect.poll(async () => (await reviews()).length).toBe(1);
  const path = `teamAppraisals/${(await reviews())[0]}`;
  const saved = await readDoc(path);
  expect(saved.ratedLevels).toEqual(['core:fach', 'core:komm']);
  expect(saved.coreScores).toEqual({ fach: 3, komm: 4, prob: 3, adapt: 3, orga: 3 }); // Stufen wie bisher
  // Wer die 3 bestätigt hat, steht im Vermerk
  await expect.poll(async () => Object.keys((await readDoc(`appraisalAuthors/${path.split('/')[1]}`))?.fields || {}).filter((k) => /^core:/.test(k)).sort()).toEqual(['core:fach', 'core:komm']);

  // Erneut geöffnet: derselbe Stand; beim Abschließen ein Hinweis, der nichts sperrt
  await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}&id=${path.split('/')[1]}`);
  await expect(page.getByTestId('comp-core').getByTestId('unrated')).toHaveCount(3, { timeout: 15000 });
  await expect(level(page, 'fach', 3)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Abschließen' }).click();
  const ask = page.getByRole('dialog', { name: 'Beurteilung abschließen?' });
  await expect(ask).toContainText('3 Kompetenzen noch nicht bewertet, sie zählen als Stufe 3');
  await ask.getByRole('button', { name: 'Trotzdem abschließen' }).click();
  await expect.poll(async () => (await readDoc(path)).status).toBe('completed');
  const done = await readDoc(path);
  expect([done.coreScores, done.ratedLevels]).toEqual([saved.coreScores, saved.ratedLevels]);
  expect(done.wieCoreScore).toBeCloseTo(3.2, 5);
  expect(guard.errors).toEqual([]);
});

test('Bestehende Unterlagen bleiben, wie sie sind: Entwurf und abgeschlossene Beurteilung ohne das neue Feld', async ({ page, guard }) => {
  await on(page);
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(level(page, 'fach', 3)).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
  await expect(page.getByTestId('unrated')).toHaveCount(0);
  await level(page, 'komm', 4).click();
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-david-draft')).coreScores?.komm).toBe(4);
  expect('ratedLevels' in (await readDoc('teamAppraisals/ap-david-draft'))).toBe(false);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(level(page, 'komm', 3)).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
  await expect(page.getByTestId('unrated')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});
