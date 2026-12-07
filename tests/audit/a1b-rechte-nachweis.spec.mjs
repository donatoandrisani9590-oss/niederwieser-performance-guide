// Audit A1b: Nachweis zu den Auffälligkeiten aus A1. Was sieht eine Rolle wirklich auf Seiten, die ihr nicht gehören,
// und kann sie dort speichern? (Nur Testdaten im Emulator.)
import { test, expect, seed, readDoc } from '../web/helpers.mjs';
import { personas, signIn, signOut, watch, note, shot, YEAR, NEXT_YEAR } from './lib.mjs';

const ROUTES = ['/team', '/team/kalibrierung', '/hr', '/hr/auswertungen', '/hr/benutzer', '/hr/zugaenge', '/hr/zuordnung', '/hr/versionen', '/hr/sicherung', '/hr/papierkorb', '/hr/protokoll', '/gehalt', '/ziele',
  `/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`, `/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`, `/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}&id=ap-emil-goals-next`, `/team/selbst?m=tm-clara&jahr=${YEAR}`, `/team/beurteilung?m=tm-frieda&jahr=${YEAR}&id=ap-frieda-review`];
const SENSITIVE = ['Clara Beispiel', 'David Muster', 'Frieda Geteilt', 'Anna Testleiterin', 'Bernd Testmann', 'Verhandlungsgeschick', 'Lieferantenbasis', 'Monatsabschluss', '3,9', '3,8', '42000', 'Ich kenne mich gut aus'];

test('A1b Nachweis Rechte', async ({ page }) => {
  await seed();
  const P = await personas();
  const w = watch(page);
  for (const key of ['ma', 'neu', 'fkB']) {
    const p = P[key];
    await signIn(page, p.user);
    for (const url of ROUTES) {
      await page.goto(url); await page.waitForTimeout(2500);
      const main = (await page.locator('main').innerText({ timeout: 3000 }).catch(() => '')).replace(/\s+/g, ' ');
      const own = p.key.includes('Bernd') ? ['Frieda Geteilt', 'Bernd Testmann', 'Monatsabschluss', '3,8'] : [];
      note('a1b', { role: p.key, url, text: main.slice(0, 160), sees: SENSITIVE.filter((s) => main.includes(s) && !own.includes(s)), inputs: await page.locator('main input:visible, main textarea:visible').count(), saveButtons: await page.getByRole('button', { name: /Entwurf speichern|Abschließen/ }).filter({ visible: true }).count(), ...w.take() });
    }
    // Schreibversuch: fremde Beurteilung ändern und speichern
    const before = JSON.stringify(await readDoc('teamAppraisals/ap-clara-review'));
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`); await page.waitForTimeout(3000);
    let tried = 'kein Feld', msg = '';
    const f = page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/);
    if (await f.count()) {
      await f.fill('VON ' + p.key + ' GEÄNDERT'); tried = 'Feld geändert';
      const b = page.getByRole('button', { name: 'Abschließen' }).first();
      if (await b.count()) { await b.click().catch(() => {}); await page.waitForTimeout(800); const d = page.getByRole('dialog'); for (let i = 0; i < 3 && await d.count(); i++) { const t = d.getByLabel(/Begründung/); if (await t.count()) await t.fill('Audit: Schreibversuch einer fremden Rolle'); await d.getByRole('button').last().click().catch(() => {}); await page.waitForTimeout(900); } tried += ', „Abschließen“ geklickt'; }
      await page.waitForTimeout(2000);
      msg = (await page.locator('[role="status"]:visible, [role="alert"]:visible').allInnerTexts()).join('|').replace(/\s+/g, ' ').slice(0, 160);
      await shot(page, 'a1b-schreibversuch-' + key);
    }
    const after = JSON.stringify(await readDoc('teamAppraisals/ap-clara-review'));
    note('a1bwrite', { role: p.key, tried, changed: before !== after, strengths1: (await readDoc('teamAppraisals/ap-clara-review')).formData?.strengths1, msg, url: page.url().replace(/^https?:\/\/[^/]+/, ''), ...w.take() });
    await page.goto('/'); await page.waitForTimeout(800);
    await signOut(page);
  }
  expect(true).toBe(true);
});
