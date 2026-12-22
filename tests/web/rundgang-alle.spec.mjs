// Neue App: Rundgang auf JEDER Seite, für JEDE Rolle und in JEDER Sprache (Deutsch, Italienisch, Englisch).
// Geprüft wird je Schritt: Überschrift und Text stehen wörtlich so in den Texten der gewählten Sprache, die Karte liegt
// ganz im Fenster und verdeckt die hervorgehobene Stelle nicht. Je Seite ist festgehalten, wie viele Stellen mindestens
// gezeigt werden müssen, damit keine Erklärung unbemerkt wegfällt.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { test, expect, seed, USERS, login, patchDoc } from './helpers.mjs';
import { YEAR, NEXT_YEAR, createUser } from '../e2e/seed.mjs';

const require = createRequire(import.meta.url);
const ts = require('../../web/node_modules/typescript');
const load = (lang) => { const m = { exports: {} }; new Function('module', 'exports', ts.transpileModule(readFileSync(new URL(`../../web/src/i18n/${lang}.ts`, import.meta.url), 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2020' } }).outputText)(m, m.exports); return m.exports[lang].tour; };
const TEXTS = { de: load('de'), it: load('it'), en: load('en') };
const LANGS = ['de', 'it', 'en'];
const DAVID = { id: 'tm-david', email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };

// [Rundgang, Adresse, Mindestzahl gezeigter Stellen nach der Einleitung]
const KNOW = [['know', '/wissen', 0], ['gps', '/wissen/gps', 3], ['levels', '/wissen/stufen', 3], ['comp', '/wissen/kompetenzen', 2], ['cycle', '/wissen/ablauf', 1], ['glossary', '/wissen/glossar', 1]];
const PERSON = [['review', `/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`, 4], ['goals', `/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}&id=ap-emil-goals-next`, 3],
  ['selfRead', `/team/selbst?m=tm-clara&jahr=${YEAR}`, 0], ['file', '/team/akte?m=tm-clara', 3], ['progress', '/team/zwischenstand?m=tm-david', 1]];
const PAGES = {
  employee: [['start', '/', 4], ['me', '/ich', 3], ['self', '/ich/selbstreflexion', 3], ...KNOW],
  manager: [['start', '/', 5], ['me', '/ich', 2], ['team', '/team', 4], ...PERSON, ['cal', '/team/kalibrierung', 3], ...KNOW],
  hr: [['start', '/', 5], ['me', '/ich', 2], ['team', '/team', 0], ...PERSON, ['cal', '/team/kalibrierung', 0], ['hr', '/hr', 5], ['users', '/hr/benutzer', 1], ['access', '/hr/zugaenge', 1], ['lines', '/hr/zuordnung', 1],
    ['trash', '/hr/papierkorb', 0], ['audit', '/hr/protokoll', 1], ['stats', '/hr/auswertungen', 2], ['backup', '/hr/sicherung', 1], ['versions', '/hr/versionen', 1], ['salary', '/gehalt', 3], ['board', '/ziele', 1], ...KNOW],
};
const LOG = process.env.NW_TOUR_LOG;
const log = [];
test.afterAll(() => { if (LOG) writeFileSync(LOG, JSON.stringify(log, null, 1)); });

const card = (page) => page.getByTestId('tour-card');
/** Geht den Rundgang der offenen Seite durch und prüft jeden Schritt. Gibt die Nummern der gezeigten Stellen zurück. */
async function walk(page, id, lang, role, where) {
  const p = TEXTS[lang].pages[id];
  const view = page.viewportSize();
  await expect(card(page), where + ': Rundgang startet').toBeVisible({ timeout: 25000 });
  const shown = [];
  for (let n = 0; n < 12 && await card(page).count(); n++) {
    const title = await card(page).getByRole('heading').textContent();
    const text = await card(page).locator('p').first().textContent();
    if (n === 0) {
      expect(title, where).toBe(p.intro[0]);
      expect(text, where).toBe((role && p.byRole && p.byRole[role]) || p.intro[1]);
      await expect(page.getByTestId('tour-spot'), where).toHaveCount(0);
    } else {
      const i = p.steps.findIndex((s) => s[0] === title);
      expect(i, `${where}: „${title}“ steht in den Texten (${lang})`).toBeGreaterThanOrEqual(0);
      expect(text, where).toBe(p.steps[i][1]);
      shown.push(i);
      await expect(page.getByTestId('tour-spot'), where).toBeVisible();
      // erst messen, wenn die Seite zur Stelle gerollt ist
      // Die Karte steht an festen Plätzen und bewegt sich beim Rollen nicht mehr mit: Ruhe heißt, dass auch die Stelle stillsteht.
      const both = async () => { const c = await card(page).boundingBox(), s = await page.getByTestId('tour-spot').boundingBox(); return c && s ? [c.x, c.y, s.x, s.y, s.height].map(Math.round).join() : ''; };
      await expect.poll(async () => { const a = await both(); await page.waitForTimeout(160); const b = await both(); return !!a && a === b; }, { message: where + ': Karte und Stelle stehen still' }).toBe(true);
      const c = await card(page).boundingBox(), s = await page.getByTestId('tour-spot').boundingBox();
      const cut = Math.max(0, Math.min(c.x + c.width, s.x + s.width) - Math.max(c.x, s.x)) * Math.max(0, Math.min(c.y + c.height, s.y + s.height) - Math.max(c.y, s.y));
      // Nur wo neben, über oder unter der Stelle Platz für die Karte ist, muss sie die Stelle freilassen
      const room = Math.max(s.y, view.height - s.y - s.height) >= c.height + 24 || Math.max(s.x, view.width - s.x - s.width) >= c.width + 24;
      if (room) expect.soft(cut, `${where} „${title}“: Karte verdeckt die Stelle`).toBeLessThanOrEqual(4);
      // Die Stelle ist im Fenster zu sehen (mindestens ihr Anfang)
      expect.soft(s.y, `${where} „${title}“: Stelle im Fenster`).toBeLessThan(view.height - 60);
      expect.soft(s.height, `${where} „${title}“: Stelle sichtbar`).toBeGreaterThan(20);
    }
    const c = await card(page).boundingBox();
    expect(c.x, where + ' links').toBeGreaterThanOrEqual(0); expect(c.y, where + ' oben').toBeGreaterThanOrEqual(0);
    expect(c.x + c.width, where + ' rechts').toBeLessThanOrEqual(view.width); expect(c.y + c.height, where + ` unten „${title}“`).toBeLessThanOrEqual(view.height);
    // Knöpfe in der gewählten Sprache, „Weiter“ bzw. „Fertig“ in einer Zeile
    const next = page.getByTestId('tour-next');
    expect([TEXTS[lang].next, TEXTS[lang].done]).toContain((await next.textContent()).trim());
    expect((await next.boundingBox()).height, where + ': Knopf einzeilig').toBeLessThan(60);
    await next.click();
  }
  await expect(card(page), where).toHaveCount(0);
  expect([...shown], where + ': Reihenfolge').toEqual([...shown].sort((a, b) => a - b));
  return shown;
}
async function run(page, role, lang, pages) {
  await page.evaluate((l) => { localStorage.setItem('nw_web_lang', l); localStorage.removeItem('nw_web_tour_seen'); }, lang);
  for (const [id, path, min] of pages) {
    await page.evaluate(() => localStorage.removeItem('nw_web_tour_seen'));
    await page.goto(path);
    const where = `${role}/${lang} ${path.split('?')[0]}`;
    // UX-Auftrag vom 03.12.2026, Punkt 9: kein Fenster mit nur einem Schritt. Wo es außer der Einleitung keine Stelle
    // gibt (Mindestzahl 0), wird der Rundgang nicht mehr angeboten; er bleibt über „Rundgang“ im Menü startbar.
    if (min === 0 && !(await card(page).waitFor({ state: 'visible', timeout: 6000 }).then(() => true, () => false))) {
      await expect(page.getByTestId('tour-offer'), where).toHaveCount(0);
      log.push({ role, lang, view: page.viewportSize().width, id, shown: [], of: TEXTS[lang].pages[id].steps.length, offered: false });
      continue;
    }
    const shown = await walk(page, id, lang, role, where);
    log.push({ role, lang, view: page.viewportSize().width, id, shown, of: TEXTS[lang].pages[id].steps.length });
    expect.soft(shown.length, where + ': gezeigte Stellen').toBeGreaterThanOrEqual(min);
  }
}
// Eine abgeschlossene Beurteilung bleibt hier im Lesemodus, wie bei echten Nutzern. Der Helfer, der sonst von selbst
// „Bearbeiten“ klickt, kam sonst manchmal erst, wenn der Rundgang die Seite schon abdeckte, und blieb daran hängen.
test.use({ readMode: 'keep' });
const users = { employee: DAVID, manager: USERS.managerA, hr: USERS.hr };
async function prepare(page) {
  await seed();
  await createUser({ email: DAVID.email, password: DAVID.password, name: DAVID.name, verified: true });
  await patchDoc('teamMembers/' + DAVID.id, { email: DAVID.email });
  // Seit 03.12.2026 startet der Rundgang nicht mehr von selbst als Fenster: Ein Hinweis am Rand bietet ihn an.
  // Die Tests nehmen das Angebot gleich an; in der Beurteilung erst, wenn die Selbstreflexion nachgeladen ist (Leiste
  // oben), weil der Rundgang seine Stellen beim Start festlegt.
  await page.addInitScript(() => { window.__nwTourAuto = true; new MutationObserver(() => { if (!window.__nwOfferManual && (window.location.pathname !== '/team/beurteilung' || document.querySelector('[data-testid="context-bar"]'))) document.querySelector('[data-testid="tour-offer-start"]')?.click(); }).observe(document, { childList: true, subtree: true }); });
}

test('Die Texte aller drei Sprachen sind vollständig: jede Seite, jede Stelle, jede Rollen-Fassung', () => {
  for (const lang of LANGS) {
    for (const k of ['replay', 'next', 'back', 'skip', 'done', 'close']) expect(TEXTS[lang][k], `${lang}.${k}`).toBeTruthy();
    expect(Object.keys(TEXTS[lang].pages)).toEqual(Object.keys(TEXTS.de.pages));
    for (const [id, p] of Object.entries(TEXTS[lang].pages)) {
      const d = TEXTS.de.pages[id];
      expect(p.steps.length, `${lang} ${id}`).toBe(d.steps.length);
      expect(Object.keys(p.byRole || {}), `${lang} ${id}`).toEqual(Object.keys(d.byRole || {}));
      for (const s of [p.intro, ...p.steps]) { expect(s.length).toBe(2); for (const x of s) expect(x.trim().length, `${lang} ${id}`).toBeGreaterThan(1); }
      // übersetzt, nicht aus dem Deutschen stehen geblieben
      if (lang !== 'de') { expect(p.intro[1], `${lang} ${id}`).not.toBe(d.intro[1]); p.steps.forEach((s, i) => expect(s[1], `${lang} ${id} ${i}`).not.toBe(d.steps[i][1])); }
    }
  }
});

for (const role of ['employee', 'manager', 'hr']) for (const lang of LANGS) {
  test(`Rundgang ${role} · ${lang}: jede Seite`, async ({ page, guard }) => {
    test.setTimeout(420000);
    await prepare(page);
    await login(page, users[role]);
    await run(page, role, lang, PAGES[role]);
    expect(guard.errors).toEqual([]);
  });
}

for (const lang of LANGS) test(`Rundgang im Gast-Link · ${lang}`, async ({ page, guard }) => {
  await prepare(page);
  await page.goto('/anmelden');
  await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
  await page.goto('/s?accessCode=CODE-tm-emil');
  await page.getByTestId('guest-welcome').getByRole('button').click();
  const shown = await walk(page, 'guest', lang, undefined, `gast/${lang}`);
  log.push({ role: 'guest', lang, view: 1440, id: 'guest', shown, of: 3 });
  expect(shown.length).toBe(3);
  expect(guard.errors).toEqual([]);
});

test.describe('Handy', () => {
  test.use({ viewport: { width: 390, height: 780 } });
  for (const role of ['employee', 'manager', 'hr']) for (const lang of LANGS) {
    test(`Rundgang am Handy ${role} · ${lang}: jede Seite`, async ({ page }) => {
      test.setTimeout(420000);
      await prepare(page);
      await login(page, users[role]);
      await run(page, role, lang, PAGES[role].map(([id, path]) => [id, path, 0]));
    });
  }
});
