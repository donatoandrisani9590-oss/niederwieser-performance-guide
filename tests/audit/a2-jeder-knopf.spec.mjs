// Audit A2: Jede Rolle klickt auf jeder Seite jeden Knopf einmal (gleichartige Knöpfe einmal je Art).
// Festgehalten wird die sichtbare Wirkung, Konsolenfehler und ob sich die Datenbank geändert hat.
import { test, expect, seed } from '../web/helpers.mjs';
import { personas, signIn, signOut, watch, note, dbHash, YEAR, NEXT_YEAR } from './lib.mjs';

const PAGES = {
  fkA: ['/', '/ich', '/team', '/team/akte?m=tm-clara', `/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`, `/team/ziele?m=tm-david&jahr=${NEXT_YEAR}`,
    `/team/selbst?m=tm-clara&jahr=${YEAR}`, '/team/zwischenstand?m=tm-clara', '/team/kalibrierung', '/ziele', '/wissen', '/wissen/gps', '/wissen/stufen', '/wissen/kompetenzen', '/wissen/ablauf', '/wissen/glossar'],
  hr: ['/hr', '/hr/auswertungen', '/hr/benutzer', '/hr/zugaenge', '/hr/zuordnung', '/hr/versionen', '/hr/sicherung', '/hr/papierkorb', '/hr/protokoll', '/gehalt', '/ziele', '/team'],
  ma: ['/', '/ich', '/ich/selbstreflexion', '/wissen'],
};
const norm = (s) => s.replace(/\s+/g, ' ').trim().replace(/\d+/g, '#').slice(0, 70);
const state = async (page) => ({
  url: page.url(), dialogs: await page.locator('[role="dialog"]:visible').count(), menus: await page.locator('[role="menu"]:visible, [role="listbox"]:visible').count(),
  toasts: (await page.locator('[role="status"]:visible').allInnerTexts()).join('|').slice(0, 120), text: (await page.locator('body').innerText().catch(() => '')).length,
  attrs: await page.evaluate(() => [...document.querySelectorAll('[aria-expanded],[aria-pressed],[aria-checked],[aria-selected]')].map((e) => (e.getAttribute('aria-expanded') || '') + (e.getAttribute('aria-pressed') || '') + (e.getAttribute('aria-checked') || '') + (e.getAttribute('aria-selected') || '')).join('')),
});

for (const roleKey of Object.keys(PAGES)) {
  test(`A2 jeder Knopf: ${roleKey}`, async ({ page }) => {
    await seed();
    const P = await personas();
    const p = P[roleKey];
    const w = watch(page);
    let downloads = 0, popups = 0;
    page.on('download', () => downloads++);
    page.context().on('page', (pg) => { popups++; pg.close().catch(() => {}); });
    await page.context().route(/outlook\.office\.com|mailto:/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'ok' }));
    await signIn(page, p.user);
    for (const url of PAGES[roleKey]) {
      await page.goto(url); await page.waitForTimeout(1800);
      const all = page.locator('main button:visible, main [role="button"]:visible, main [role="switch"]:visible, main [role="tab"]:visible, main summary:visible');
      const names = await all.evaluateAll((els) => els.map((e) => (e.getAttribute('aria-label') || e.innerText || e.getAttribute('title') || '').trim()));
      const seen = new Set(); const todo = [];
      names.forEach((n, i) => { const k = norm(n); if (!seen.has(k)) { seen.add(k); todo.push([i, n]); } });
      note('a2pages', { role: p.key, url, buttons: names.length, kinds: todo.length, unnamed: names.filter((n) => !n).length });
      for (const [i, name] of todo) {
        await page.goto(url); await page.waitForTimeout(1500); w.take();
        const el = all.nth(i);
        if (!(await el.count())) { note('a2', { role: p.key, url, name, result: 'nicht mehr da (Seite hat sich geändert)' }); continue; }
        if (await el.isDisabled().catch(() => false) || (await el.getAttribute('aria-disabled')) === 'true') { note('a2', { role: p.key, url, name, result: 'gesperrt' }); continue; }
        const before = await state(page), db0 = await dbHash(); const d0 = downloads, p0 = popups;
        let err = '';
        await el.click({ timeout: 4000 }).catch((e) => { err = String(e).split('\n')[0].slice(0, 140); });
        await page.waitForTimeout(900);
        const after = await state(page), db1 = await dbHash();
        const effects = [];
        if (err) effects.push('KLICK FEHLGESCHLAGEN: ' + err);
        if (after.url !== before.url) effects.push('Seite: ' + new URL(after.url).pathname);
        if (after.dialogs > before.dialogs) effects.push('Dialog: ' + (await page.locator('[role="dialog"]:visible').last().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 60));
        if (after.menus > before.menus) effects.push('Menü/Liste');
        if (after.toasts && after.toasts !== before.toasts) effects.push('Meldung: ' + after.toasts);
        if (downloads > d0) effects.push('Datei');
        if (popups > p0) effects.push('neues Fenster');
        if (after.attrs !== before.attrs) effects.push('Zustand umgeschaltet');
        if (!effects.length && Math.abs(after.text - before.text) > 3) effects.push('Inhalt geändert');
        const x = w.take();
        note('a2', { role: p.key, url, name, result: effects.join(' · ') || 'KEINE SICHTBARE WIRKUNG', dbChanged: db0 !== db1, errors: x.errors, failed: x.failed });
        await page.keyboard.press('Escape').catch(() => {});
      }
    }
    await page.goto('/'); await page.waitForTimeout(500); await signOut(page);
    expect(true).toBe(true);
  });
}
