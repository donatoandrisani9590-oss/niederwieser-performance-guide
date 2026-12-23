// Neue App: Kompetenz-Karte (Wunsch des Auftraggebers vom 08.12.2026). Jede Kompetenz ist eine Karte mit Symbol, Name,
// „Stufen erklärt“, Kurztext der Stufe, fünf Stufenknöpfen und Legende. Die Vorjahresstufe steht immer da; die Begründungen
// (Selbstreflexion und Vorjahr) lassen sich je Kompetenz einzeln aufklappen, der Knopf im Abschnitt und der Schalter oben
// klappen alle auf. Alles nur Anzeige: Beim Auf- und Zuklappen wird nichts geschrieben, der Bogen gilt nicht als geändert.
// Alle Personen sind synthetische Testdaten.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc, erstAbStufe2 } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs, createUser, setDoc } from '../e2e/seed.mjs';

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
const opacity = (loc) => () => loc.evaluate((el) => getComputedStyle(el).opacity);
// Unterteil der Karte (Zeilen, Feld, Fußzeile mit Vermerk und „Kommentieren“) mit der Farbe seiner Trennlinie, und die Zeile
// mit Name und „Stufen erklärt“ (dort steht „Kommentieren“ nie, Gesamtprüfung)
const lower = (card) => card.getByTestId('comp-lower');
const lineOf = (card) => lower(card).evaluate((el) => getComputedStyle(el).borderTopColor);
const NO_LINE = 'rgba(0, 0, 0, 0)';
const head = (card) => card.getByTestId('comp-name').locator('..');
const away = async (page) => {
  await page.mouse.move(1, 1);
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
};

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
  // Feinschliff nach Sichtprüfung: Bedienelemente ohne Funktion auf Papier („Stufen erklärt“, Link zu den Verhaltensankern)
  // stehen nicht im Druck, die Überschrift der Gruppe schon
  await expect(fach.getByTestId('guide-toggle')).toBeHidden();
  await expect(sec.getByRole('link', { name: 'Alle Verhaltensanker ansehen' })).toBeHidden();
  await expect(sec.getByRole('heading', { level: 3, name: 'Kernkompetenzen' })).toBeVisible();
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
  // Feinschliff nach Sichtprüfung: breit stehen die beiden Zeilen nebeneinander, die Panels darunter
  expect(await follows(fach.getByTestId('row-prev'), fach.getByTestId('panel-self'))).toBe(true);
  // 1024 (Seitenleiste daneben): schmal
  await page.setViewportSize({ width: 1024, height: 900 });
  await expect(fach).toHaveAttribute('data-layout', 'narrow');
  expect(await fach.evaluate((li) => li.scrollWidth - li.clientWidth)).toBeLessThanOrEqual(0);
  // schmal folgt jeder Zeile direkt ihr Panel (Zeile, Panel, Zeile, Panel); aria-controls zeigt weiter auf das Panel
  expect(await follows(fach.getByTestId('panel-self'), fach.getByTestId('row-prev'))).toBe(true);
  expect(await follows(fach.getByTestId('row-self'), fach.getByTestId('panel-self'))).toBe(true);
  await fach.getByTestId('row-self').click();
  await expect(fach.getByTestId('self-rating')).toBeVisible();
  const selfBox = await fach.getByTestId('self-rating').boundingBox(), prevRow = await fach.getByTestId('row-prev').boundingBox();
  expect(selfBox.y + selfBox.height).toBeLessThanOrEqual(prevRow.y);
  expect(await fach.getByTestId('row-self').getAttribute('aria-controls')).toBe(await fach.getByTestId('panel-self').getAttribute('id'));
  await fach.getByTestId('row-self').click();
  await expect(fach.getByTestId('self-rating')).toHaveCount(0);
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
  // Gesamtprüfung (Feinschliff zurückgenommen, Test angepasst): Die rechte Spalte mit Ergebnis und „Inhalt“ (Sprungmarken,
  // „Noch offen“) bleibt auch mit der Selbstreflexion daneben, wie vor der Kompetenz-Karte und wie im Plan (11); nur die
  // Karte steht schmal. Das Ergebnis steht genau einmal da, in der Spalte.
  const side = page.locator('aside').filter({ has: page.getByTestId('flow-outline') });
  await expect(page.getByTestId('flow-outline')).toBeVisible();
  await expect(side.getByTestId('review-gps')).toBeVisible();
  await expect(page.getByTestId('review-gps').filter({ visible: true })).toHaveCount(1);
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

// Gesamtprüfung: Auch im geführten Ablauf stehen Ergebnis und „Inhalt“ mit der Selbstreflexion daneben in jedem Schritt da
// (zuvor war das Ergebnis dort in den Schritten 1 bis 5 nirgends zu sehen, „Inhalt“ in keinem Schritt).
test('T3 Schritt für Schritt mit Selbstreflexion daneben (1280): Ergebnis und „Inhalt“ in jedem Schritt, das Ergebnis genau einmal', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByTestId('step-flow').getByRole('button', { name: 'Schritt für Schritt' }).click();
  await page.getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
  await expect(page.getByTestId('self-peek')).toBeVisible();
  const steps = page.getByTestId('step-flow').getByRole('list');
  for (const [name, n] of [['Kompetenzen', 3], ['Ziele', 2], ['Feedback des Mitarbeiters', 6]]) {
    await steps.getByRole('button', { name }).click();
    await expect(page.getByTestId('step-count')).toHaveText(`Schritt ${n} von 6`);
    await expect(page.getByTestId('review-gps').filter({ visible: true }), name).toHaveCount(1);
    await expect(page.getByTestId('flow-outline'), name).toBeVisible();
  }
  await steps.getByRole('button', { name: 'Kompetenzen' }).click();
  await expect(comp(page, 'fach')).toHaveAttribute('data-layout', 'narrow');
  expect(await comp(page, 'fach').evaluate((li) => li.scrollWidth - li.clientWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Gesamtprüfung: Im geführten Ablauf sind die Abschnitte außerhalb des Schritts ausgeblendet; ihre Karten messen dort 0 und
// stehen schmal. Beim Wechsel auf Schritt 3 muss die Karte die breite Fassung haben, bevor das erste Bild gemalt wird, sonst
// springt sie von schmal auf breit. Geprüft mit einem eigenen ResizeObserver: Er meldet nach dem der Karte (später angelegt)
// und vor dem Malen; in diesem Moment muss die Karte schon „wide“ sein.
test('T3 Schrittwechsel am Rechner: die Karte erscheint gleich in der breiten Fassung, ohne Zwischenbild', async ({ page, guard }) => {
  await openReview(page);
  await page.getByTestId('step-flow').getByRole('button', { name: 'Schritt für Schritt' }).click();
  const steps = page.getByTestId('step-flow').getByRole('list');
  const fach = comp(page, 'fach');
  const atFirstSight = () => fach.evaluate((li) => new Promise((done) => {
    const ro = new ResizeObserver(([e]) => { if (e.contentRect.width > 0) { ro.disconnect(); done(li.dataset.layout); } });
    ro.observe(li);
    requestAnimationFrame(() => [...document.querySelectorAll('[data-testid="step-flow"] ol button')].find((b) => b.textContent.includes('Kompetenzen')).click());
  }));
  for (const name of ['Gesprächsdaten', 'Ziele']) {
    await steps.getByRole('button', { name }).click();
    await expect(fach, name).toBeHidden();
    await expect(fach, name).toHaveAttribute('data-layout', 'narrow');
    expect(await atFirstSight(), name).toBe('wide');
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 3 von 6');
    await expect(fach).toHaveAttribute('data-layout', 'wide');
  }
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

// Feinschliff nach Sichtprüfung: Abfolge Abschnitt, Gruppe, Karte. Die Gruppe ist eine leise Zwischenzeile (11 px, Versalien,
// NW-Blau), der Name der Kompetenz führt die Karte (14 px wie die Überschrift des Abschnitts), in beiden Fassungen.
test('T12 Überschriften: Abschnitt, Gruppe und Name der Kompetenz klar abgestuft, alle in NW-Blau', async ({ page, guard }) => {
  await openReview(page);
  const sec = page.getByTestId('sec-comps');
  const font = (loc) => loc.evaluate((el) => { const cs = getComputedStyle(el); return { size: cs.fontSize, weight: cs.fontWeight, upper: cs.textTransform, color: cs.color }; });
  const h2 = await font(sec.getByRole('heading', { level: 2 }));
  const h3 = await font(sec.getByRole('heading', { level: 3, name: 'Kernkompetenzen' }));
  const h4 = await font(comp(page, 'fach').getByTestId('comp-name'));
  expect(h3).toEqual({ size: '11px', weight: '600', upper: 'uppercase', color: h2.color });
  expect(h4).toEqual({ size: '14px', weight: '600', upper: 'none', color: h2.color });
  expect(h2.size).toBe('14px');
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
    // Kompetenz-Karte, Feinschliff nach Sichtprüfung: Die Beschreibung erscheint weiter, verspricht aber keinen Klick; die
    // Stufen reagieren nicht auf den Zeiger (keine falsche Bedienzusage)
    const two = fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 2' });
    const look = (loc) => loc.evaluate((el) => { const cs = getComputedStyle(el); return [cs.backgroundColor, cs.color, cs.cursor]; });
    await page.mouse.move(1, 1, { steps: 4 });
    await expect(fach.getByTestId('level-tip')).toHaveCount(0);
    const rest = await look(two);
    await two.hover();
    await expect(fach.getByTestId('level-tip')).toContainText('Verbesserungsbedarf');
    await expect(fach.getByTestId('level-tip')).not.toContainText('Klick wählt diese Stufe');
    expect(await look(two)).toEqual(rest);
    expect(rest[2]).toBe('default');
    await page.mouse.move(1, 1, { steps: 4 });
    await expect(fach.getByTestId('legend-last')).toHaveText('Beurteilung Vorjahr: 4');
    await expect(fach.getByLabel('Begründung')).toHaveJSProperty('readOnly', true);
    // Kompetenz-Karte K9: Ein leeres Feld fehlt im Lesemodus wie bisher ganz, also auch ohne „Begründung hinzufügen“
    await expect(page.getByTestId('sec-comps').getByTestId('field-unfold')).toHaveCount(0);
    await expect(page.getByTestId('form-dirty')).toHaveCount(0);
    expect(await axe(page)).toEqual([]);
    expect(await snapshot()).toBe(before);
    expect(guard.errors).toEqual([]);
  });

  // Kompetenz-Karte K8, Nachbesserung, und Gesamtprüfung (Feinschliff zurückgenommen, Test angepasst): „Kommentieren“ steht
  // in jeder Karte am selben Ort, am Ende nach Stufen, Zeilen und Feld (Plan 5.6 und 12, U13), nie im Kopf. Steht darüber nichts
  // Sichtbares (leere Begründung fehlt im Lesemodus, nichts aufzuklappen, kein Vermerk, noch kein Kommentar), entfallen
  // Trennlinie und Abstand; der Platz der Marke bleibt, damit beim Erscheinen nichts springt. Sie erscheint bei Zeiger oder Fokus (E4).
  test('T5 Lesemodus: „Kommentieren“ am Ende jeder Karte; ohne sichtbaren Inhalt darüber keine Trennlinie, beim Erscheinen springt nichts', async ({ page, guard }) => {
    erstAbStufe2('Kommentare zur Beurteilung');
    await claraThread('k8-lese', 'core:adapt', 'Anpassungsfähigkeit', 'open');
    const before = await snapshot();
    await openReview(page);
    await expect(page.getByTestId('form-readonly')).toContainText('Lesemodus');
    // prob: Begründung leer, keine Zeilen, kein Kommentar
    const prob = comp(page, 'prob');
    const mark = prob.getByTestId('comment-mark');
    await expect(prob.getByLabel(/Begründung/)).toHaveCount(0);
    await expect(prob.getByTestId('comp-rows')).toHaveCount(0);
    await expect(prob.getByTestId('author-note')).toHaveCount(0);
    // Ort: in der Fußzeile nach den Stufen; zwischen „Stufen erklärt“ und Stufe 1 liegt nichts Fokussierbares (Plan 1 und 12)
    await expect(prob.getByTestId('comp-foot').getByTestId('comment-mark')).toHaveCount(1);
    await expect(head(prob).getByTestId('comment-mark')).toHaveCount(0);
    expect(await follows(level(prob, 5), mark)).toBe(true);
    await prob.getByTestId('guide-toggle').focus();
    await page.keyboard.press('Tab');
    await expect(level(prob, 1)).toBeFocused();
    await away(page);
    await expect.poll(opacity(mark)).toBe('0');
    expect(await lineOf(prob)).toBe(NO_LINE);
    const height = await prob.evaluate((el) => Math.round(el.getBoundingClientRect().height));
    await prob.getByTestId('comp-name').hover();
    await expect.poll(opacity(mark)).toBe('1');
    // beim Erscheinen springt nichts und es kommt keine Linie dazu
    expect(await prob.evaluate((el) => Math.round(el.getBoundingClientRect().height))).toBe(height);
    expect(await lineOf(prob)).toBe(NO_LINE);
    await away(page);
    // Tastatur: Fokus in der Karte zeigt die Marke
    await prob.getByTestId('guide-toggle').focus();
    await expect.poll(opacity(mark)).toBe('1');
    await away(page);
    // Mit Inhalt bleibt die Linie, und die Marke steht auch dort am Ende: orga (Begründung „Vorbildlich“) und fach (Zeilen und
    // Begründung) nach dem Feld; adapt (leere Begründung, aber offener Kommentar) nach den Stufen, immer sichtbar
    for (const id of ['orga', 'fach']) {
      const card = comp(page, id);
      expect(await lineOf(card), id).not.toBe(NO_LINE);
      await expect(card.getByTestId('comp-foot').getByTestId('comment-mark'), id).toHaveCount(1);
      expect(await follows(card.getByLabel('Begründung'), card.getByTestId('comment-mark')), id).toBe(true);
      await expect(head(card).getByTestId('comment-mark'), id).toHaveCount(0);
    }
    const adapt = comp(page, 'adapt');
    await expect(adapt.getByLabel(/Begründung/)).toHaveCount(0);
    await expect(adapt.getByTestId('comp-foot').getByTestId('comment-mark')).toHaveText('1 offener Kommentar');
    await expect.poll(opacity(adapt.getByTestId('comment-mark'))).toBe('1');
    expect(await lineOf(adapt)).not.toBe(NO_LINE);
    expect(await axe(page)).toEqual([]);
    expect(await snapshot()).toBe(before);
    expect(guard.errors).toEqual([]);
  });
});

// Am Handy (ohne Zeiger) steht „Kommentieren“ immer da, am Ende der Karte mit 44 px Tippfläche; dann bleibt auch die Linie
// darüber, wie bei den anderen Karten (Gesamtprüfung: nicht mehr im Kopf, Test angepasst)
test.describe('Lesemodus Handy', () => {
  test.use({ readMode: 'keep', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('T5 Lesemodus Handy: „Kommentieren“ immer sichtbar am Ende der Karte, Tippfläche 44 px, die Trennlinie darüber bleibt', async ({ page, guard }) => {
    erstAbStufe2('Kommentare zur Beurteilung');
    const before = await snapshot();
    await login(page, USERS.managerA);
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
    await expect(page.getByTestId('form-readonly')).toContainText('Lesemodus');
    await page.getByTestId('step-open').click();
    await page.getByTestId('step-list').getByRole('button').nth(2).click();
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 3 von 6');
    const prob = comp(page, 'prob');
    await expect(prob.getByLabel(/Begründung/)).toHaveCount(0);
    const mark = prob.getByTestId('comp-foot').getByTestId('comment-mark');
    await expect(head(prob).getByTestId('comment-mark')).toHaveCount(0);
    await expect.poll(opacity(mark)).toBe('1');
    expect((await mark.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await lineOf(prob)).not.toBe(NO_LINE);
    expect(await prob.evaluate((li) => li.scrollWidth - li.clientWidth)).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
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

// Gesamtprüfung: Vorjahres-Begründungen an Führungskompetenzen (Davids Vorjahr ist mit Führung beurteilt, sein Entwurf hat
// Führung an). Die Zeile erscheint an der Führungskarte; Abschnittsknopf und Schalter oben zählen die Führungskompetenzen mit.
// Nach dem Ausschalten der Führung zählt eine Wahl an einer Führungskompetenz nicht mehr, nach dem Einschalten ist sie wieder
// da. Nur Anzeige: Der Entwurf wird dabei nicht gespeichert.
const LEAD_PREV = 'Synthetisch: führt ruhig und klar';
async function openDavid(page) {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const sec = page.getByTestId('sec-comps');
  await expect(sec.getByTestId('comp-card')).toHaveCount(10, { timeout: 20000 });
  return {
    sec, hintPrev: sec.getByTestId('hint-prev'), leadCard: page.getByTestId('comp-lead').locator('[data-comp="lead"]'),
    prevAll: page.getByTestId('context-bar').getByRole('checkbox', { name: `Vorjahr ${PREV_YEAR} einblenden` }),
    sw: sec.getByTestId('leader-block').getByRole('checkbox', { name: 'Mit Führungsverantwortung' }),
    flip: () => sec.getByTestId('leader-block').getByText('Mit Führungsverantwortung', { exact: true }).click(),
  };
}

test('T1c Führung: die Begründung an einer Führungskompetenz hat ihre Zeile und zählt für Knopf und Schalter, nur mit Führung', async ({ page, guard }) => {
  await patchDoc('teamAppraisals/ap-david-review-legacy', { leaderComments: { lead: LEAD_PREV } });
  const before = await snapshot();
  const { sec, hintPrev, leadCard, prevAll, sw, flip } = await openDavid(page);
  // nur die Führungskompetenz „Führung“ hat eine Begründung: dort die Zeile, sonst keine; Knopf im Abschnitt und Schalter da
  await expect(sec.getByTestId('row-prev')).toHaveCount(1);
  await expect(leadCard.getByTestId('row-prev')).toHaveAccessibleName(/^Begründung Bewertung Vorjahr ?: Mitarbeiterführung/);
  await expect(leadCard.getByTestId('legend-last')).toHaveText('Beurteilung Vorjahr: 4');
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'false');
  await expect(prevAll).not.toBeChecked();
  // einzeln aufklappen: einzige Begründung, also gilt der Abschnitt als ganz offen, der Schalter oben ebenso
  await leadCard.getByTestId('row-prev').click();
  await expect(leadCard.getByTestId('last-comp')).toContainText(LEAD_PREV);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'true');
  await expect(prevAll).toBeChecked();
  // Führung aus: keine Führungskarten, nichts mehr aufzuklappen, also weder Knopf noch Leiste oben
  await flip();
  await expect(sw).not.toBeChecked();
  await expect(page.getByTestId('comp-lead')).toHaveCount(0);
  await expect(hintPrev).toHaveCount(0);
  await expect(page.getByTestId('context-bar')).toHaveCount(0);
  // wieder an: die Begründung steht offen wie vorher
  await flip();
  await expect(sw).toBeChecked();
  await expect(leadCard.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'true');
  await expect(leadCard.getByTestId('last-comp')).toContainText(LEAD_PREV);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'true');
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('T1c Führung gemischt: Kern und Führung zählen zusammen; ohne Führung zählt die offene Führungskompetenz nicht mehr', async ({ page, guard }) => {
  await patchDoc('teamAppraisals/ap-david-review-legacy', { leaderComments: { lead: LEAD_PREV }, coreComments: { fach: 'Synthetisch: sicher an der Linie' } });
  const before = await snapshot();
  const { sec, hintPrev, leadCard, prevAll, flip } = await openDavid(page);
  const fach = page.getByTestId('comp-core').locator('[data-comp="fach"]');
  await expect(sec.getByTestId('row-prev')).toHaveCount(2);
  // nur die Führungskompetenz offen: teilweise
  await leadCard.getByTestId('row-prev').click();
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'mixed');
  await expect(prevAll).not.toBeChecked();
  // dazu die Kernkompetenz: alle offen; wieder zu: teilweise
  await fach.getByTestId('row-prev').click();
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'true');
  await expect(prevAll).toBeChecked();
  await fach.getByTestId('row-prev').click();
  await expect(fach.getByTestId('last-comp')).toHaveCount(0);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'mixed');
  // Führung aus: es zählt nur noch die (geschlossene) Kernkompetenz; die offene Führungskompetenz zählt nicht mehr
  await flip();
  await expect(page.getByTestId('comp-lead')).toHaveCount(0);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'false');
  await expect(prevAll).not.toBeChecked();
  // wieder an: die Einzelwahl an der Führungskompetenz ist noch da, also wieder teilweise
  await flip();
  await expect(leadCard.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'true');
  await expect(fach.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'false');
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'mixed');
  // Abschnittsknopf aus „teilweise“: alle offen, Kern und Führung
  await hintPrev.click();
  await expect(sec.getByTestId('last-comp')).toHaveCount(2);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Kompetenz-Karte K5: Selbstreflexion. Dieselbe Karte, aber nur die eigene Vorjahresstufe („Meine Einschätzung Vorjahr“, immer
// sichtbar) und der eigene Kommentar vom letzten Mal (aufklappbar). Werte oder Begründungen der Führungskraft erscheinen nie.
// Hilfen aus selbst.spec.mjs übernommen (dort nicht exportiert)
const DAVID = { id: 'tm-david', email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
async function account(p) {
  await createUser({ email: p.email, password: p.password, name: p.name, verified: true });
  await patchDoc('teamMembers/' + p.id, { email: p.email });
}
async function lastYearSelf(memberId, name) {
  const draft = await readDoc('teamAppraisals/ap-david-self-draft');
  const member = await readDoc('teamMembers/' + memberId);
  await setDoc(`teamAppraisals/ap-${memberId}-self-prev`, {
    ...draft, employeeId: memberId, employeeName: name, userId: member.userId, status: 'completed', isAutoSave: false, period: PREV_YEAR,
    createdAt: `${PREV_YEAR}-11-10T10:00:00.000Z`, updatedAt: `${PREV_YEAR}-11-12T10:00:00.000Z`, submittedAt: `${PREV_YEAR}-11-12T10:00:00.000Z`,
    goals: [{ id: 1, name: 'Rüstzeit senken', weight: 100, achievement: 90 }], careerChecks: [true, false, false, false],
    selfCoreScores: { fach: 2, komm: 3, prob: 3, adapt: 3, orga: 3 }, selfCoreComments: { fach: 'Damals noch neu an der Anlage' },
    formData: { employee: name, date: `${PREV_YEAR}-11-10`, strengths1: 'Sorgfalt', careerComment: 'Schichtleitung reizt mich', wishesNextYear: 'Schulung SPS', feedbackQ1: 'Gute Einarbeitung', feedbackManager: 'Mehr Rückmeldung' },
  });
}
async function openSelf(page, user, button = 'Weiter ausfüllen') {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Bereich' }).click();
  await page.getByTestId('my-next').getByRole('link', { name: button }).click();
  await expect(page).toHaveURL(/\/ich\/selbstreflexion$/);
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 15000 });
}
const selfComp = (page, id, key = 'core') => page.getByTestId(`self-${key}`).locator(`[data-comp="${id}"]`);
const SELF_PREV = { fach: 2, komm: 3, prob: 3, adapt: 3, orga: 3 };

test('T6 Selbstreflexion: eigene Vorjahresstufe immer sichtbar, eigener Kommentar je Kompetenz aufklappbar, nichts aus der Beurteilung', async ({ page, guard }) => {
  await account(DAVID);
  await lastYearSelf('tm-david', DAVID.name);
  const before = await snapshot();
  await openSelf(page, DAVID);
  const core = page.getByTestId('self-core');
  const sec = page.getByTestId('sec-comps');
  const hintPrev = sec.getByTestId('hint-prev');
  const fach = selfComp(page, 'fach'), komm = selfComp(page, 'komm');

  // dieselbe Karte: fünf Kompetenzen, Symbol, Name, an jeder die eigene Stufe aus dem Vorjahr (Marke und Legende)
  await expect(core.getByTestId('comp-card')).toHaveCount(5);
  await expect(core.getByTestId('last-mark')).toHaveCount(5);
  for (const [id, level] of Object.entries(SELF_PREV)) {
    await expect(selfComp(page, id).getByTestId('legend-last')).toHaveText(`Meine Einschätzung Vorjahr: ${level}`);
    await expect(selfComp(page, id).getByRole('button', { name: new RegExp(`: ${level}$`) }).getByTestId('last-mark')).toBeVisible();
  }
  await expect(fach.getByTestId('comp-name')).toHaveText('Fachkompetenz & Anwendung');
  await expect(fach.getByTestId('comp-icon')).toHaveAttribute('data-icon', 'layers');
  await expect(fach.getByRole('group', { name: 'Meine Einschätzung für Fachkompetenz & Anwendung' })).toHaveAccessibleDescription(/^\s*Meine Einschätzung Vorjahr: 2\s*$/);
  // nichts, was nur die Beurteilung kennt: keine Selbsteinschätzung, keine Abweichung, kein Vermerk, kein „Kommentieren“
  for (const id of ['legend-self', 'deviation', 'comment-mark', 'author-note', 'comp-foot', 'row-self', 'panel-self', 'self-rating']) await expect(core.getByTestId(id), id).toHaveCount(0);
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  // eine Zeile nur, wo es einen eigenen Kommentar gibt
  await expect(fach.getByTestId('row-prev')).toHaveAccessibleName(/^Mein Kommentar Vorjahr ?: Fachkompetenz & Anwendung$/);
  await expect(fach.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'false');
  await expect(komm.getByTestId('comp-rows')).toHaveCount(0);
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'false');
  // das eigene Feld „Kommentar“ bleibt das Eingabefeld (kein anderes Element trägt den Namen)
  await expect(fach.getByLabel('Kommentar')).toHaveValue('Entwurf-Kommentar');
  await expect(fach.getByLabel('Kommentar')).toHaveJSProperty('tagName', 'TEXTAREA');

  // aufklappen: der eigene Kommentar mit der eigenen Stufe; einziger Kommentar, also gilt der Abschnitt als ganz offen
  await fach.getByTestId('row-prev').click();
  await expect(fach.getByTestId('row-prev')).toHaveAttribute('aria-expanded', 'true');
  await expect(fach.getByTestId('last-comp')).toContainText(`Selbstreflexion ${PREV_YEAR}: Stufe 2`);
  await expect(fach.getByTestId('last-comp')).toContainText('Damals noch neu an der Anlage');
  await expect(hintPrev).toHaveAttribute('aria-pressed', 'true');
  expect(await axe(page)).toEqual([]);
  // Druck: Vorjahr steht nicht auf dem Papier (E5), Name und Stufe schon
  await page.emulateMedia({ media: 'print' });
  for (const id of ['comp-icon', 'comp-rows', 'last-comp', 'legend-last', 'last-mark']) await expect(fach.getByTestId(id), id).toBeHidden();
  for (const id of ['comp-name', 'anchor']) await expect(fach.getByTestId(id), id).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  // Abschnittsknopf schließt wieder, die Stufe bleibt stehen
  await hintPrev.click();
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await expect(fach.getByTestId('legend-last')).toHaveText('Meine Einschätzung Vorjahr: 2');

  // Handy: schmale Fassung, Tippflächen mindestens 44 px, kein Querlauf
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(fach).toHaveAttribute('data-layout', 'narrow');
  for (const b of await fach.getByRole('group', { name: 'Meine Einschätzung für Fachkompetenz & Anwendung' }).getByRole('button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect((await fach.getByTestId('row-prev').boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  // nur Anzeige: nichts geändert, nichts gespeichert
  await expect(page.getByTestId('self-state')).toHaveText('');
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('T6 Selbstreflexion über den Link: eigene Vorjahresstufe und eigener Kommentar an der Karte', async ({ page, guard }) => {
  const member = await readDoc('teamMembers/tm-emil');
  await setDoc('teamAppraisals/ap-emil-self-prev', {
    type: 'self_assessment', status: 'completed', isSelfAssessment: true, employeeId: 'tm-emil', employeeName: 'Emil Probe', userId: member.userId, period: PREV_YEAR,
    createdAt: `${PREV_YEAR}-11-10T10:00:00.000Z`, updatedAt: `${PREV_YEAR}-11-12T10:00:00.000Z`, submittedAt: `${PREV_YEAR}-11-12T10:00:00.000Z`,
    selfCoreScores: { fach: 3, komm: 2, prob: 3, adapt: 3, orga: 3 }, selfCoreComments: { fach: 'Solide im Tagesgeschäft' },
    formData: { employee: 'Emil Probe', date: `${PREV_YEAR}-11-10` },
  });
  const before = await snapshot();
  await page.goto('/s?accessCode=CODE-tm-emil');
  await page.getByRole('button', { name: 'Selbstreflexion starten' }).click();
  await expect(page.getByTestId('sec-comps')).toBeVisible({ timeout: 15000 });
  const fach = selfComp(page, 'fach'), komm = selfComp(page, 'komm');
  await expect(page.getByTestId('self-core').getByTestId('comp-card')).toHaveCount(5);
  await expect(fach.getByTestId('legend-last')).toHaveText('Meine Einschätzung Vorjahr: 3');
  await expect(komm.getByTestId('legend-last')).toHaveText('Meine Einschätzung Vorjahr: 2');
  await expect(page.getByTestId('legend-self')).toHaveCount(0);
  await expect(page.getByTestId('comment-mark')).toHaveCount(0);
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await fach.getByTestId('row-prev').click();
  await expect(fach.getByTestId('last-comp')).toContainText(`Selbstreflexion ${PREV_YEAR}: Stufe 3`);
  await expect(fach.getByTestId('last-comp')).toContainText('Solide im Tagesgeschäft');
  await expect(page.getByTestId('sec-comps').getByTestId('hint-prev')).toHaveAttribute('aria-pressed', 'true');
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Datenschutz: Die Selbstreflexion liest nur die eigene Selbstreflexion des Vorjahres, nie eine Beurteilung
test('T7 Datenschutz-Gegenprobe: Stufen und Begründungen der Führungskraft erscheinen nie in der Selbstreflexion', async ({ page, guard }) => {
  const SECRET = 'Nur für die Führungskraft sichtbar', SECRET_LEAD = 'Führung: nur für die Führungskraft';
  await account(DAVID);
  // Vorjahres-Beurteilung der Führungskraft mit eigenen Stufen (überall 5, also weder Davids Vorjahr 2/3 noch sein Entwurf)
  // und Begründungen. Davids Seed-Beurteilung „legacy“ steht trotz period YEAR im Vorjahr (angelegt im Januar, cycleYear),
  // die Beurteilung zeigt sie als Vorjahr (T1b). Dazu eine regulär im Vorjahr gespeicherte, damit der Test nicht an der
  // Januar-Regel hängt. Eingeschaltete Führung im eigenen Bogen, damit auch die Führungskarten da sind.
  const fromLead = {
    coreScores: { fach: 5, komm: 5, prob: 5, adapt: 5, orga: 5 }, coreComments: { fach: SECRET, prob: SECRET },
    leaderScores: { lead: 5, strat: 5, decide: 5, exec: 5, stake: 5 }, leaderComments: { lead: SECRET_LEAD },
  };
  const legacy = await readDoc('teamAppraisals/ap-david-review-legacy');
  await patchDoc('teamAppraisals/ap-david-review-legacy', fromLead);
  await setDoc('teamAppraisals/ap-david-review-prev', {
    ...legacy, ...fromLead, id: 'ap-david-review-prev', period: PREV_YEAR,
    createdAt: `${PREV_YEAR}-11-20T10:00:00.000Z`, updatedAt: `${PREV_YEAR}-11-20T10:00:00.000Z`,
  });
  await patchDoc('teamAppraisals/ap-david-self-draft', { isManager: true });
  // ohne eigenes Vorjahr: keine Vorjahresstufe, kein Knopf, kein Text aus der Beurteilung
  await openSelf(page, DAVID);
  await expect(page.getByTestId('self-lead').getByTestId('comp-card')).toHaveCount(5);
  await expect(page.getByTestId('level-legend')).toHaveCount(0);
  await expect(page.getByTestId('last-mark')).toHaveCount(0);
  await expect(page.getByTestId('comp-rows')).toHaveCount(0);
  await expect(page.getByTestId('sec-comps').getByTestId('hint-prev')).toHaveCount(0);
  await expect(page.getByTestId('context-bar')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(SECRET);
  await expect(page.locator('body')).not.toContainText(SECRET_LEAD);

  // mit eigenem Vorjahr: nur die eigenen Stufen (fach 2, nirgends die 5 der Führungskraft), nur der eigene Kommentar
  // (fach ja, prob nein), Führung ohne eigene Werte bleibt leer
  await lastYearSelf('tm-david', DAVID.name);
  await page.reload();
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 15000 });
  const core = page.getByTestId('self-core'), fach = selfComp(page, 'fach');
  await expect(fach.getByTestId('legend-last')).toHaveText('Meine Einschätzung Vorjahr: 2');
  await expect(core.getByTestId('legend-last')).toHaveText(Object.values(SELF_PREV).map((n) => `Meine Einschätzung Vorjahr: ${n}`));
  await expect(core).not.toContainText('Vorjahr: 5');
  await expect(core.getByTestId('row-prev')).toHaveCount(1);
  await expect(selfComp(page, 'prob').getByTestId('row-prev')).toHaveCount(0);
  await expect(page.getByTestId('self-lead').getByTestId('level-legend')).toHaveCount(0);
  await expect(page.getByTestId('self-lead').getByTestId('comp-rows')).toHaveCount(0);
  await page.getByTestId('context-bar').getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(fach.getByTestId('last-comp')).toContainText('Damals noch neu an der Anlage');
  await expect(page.getByTestId('last-comp')).toHaveCount(1);
  await expect(page.locator('body')).not.toContainText(SECRET);
  await expect(page.locator('body')).not.toContainText(SECRET_LEAD);
  expect(guard.errors).toEqual([]);
});

// Entscheidung E3: eigene Führungswerte des Vorjahres nur, wenn die Selbstreflexion des Vorjahres mit Führung ausgefüllt wurde
// (isManager); fehlt die Angabe in einer alten Unterlage ganz, stehen die Werte da, die nicht leer sind. Nur Anzeige.
test('T6 E3: eigene Führungswerte des Vorjahres nur mit Führung im Vorjahr; ohne Angabe die vorhandenen Werte', async ({ page, guard }) => {
  await account(DAVID);
  await lastYearSelf('tm-david', DAVID.name);
  const prevPath = 'teamAppraisals/ap-tm-david-self-prev';
  const lead = { selfLeaderScores: { lead: 2, strat: null, decide: 5 }, selfLeaderComments: { lead: 'Erstes Jahr mit Team', decide: '' } };
  await patchDoc(prevPath, { ...lead, isManager: false });
  await patchDoc('teamAppraisals/ap-david-self-draft', { isManager: true });
  await openSelf(page, DAVID);
  const leadCards = page.getByTestId('self-lead');
  await expect(leadCards.getByTestId('comp-card')).toHaveCount(5);
  // Vorjahr ohne Führung: an den Führungskompetenzen nichts aus dem Vorjahr, der Knopf zählt nur den Kommentar bei fach
  await expect(leadCards.getByTestId('level-legend')).toHaveCount(0);
  await expect(leadCards.getByTestId('last-mark')).toHaveCount(0);
  await expect(leadCards.getByTestId('comp-rows')).toHaveCount(0);
  await selfComp(page, 'fach').getByTestId('row-prev').click();
  await expect(page.getByTestId('sec-comps').getByTestId('hint-prev')).toHaveAttribute('aria-pressed', 'true');

  // Vorjahr mit Führung: eigene Stufen und Kommentar an den Führungskompetenzen
  await patchDoc(prevPath, { isManager: true });
  await page.reload();
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 15000 });
  await expect(selfComp(page, 'lead', 'lead').getByTestId('legend-last')).toHaveText('Meine Einschätzung Vorjahr: 2');
  await expect(selfComp(page, 'decide', 'lead').getByTestId('legend-last')).toHaveText('Meine Einschätzung Vorjahr: 5');
  await expect(selfComp(page, 'strat', 'lead').getByTestId('level-legend')).toHaveCount(0);
  await expect(leadCards.getByTestId('row-prev')).toHaveCount(1);
  await selfComp(page, 'lead', 'lead').getByTestId('row-prev').click();
  await expect(selfComp(page, 'lead', 'lead').getByTestId('last-comp')).toContainText('Erstes Jahr mit Team');
  await expect(page.getByTestId('sec-comps').getByTestId('hint-prev')).toHaveAttribute('aria-pressed', 'mixed');

  // alte Unterlage ganz ohne Angabe: die vorhandenen Werte stehen da, leere nicht
  const { isManager, ...withoutFlag } = await readDoc(prevPath);
  expect(isManager).toBe(true);
  await setDoc(prevPath, withoutFlag);
  const before = await snapshot();
  await page.reload();
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 15000 });
  await expect(selfComp(page, 'lead', 'lead').getByTestId('legend-last')).toHaveText('Meine Einschätzung Vorjahr: 2');
  await expect(selfComp(page, 'decide', 'lead').getByTestId('legend-last')).toHaveText('Meine Einschätzung Vorjahr: 5');
  await expect(leadCards.getByTestId('level-legend')).toHaveCount(2);
  await expect(leadCards.getByTestId('row-prev')).toHaveCount(1);
  // nur Anzeige: der Bogen schreibt nichts
  await expect(page.getByTestId('self-state')).toHaveText('');
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Kompetenz-Karte K6 (U11): Der Schalter „Mit Führungsverantwortung“ steht mit Erklärung und Hinweisen am Anfang von
// Abschnitt 3, vor den Kernkompetenzen, in beiden Bögen. Logik, Texte und Bedingungen bleiben; beim Einschalten springt nichts.
const follows = async (a, b) => a.evaluate((x, y) => !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING), await b.elementHandle());
const docTop = (loc) => loc.evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));

test('T8 U11 Beurteilung: Führungsverantwortung mit Erklärung und Hinweisen am Anfang von Abschnitt 3; beim Einschalten springt nichts', async ({ page, guard }) => {
  // Beurteilung: David hat ein Team (Adresse von Bernd), sein Entwurf ist ohne Führung gespeichert, also gibt es den Hinweis
  await patchDoc('teamMembers/tm-david', { email: USERS.managerB.email });
  await patchDoc('teamAppraisals/ap-david-draft', { includeLeadership: false });
  const stored = JSON.stringify(await readDoc('teamAppraisals/ap-david-draft'));
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const sec = page.getByTestId('sec-comps');
  await expect(sec).toBeVisible({ timeout: 20000 });
  const block = sec.getByTestId('leader-block');
  const sw = block.getByRole('checkbox', { name: 'Mit Führungsverantwortung' });
  const core = sec.getByTestId('comp-core'), lead = sec.getByTestId('comp-lead');
  const coreHead = sec.getByRole('heading', { level: 3, name: 'Kernkompetenzen' });
  await expect(block).toHaveCount(1);
  await expect(sw).not.toBeChecked();
  await expect(block).toContainText('Dann zählen die Führungskompetenzen mit: Ziele 50 %, Kernkompetenzen 25 %, Führungskompetenzen 25 %.');
  await expect(block.getByTestId('leader-off')).toContainText('David Muster hat ein Team, die Führungskompetenzen sind aber nicht eingeschaltet.', { timeout: 15000 });
  await expect(lead).toHaveCount(0);
  // Feinschliff nach Sichtprüfung: Das Symbol steht neben der ersten Zeile des Texts, auch wenn der Hinweis umbricht; nur der
  // Knopf bricht um und steht dann unter dem Text, nicht unter dem Symbol
  const off = block.getByTestId('leader-off');
  for (const width of [1440, 1024, 768]) {
    await page.setViewportSize({ width, height: 900 });
    const [icon, text, btn] = [await off.locator('svg').first().boundingBox(), await off.locator('span').first().boundingBox(), await off.getByRole('button', { name: 'Einschalten' }).boundingBox()];
    expect(icon.x + icon.width, `${width}`).toBeLessThanOrEqual(text.x);
    expect(Math.abs(icon.y - text.y), `${width}`).toBeLessThanOrEqual(3);
    expect(btn.x, `${width}`).toBeGreaterThanOrEqual(text.x - 1);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  // Reihenfolge: Block, Überschrift Kernkompetenzen, Kernkompetenzen
  expect(await follows(block, coreHead)).toBe(true);
  expect(await follows(coreHead, core)).toBe(true);
  // Einschalten über den Hinweis: Hinweis weg, Führungskompetenzen nach den Kernkompetenzen
  await block.getByTestId('leader-off').getByRole('button', { name: 'Einschalten' }).click();
  await expect(sw).toBeChecked();
  await expect(sec.getByTestId('leader-off')).toHaveCount(0);
  // Nachbesserung K6: der Knopf ist weg, der Fokus steht auf dem Schalter (WCAG 2.4.3), nicht auf der Seite
  await expect(sw).toBeFocused();
  await expect(lead.getByTestId('comp-card')).toHaveCount(5);
  expect(await follows(core, lead)).toBe(true);
  expect(await follows(core, sec.getByRole('heading', { level: 3, name: 'Führungskompetenzen' }))).toBe(true);
  // Aus- und wieder Einschalten: Schalter und Kernkompetenzen bleiben, wo sie sind; die Seite rollt nicht
  const at = { block: await docTop(block), core: await docTop(core), y: await page.evaluate(() => window.scrollY) };
  await block.getByText('Mit Führungsverantwortung', { exact: true }).click();
  await expect(sw).not.toBeChecked();
  await expect(lead).toHaveCount(0);
  expect([await docTop(block), await docTop(core)]).toEqual([at.block, at.core]);
  await block.getByText('Mit Führungsverantwortung', { exact: true }).click();
  await expect(sw).toBeChecked();
  await expect(lead.getByTestId('comp-card')).toHaveCount(5);
  expect([await docTop(block), await docTop(core), await page.evaluate(() => window.scrollY)]).toEqual([at.block, at.core, at.y]);
  expect(await axe(page)).toEqual([]);
  // nichts gespeichert
  expect(JSON.stringify(await readDoc('teamAppraisals/ap-david-draft'))).toBe(stored);
  expect(guard.errors).toEqual([]);
});

test('T8 U11 Selbstreflexion: Führungsverantwortung mit Hinweis am Anfang von Abschnitt 3; beim Einschalten springt nichts', async ({ page, guard }) => {
  // Anna hat ein Team, in ihrer neuen Selbstreflexion ist die Führung schon an; der Hinweis dazu steht im Block
  await login(page, USERS.managerA);
  await page.goto('/ich/selbstreflexion');
  const ssec = page.getByTestId('sec-comps');
  await expect(ssec).toBeVisible({ timeout: 20000 });
  const sblock = ssec.getByTestId('leader-block');
  const ssw = sblock.getByRole('checkbox', { name: 'Mit Führungsverantwortung' });
  const score = ssec.getByTestId('self-core'), slead = ssec.getByTestId('self-lead');
  await expect(ssw).toBeChecked({ timeout: 15000 });
  await expect(sblock.getByTestId('leader-auto')).toHaveText('Schon eingeschaltet, weil du ein Team hast. Du kannst es ausschalten.');
  expect(await follows(sblock, ssec.getByRole('heading', { level: 3, name: 'Kernkompetenzen' }))).toBe(true);
  expect(await follows(sblock, score)).toBe(true);
  expect(await follows(score, slead)).toBe(true);
  // Aus und wieder ein: der Hinweis geht beim Ausschalten (wie bisher), beim Einschalten springt nichts
  await sblock.getByText('Mit Führungsverantwortung', { exact: true }).click();
  await expect(ssw).not.toBeChecked();
  await expect(ssec.getByTestId('leader-auto')).toHaveCount(0);
  await expect(slead).toHaveCount(0);
  const sat = { block: await docTop(sblock), core: await docTop(score), y: await page.evaluate(() => window.scrollY) };
  await sblock.getByText('Mit Führungsverantwortung', { exact: true }).click();
  await expect(ssw).toBeChecked();
  await expect(slead.getByTestId('comp-card')).toHaveCount(5);
  expect([await docTop(sblock), await docTop(score), await page.evaluate(() => window.scrollY)]).toEqual([sat.block, sat.core, sat.y]);
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

// Nachbesserung K6 (WCAG 2.4.3): „Einschalten“ im Hinweis nimmt den Hinweis samt Knopf weg. Danach steht der Fokus auf dem
// Schalter, damit Tastatur und Vorlesen ihre Stelle behalten. David hat hier ein Team (Emil), sein Entwurf ist ohne Führung.
test('T8 U11 Selbstreflexion: Einschalten über den Hinweis mit der Tastatur, danach steht der Fokus auf dem Schalter', async ({ page, guard }) => {
  const uid = await createUser({ email: DAVID.email, password: DAVID.password, name: DAVID.name, verified: true });
  await patchDoc('teamMembers/' + DAVID.id, { email: DAVID.email });
  await patchDoc('teamMembers/tm-emil', { userId: uid });
  await openSelf(page, DAVID);
  const ssec = page.getByTestId('sec-comps');
  const sblock = ssec.getByTestId('leader-block');
  const ssw = sblock.getByRole('checkbox', { name: 'Mit Führungsverantwortung' });
  const hint = sblock.getByTestId('leader-off');
  await expect(hint).toContainText('Du hast ein Team, die Führungskompetenzen sind aber nicht eingeschaltet.', { timeout: 15000 });
  await expect(ssw).not.toBeChecked();
  await hint.getByRole('button', { name: 'Einschalten' }).focus();
  await page.keyboard.press('Enter');
  await expect(ssw).toBeChecked();
  await expect(hint).toHaveCount(0);
  await expect(ssw).toBeFocused();
  // mit der Tastatur erreicht: der Fokusrahmen des Schalters ist zu sehen
  expect(await ssw.evaluate((el) => el.matches(':focus-visible'))).toBe(true);
  await expect(ssec.getByTestId('self-lead').getByTestId('comp-card')).toHaveCount(5);
  expect(guard.errors).toEqual([]);
});

// Kompetenz-Karte K7 (U21): In Abschnitt 3 klappt der Knopf der Selbstreflexion die Begründungen je Kompetenz auf. Er heißt
// dort deshalb „Begründungen (Selbstreflexion)“, wie die Zeile „Begründung Selbsteinschätzung“ (Entscheidung E1). Die anderen
// Abschnitte behalten „Selbstreflexion“. Nur der Text ändert sich: der Knopf passt in jede Breite, gespeichert wird nichts.
test('T9 U21: Knopf der Selbstreflexion heißt bei den Kompetenzen „Begründungen (Selbstreflexion)“, sonst weiter „Selbstreflexion“ (de/it/en)', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  const sec = page.getByTestId('sec-comps');
  const comps = sec.getByTestId('hint-self');
  const goals = page.getByTestId('sec-goals').getByTestId('hint-self');
  await expect(comps).toHaveText('Begründungen (Selbstreflexion)');
  await expect(comps).toHaveAccessibleName('Begründungen (Selbstreflexion): Kompetenzen');
  await expect(comps).toHaveAttribute('aria-pressed', 'false');
  await expect(goals).toHaveText('Selbstreflexion');
  await expect(goals).toHaveAccessibleName('Selbstreflexion: Ziele');
  // der Knopf tut, was er sagt: er klappt die Begründung aus der Selbstreflexion auf; gedrückt bleibt der Text
  await comps.click();
  await expect(comps).toHaveAttribute('aria-pressed', 'true');
  await expect(comp(page, 'fach').getByTestId('self-rating')).toContainText('Ich kenne mich gut aus');
  await expect(comps).toHaveText('Begründungen (Selbstreflexion)');
  await comps.click();
  await expect(page.getByTestId('self-rating')).toHaveCount(0);

  // Überstand in px (0 = passt): Knopf im Abschnitt, Text im Knopf
  const overflow = () => comps.evaluate((b) => {
    const s = b.closest('[data-testid="sec-comps"]').getBoundingClientRect(), k = b.getBoundingClientRect();
    const r = document.createRange(); r.selectNodeContents(b);
    const t = r.getBoundingClientRect();
    const out = (a, c) => Math.max(0, Math.ceil(a - c - 0.5));
    return out(k.right, s.right) + out(s.left, k.left) + out(t.right, k.right) + out(k.left, t.left);
  });
  // Sprache, Text im Knopf, Name des Knopfs, Name des Knopfs bei den Zielen, Knopf der Sprachwahl vorher
  const langs = [
    ['Deutsch', 'Begründungen (Selbstreflexion)', 'Begründungen (Selbstreflexion): Kompetenzen', 'Selbstreflexion: Ziele'],
    ['Italiano', 'Motivazioni (autovalutazione)', 'Motivazioni (autovalutazione): Competenze', 'Autovalutazione: Obiettivi', 'Sprache: Deutsch'],
    ['English', 'Reasons (self-reflection)', 'Reasons (self-reflection): Competencies', 'Self-reflection: Goals', 'Lingua: Italiano'],
  ];
  // 1280 mit danebengelegter Selbstreflexion (schmalste Spalte am Rechner): der längere Text bleibt im Abschnitt
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
  await expect(page.getByTestId('self-peek')).toBeVisible();
  for (const [lang, text, name, goalsName, from] of langs) {
    if (from) {
      const sw = page.getByTestId('lang-switch').filter({ visible: true }).first();
      await sw.getByRole('button', { name: from }).click();
      await sw.getByRole('menuitemradio', { name: lang }).click();
    }
    await expect(comps).toHaveText(text);
    await expect(comps).toHaveAccessibleName(name);
    await expect(goals).toHaveAccessibleName(goalsName);
    expect(await overflow(), `neben der Selbstreflexion, ${lang}`).toBe(0);
  }
  // 390 px in der Ansicht „Alles auf einer Seite“ (Englisch, Leiste zu): Die Ansicht wird nur beim Laden bestimmt und bleibt
  // beim Verkleinern stehen, der Knopf sitzt also weiter im Abschnittskopf, wie bei einer Person, die am Handy diese Ansicht
  // gewählt hat. Die Vorgabe am Handy („Schritt für Schritt“) prüft der nächste Test.
  await page.getByTestId('self-peek').getByRole('button', { name: 'Close self-reflection' }).click();
  await expect(page.getByTestId('self-peek')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(comps).toBeVisible();
  expect((await comps.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await overflow(), '390 px, alles auf einer Seite').toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Kompetenz-Karte K7, Nachbesserung: Ein Handy öffnet den Bogen „Schritt für Schritt“. Dort stehen „Vorjahr“ und der längste
// der drei Texte (Deutsch) in der eigenen Leiste über dem Inhalt (section-tools). Die Fenstergröße wird vor dem Laden gesetzt,
// denn die Ansicht wird nur beim Laden bestimmt.
test('T9 U21 Handy: „Begründungen (Selbstreflexion)“ passt Schritt für Schritt in die Leiste über dem Inhalt', async ({ page, guard }) => {
  const before = await snapshot();
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await page.getByTestId('step-open').click();
  await page.getByTestId('step-list').getByRole('button').nth(2).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 3 von 6');
  const tools = page.getByTestId('sec-comps').getByTestId('section-tools');
  const self = tools.getByTestId('hint-self');
  await expect(self).toHaveText('Begründungen (Selbstreflexion)');
  await expect(self).toHaveAccessibleName('Begründungen (Selbstreflexion): Kompetenzen');
  // Überstand in px (0 = passt) je Knopf der Leiste: Knopf im Abschnitt, Text im Knopf
  const overflow = (b) => b.evaluate((k) => {
    const s = k.closest('[data-testid="sec-comps"]').getBoundingClientRect(), r = k.getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(k);
    const t = range.getBoundingClientRect();
    const out = (a, c) => Math.max(0, Math.ceil(a - c - 0.5));
    return out(r.right, s.right) + out(s.left, r.left) + out(t.right, r.right) + out(r.left, t.left);
  });
  for (const kind of ['hint-prev', 'hint-self']) {
    const b = tools.getByTestId(kind);
    expect((await b.boundingBox()).height, kind).toBeGreaterThanOrEqual(44);
    expect(await overflow(b), kind).toBe(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  // der Knopf tut auch hier, was er sagt: er klappt die Begründung aus der Selbstreflexion auf
  await self.click();
  await expect(self).toHaveAttribute('aria-pressed', 'true');
  await expect(comp(page, 'fach').getByTestId('self-rating')).toContainText('Ich kenne mich gut aus');
  await expect(self).toHaveText('Begründungen (Selbstreflexion)');
  expect(await overflow(self), 'gedrückt').toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Kompetenz-Karte K8 (U6, Entscheidung E4): „Kommentieren“ steht leise rechts in der Fußzeile der Karte, nach dem Feld
// „Begründung“. Am Rechner erscheint es, sobald der Zeiger über der Karte ist oder der Fokus in ihr steht (Tastatur), am
// Handy ohne Zeiger immer. Gibt es an der Kompetenz schon Kommentare, steht die Marke wie bisher immer da (offen gelb).
// Der Name beginnt mit dem sichtbaren Text und sagt, wer Kommentare sieht; das gilt für alle Marken, auch Ziele und Stärken.
// Nur Darstellung: Kommentare liegen in ihrer eigenen Sammlung, der Bogen bleibt unverändert.
const WHO = '(nur für Führungskräfte dieser Person und HR)';
// Kommentar an einer Stelle von Claras Beurteilung (synthetisch, in der eigenen Sammlung)
const claraThread = (id, key, label, status) => setDoc(`reviewComments/${id}`, {
  appraisalId: 'ap-clara-review', employeeId: 'tm-clara', anchor: { key, label }, valueAtCreate: 'Stufe 3', kind: 'note', status,
  createdByUid: 'uid-test-kommentar', createdBy: USERS.managerA.email, createdByName: 'Anna Testleiterin', createdAt: `${YEAR}-11-20T10:00:00.000Z`, updatedAt: `${YEAR}-11-20T10:00:00.000Z`,
  posts: [{ id: 'p1', uid: 'uid-test-kommentar', by: USERS.managerA.email, name: 'Anna Testleiterin', text: 'Synthetischer Testkommentar', at: `${YEAR}-11-20T10:00:00.000Z` }],
  readBy: { 'uid-test-kommentar': `${YEAR}-11-20T10:00:00.000Z` },
  ...(status === 'resolved' ? { resolvedAt: `${YEAR}-11-21T10:00:00.000Z`, resolvedBy: USERS.managerA.email } : {}),
});

test('T10 U6: „Kommentieren“ leise in der Fußzeile, erscheint bei Zeiger oder Fokus in der Karte; Name sagt, wer Kommentare sieht', async ({ page, guard }) => {
  erstAbStufe2('Kommentare zur Beurteilung');
  await claraThread('k8-offen', 'core:komm', 'Kommunikation & Zusammenarbeit', 'open');
  await claraThread('k8-erledigt', 'core:prob', 'Problemlösekompetenz', 'resolved');
  const before = await snapshot();
  await openReview(page);
  const fach = comp(page, 'fach');
  const mark = fach.getByTestId('comment-mark');
  const field = fach.getByLabel(/Begründung/);
  // Ort: rechts in der Fußzeile der Karte, nach dem Feld „Begründung“ (Plan 5.6 und 12, U13: zuletzt Vermerk und
  // „Kommentieren“). Gesamtprüfung: Der Feinschliff hatte die Marke in die Zeile der Beschriftung gesetzt, vor das Feld,
  // im Lesemodus ohne Feld in den Kopf; zurückgenommen, damit sie in jeder Karte am selben Ort steht.
  await expect(fach.getByTestId('comp-foot').getByTestId('comment-mark')).toHaveCount(1);
  await expect(head(fach).getByTestId('comment-mark')).toHaveCount(0);
  await expect(fach.locator('label', { hasText: 'Begründung' }).locator('..').getByTestId('comment-mark')).toHaveCount(0);
  expect(await follows(field, mark)).toBe(true);
  // Text bleibt, der Name beginnt mit dem sichtbaren Text und sagt, wer Kommentare sieht
  await expect(mark).toHaveText('Kommentieren');
  await expect(mark).toHaveAccessibleName(`Kommentieren: Fachkompetenz & Anwendung ${WHO}`);

  // Zeiger weg und kein Fokus in der Karte: leise ausgeblendet
  await page.mouse.move(1, 1);
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  await expect.poll(opacity(mark)).toBe('0');
  // Zeiger über der Karte: erscheint, nur an dieser Karte
  await fach.getByTestId('comp-name').hover();
  await expect.poll(opacity(mark)).toBe('1');
  await expect.poll(opacity(comp(page, 'adapt').getByTestId('comment-mark'))).toBe('0');
  await page.mouse.move(1, 1);
  await expect.poll(opacity(mark)).toBe('0');
  // Tastatur: Fokus im Feld zeigt die Marke. Reihenfolge wie im Plan (12): Zeilen, Feld, „Kommentieren“ (ohne KI-Knopf in
  // diesem Test); mit Tab erreicht bleibt die Marke sichtbar und trägt den Fokusrahmen
  await field.focus();
  await expect.poll(opacity(mark)).toBe('1');
  await fach.getByTestId('row-prev').focus();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(mark).toBeFocused();
  expect(await mark.evaluate((el) => el.matches(':focus-visible'))).toBe(true);
  await expect.poll(opacity(mark)).toBe('1');
  // weiter zur nächsten Karte: die Marke geht wieder
  await page.keyboard.press('Tab');
  await expect(comp(page, 'komm').getByTestId('guide-toggle')).toBeFocused();
  await expect.poll(opacity(mark)).toBe('0');

  // Mit Kommentar steht die Marke immer da, wie bisher: offen als gelbe Plakette, erledigt als umrandeter Knopf
  const open = comp(page, 'komm').getByTestId('comment-mark');
  const done = comp(page, 'prob').getByTestId('comment-mark');
  await away(page);
  // Die Testdaten tragen eine fremde Kennung, deshalb gelten beide Kommentare für Anna als „Neu für dich“. Kompetenz-Karte K8,
  // Nachbesserung: Das sagt auch der Name (hinter dem sichtbaren Text), der blaue Punkt allein erreicht keinen Vorleser.
  await expect(open).toHaveText('1 offener Kommentar');
  await expect(open.getByTestId('comment-unread')).toBeVisible();
  await expect(open).toHaveAccessibleName(`1 offener Kommentar, neu für dich: Kommunikation & Zusammenarbeit ${WHO}`);
  await expect(open).toHaveClass(/border-warn/);
  await expect.poll(opacity(open)).toBe('1');
  await expect(done).toHaveText('1 Kommentar, erledigt');
  await expect(done).toHaveAccessibleName(`1 Kommentar, erledigt, neu für dich: Problemlösekompetenz ${WHO}`);
  await expect.poll(opacity(done)).toBe('1');

  // Ziele und Stärken: UX U6, Rest (Test angepasst): ohne Kommentar jetzt ebenso leise wie an den Kompetenzen, erscheint bei
  // Zeiger oder Fokus im Ziel bzw. im Feld
  const goal = page.locator('[data-testid="comment-mark"][data-anchor="goal:1"]');
  await expect(goal).toHaveAccessibleName(`Kommentieren: Ziel: Lieferantenbasis erweitern ${WHO}`);
  await expect.poll(opacity(goal)).toBe('0');
  await page.getByTestId('sec-goals').getByRole('textbox').first().hover();
  await expect.poll(opacity(goal)).toBe('1');
  const strength = page.locator('[data-testid="comment-mark"][data-anchor="fd:strengths1"]');
  await expect(strength).toHaveText('Kommentieren');
  await expect(strength).toHaveAccessibleName(new RegExp(`^Kommentieren: .+ \\(nur für Führungskräfte dieser Person und HR\\)$`));
  await away(page);
  await expect.poll(opacity(strength)).toBe('0');
  await page.getByTestId('sec-strengths').getByRole('textbox').first().focus();
  await expect.poll(opacity(strength)).toBe('1');

  // der Knopf tut weiter, was er sagt: der Zeiger dorthin genügt, um ihn zu treffen
  await mark.click();
  await expect(page.getByTestId('comments-dialog')).toBeVisible();
  await expect(page.getByTestId('comments-dialog').getByTestId('comments-empty')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).last().click();
  await expect(page.getByTestId('comments-dialog')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test.describe('T10 U6 Handy', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('T10 U6 Handy: ohne Zeiger steht „Kommentieren“ immer da, Tippfläche mindestens 44 px', async ({ page, guard }) => {
    erstAbStufe2('Kommentare zur Beurteilung');
    const before = await snapshot();
    await login(page, USERS.managerA);
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
    expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
    await page.getByTestId('step-open').click();
    await page.getByTestId('step-list').getByRole('button').nth(2).click();
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 3 von 6');
    for (const id of Object.keys(CORE)) {
      const mark = comp(page, id).getByTestId('comment-mark');
      await expect(mark, id).toHaveText('Kommentieren');
      await expect.poll(opacity(mark), id).toBe('1');
      expect((await mark.boundingBox()).height, id).toBeGreaterThanOrEqual(44);
    }
    await expect(comp(page, 'fach').getByTestId('comment-mark')).toHaveAccessibleName(`Kommentieren: Fachkompetenz & Anwendung ${WHO}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect(await snapshot()).toBe(before);
    expect(guard.errors).toEqual([]);
  });
});

// Kompetenz-Karte K9 (U17): Die eigene Begründung der Führungskraft bleibt eingeklappt („Begründung hinzufügen“), solange sie
// leer ist, Stufe 3 gewählt ist und die Selbsteinschätzung nicht um 2 oder mehr abweicht (ohne Selbsteinschätzung keine
// Abweichung). Eine andere Stufe öffnet sie, einmal offen bleibt sie offen. Im Druck steht statt des Knopfs ein leerer Kasten.
// Die Selbstreflexion bleibt, wie sie ist. Nur Darstellung: Werte, Speichern und Prüfungen bleiben unverändert.
const level = (card, n) => card.getByRole('group').getByRole('button', { name: new RegExp(`: ${n}$`) });

test('T11 U17: leere Begründung bei Stufe 3 eingeklappt, andere Stufe öffnet, einmal offen bleibt offen, im Druck ein leerer Kasten', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  const fach = comp(page, 'fach'), komm = comp(page, 'komm'), prob = comp(page, 'prob'), adapt = comp(page, 'adapt');
  await expect(komm.getByTestId('legend-self')).toHaveText('Selbsteinschätzung: 3');
  // komm: Stufe 3, Begründung leer, Selbsteinschätzung 3: nur der Knopf, kein Textfeld
  const unfold = komm.getByTestId('field-unfold');
  // Nachbesserung K9: Sichtbar steht „Begründung hinzufügen“, Vorleser hören dazu die Kompetenz (sr-only, kein aria-label)
  await expect(unfold).toHaveAccessibleName(/^Begründung hinzufügen ?: Kommunikation & Zusammenarbeit$/);
  await expect(unfold).toHaveText(/^Begründung hinzufügen/);
  await expect(komm.getByLabel(/Begründung/)).toHaveCount(0);
  await expect(komm.getByRole('textbox')).toHaveCount(0);
  await expect(adapt.getByTestId('field-unfold')).toBeVisible();
  // andere Stufe oder Text: offen wie bisher (fach 4 mit Text, prob 4 leer, orga 5 mit Text)
  for (const card of [fach, prob, comp(page, 'orga')]) {
    await expect(card.getByTestId('field-unfold')).toHaveCount(0);
    await expect(card.getByLabel('Begründung')).toBeVisible();
  }
  // Druck: der Knopf fehlt, dafür ein leerer Kasten mit Beschriftung, so hoch wie ein leeres offenes Feld
  const box = komm.getByTestId('field-print');
  await expect(box).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(unfold).toBeHidden();
  await expect(box).toBeVisible();
  await expect(box).toContainText('Begründung');
  const height = async (loc) => (await loc.boundingBox()).height;
  expect(Math.abs((await height(box.locator('textarea'))) - (await height(prob.getByLabel('Begründung'))))).toBeLessThanOrEqual(2);
  await page.emulateMedia({ media: 'screen' });
  await expect(box).toBeHidden();
  await expect(unfold).toBeVisible();

  // Aufklappen: das Textfeld bekommt den Fokus
  await unfold.click();
  const field = komm.getByLabel('Begründung');
  await expect(field).toBeFocused();
  await expect(komm.getByTestId('field-unfold')).toHaveCount(0);
  // Text tippen und wieder löschen: das Feld klappt nicht unter dem Cursor weg und bleibt offen
  await field.fill('Klar und verbindlich');
  await field.fill('');
  await expect(field).toBeFocused();
  await away(page);
  await expect(field).toBeVisible();

  // adapt: eine andere Stufe öffnet sofort, ohne Klick und ohne den Fokus von der Stufe zu nehmen; zurück auf 3 bleibt es offen
  await level(adapt, 4).click();
  await expect(adapt.getByLabel('Begründung')).toBeVisible();
  await expect(adapt.getByTestId('field-unfold')).toHaveCount(0);
  await expect(level(adapt, 4)).toBeFocused();
  await level(adapt, 3).click();
  await expect(level(adapt, 3)).toHaveAttribute('aria-pressed', 'true');
  await expect(adapt.getByLabel('Begründung')).toBeVisible();
  await expect(adapt.getByTestId('field-unfold')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  // nichts gespeichert
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('T11 U17: weicht die Selbsteinschätzung um 2 oder mehr ab, bleibt die Begründung bei Stufe 3 offen; ohne Selbsteinschätzung eingeklappt', async ({ page, guard }) => {
  const self = await readDoc('teamAppraisals/ap-clara-self');
  await patchDoc('teamAppraisals/ap-clara-self', { selfCoreScores: { ...self.selfCoreScores, komm: 5, adapt: 4 } });
  const before = await snapshot();
  await openReview(page);
  const komm = comp(page, 'komm'), adapt = comp(page, 'adapt');
  await expect(komm.getByTestId('legend-self')).toHaveText('Selbsteinschätzung: 5');
  // komm: Stufe 3, Selbsteinschätzung 5 (Abweichung 2): offen, damit die Abweichung begründet werden kann
  await expect(komm.getByTestId('deviation')).toBeVisible();
  await expect(komm.getByLabel('Begründung')).toBeVisible();
  await expect(komm.getByTestId('field-unfold')).toHaveCount(0);
  // adapt: Stufe 3, Selbsteinschätzung 4 (Abweichung 1): eingeklappt
  await expect(adapt.getByTestId('legend-self')).toHaveText('Selbsteinschätzung: 4');
  await expect(adapt.getByTestId('deviation')).toHaveCount(0);
  await expect(adapt.getByTestId('field-unfold')).toBeVisible();

  // David: Selbstreflexion nur als Entwurf, also keine Selbsteinschätzung und keine Abweichung. Alle Stufen stehen auf 3,
  // alle Begründungen sind leer: alle zehn eingeklappt (Kern und Führung)
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const sec = page.getByTestId('sec-comps');
  await expect(sec.getByTestId('comp-card')).toHaveCount(10, { timeout: 20000 });
  await expect(sec.getByTestId('legend-self')).toHaveCount(0);
  await expect(sec.getByTestId('field-unfold')).toHaveCount(10);
  // Nachbesserung K9: Die zehn Knöpfe lassen sich in Knopflisten von Vorlesern unterscheiden (Name nennt die Kompetenz)
  const unfoldNames = await sec.getByTestId('field-unfold').allTextContents();
  expect(new Set(unfoldNames).size).toBe(10);
  for (const n of unfoldNames) expect(n).toMatch(/^Begründung hinzufügen: \S/);
  await expect(sec.getByLabel(/Begründung/)).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('T11 U17: die Selbstreflexion bleibt, wie sie ist; das Feld „Kommentar“ steht auch bei Stufe 3 offen', async ({ page, guard }) => {
  await account(DAVID);
  const before = await snapshot();
  await openSelf(page, DAVID);
  const komm = selfComp(page, 'komm');
  await expect(level(komm, 3)).toHaveAttribute('aria-pressed', 'true');
  await expect(komm.getByLabel('Kommentar')).toBeVisible();
  await expect(komm.getByLabel('Kommentar')).toHaveValue('');
  await expect(page.getByTestId('self-core').getByTestId('field-unfold')).toHaveCount(0);
  await expect(page.getByTestId('self-state')).toHaveText('');
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Nachbesserung K9: Am Handy gilt dieselbe Regel wie am Rechner. Bisher klappte dort jedes leere Feld ein, jetzt nur bei
// Stufe 3 ohne große Abweichung; eine andere Stufe öffnet das Feld auch am Handy. Der Knopf steht nicht im Druck, dort
// steht der leere Kasten.
test.describe('T11 U17 Handy', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('T11 U17 Handy: Stufe 3 eingeklappt mit Tippfläche von 44 px, andere Stufe offen, im Druck statt des Knopfs ein leerer Kasten', async ({ page, guard }) => {
    const before = await snapshot();
    await login(page, USERS.managerA);
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
    await page.getByTestId('step-open').click();
    await page.getByTestId('step-list').getByRole('button').nth(2).click();
    await expect(page.getByTestId('step-count')).toHaveText('Schritt 3 von 6');
    const komm = comp(page, 'komm'), prob = comp(page, 'prob'), adapt = comp(page, 'adapt');
    // komm (Stufe 3, leer, Selbsteinschätzung 3): eingeklappt, Tippfläche mindestens 44 px
    const unfold = komm.getByTestId('field-unfold');
    await expect(unfold).toHaveAccessibleName(/^Begründung hinzufügen ?: Kommunikation & Zusammenarbeit$/);
    expect((await unfold.boundingBox()).height).toBeGreaterThanOrEqual(44);
    // prob (Stufe 4, leer): offen wie am Rechner; fach mit Text: offen
    await expect(prob.getByTestId('field-unfold')).toHaveCount(0);
    await expect(prob.getByLabel('Begründung')).toBeVisible();
    await expect(prob.getByLabel('Begründung')).toHaveValue('');
    await expect(comp(page, 'fach').getByLabel('Begründung')).toHaveValue('Sehr sicher');
    await page.emulateMedia({ media: 'print' });
    await expect(unfold).toBeHidden();
    await expect(komm.getByTestId('field-print')).toBeVisible();
    await expect(prob.getByTestId('field-print')).toHaveCount(0);
    await page.emulateMedia({ media: 'screen' });
    // Antippen klappt auf, das Textfeld bekommt den Fokus
    await unfold.click();
    await expect(komm.getByLabel('Begründung')).toBeFocused();
    // adapt: Stufe 5 öffnet das Feld sofort, ohne Antippen von „Begründung hinzufügen“
    await expect(adapt.getByTestId('field-unfold')).toBeVisible();
    await level(adapt, 5).click();
    await expect(adapt.getByTestId('field-unfold')).toHaveCount(0);
    await expect(adapt.getByLabel('Begründung')).toBeVisible();
    await expect(level(adapt, 5)).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect(await snapshot()).toBe(before);
    expect(guard.errors).toEqual([]);
  });
});
