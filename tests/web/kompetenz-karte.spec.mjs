// Neue App: Kompetenz-Karte (Wunsch des Auftraggebers vom 08.12.2026). Jede Kompetenz ist eine Karte mit Symbol, Name,
// „Stufen erklärt“, Kurztext der Stufe, fünf Stufenknöpfen und Legende. Die Vorjahresstufe steht immer da; die Begründungen
// (Selbstreflexion und Vorjahr) lassen sich je Kompetenz einzeln aufklappen, der Knopf im Abschnitt und der Schalter oben
// klappen alle auf. Alles nur Anzeige: Beim Auf- und Zuklappen wird nichts geschrieben, der Bogen gilt nicht als geändert.
// Alle Personen sind synthetische Testdaten.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
// Stufen der Testdaten (seed.mjs: CORE), gleich in Clara Vorjahr, Clara aktuell und Claras Selbstreflexion
const CORE = { fach: 4, komm: 3, prob: 4, adapt: 3, orga: 5 };
const KOMM_PREV = 'Spricht Probleme früh an';

async function openReview(page, wait = 'context-bar') {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-clara"] [data-col="review"]').getByRole('link').click();
  await expect(page).toHaveURL(/id=ap-clara-review$/);
  await expect(page.getByTestId(wait)).toBeVisible({ timeout: 15000 });
}
// Vorjahr mit zwei Begründungen (fach aus den Testdaten, komm hier gesetzt)
async function twoReasons() {
  const prev = await readDoc('teamAppraisals/ap-clara-review-prev');
  await patchDoc('teamAppraisals/ap-clara-review-prev', { coreComments: { ...prev.coreComments, komm: KOMM_PREV } });
}
const comp = (page, id) => page.getByTestId('comp-core').locator(`[data-comp="${id}"]`);

test('T1 Beurteilung: Vorjahresstufe immer sichtbar, Begründungen je Kompetenz einzeln, Abschnittsknopf und Schalter oben klappen alle auf', async ({ page, guard }) => {
  await twoReasons();
  const before = await snapshot();
  await openReview(page);
  const core = page.getByTestId('comp-core');
  const sec = page.getByTestId('sec-comps');
  const hintPrev = sec.getByTestId('hint-prev');
  const prevAll = page.getByTestId('context-bar').getByRole('checkbox', { name: `Vorjahr ${PREV_YEAR} einblenden` });
  const fach = comp(page, 'fach'), komm = comp(page, 'komm');

  // Beim Öffnen: fünf Karten, an jeder die Vorjahresstufe (Marke und Legende), keine Begründung aufgeklappt
  await expect(core.getByTestId('comp-card')).toHaveCount(5);
  await expect(core.getByTestId('last-mark')).toHaveCount(5);
  for (const [id, level] of Object.entries(CORE)) {
    await expect(comp(page, id).getByTestId('legend-last')).toHaveText(`Beurteilung Vorjahr: ${level}`);
    await expect(comp(page, id).getByRole('button', { name: new RegExp(`: ${level}$`) }).getByTestId('last-mark')).toBeVisible();
    await expect(comp(page, id).getByTestId('comp-name')).toBeVisible();
  }
  await expect(fach.getByTestId('comp-name')).toHaveText('Fachkompetenz & Anwendung');
  await expect(fach.getByTestId('comp-icon')).toHaveAttribute('data-icon', 'layers');
  await expect(fach.getByTestId('legend-self')).toHaveText('Selbsteinschätzung: 4');
  // die Stufenwahl nennt Selbsteinschätzung und Vorjahr auch Vorlesern (Legende als Beschreibung der Gruppe)
  await expect(fach.getByRole('group', { name: 'Stufe für Fachkompetenz & Anwendung' })).toHaveAccessibleDescription(/Selbsteinschätzung: 4\s*Beurteilung Vorjahr: 4/);
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await expect(page.getByTestId('self-rating')).toHaveCount(0);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'false');

  // Zeilen nur, wo es eine Begründung gibt; Selbst vor Vorjahr
  await expect(fach.getByTestId('row-self')).toHaveText('Begründung Selbsteinschätzung: Fachkompetenz & Anwendung');
  // Name beginnt mit dem sichtbaren Text, die Kompetenz steht nur für Vorleser dahinter (vor dem Doppelpunkt rechnet die
  // Namensberechnung wegen des unsichtbaren Teils eine Lücke ein)
  await expect(fach.getByTestId('row-prev')).toHaveAccessibleName(/^Begründung Bewertung Vorjahr ?: Fachkompetenz & Anwendung$/);
  await expect(fach.getByTestId('comp-rows').getByRole('button')).toHaveText([/^Begründung Selbsteinschätzung/, /^Begründung Bewertung Vorjahr/]);
  await expect(komm.getByTestId('row-prev')).toBeVisible();
  await expect(komm.getByTestId('row-self')).toHaveCount(0);
  for (const id of ['prob', 'adapt', 'orga']) await expect(comp(page, id).getByTestId('comp-rows')).toHaveCount(0);
  // aria-controls zeigt auf das Panel der Zeile
  expect(await fach.getByTestId('row-prev').evaluate((b) => document.getElementById(b.getAttribute('aria-controls'))?.dataset.testid)).toBe('panel-prev');

  // eine Kompetenz einzeln: nur dort die Begründung, der Abschnittsknopf zeigt „teilweise“
  await fach.getByTestId('row-prev').click();
  await expect(fach.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'true');
  await expect(fach.getByTestId('last-comp')).toContainText(`Beurteilung ${PREV_YEAR}: Stufe 4`);
  await expect(fach.getByTestId('last-comp')).toContainText('Kennt die Warengruppen sehr gut');
  await expect(komm.getByTestId('last-comp')).toHaveCount(0);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'mixed');
  await expect(hintPrev).toHaveAttribute('title', 'In diesem Abschnitt einblenden');
  await expect(prevAll).not.toBeChecked();
  // die zweite dazu: alle offen, der Knopf ist gedrückt
  await komm.getByTestId('row-prev').click();
  await expect(komm.getByTestId('last-comp')).toContainText(KOMM_PREV);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'true');
  // eine wieder zu: teilweise
  await fach.getByTestId('row-prev').click();
  await expect(fach.getByTestId('last-comp')).toHaveCount(0);
  await expect(fach.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'false');
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'mixed');
  // Abschnittsknopf: aus „teilweise“ öffnet er alle, danach schließt er alle
  await hintPrev.click();
  await expect(core.getByTestId('last-comp')).toHaveCount(2);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'true');
  await hintPrev.click();
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'false');
  // die Vorjahresstufe bleibt dabei stehen
  await expect(core.getByTestId('last-mark')).toHaveCount(5);
  await expect(fach.getByTestId('legend-last')).toHaveText('Beurteilung Vorjahr: 4');

  // Schalter oben: verwirft die Einzelwahl und öffnet alle; aus schließt alle
  await komm.getByTestId('row-prev').click();
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'mixed'); // komm allein offen, fach zu: teilweise
  await page.getByTestId('context-bar').getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(prevAll).toBeChecked();
  await expect(core.getByTestId('last-comp')).toHaveCount(2);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('context-bar').getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(prevAll).not.toBeChecked();
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await expect(komm.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'false');

  // Selbstreflexion: nur fach hat eine Begründung, also gilt ihr Zeilenknopf gleich für den ganzen Abschnitt
  await fach.getByTestId('row-self').click();
  await expect(fach.getByTestId('self-rating')).toContainText('Selbsteinschätzung: Stufe 4');
  await expect(fach.getByTestId('self-rating')).toContainText('Ich kenne mich gut aus');
  await expect(sec.getByTestId('hint-self')).toHaveAttribute('aria-pressed', 'true');

  // Tastatur: Enter öffnet, Leertaste schließt, der Fokus bleibt auf der Zeile
  await fach.getByTestId('row-prev').focus();
  await page.keyboard.press('Enter');
  await expect(fach.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'true');
  await expect(fach.getByTestId('last-comp')).toBeVisible();
  await expect(fach.getByTestId('row-prev')).toBeFocused();
  expect(await axe(page)).toEqual([]); // mit offenen Panels
  await page.keyboard.press('Space');
  await expect(fach.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'false');
  await expect(fach.getByTestId('last-comp')).toHaveCount(0);
  await expect(fach.getByTestId('row-prev')).toBeFocused();

  // nur Anzeige: der Bogen gilt nicht als geändert, gespeichert wird nichts
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('T2 Druck: Kachel, Vorjahr, Zeilen und Begründungen stehen nicht im Druck; Name, Stufe und Selbsteinschätzung schon', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  const sec = page.getByTestId('sec-comps');
  await sec.getByTestId('hint-prev').click();
  await sec.getByTestId('hint-self').click();
  const fach = comp(page, 'fach');
  await expect(fach.getByTestId('last-comp')).toBeVisible();
  await expect(fach.getByTestId('self-rating')).toBeVisible();
  // Kompetenz-Karte K4, Nachbesserung: „Stufen erklärt“ offen und die Beschreibung der Vorjahresstufe offen (Tastaturfokus).
  // Beide nennen die Vorjahresstufe („Beurteilung Vorjahr“ an Stufe 4) und dürfen deshalb nicht in den Druck (E5).
  await fach.getByTestId('guide-toggle').click();
  await expect(fach.getByTestId('level-guide')).toContainText('Beurteilung Vorjahr');
  await fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 4' }).focus();
  await expect(fach.getByTestId('level-tip')).toContainText('Beurteilung Vorjahr');
  await page.emulateMedia({ media: 'print' });
  for (const id of ['comp-icon', 'comp-rows', 'last-comp', 'self-rating', 'legend-last', 'last-mark', 'comment-mark', 'level-guide', 'level-tip']) await expect(fach.getByTestId(id), id).toBeHidden();
  for (const id of ['comp-name', 'anchor', 'legend-self']) await expect(fach.getByTestId(id), id).toBeVisible();
  await expect(fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 4' })).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await expect(fach.getByTestId('comp-icon')).toBeVisible();
  await expect(fach.getByTestId('level-guide')).toBeVisible();
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('T3 Breiten: breite und schmale Fassung, Tippflächen am Handy, kein Querlauf, Beschreibung der Stufe bleibt im Fenster', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  const fach = comp(page, 'fach');
  const levels = fach.getByRole('group', { name: 'Stufe für Fachkompetenz & Anwendung' }).getByRole('button');
  const tops = async () => Promise.all((await levels.all()).map(async (b) => Math.round((await b.boundingBox()).y)));
  // 1440: breit, die fünf Stufen in einer Zeile rechts
  await expect(fach).toHaveAttribute('data-layout', 'wide');
  await expect(levels).toHaveCount(5);
  expect(new Set(await tops()).size).toBe(1);
  // 1024 (Seitenleiste daneben): schmal
  await page.setViewportSize({ width: 1024, height: 900 });
  await expect(fach).toHaveAttribute('data-layout', 'narrow');
  expect(await fach.evaluate((li) => li.scrollWidth - li.clientWidth)).toBeLessThanOrEqual(0);
  // 768: wieder breit
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(fach).toHaveAttribute('data-layout', 'wide');
  expect(new Set(await tops()).size).toBe(1);
  // 390: schmal, Stufen in einer Zeile über die volle Breite, Tippflächen mindestens 44 px, kein Querlauf
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(fach).toHaveAttribute('data-layout', 'narrow');
  expect(new Set(await tops()).size).toBe(1);
  for (const b of await levels.all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  for (const id of ['row-self', 'row-prev']) expect((await fach.getByTestId(id).boundingBox()).height, id).toBeGreaterThanOrEqual(44);
  expect(await fach.getByTestId('guide-toggle').evaluate((b) => parseFloat(getComputedStyle(b, '::before').height))).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await fach.evaluate((li) => li.scrollWidth - li.clientWidth)).toBeLessThanOrEqual(0);
  // 1280 (Seitenleiste daneben, Inhaltsbreite nur knapp über der Grenze): breit, Stufen in einer Zeile, kein Querlauf
  // (Kompetenz-Karte K4, Nachbesserung: sichert, dass die Karte hier nicht still auf die schmale Fassung kippt)
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(fach).toHaveAttribute('data-layout', 'wide');
  expect(new Set(await tops()).size).toBe(1);
  expect(await fach.evaluate((li) => li.scrollWidth - li.clientWidth)).toBeLessThanOrEqual(0);
  // 1280 mit danebengelegter Selbstreflexion: schmal, nichts läuft aus der Karte, die Beschreibung der Stufe 5 bleibt im Fenster
  await page.getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
  await expect(page.getByTestId('self-peek')).toBeVisible();
  await expect(fach).toHaveAttribute('data-layout', 'narrow');
  expect(await fach.evaluate((li) => li.scrollWidth - li.clientWidth)).toBeLessThanOrEqual(0);
  await levels.nth(4).hover();
  const tip = fach.getByTestId('level-tip');
  await expect(tip).toContainText('Herausragend');
  const box = await tip.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(1280);
  expect(box.y + box.height).toBeLessThanOrEqual(900);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('T4 Ruhige Bewegung: mit reduzierter Bewegung blendet das Panel ohne Animation ein und der Pfeil dreht ohne Übergang', async ({ page, guard }) => {
  await openReview(page);
  const fach = comp(page, 'fach');
  const content = fach.getByTestId('panel-prev').locator(':scope > div');
  const chevron = fach.getByTestId('row-prev').locator('.disclose-chevron');
  // ohne Einstellung: sanftes Einblenden und Drehen
  await fach.getByTestId('row-prev').click();
  await expect(content).toBeVisible();
  expect(await content.evaluate((el) => getComputedStyle(el).animationName)).toBe('fade-in');
  expect(await chevron.evaluate((el) => getComputedStyle(el).transitionDuration)).not.toBe('0s');
  await fach.getByTestId('row-prev').click();
  // reduzierte Bewegung: nichts bewegt sich
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fach.getByTestId('row-prev').click();
  await expect(content).toBeVisible();
  expect(await content.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  expect(await chevron.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s');
  expect(await fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 2' }).evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s');
  expect(guard.errors).toEqual([]);
});

test.describe('Lesemodus', () => {
  test.use({ readMode: 'keep' });
  test('T5 Lesemodus: Begründungen klappen weiter auf, die Stufen lassen sich nicht ändern, nichts wird geschrieben', async ({ page, guard }) => {
    const before = await snapshot();
    await openReview(page);
    await expect(page.getByTestId('form-readonly')).toContainText('Lesemodus');
    const fach = comp(page, 'fach');
    await fach.getByTestId('row-prev').click();
    await expect(fach.getByTestId('last-comp')).toContainText('Kennt die Warengruppen sehr gut');
    await fach.getByTestId('row-self').click();
    await expect(fach.getByTestId('self-rating')).toContainText('Ich kenne mich gut aus');
    const levels = fach.getByRole('group', { name: 'Stufe für Fachkompetenz & Anwendung' }).getByRole('button');
    for (const b of await levels.all()) await expect(b).toHaveAttribute('aria-disabled', 'true');
    await levels.first().click({ force: true });
    await expect(fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 4' })).toHaveAttribute('aria-pressed', 'true');
    await expect(fach.getByTestId('legend-last')).toHaveText('Beurteilung Vorjahr: 4');
    await expect(fach.getByLabel('Begründung')).toHaveJSProperty('readOnly', true);
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    expect(await axe(page)).toEqual([]);
    expect(await snapshot()).toBe(before);
    expect(guard.errors).toEqual([]);
  });
});

// Der Bogen eines anderen Jahres bleibt ohne Vorjahr: keine Marke, keine Legende zum Vorjahr, keine Zeile
test('T1b Ohne Vorjahr: keine Vorjahresstufe und keine Zeile zum Vorjahr; Stufe ohne Begründung zeigt Marke ohne Zeile', async ({ page, guard }) => {
  // Davids Vorjahr hat Stufen, aber keine Begründungen und keine Stärken: keine Leiste oben, kein Knopf, aber die Stufe steht da
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('sec-comps')).toBeVisible({ timeout: 20000 });
  const fach = page.getByTestId('comp-core').locator('[data-comp="fach"]');
  await expect(fach.getByTestId('legend-last')).toHaveText('Beurteilung Vorjahr: 4');
  await expect(page.getByTestId('comp-lead').getByTestId('legend-last').first()).toHaveText('Beurteilung Vorjahr: 4');
  await expect(page.getByTestId('comp-rows')).toHaveCount(0);
  await expect(page.getByTestId('sec-comps').getByTestId('section-tools')).toHaveCount(0);
  await expect(page.getByTestId('context-bar')).toHaveCount(0);
  // ganz ohne Vorjahr: weder Marke noch Legende zum Vorjahr
  await patchDoc('teamAppraisals/ap-david-review-legacy', { coreScores: {}, leaderScores: {} });
  await page.reload();
  await expect(page.getByTestId('sec-comps')).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId('comp-card')).toHaveCount(10);
  await expect(page.getByTestId('last-mark')).toHaveCount(0);
  await expect(page.getByTestId('legend-last')).toHaveCount(0);
  await expect(page.getByTestId('level-legend')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});
