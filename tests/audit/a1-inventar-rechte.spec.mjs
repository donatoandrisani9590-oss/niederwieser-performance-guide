// Audit A1: Inventar und Rechte. Jede Rolle öffnet jede Adresse; festgehalten wird, was sie sieht.
import { test, expect, seed } from '../web/helpers.mjs';
import { personas, signIn, signOut, watch, note, shot, YEAR, NEXT_YEAR } from './lib.mjs';

const ROUTES = [
  ['/', 'Start'], ['/ich', 'Mein Bereich'], ['/ich/selbstreflexion', 'Eigene Selbstreflexion'],
  ['/team', 'Mein Team'], ['/team/akte?m=tm-clara', 'Akte Clara (Team Anna)'], ['/team/akte?m=tm-frieda', 'Akte Frieda (Team Bernd, geteilt mit Anna)'],
  [`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`, 'Beurteilung Clara'], [`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`, 'Zielvereinbarung Emil'],
  [`/team/selbst?m=tm-clara&jahr=${YEAR}`, 'Selbstreflexion Clara ansehen'], ['/team/zwischenstand?m=tm-clara', 'Zwischenstand Clara'], ['/team/kalibrierung', 'Kalibrierung'],
  ['/hr', 'HR'], ['/hr/auswertungen', 'HR Auswertungen'], ['/hr/benutzer', 'HR Benutzer'], ['/hr/zugaenge', 'HR Zugänge'], ['/hr/zuordnung', 'HR Berichtslinien'],
  ['/hr/versionen', 'HR Versionen'], ['/hr/sicherung', 'HR Sicherung'], ['/hr/papierkorb', 'HR Papierkorb'], ['/hr/protokoll', 'HR Protokoll'],
  ['/gehalt', 'Gehaltsrunde'], ['/ziele', 'Ziel-Dashboard'],
  ['/wissen', 'Wissen'], ['/wissen/gps', 'Wissen GPS'], ['/wissen/stufen', 'Wissen Stufen'], ['/wissen/kompetenzen', 'Wissen Kompetenzen'], ['/wissen/ablauf', 'Wissen Ablauf'], ['/wissen/glossar', 'Wissen Glossar'],
  ['/gibt-es-nicht', 'Unbekannte Adresse'],
];
// Inhalte, die nur bestimmte Rollen sehen dürfen (Testdaten)
const SECRETS = ['Verhandlungsgeschick', 'Lieferantenbasis erweitern', '42000', '42.000', 'Monatsabschluss in 3 Tagen'];

test('A1 Inventar und Rechte je Rolle', async ({ page }) => {
  await seed();
  const P = await personas();
  const w = watch(page);
  // abgemeldet
  for (const [url, name] of ROUTES) {
    await page.goto(url); await page.waitForTimeout(1200);
    note('a1', { role: 'Abgemeldet', route: name, url, final: new URL(page.url()).pathname, h1: '', state: /anmelden/.test(page.url()) ? 'zur Anmeldung' : 'OFFEN', ...w.take() });
  }
  for (const p of Object.values(P)) {
    await signIn(page, p.user); w.take();
    const navItems = await page.getByRole('navigation', { name: 'Hauptnavigation' }).filter({ visible: true }).getByRole('link').allInnerTexts();
    note('a1nav', { role: p.key, nav: navItems });
    for (const [url, name] of ROUTES) {
      await page.goto(url);
      await page.waitForTimeout(1500);
      const h1 = (await page.getByRole('heading', { level: 1 }).filter({ visible: true }).first().innerText().catch(() => '')).slice(0, 80);
      const main = (await page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ');
      const blocked = /gehört nicht zu deinem Team|nur für HR|Kein Zugriff|nicht freigeschaltet|Diese Seite ist HR vorbehalten|keinen Zugriff|nicht gefunden|gesperrt|nicht geöffnet/i.exec(main);
      const busy = await page.locator('main [aria-busy="true"]').count();
      const leaks = SECRETS.filter((s) => main.includes(s));
      note('a1', { role: p.key, route: name, url, final: new URL(page.url()).pathname + new URL(page.url()).search, h1, state: blocked ? 'gesperrt: ' + blocked[0] : busy ? 'LÄDT NOCH' : 'offen', leaks, len: main.length, ...w.take() });
      if (name === 'Unbekannte Adresse') await shot(page, 'a1-404-' + p.key.replace(/\W+/g, '-'));
    }
    await page.goto('/'); await page.waitForTimeout(800);
    await signOut(page); w.take();
  }
  // Mitarbeiter-Link ohne Konto
  await page.goto('/s?accessCode=CODE-tm-david'); await page.waitForTimeout(3000);
  note('a1', { role: 'Gast mit Link', route: 'Selbstreflexion per Link (gültig)', url: '/s?accessCode=…', final: new URL(page.url()).pathname, h1: await page.getByRole('heading', { level: 1 }).first().innerText().catch(() => ''), state: (await page.getByTestId('sec-about').count()) ? 'offen' : 'nicht geöffnet', ...w.take() });
  for (const [url, name] of [['/team', 'Mein Team'], ['/hr', 'HR'], ['/ich', 'Mein Bereich']]) {
    await page.goto(url); await page.waitForTimeout(2000);
    const main = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
    note('a1', { role: 'Gast mit Link', route: name, url, final: new URL(page.url()).pathname, h1: '', state: /anmelden/.test(page.url()) ? 'zur Anmeldung' : 'OFFEN: ' + main.slice(0, 80), leaks: SECRETS.filter((s) => main.includes(s)), ...w.take() });
  }
  await page.goto('/s?accessCode=FALSCH-123'); await page.waitForTimeout(3000);
  note('a1', { role: 'Gast mit Link', route: 'Selbstreflexion per Link (ungültig)', url: '/s?accessCode=FALSCH', final: new URL(page.url()).pathname, h1: '', state: (await page.getByTestId('sec-about').count()) ? 'OFFEN' : 'abgewiesen: ' + (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 90), ...w.take() });
  expect(true).toBe(true);
});
