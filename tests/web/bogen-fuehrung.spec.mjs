// Neue App: Führung durch Selbstreflexion und Beurteilung (03.12.2026, Auftrag des Auftraggebers).
// Rechner: Inhaltsverzeichnis neben dem Bogen. Handy: ein Schritt je Bildschirm mit einer Hauptaktion.
// Das Ergebnis zeigt erst eine Zahl, wenn etwas eingeschätzt ist.
import { test, expect, seed, USERS, login, readDoc, axe } from './helpers.mjs';
import { YEAR, NEXT_YEAR, listDocs, setDoc } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const open = (page) => page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);

test('Rechner: Inhaltsverzeichnis springt zum Abschnitt; Ergebnis erst nach einer Einschätzung', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await open(page);
  const outline = page.getByTestId('flow-outline');
  await expect(outline.getByRole('button')).toHaveCount(6, { timeout: 20000 });
  // Zielvereinbarung und Vorjahr kommen kurz nach dem Bogen und schieben die Abschnitte nach unten. Erst danach springen,
  // sonst landet der Klick zu hoch und der Test misst das Nachladen statt des Sprungs.
  await expect(page.getByTestId('take-goals')).toBeVisible({ timeout: 20000 });
  let height = 0;
  await expect.poll(async () => { const h = await page.evaluate(() => document.documentElement.scrollHeight); const same = h === height; height = h; return same; }, { intervals: [500] }).toBe(true);
  await outline.getByRole('button', { name: 'Kompetenzen' }).click();
  await expect(page.getByTestId('comp-core')).toBeInViewport();
  await expect(outline.getByRole('button', { name: 'Kompetenzen' })).toHaveAttribute('aria-current', 'step');
  // Schritt für Schritt: derselbe Klick wechselt den Schritt
  await page.getByTestId('step-flow').getByRole('button', { name: 'Schritt für Schritt' }).click();
  await outline.getByRole('button', { name: 'Ziele' }).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 2 von 6');
  await expect(page.getByTestId('goal-rows')).toBeVisible();
  expect((await readDoc('teamAppraisals/ap-david-draft')).status).toBe('draft'); // nichts gespeichert
  expect(guard.errors).toEqual([]);
});

test('Handy: ein Schritt je Bildschirm, „Weiter“ als Hauptaktion, alle Aktionen bleiben erreichbar', async ({ page, guard }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await open(page);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await expect(page.getByTestId('tab-bar')).toHaveCount(0); // im Bogen keine zweite Leiste
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 2 von 6');
  await page.getByRole('button', { name: 'Weitere Aktionen' }).click();
  for (const name of ['Entwurf speichern', 'Abschließen', 'Schließen']) await expect(page.getByRole('menuitem', { name, exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  // Liste aller Schritte: direkt zum letzten, dort ist „Abschließen“ die Hauptaktion
  await page.getByTestId('step-open').click();
  await page.getByTestId('step-list').getByRole('button').nth(5).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 6 von 6');
  await expect(page.getByTestId('form-bar').getByRole('button', { name: 'Abschließen', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(guard.errors).toEqual([]);
});

// U04: Strg/⌘+S löst „Entwurf speichern“ aus (derselbe Handler wie der Knopf), aber nur bei ungespeicherten Eingaben.
// Der Stand neben den Knöpfen steht in einer ständig vorhandenen Live-Region; „Gespeichert“ sagt die Meldung an.
test('Strg+S speichert den Entwurf wie der Knopf, ohne Änderung passiert nichts; der Stand wird angesagt', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await open(page);
  const bar = page.getByTestId('form-bar');
  const field = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(field).toBeVisible({ timeout: 20000 });
  const button = bar.getByRole('button', { name: 'Entwurf speichern', exact: true });
  await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+S Meta+S');
  await expect(button).toHaveAttribute('title', 'Entwurf speichern (Strg S)');
  await expect(bar.locator('kbd')).toHaveText('Strg S');
  await expect(bar.locator('kbd')).toBeVisible(); // U24: mit Maus und Tastatur bleibt der Hinweis sichtbar
  await expect(bar.locator('kbd')).toHaveAttribute('aria-hidden', 'true');
  // Die Live-Region steht schon da, bevor es etwas anzusagen gibt
  const live = bar.getByRole('status');
  await expect(live).toHaveText('');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);

  // Gegenprobe: ohne Änderung speichert das Kürzel nichts
  const seeded = (await readDoc('teamAppraisals/ap-david-draft')).updatedAt;
  await field.focus();
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(1000);
  await expect(page.getByTestId('form-saved')).toHaveCount(0);
  expect((await readDoc('teamAppraisals/ap-david-draft')).updatedAt).toBe(seeded);

  // Geändert: Der Stand erscheint in der Live-Region, Strg+S speichert den Entwurf
  await field.fill('Ruhig und klar im Schichtwechsel');
  await expect(page.getByTestId('form-dirty')).toBeVisible();
  await expect(live).toHaveText('Nicht gespeicherte Änderungen');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Control+s');
  await expect(page.getByTestId('form-saved')).toBeVisible({ timeout: 15000 }); // das Fenster „Als Entwurf gespeichert“ schließt der Helfer
  await expect(page.getByTestId('draft-info')).toHaveCount(0);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  await expect(live).toHaveText(''); // „Gespeichert“ steht außerhalb der Live-Region (die Meldung sagt es schon an)
  const saved = await readDoc('teamAppraisals/ap-david-draft');
  expect([saved.status, saved.formData.strengths1]).toEqual(['draft', 'Ruhig und klar im Schichtwechsel']);
  expect(saved.updatedAt).not.toBe(seeded);

  // Gespeichert und nichts geändert: ein weiteres Strg+S schreibt nicht noch einmal
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(1000);
  expect((await readDoc('teamAppraisals/ap-david-draft')).updatedAt).toBe(saved.updatedAt);
  expect(guard.errors).toEqual([]);
});

// U24: Der Kürzel-Hinweis neben „Entwurf speichern“ folgt dem Gerät wie bei der Suche (U13): am Mac „⌘S“, auf
// Touch-Geräten kein Hinweis. Das Kürzel selbst bleibt Strg+S und ⌘+S (aria-keyshortcuts unverändert).
test.describe('Kürzel-Hinweis am Mac', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' });
  test('Mac: neben „Entwurf speichern“ steht ⌘S, auch im title', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await open(page);
    const bar = page.getByTestId('form-bar');
    const button = bar.getByRole('button', { name: 'Entwurf speichern', exact: true });
    await expect(button).toBeVisible({ timeout: 20000 });
    await expect(bar.locator('kbd')).toHaveText('⌘S');
    await expect(bar.locator('kbd')).toBeVisible();
    await expect(button).toHaveAttribute('title', 'Entwurf speichern (⌘S)');
    await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+S Meta+S');
    expect(await axe(page)).toEqual([]);
    expect((await readDoc('teamAppraisals/ap-david-draft')).status).toBe('draft'); // nichts gespeichert
    expect(guard.errors).toEqual([]);
  });
});

test.describe('Kürzel-Hinweis auf Touch-Geräten', () => {
  test.use({ viewport: { width: 1024, height: 1366 }, hasTouch: true, isMobile: true });
  test('Tablet mit Touch: kein Kürzel-Hinweis neben „Entwurf speichern“, der Knopf bleibt', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await open(page);
    const bar = page.getByTestId('form-bar');
    const button = bar.getByRole('button', { name: 'Entwurf speichern', exact: true });
    await expect(button).toBeVisible({ timeout: 20000 });
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    await expect(bar.locator('kbd')).toHaveCount(1);
    await expect(bar.locator('kbd')).toBeHidden();
    await expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+S Meta+S');
    expect(guard.errors).toEqual([]);
  });
});

// U16: Schrittleiste, Liste „Alle Schritte“ und Gliederung zeigen „noch offen“. Die Markierung kommt nur aus den
// vorhandenen Prüfungen (Abschluss-Dialog), nicht aus einer eigenen Regel. Kein Live-Bereich, „Schritt N von 6“ bleibt.
const selfIds = async () => (await listDocs('teamAppraisals')).filter((d) => /^self/.test(d.fields.type?.stringValue || '')).map((d) => d.name.split('/').pop()).sort();

test('Selbstreflexion: offene Abschnitte sind markiert, nach der Eingabe ist die Markierung weg, gespeichert wird nichts', async ({ page, guard }) => {
  const before = await selfIds();
  await login(page, USERS.managerB); // ohne Mitarbeiter-Eintrag: frischer Bogen, die Adresse der Führungskraft fehlt
  await page.goto('/ich/selbstreflexion');
  const outline = page.getByTestId('flow-outline');
  await expect(outline.getByRole('button')).toHaveCount(6, { timeout: 20000 });
  const strengths = outline.getByRole('button', { name: 'Stärken und Entwicklungsfelder' });
  await expect(strengths).toContainText('noch offen');
  await expect(strengths).toHaveAccessibleName(/^Stärken und Entwicklungsfelder\s*\(noch offen\)$/);
  await expect(outline.getByTestId('open-mark')).toHaveCount(6);
  await expect(outline.getByTestId('outline-open')).toHaveText('Noch offen: 6 Abschnitte');
  await expect(outline.getByTestId('outline-open')).not.toHaveAttribute('role'); // schlichter Text, kein Live-Bereich

  // Ein Abschnitt ist erst erledigt, wenn alles erfüllt ist, was der Abschluss-Dialog dort prüft
  const sec = page.getByTestId('sec-strengths');
  await sec.getByRole('textbox', { name: 'Entwicklungsfeld 1' }).fill('Präsentieren');
  await sec.getByRole('textbox', { name: 'Maßnahme', exact: true }).fill('Rhetorik-Kurs');
  await expect(strengths).toContainText('noch offen'); // die Stärken fehlen noch
  await sec.getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Planung');
  await expect(strengths).not.toContainText('noch offen');
  await expect(strengths.getByTestId('open-mark')).toHaveCount(0);
  await expect(strengths).toHaveAccessibleName('Stärken und Entwicklungsfelder');
  await expect(outline.getByTestId('outline-open')).toHaveText('Noch offen: 5 Abschnitte');
  expect(await selfIds()).toEqual(before); // reine Anzeige: nichts gespeichert

  // Schritt für Schritt: dieselbe Markierung in der Schrittleiste; die Zählung nennt weiter nur die Position
  await page.getByTestId('step-flow').getByRole('button', { name: 'Schritt für Schritt' }).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6');
  const bar = page.getByTestId('step-flow').getByRole('list', { name: 'Ansicht des Bogens' });
  await expect(bar.getByRole('button', { name: /Feedback/ })).toContainText('noch offen');
  await expect(bar.getByRole('button', { name: /Stärken/ })).not.toContainText('noch offen');
  expect(await axe(page)).toEqual([]);

  // Handy: auch die Liste „Alle Schritte“ zeigt, was noch offen ist
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId('step-open').click();
  const list = page.getByTestId('step-list');
  await expect(list.getByRole('button')).toHaveCount(6);
  await expect(list.getByRole('button', { name: /Karriere und Wünsche/ })).toContainText('noch offen');
  await expect(list.getByRole('button', { name: /Stärken/ })).not.toContainText('noch offen');
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test.describe('Markierung im Lesemodus', () => {
  test.use({ readMode: 'keep' }); // „Bearbeiten“ klickt hier der Test selbst
  test('Beurteilung: „noch offen“ nur an Abschnitten mit Abschluss-Prüfung, im Lesemodus keine Markierung', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    await open(page); // Entwurf: Ziel ohne Erreichung, keine Maßnahme
    const outline = page.getByTestId('flow-outline');
    await expect(outline.getByRole('button')).toHaveCount(6, { timeout: 20000 });
    await expect(outline.getByRole('button', { name: 'Ziele' })).toContainText('noch offen');
    await expect(outline.getByRole('button', { name: 'Stärken und Entwicklung' })).toContainText('noch offen');
    await expect(outline.getByRole('button', { name: 'Kompetenzen' })).not.toContainText('noch offen'); // ohne Prüfung neutral
    await expect(outline.getByTestId('open-mark')).toHaveCount(2);
    expect((await readDoc('teamAppraisals/ap-david-draft')).status).toBe('draft'); // nichts gespeichert

    // Abgeschlossen: Lesemodus ohne Markierung; nach „Bearbeiten“ folgt sie wieder der Abschluss-Prüfung (nichts gespeichert)
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
    await expect(page.getByTestId('form-readonly')).toBeVisible({ timeout: 20000 });
    await expect(outline.getByRole('button')).toHaveCount(6);
    await expect(outline.getByTestId('open-mark')).toHaveCount(0);
    await expect(outline.getByTestId('outline-open')).toHaveCount(0);
    await page.getByTestId('form-edit').click();
    await expect(page.getByTestId('form-readonly')).toHaveCount(0);
    await expect(outline.getByTestId('open-mark')).toHaveCount(0); // vollständig: nichts offen
    await page.getByTestId('sec-strengths').getByRole('textbox', { name: 'Maßnahme', exact: true }).fill('');
    await expect(outline.getByRole('button', { name: 'Stärken und Entwicklung' })).toContainText('noch offen'); // keine Maßnahme mehr
    await expect(outline.getByTestId('open-mark')).toHaveCount(1);
    expect((await readDoc('teamAppraisals/ap-clara-review')).status).toBe('completed');
    expect(guard.errors).toEqual([]);
  });
});

// N2b: „noch offen“ steht nur in Bögen, die sich bearbeiten lassen (wie bisher im Lesemodus der Beurteilung): nicht im
// gesperrten Jahr und nicht in der Leseprobe. Eine Sperre wirkt sofort, ohne Neuladen. Reine Anzeige, gespeichert wird nichts.
const lockYear = (year) => setDoc('cycleLocks/' + year, { year, closed: true, closedAt: `${YEAR}-11-30T08:00:00.000Z`, closedBy: USERS.hr.email });
const appraisals = async () => JSON.stringify(await listDocs('teamAppraisals'));

test('Gesperrtes Jahr: Zielvereinbarung und Beurteilung zeigen keine Markierung „noch offen“', async ({ page, guard }) => {
  const before = await appraisals();
  await login(page, USERS.managerA);
  // Zielvereinbarung (neu, für das Folgejahr): Ziele und Entwicklungsziele fehlen noch
  await page.goto(`/team/ziele?m=tm-david&jahr=${NEXT_YEAR}`);
  const flow = page.getByTestId('step-flow');
  await flow.getByRole('button', { name: 'Schritt für Schritt' }).click({ timeout: 20000 });
  const bar = flow.getByRole('list', { name: 'Ansicht des Bogens' });
  await expect(bar.getByRole('button')).toHaveCount(3);
  await expect(bar.getByTestId('open-mark')).toHaveCount(2);
  await lockYear(NEXT_YEAR);
  await expect(page.getByTestId('year-locked')).toContainText(`Das Jahr ${NEXT_YEAR} ist abgeschlossen`, { timeout: 15000 });
  await expect(bar.getByRole('button')).toHaveCount(3); // die Schritte bleiben, nur die Markierung entfällt
  await expect(bar.getByTestId('open-mark')).toHaveCount(0);
  await expect(bar).not.toContainText('noch offen');
  expect(await axe(page)).toEqual([]);

  // Beurteilung (Entwurf): vor der Sperre markiert, im gesperrten Jahr nicht mehr, auch nicht in der Gliederung
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const outline = page.getByTestId('flow-outline');
  await expect(outline.getByRole('button')).toHaveCount(6, { timeout: 20000 });
  await expect(outline.getByTestId('open-mark')).toHaveCount(2);
  await lockYear(YEAR);
  await expect(page.getByTestId('year-locked')).toContainText(`Das Jahr ${YEAR} ist abgeschlossen`, { timeout: 15000 });
  await expect(outline.getByTestId('open-mark')).toHaveCount(0);
  await expect(outline.getByTestId('outline-open')).toHaveCount(0);
  await expect(flow.getByTestId('open-mark')).toHaveCount(0);
  expect(await appraisals()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Selbstreflexion: in der Leseprobe und im gesperrten Jahr keine Markierung „noch offen“', async ({ page, guard }) => {
  const before = await selfIds();
  await login(page, USERS.managerB); // frischer Bogen, sechs Abschnitte offen
  await page.goto('/ich/selbstreflexion');
  const outline = page.getByTestId('flow-outline');
  await expect(outline.getByRole('button')).toHaveCount(6, { timeout: 20000 });
  await expect(outline.getByTestId('open-mark')).toHaveCount(6);
  // Leseprobe: nichts lässt sich speichern, also auch nichts als offen markieren
  await page.evaluate(() => window.sessionStorage.setItem('nw_web_readonly', '1'));
  await page.reload();
  await expect(outline.getByRole('button')).toHaveCount(6, { timeout: 20000 });
  await expect(outline.getByTestId('open-mark')).toHaveCount(0);
  await expect(outline.getByTestId('outline-open')).toHaveCount(0);
  await page.evaluate(() => window.sessionStorage.removeItem('nw_web_readonly'));
  await page.reload();
  await expect(outline.getByTestId('open-mark')).toHaveCount(6, { timeout: 20000 });
  // Gesperrtes Jahr: die Markierung entfällt, sobald die Sperre da ist
  await lockYear(YEAR);
  await expect(page.getByTestId('year-locked')).toContainText(`Das Jahr ${YEAR} ist abgeschlossen`, { timeout: 15000 });
  await expect(outline.getByTestId('open-mark')).toHaveCount(0);
  await expect(outline.getByRole('button', { name: 'Stärken und Entwicklungsfelder' })).toHaveAccessibleName('Stärken und Entwicklungsfelder');
  expect(await axe(page)).toEqual([]);
  expect(await selfIds()).toEqual(before);
  expect(guard.errors).toEqual([]);
});

test('Leseprobe: Zielvereinbarung und Beurteilung zeigen keine Markierung „noch offen“', async ({ page, guard }) => {
  await page.addInitScript(() => window.sessionStorage.setItem('nw_web_readonly', '1'));
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const outline = page.getByTestId('flow-outline');
  await expect(outline.getByRole('button')).toHaveCount(6, { timeout: 20000 });
  await expect(page.getByTestId('sec-strengths')).toBeVisible();
  await expect(outline.getByTestId('open-mark')).toHaveCount(0);
  await page.goto(`/team/ziele?m=tm-david&jahr=${NEXT_YEAR}`);
  const flow = page.getByTestId('step-flow');
  await flow.getByRole('button', { name: 'Schritt für Schritt' }).click({ timeout: 20000 });
  await expect(flow.getByRole('list', { name: 'Ansicht des Bogens' }).getByRole('button')).toHaveCount(3);
  await expect(flow.getByTestId('open-mark')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});
