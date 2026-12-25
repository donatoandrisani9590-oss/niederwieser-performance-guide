// Neue App: Hilfen im Beurteilungsbogen. Stufen-Erklärung je Kompetenz, Selbstreflexion daneben, Blick ins Vorjahr.
// Alles nur Anzeige: Beim Ansehen wird nichts geschrieben.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
async function openReview(page) {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-clara"] [data-col="review"]').getByRole('link').click();
  await expect(page).toHaveURL(/id=ap-clara-review$/);
  await expect(page.getByTestId('context-bar')).toBeVisible({ timeout: 15000 });
}

test('Stufen erklärt: Beschreibung beim Überfahren und mit der Tastatur; alle Stufen aufklappen und per Klick wählen', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  const fach = page.locator('[data-comp="fach"]');
  // Überfahren zeigt die Beschreibung der Stufe, ohne etwas zu wählen
  await fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 2' }).hover();
  await expect(fach.getByTestId('level-tip')).toContainText('Verbesserungsbedarf');
  await expect(fach.getByTestId('level-tip')).toContainText('Klick wählt diese Stufe');
  await expect(fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 4' })).toHaveAttribute('aria-pressed', 'true');
  // in mehreren Schritten wegfahren, wie eine echte Maus (die Beschreibung bleibt offen, solange man zu ihr hinüberfährt)
  await page.mouse.move(5, 5, { steps: 8 });
  await expect(fach.getByTestId('level-tip')).toHaveCount(0);
  // Tastatur: Fokus zeigt dieselbe Beschreibung
  await fach.getByTestId('guide-toggle').focus();
  await page.keyboard.press('Tab');
  await expect(fach.getByTestId('level-tip')).toContainText('Erfüllt nicht');
  await page.keyboard.press('Escape');
  await expect(fach.getByTestId('level-tip')).toHaveCount(0);
  // Legende: Selbsteinschätzung und Vorjahr stehen an der Stufenwahl. Kompetenz-Karte K4 (Test angepasst): Die Vorjahresstufe
  // steht immer da (Entscheidung des Auftraggebers vom 08.12.2026); der Knopf im Abschnitt klappt nur die Begründungen auf
  await expect(fach.getByTestId('level-legend')).toContainText('Selbsteinschätzung: 4');
  await expect(fach.getByTestId('level-legend')).toContainText('Beurteilung Vorjahr: 4');
  await page.getByTestId('sec-comps').getByTestId('hint-prev').click();
  await expect(fach.getByTestId('level-legend')).toContainText('Vorjahr: 4');
  // Alle Stufen vergleichen und eine wählen
  await fach.getByTestId('guide-toggle').click();
  const guide = fach.getByTestId('level-guide');
  await expect(guide).toContainText('Bewertet spezifisches Fachwissen');
  await expect(guide.getByRole('button', { name: 'Stufe 4 wählen' })).toHaveAttribute('aria-pressed', 'true');
  await guide.getByRole('button', { name: 'Stufe 3 wählen' }).click();
  await expect(fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 3' })).toHaveAttribute('aria-pressed', 'true');
  await expect(fach.getByTestId('anchor')).toContainText('Baseline');
  // Leitfaden Produktion zeigt die andere Beschreibung
  await guide.getByRole('button', { name: 'Produktion und Logistik' }).click();
  await expect(guide).not.toContainText('Bewertet spezifisches Fachwissen');
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Kompetenz-Karte K3, Nachbesserung: In schmalen Spalten (neben der Selbstreflexion, am Handy) liefen in „Stufen erklärt“
// die Leitfaden-Wahl und lange Wörter der Stufen seitlich aus der Kompetenz. Jetzt stehen die beiden Leitfäden dort
// untereinander, und ein zu langes Wort wird geteilt, in jeder Sprache.
test('Stufen erklärt in schmaler Spalte: Leitfaden-Wahl und Stufen bleiben in der Kompetenz (neben der Selbstreflexion und am Handy, de/it/en)', async ({ page, guard }) => {
  const before = await snapshot();
  await page.setViewportSize({ width: 1280, height: 900 });
  await openReview(page);
  await page.getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
  await expect(page.getByTestId('self-peek')).toBeVisible();
  const fach = page.locator('[data-comp="fach"]');
  await fach.getByTestId('guide-toggle').click();
  // Überstand in px (0 = passt): Kompetenz, Leitfaden-Wahl im Panel, Text in jedem Knopf (Breite und Höhe)
  const overflow = () => fach.evaluate((li) => {
    const guide = li.querySelector('[data-testid="level-guide"]');
    const seg = guide.querySelector('[role="group"]');
    const g = guide.getBoundingClientRect(), s = seg.getBoundingClientRect();
    const out = (a, b) => Math.max(0, Math.ceil(a - b - 0.5));
    return {
      li: Math.max(0, li.scrollWidth - li.clientWidth),
      seg: out(s.right, g.right) + out(g.left, s.left),
      btns: [...seg.querySelectorAll('button')].map((b) => {
        const r = document.createRange(); r.selectNodeContents(b);
        const t = r.getBoundingClientRect(), k = b.getBoundingClientRect();
        return out(t.right, k.right) + out(k.left, t.left) + out(t.bottom, k.bottom) + out(k.top, t.top);
      }),
    };
  });
  const fits = { li: 0, seg: 0, btns: [0, 0] };
  // Sprache, Name der Leitfaden-Wahl, Knopf der Sprachwahl vorher
  const langs = [['Deutsch', 'Leitfaden'], ['Italiano', 'Guida', 'Sprache: Deutsch'], ['English', 'Guide', 'Lingua: Italiano']];
  const sets = (name) => fach.getByTestId('level-guide').getByRole('group', { name, exact: true });
  for (const [lang, set, from] of langs) {
    if (from) {
      const sw = page.getByTestId('lang-switch').filter({ visible: true }).first();
      await sw.getByRole('button', { name: from }).click();
      await sw.getByRole('menuitemradio', { name: lang }).click();
    }
    await expect(page.getByTestId('self-peek')).toBeVisible();
    await expect(sets(set)).toBeVisible();
    expect(await overflow(), `neben der Selbstreflexion, ${lang}`).toEqual(fits);
  }
  // Wahl des Leitfadens geht weiter (Englisch: längste Beschriftungen)
  await fach.getByTestId('level-guide').getByRole('button', { name: 'Production and logistics' }).click();
  await expect(fach.getByTestId('level-guide').getByRole('button', { name: 'Production and logistics' })).toHaveAttribute('aria-pressed', 'true');
  expect(await axe(page)).toEqual([]);
  // Handy (die Sprache bleibt gemerkt): Schritt Kompetenzen, gleiche Prüfung
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('step-open')).toBeVisible({ timeout: 20000 });
  await page.getByTestId('step-open').click();
  await page.getByTestId('step-list').getByRole('button').nth(2).click();
  await fach.getByTestId('guide-toggle').click();
  await expect(sets('Guide')).toBeVisible();
  expect(await overflow(), 'Handy, English').toEqual(fits);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Selbstreflexion danebenlegen und Vorjahr je Feld: nur Anzeige, abschaltbar, am Handy ohne Querlauf', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  // Selbstreflexion als Leiste daneben; der Bogen bleibt bedienbar
  await page.getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
  const peek = page.getByTestId('self-peek');
  await expect(peek).toContainText('Abgeschickt am');
  await expect(peek).toContainText('Lieferantenbasis erweitern');
  await expect(peek).toContainText('105 %');
  await expect(peek).toContainText('Ich kenne mich gut aus');
  await expect(peek).toContainText('Verhandeln unter Zeitdruck');
  await expect(peek).toContainText('Mehr Verantwortung im Einkauf');
  await page.keyboard.press('Escape');
  await expect(peek).toHaveCount(0);
  // An den Feldern: Selbstsicht und Vorjahr. Hinweise je Abschnitt sind beim Öffnen aus (Wunsch des Auftraggebers vom 07.12.2026), die Schalter oben blenden alle Abschnitte auf einmal ein
  const strengths = page.getByTestId('sec-strengths');
  const bar = page.getByTestId('context-bar');
  for (const id of ['self-goal', 'self-goals', 'self-strength', 'last-year', 'last-measures', 'last-comp']) await expect(page.getByTestId(id)).toHaveCount(0);
  await bar.getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await bar.getByText('Selbstreflexion im Bogen einblenden').click();
  // UX U12 (Test angepasst): die Selbsteinschätzung steht direkt am gleichen Ziel, die Liste darunter nur für Ziele ohne Gegenstück
  await expect(page.getByTestId('self-goal')).toHaveText(['Selbsteinschätzung: 105 %']);
  await expect(page.getByTestId('self-goals')).toHaveCount(0);
  await expect(strengths.getByTestId('self-strength')).toContainText('Verhandeln unter Zeitdruck');
  await expect(strengths.getByTestId('self-development')).toContainText('Englisch in Verhandlungen');
  await expect(strengths.getByTestId('last-year').first()).toContainText(`Beurteilung ${PREV_YEAR}`);
  await expect(strengths.getByTestId('last-year').first()).toContainText('Marktkenntnis');
  await expect(strengths.getByTestId('last-measures')).toContainText('Verhandlungstraining');
  await expect(strengths.getByTestId('last-measures')).toContainText('Offen');
  await expect(page.locator('[data-comp="fach"]').getByTestId('last-comp')).toContainText(`Beurteilung ${PREV_YEAR}: Stufe 4`);
  await expect(page.locator('[data-comp="fach"]').getByTestId('last-comp')).toContainText('Kennt die Warengruppen sehr gut');
  await expect(page.getByTestId('sec-career')).toContainText('Projektleitung übernehmen');
  // Abschalten blendet das Vorjahr aus, die Selbstsicht bleibt
  await bar.getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await expect(strengths.getByTestId('last-measures')).toHaveCount(0);
  await expect(strengths.getByTestId('self-strength')).toBeVisible();
  // Handy
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
  await expect(page.getByTestId('self-peek')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// Hinweise je Abschnitt (Wunsch des Auftraggebers vom 07.12.2026): Vorjahr und Selbstreflexion lassen sich in jedem Kasten
// ein- und ausblenden, ohne nach oben zu müssen. Beim Öffnen ist alles aus. Nur Anzeige: Der Bogen gilt nicht als geändert.
test('Hinweise je Abschnitt: Knöpfe nur, wo es etwas gibt; je Abschnitt ein- und ausblenden, der Schalter oben für alle; nichts wird gespeichert', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  const sec = (id) => page.getByTestId(id);
  const bar = page.getByTestId('context-bar');
  const prevAll = bar.getByRole('checkbox', { name: `Vorjahr ${PREV_YEAR} einblenden` });
  const selfAll = bar.getByRole('checkbox', { name: 'Selbstreflexion im Bogen einblenden' });
  // beim Öffnen ist alles aus
  await expect(prevAll).not.toBeChecked();
  await expect(selfAll).not.toBeChecked();
  for (const id of ['self-goal', 'self-goals', 'self-rating', 'self-strength', 'self-development', 'self-wish', 'last-year', 'last-comp', 'last-measures', 'last-career']) await expect(page.getByTestId(id)).toHaveCount(0);
  // Knöpfe nur dort, wo es etwas zu zeigen gibt
  await expect(sec('sec-talk').getByTestId('section-tools')).toHaveCount(0);
  await expect(sec('sec-feedback').getByTestId('section-tools')).toHaveCount(0); // UX U5: Claras Selbstreflexion hat keine Feedback-Antworten (mit Antworten: feedback-selbst.spec.mjs)
  await expect(sec('sec-goals').getByTestId('hint-prev')).toHaveCount(0); // die Beurteilung des Vorjahres zeigt an den Zielen nichts
  await expect(sec('sec-goals').getByTestId('hint-self')).toHaveText('Selbstreflexion');
  for (const id of ['sec-comps', 'sec-strengths', 'sec-career']) {
    await expect(sec(id).getByTestId('hint-prev')).toHaveText(`Vorjahr ${PREV_YEAR}`);
    await expect(sec(id).getByTestId('hint-prev')).toHaveAttribute('aria-pressed', 'false');
    await expect(sec(id).getByTestId('hint-self')).toHaveAttribute('aria-pressed', 'false');
  }
  await expect(sec('sec-comps').getByTestId('hint-prev')).toHaveAccessibleName(`Vorjahr ${PREV_YEAR}: Kompetenzen`);
  await expect(sec('sec-comps').getByTestId('hint-prev')).toHaveAttribute('title', 'In diesem Abschnitt einblenden');
  // die Selbsteinschätzung an der Stufenwahl bleibt immer sichtbar
  const fach = page.locator('[data-comp="fach"]');
  await expect(fach.getByTestId('level-legend')).toContainText('Selbsteinschätzung: 4');

  // ein Abschnitt: nur dort erscheint das Vorjahr
  await sec('sec-strengths').getByTestId('hint-prev').click();
  await expect(sec('sec-strengths').getByTestId('hint-prev')).toHaveAttribute('aria-pressed', 'true');
  await expect(sec('sec-strengths').getByTestId('hint-prev')).toHaveAttribute('title', 'In diesem Abschnitt ausblenden');
  await expect(sec('sec-strengths').getByTestId('last-year').first()).toContainText('Marktkenntnis');
  await expect(sec('sec-strengths').getByTestId('last-measures')).toContainText('Verhandlungstraining');
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await expect(sec('sec-career').getByTestId('last-year')).toHaveCount(0);
  await expect(sec('sec-strengths').getByTestId('self-strength')).toHaveCount(0);
  await expect(prevAll).not.toBeChecked();
  // Selbstreflexion nur bei den Zielen, mit der Tastatur
  await sec('sec-goals').getByTestId('hint-self').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('self-goal')).toHaveText(['Selbsteinschätzung: 105 %']);
  await expect(page.getByTestId('self-strength')).toHaveCount(0);
  await expect(page.getByTestId('self-rating')).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(page.getByTestId('self-goal')).toHaveCount(0);
  // die übrigen Abschnitte einzeln einschalten: dann steht auch der Schalter oben auf an
  await sec('sec-comps').getByTestId('hint-prev').click();
  await sec('sec-career').getByTestId('hint-prev').click();
  await expect(prevAll).toBeChecked();
  await expect(fach.getByTestId('last-comp')).toContainText(`Beurteilung ${PREV_YEAR}: Stufe 4`);
  await expect(fach.getByTestId('level-legend')).toContainText('Vorjahr: 4');
  await expect(sec('sec-career')).toContainText('Projektleitung übernehmen');
  await expect(sec('sec-career').getByTestId('last-career')).toBeVisible();
  // der Schalter oben blendet alle Abschnitte auf einmal aus und ein
  await bar.getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(prevAll).not.toBeChecked();
  for (const id of ['last-year', 'last-comp', 'last-measures', 'last-career']) await expect(page.getByTestId(id)).toHaveCount(0);
  // Kompetenz-Karte K4 (Test angepasst): Abschalten blendet nur die Begründungen aus, die Vorjahresstufe bleibt stehen
  await expect(fach.getByTestId('level-legend')).toContainText('Beurteilung Vorjahr: 4');
  for (const id of ['sec-comps', 'sec-strengths', 'sec-career']) await expect(sec(id).getByTestId('hint-prev')).toHaveAttribute('aria-pressed', 'false');
  await bar.getByText('Selbstreflexion im Bogen einblenden').click();
  await expect(selfAll).toBeChecked();
  await expect(page.getByTestId('self-goal')).toBeVisible();
  await expect(fach.getByTestId('self-rating')).toContainText('Ich kenne mich gut aus');
  await expect(sec('sec-strengths').getByTestId('self-strength')).toContainText('Verhandeln unter Zeitdruck');
  await expect(page.getByTestId('self-wish')).toContainText('Mehr Verantwortung im Einkauf');
  for (const id of ['sec-goals', 'sec-comps', 'sec-strengths', 'sec-career']) await expect(sec(id).getByTestId('hint-self')).toHaveAttribute('aria-pressed', 'true');
  // ein einzelner Abschnitt aus: der Schalter oben ist nicht mehr ganz an
  await sec('sec-career').getByTestId('hint-self').click();
  await expect(page.getByTestId('self-wish')).toHaveCount(0);
  await expect(selfAll).not.toBeChecked();
  await expect(page.getByTestId('self-goal')).toBeVisible();
  // nur Anzeige: der Bogen gilt nicht als geändert, gespeichert wird nichts
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  // UX U5: im Druck stehen weder die Knöpfe noch die eingeblendeten Hinweise (Vorjahr und Selbstreflexion), wie im PDF
  await bar.getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await sec('sec-career').getByTestId('hint-self').click();
  await expect(prevAll).toBeChecked();
  await expect(selfAll).toBeChecked();
  const hints = [page.getByTestId('self-goal'), fach.getByTestId('self-rating'), sec('sec-strengths').getByTestId('self-strength').first(),
    page.getByTestId('self-wish'), fach.getByTestId('last-comp'), sec('sec-strengths').getByTestId('last-year').first(), sec('sec-career').getByTestId('last-career')];
  for (const el of hints) await expect(el).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(sec('sec-comps').getByTestId('section-tools')).toBeHidden();
  for (const el of hints) await expect(el).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Hinweise je Abschnitt am Handy: Schritt für Schritt stehen die Knöpfe als eigene Zeile über dem Inhalt, groß genug zum Tippen', async ({ page, guard }) => {
  const before = await snapshot();
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 1 von 6', { timeout: 20000 });
  await page.getByTestId('step-open').click();
  await page.getByTestId('step-list').getByRole('button').nth(2).click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 3 von 6');
  const tools = page.getByTestId('sec-comps').getByTestId('section-tools');
  await expect(tools).toBeVisible();
  for (const kind of ['hint-prev', 'hint-self']) expect((await tools.getByTestId(kind).boundingBox()).height).toBeGreaterThanOrEqual(44);
  await tools.getByTestId('hint-prev').click();
  await expect(page.locator('[data-comp="fach"]').getByTestId('last-comp')).toBeVisible();
  // nächster Schritt: dort ist das Vorjahr weiter aus, die Wahl im vorigen Abschnitt bleibt
  await page.getByTestId('step-next').click();
  await expect(page.getByTestId('step-count')).toHaveText('Schritt 4 von 6');
  await expect(page.getByTestId('sec-strengths').getByTestId('hint-prev')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('sec-strengths').getByTestId('last-year')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await axe(page)).toEqual([]);
  await page.getByTestId('step-open').click();
  await page.getByTestId('step-list').getByRole('button').nth(2).click();
  await expect(page.getByTestId('sec-comps').getByTestId('hint-prev')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-comp="fach"]').getByTestId('last-comp')).toBeVisible();
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Hinweise je Abschnitt: fehlt in einem Abschnitt etwas, gibt es dort keinen Knopf; die Schalter oben zählen nur Abschnitte mit Inhalt', async ({ page, guard }) => {
  // Stärken: weder in der Selbstreflexion noch im Vorjahr etwas eingetragen
  const self = await readDoc('teamAppraisals/ap-clara-self');
  await patchDoc('teamAppraisals/ap-clara-self', { formData: { ...self.formData, strengths1: '', development1: '' } });
  const prev = await readDoc('teamAppraisals/ap-clara-review-prev');
  await patchDoc('teamAppraisals/ap-clara-review-prev', { formData: { ...prev.formData, strengths1: '' }, devPlan: [] });
  const before = await snapshot();
  await openReview(page);
  const sec = (id) => page.getByTestId(id);
  const bar = page.getByTestId('context-bar');
  await expect(sec('sec-strengths').getByTestId('section-tools')).toHaveCount(0);
  for (const id of ['sec-comps', 'sec-career']) for (const kind of ['hint-prev', 'hint-self']) await expect(sec(id).getByTestId(kind)).toBeVisible();
  for (const id of ['sec-comps', 'sec-career']) await sec(id).getByTestId('hint-prev').click();
  await expect(bar.getByRole('checkbox', { name: `Vorjahr ${PREV_YEAR} einblenden` })).toBeChecked();
  for (const id of ['sec-goals', 'sec-comps', 'sec-career']) await sec(id).getByTestId('hint-self').click();
  await expect(bar.getByRole('checkbox', { name: 'Selbstreflexion im Bogen einblenden' })).toBeChecked();
  await expect(sec('sec-strengths').getByTestId('last-year')).toHaveCount(0);
  await expect(sec('sec-strengths').getByTestId('self-strength')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Vereinbarte Entwicklungsziele stehen in der Beurteilung immer da, unabhängig von den Schaltern', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  // Kompetenz-Karte K4 (Test angepasst): Davids Vorjahr hat keine Begründungen, Stärken und Karriere, es gibt also nichts
  // aufzuklappen und damit auch keine Leiste mit den Schaltern oben (die Selbstreflexion ist nur ein Entwurf)
  await expect(page.getByTestId('sec-comps')).toBeVisible({ timeout: 20000 });
  await expect(page.getByTestId('context-bar')).toHaveCount(0);
  const agreed = page.getByTestId('sec-strengths').getByTestId('agreed-dev');
  await expect(agreed).toContainText('Führung');
  await expect(page.getByTestId('sec-strengths').getByTestId('hint-prev')).toHaveCount(0); // im Vorjahr keine Stärken eingetragen
  // UX U4 (Test umgestellt): Davids Vorjahr hat Stufen, aber keine Begründungen. Die Stufe steht deshalb nur als Marke an den
  // Stufenknöpfen und in der Legende; den grauen Kasten mit derselben Stufe noch einmal gibt es nicht mehr.
  // Kompetenz-Karte K4: Marke und Legende stehen immer da, ohne vorher etwas einzuschalten
  const fach = page.locator('[data-comp="fach"]');
  await expect(fach.getByRole('button', { name: /: 4$/ }).getByTestId('last-mark')).toBeVisible();
  await expect(fach.getByTestId('level-legend')).toContainText('Vorjahr: 4');
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await expect(agreed).toBeVisible();
  // UX U5: Die vereinbarten Entwicklungsziele hängen an keinem Schalter und bleiben deshalb auch im Druck.
  // Kompetenz-Karte K4: Die Vorjahresstufe steht nie im Druck, wie im PDF (Entscheidung E5)
  await page.emulateMedia({ media: 'print' });
  await expect(agreed).toBeVisible();
  await expect(fach.getByTestId('last-mark')).toBeHidden();
  await expect(fach.getByTestId('legend-last')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(agreed).toContainText('Führung');
  expect(guard.errors).toEqual([]);
});

// UX U4: Die Vorjahresstufe steht an jeder Kompetenz als Marke an den Stufenknöpfen. Den grauen Kasten darunter gibt es nur,
// wenn im Vorjahr eine Begründung eingetragen war (wie in der Selbstreflexion); sonst stünde dort nur dieselbe Stufe noch einmal.
test('Vorjahr bei den Kompetenzen: die Marke an jeder Kompetenz, der Kasten nur mit Begründung aus dem Vorjahr', async ({ page, guard }) => {
  // komm: im Vorjahr nur Leerzeichen als Begründung, das zählt wie keine
  const prev = await readDoc('teamAppraisals/ap-clara-review-prev');
  await patchDoc('teamAppraisals/ap-clara-review-prev', { coreComments: { ...prev.coreComments, komm: '   ' } });
  const before = await snapshot();
  await openReview(page);
  const comp = (id) => page.getByTestId('comp-core').locator(`[data-comp="${id}"]`);
  // Kompetenz-Karte K4 (Test angepasst): die Marke steht immer da (Clara ohne Führung: fünf Kernkompetenzen)
  await expect(page.getByTestId('last-mark')).toHaveCount(5);
  await page.getByTestId('sec-comps').getByTestId('hint-prev').click();
  // mit Begründung: Marke an der Stufe des Vorjahres und Kasten mit dem Text
  await expect(comp('fach').getByRole('button', { name: /: 4$/ }).getByTestId('last-mark')).toBeVisible();
  await expect(comp('fach').getByTestId('last-comp')).toContainText(`Beurteilung ${PREV_YEAR}: Stufe 4`);
  await expect(comp('fach').getByTestId('last-comp')).toContainText('Kennt die Warengruppen sehr gut');
  // ohne Begründung: Marke und Legende, kein Kasten
  for (const [id, level] of [['komm', 3], ['prob', 4], ['adapt', 3], ['orga', 5]]) {
    await expect(comp(id).getByRole('button', { name: new RegExp(`: ${level}$`) }).getByTestId('last-mark')).toBeVisible();
    await expect(comp(id).getByTestId('last-mark')).toHaveCount(1);
    await expect(comp(id).getByTestId('level-legend')).toContainText(`Vorjahr: ${level}`);
    await expect(comp(id).getByTestId('last-comp')).toHaveCount(0);
  }
  await expect(page.getByTestId('last-comp')).toHaveCount(1);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

// UX U4 (Nachbesserung): Beide Apps speichern leaderScores immer mit allen fünf Werten, auch ohne Führung (Standardwert 3).
// War das Vorjahr ohne Führung beurteilt, gibt es dort keine Vorjahresstufe an den Führungskompetenzen und dafür auch keinen
// Knopf „Vorjahr“ in Abschnitt 3. So liest es auch die Lese-Ansicht.
test('Vorjahr ohne Führung: keine Vorjahresstufe an den Führungskompetenzen, auch wenn Werte gespeichert sind', async ({ page, guard }) => {
  await patchDoc('teamAppraisals/ap-clara-review', { includeLeadership: true });
  await patchDoc('teamAppraisals/ap-clara-review-prev', { includeLeadership: false, isManager: false,
    leaderScores: { lead: 4, strat: 3, decide: 4, exec: 3, stake: 4 }, leaderComments: { lead: 'Führt die Gruppe ruhig', strat: '', decide: '', exec: '', stake: '' } });
  let before = await snapshot();
  await openReview(page);
  const core = page.getByTestId('comp-core'), lead = page.getByTestId('comp-lead');
  await expect(lead).toBeVisible();
  await page.getByTestId('sec-comps').getByTestId('hint-prev').click();
  // Kernkompetenzen mit Marke, Führungskompetenzen ohne Marke, ohne Kasten und ohne „Vorjahr“ in der Legende
  await expect(core.getByTestId('last-mark')).toHaveCount(5);
  await expect(lead.locator('[data-comp]')).toHaveCount(5);
  await expect(lead.getByTestId('last-mark')).toHaveCount(0);
  await expect(lead.getByTestId('last-comp')).toHaveCount(0);
  await expect(lead).not.toContainText('Vorjahr');
  await expect(lead).not.toContainText('Führt die Gruppe ruhig');
  expect(await snapshot()).toBe(before);

  // Ohne Kernkompetenzen im Vorjahr bleibt in Abschnitt 3 nichts zu zeigen: kein Knopf, nur wegen der Führungswerte
  await patchDoc('teamAppraisals/ap-clara-review-prev', { coreScores: {}, coreComments: {} });
  before = await snapshot();
  await page.reload();
  await expect(page.getByTestId('context-bar')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('comp-lead')).toBeVisible();
  await expect(page.getByTestId('sec-comps').getByTestId('hint-prev')).toHaveCount(0);
  await expect(page.getByTestId('last-mark')).toHaveCount(0);
  expect(await snapshot()).toBe(before);

  // Gegenprobe: Mit Führung im Vorjahr stehen Stufe und Begründung an den Führungskompetenzen
  await patchDoc('teamAppraisals/ap-clara-review-prev', { includeLeadership: true });
  before = await snapshot();
  await page.reload();
  await expect(page.getByTestId('context-bar')).toBeVisible({ timeout: 15000 });
  await page.getByTestId('sec-comps').getByTestId('hint-prev').click();
  const comp = (id) => page.getByTestId('comp-lead').locator(`[data-comp="${id}"]`);
  await expect(page.getByTestId('comp-lead').getByTestId('last-mark')).toHaveCount(5);
  await expect(comp('lead').getByRole('button', { name: /: 4$/ }).getByTestId('last-mark')).toBeVisible();
  await expect(comp('lead').getByTestId('last-comp')).toContainText('Führt die Gruppe ruhig');
  await expect(comp('strat').getByTestId('level-legend')).toContainText('Vorjahr: 3');
  await expect(page.getByTestId('comp-core').getByTestId('last-mark')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});
