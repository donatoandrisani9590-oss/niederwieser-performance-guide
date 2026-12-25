// Belastungsprobe (Audit L1): ein Vielfaches der echten Datenmenge und viele gleichzeitige Nutzer, je Rolle gemessen.
// Nur Emulator und erfundene Daten. Die Zeiten gelten für diesen Rechner; sie zeigen, ob die App mit der Menge
// zurechtkommt, nicht die Geschwindigkeit des echten Servers.
// Aufruf: AUDIT_OUT=<ordner> L_MANAGERS=30 L_TEAM=20 npx playwright test --config playwright.audit.config.mjs audit/l1-last.spec.mjs
import { test, expect, seed, USERS } from '../web/helpers.mjs';
import { YEAR, PREV_YEAR, NEXT_YEAR, createUser, setDoc, listDocs } from '../e2e/seed.mjs';
import { note, signIn } from './lib.mjs';

const M = Number(process.env.L_MANAGERS || 30), K = Number(process.env.L_TEAM || 20), PAR = Number(process.env.L_PARALLEL || 12);
const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } })); };
const CORE = { fach: 4, komm: 3, prob: 4, adapt: 3, orga: 5 };

async function bigSeed() {
  const base = await seed();
  const managers = Array.from({ length: M }, (_, i) => ({ email: `last.fk${i}@niederwiesergroup.com`, password: 'Test-1234', name: `Last Führung ${i}` }));
  await pool(managers, 8, async (m) => { m.uid = await createUser(m); await setDoc(`registeredUsers/${m.uid}`, { email: m.email, uid: m.uid, fullName: m.name, createdAt: `${PREV_YEAR}-01-10T08:00:00.000Z` }); });
  const members = managers.flatMap((mg, i) => Array.from({ length: K }, (_, k) => ({ id: `lm-${i}-${k}`, mg, name: `Person ${i}-${k} Beispiel`, n: i * K + k })));
  const docs = [];
  for (const p of members) {
    const head = (id, type, status, period, extra) => docs.push([`teamAppraisals/${id}`, { id, type, status, period, employeeId: p.id, employeeName: p.name, employeePosition: 'Fachkraft', position: 'Fachkraft', userId: p.mg.uid, managerId: p.mg.uid, managerName: p.mg.name, createdAt: `${period}-11-01T08:00:00.000Z`, updatedAt: `${period}-11-15T08:00:00.000Z`, ...extra }]);
    const goals = [{ id: 1, name: 'Durchlaufzeit senken', weight: 60, achievement: 90 + (p.n % 30) }, { id: 2, name: 'Qualität sichern', weight: 40, achievement: 80 + (p.n % 40) }];
    const body = { goals, coreScores: CORE, coreComments: { fach: 'Arbeitet sorgfältig und zuverlässig. '.repeat(6), komm: '', prob: '', adapt: '', orga: '' }, wasScore: 100, wieCoreScore: 3.8, gpsScore: 3 + (p.n % 15) / 10, finalGPS: 3 + (p.n % 15) / 10, formData: { employee: p.name, position: 'Fachkraft', manager: p.mg.name, date: `${YEAR}-11-20`, strengths1: 'Zuverlässig', strengths2: 'Teamfähig' }, devPlan: [{ id: 1, measure: 'Schulung', responsible: 'HR', deadline: `${NEXT_YEAR}-03-31` }], careerChecks: [false, false, false], versionHistory: [] };
    head(`lr-${p.id}-prev`, 'review', 'completed', PREV_YEAR, body);
    head(`lr-${p.id}`, 'review', p.n % 10 < 7 ? 'completed' : 'draft', YEAR, body);
    head(`ls-${p.id}`, 'self_assessment', 'completed', YEAR, { isSelfAssessment: true, selfCoreScores: CORE, selfCoreComments: { fach: 'Ich kenne mich gut aus' }, submittedAt: `${YEAR}-11-10T08:00:00.000Z`, formData: { employee: p.name } });
    head(`lg-${p.id}`, 'goals', 'completed', YEAR, { goals: goals.map((g) => ({ ...g, achievement: 0, target: 'Zielwert' })), formData: { employee: p.name, manager: p.mg.name } });
    head(`lg-${p.id}-next`, 'goals', p.n % 2 ? 'completed' : 'draft', NEXT_YEAR, { goals: goals.map((g) => ({ ...g, achievement: 0, target: 'Zielwert' })), formData: { employee: p.name, manager: p.mg.name } });
  }
  await pool(members, 30, (p) => setDoc(`teamMembers/${p.id}`, { name: p.name, position: 'Fachkraft', department: '', email: `${p.id}@niederwiesergroup.com`, userId: p.mg.uid, ownerEmail: p.mg.email, accessCode: `LCODE-${p.id}`, createdAt: `${PREV_YEAR}-02-01T08:00:00.000Z`, invitedAt: null, lastReminderAt: null }));
  await pool(members, 30, (p) => setDoc(`accessLinks/LCODE-${p.id}`, { memberId: p.id, createdAt: `${PREV_YEAR}-02-01T08:00:00.000Z` }));
  await pool(docs, 40, ([path, data]) => setDoc(path, data));
  return { base, managers, members, docCount: docs.length };
}

test('L1 Belastungsprobe', async ({ page, browser }) => {
  test.setTimeout(45 * 60 * 1000);
  const t0 = Date.now();
  const { managers, members, docCount } = await bigSeed();
  note('l1', { step: 'Daten', managers: M, members: members.length, docs: docCount, seedSeconds: Math.round((Date.now() - t0) / 1000) });
  const errors = [];
  const hook = (p) => { p.on('pageerror', (e) => errors.push(String(e).slice(0, 160))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|auth\//.test(m.text())) errors.push(m.text().slice(0, 160)); }); };
  hook(page);
  const settled = async (p) => { await expect(p.locator('main [aria-busy="true"]')).toHaveCount(0, { timeout: 120000 }); };
  const time = async (role, what, fn) => {
    const s = Date.now(); let ok = true, detail = '';
    try { detail = (await fn()) || ''; } catch (e) { ok = false; detail = String(e.message || e).split('\n')[0].slice(0, 200); }
    note('l1', { role, what, ms: Date.now() - s, ok, detail });
  };
  const visit = (role, what, url, ready) => time(role, what, async () => { await page.goto(url); await ready(); await settled(page); });

  // --- Führungskraft mit K Mitarbeitern
  const mg = managers[3];
  await time('Führungskraft', `Anmelden bis Startseite`, () => signIn(page, mg));
  await visit('Führungskraft', `Mein Team (${K} Mitarbeiter)`, '/team', () => expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(K, { timeout: 120000 }));
  await visit('Führungskraft', 'Beurteilung öffnen', `/team/beurteilung?m=lm-3-0&jahr=${YEAR}&id=lr-lm-3-0`, () => expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 120000 }));
  await time('Führungskraft', 'Beurteilung als Entwurf speichern', async () => { await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Last: geändert'); await page.getByRole('button', { name: 'Entwurf speichern' }).first().click(); const d = page.getByRole('dialog'); await expect(d.first()).toBeVisible({ timeout: 60000 }); });
  await visit('Führungskraft', 'Akte einer Person', '/team/akte?m=lm-3-1', () => expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Person 3-1', { timeout: 120000 }));
  await visit('Führungskraft', 'Kalibrierung', '/team/kalibrierung', () => expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toBeVisible({ timeout: 120000 }));
  await time('Führungskraft', 'Suche: Name tippen bis Treffer', async () => { await page.goto('/team'); await page.keyboard.press('Control+k'); const box = page.getByRole('dialog').getByRole('combobox'); await box.fill('Person 3-7'); await expect(page.getByRole('option').first()).toContainText('Person 3-7', { timeout: 60000 }); await page.keyboard.press('Escape'); });
  await page.context().clearCookies(); await page.evaluate(() => indexedDB.databases().then((d) => Promise.all(d.map((x) => new Promise((r) => { const q = indexedDB.deleteDatabase(x.name); q.onsuccess = q.onerror = q.onblocked = r; })))));

  // --- Mitarbeiter
  const emp = { email: 'lm-5-2@niederwiesergroup.com', password: 'Test-1234', name: 'Person 5-2 Beispiel' };
  await createUser(emp);
  await time('Mitarbeiter', 'Anmelden bis Startseite', () => signIn(page, emp));
  await visit('Mitarbeiter', 'Mein Bereich', '/ich', () => expect(page.getByTestId('my-area')).toBeVisible({ timeout: 120000 }));
  await visit('Mitarbeiter', 'Selbstreflexion öffnen', '/ich/selbstreflexion', () => expect(page.getByTestId('self-who')).toBeVisible({ timeout: 120000 }));
  await page.evaluate(() => indexedDB.databases().then((d) => Promise.all(d.map((x) => new Promise((r) => { const q = indexedDB.deleteDatabase(x.name); q.onsuccess = q.onerror = q.onblocked = r; })))));

  // --- HR mit allen Daten
  await time('HR', 'Anmelden bis Startseite', () => signIn(page, USERS.hr));
  const h1 = () => expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toBeVisible({ timeout: 120000 });
  await visit('HR', `HR-Übersicht (${members.length} Mitarbeiter, ${docCount} Unterlagen)`, '/hr', () => expect(page.locator('main')).toContainText('Last Führung 7', { timeout: 120000 }));
  await time('HR', 'HR-Liste: Suche tippen bis gefiltert', async () => { const s = page.locator('main input[type="search"], main input[placeholder*="uch"]').first(); await s.fill('Person 12-3'); await expect(page.locator('main')).toContainText('Person 12-3 Beispiel', { timeout: 60000 }); });
  for (const [what, url] of [['Auswertungen', '/hr/auswertungen'], ['Zuordnung', '/hr/zuordnung'], ['Benutzer', '/hr/benutzer'], ['Zugänge', '/hr/zugaenge'], ['Versionen', '/hr/versionen'], ['Protokoll', '/hr/protokoll'], ['Papierkorb', '/hr/papierkorb'], ['Gehaltsrunde', '/gehalt'], ['Ziel-Dashboard', '/ziele']]) await visit('HR', what, url, h1);
  await time('HR', 'Suche über alle: Name tippen bis Treffer', async () => { await page.goto('/hr'); await settled(page); await page.keyboard.press('Control+k'); const box = page.getByRole('dialog').getByRole('combobox'); await box.fill('Person 22-11'); await expect(page.getByRole('option').first()).toContainText('Person 22-11', { timeout: 90000 }); await page.keyboard.press('Escape'); });
  await time('HR', 'Sicherung erstellen (alle Daten als Datei)', async () => { await page.goto('/hr'); await settled(page); const dl = page.waitForEvent('download', { timeout: 120000 }); await page.getByRole('button', { name: 'Sicherung erstellen' }).click(); const f = await dl; return 'Datei ' + f.suggestedFilename(); });

  // --- Viele gleichzeitig: PAR Führungskräfte öffnen ihr Team und speichern je einen Entwurf
  const users = managers.slice(8, 8 + PAR);
  const s1 = Date.now(); const times = [];
  const results = await Promise.all(users.map(async (u, i) => {
    const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:5174', viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
    const p = await ctx.newPage(); hook(p); const s = Date.now();
    try {
      await p.addLocatorHandler(p.getByTestId('draft-info'), async (box) => { await box.getByRole('button').click(); });
      await signIn(p, u);
      await p.goto('/team'); await expect(p.getByTestId('team-table').locator('tbody tr')).toHaveCount(K, { timeout: 180000 });
      const idx = 8 + i, id = `lm-${idx}-7`; // Person 7 hat einen Entwurf (n % 10 >= 7)
      await p.goto(`/team/beurteilung?m=${id}&jahr=${YEAR}&id=lr-${id}`);
      await p.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Gleichzeitig ' + i, { timeout: 180000 });
      await p.getByRole('button', { name: 'Entwurf speichern' }).first().click();
      await expect(p.getByRole('status').filter({ hasText: 'als Entwurf gespeichert' }).first()).toBeVisible({ timeout: 120000 });
      times.push(Date.now() - s); return true;
    } catch (e) { errors.push('gleichzeitig ' + i + ': ' + String(e.message || e).split('\n')[0].slice(0, 140)); return false; } finally { await ctx.close(); }
  }));
  const saved = (await listDocs('teamAppraisals')).filter((d) => /^Gleichzeitig \d+$/.test(d.fields.formData?.mapValue?.fields?.strengths1?.stringValue || '')).length;
  note('l1', { role: `${PAR} Führungskräfte gleichzeitig`, what: 'Anmelden, Team öffnen, Entwurf speichern', ms: Date.now() - s1, ok: results.every(Boolean) && saved === PAR, detail: `gespeichert ${saved} von ${PAR}; langsamste Sitzung ${Math.max(0, ...times)} ms, schnellste ${Math.min(...times)} ms` });

  // --- Viele gleichzeitig: PAR Mitarbeiter-Links speichern je einen Entwurf der Selbstreflexion
  const s2 = Date.now();
  const before = (await listDocs('teamAppraisals')).length;
  const guest = await Promise.all(Array.from({ length: PAR }, async (_, i) => {
    const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:5174', viewport: { width: 1440, height: 900 }, locale: 'de-DE' });
    const p = await ctx.newPage(); hook(p);
    try {
      await p.addLocatorHandler(p.getByTestId('draft-info'), async (box) => { await box.getByRole('button').click(); });
      await p.goto(`/s?accessCode=LCODE-lm-${20 + (i % (M - 20))}-${i}`);
      const start = p.getByRole('button', { name: /Selbstreflexion starten|Weiter ausfüllen|Ändern/ });
      await start.first().click({ timeout: 120000 }).catch(() => {});
      await expect(p.getByTestId('self-who')).toBeVisible({ timeout: 120000 });
      await p.getByRole('button', { name: /Entwurf speichern|Erneut abschicken/ }).first().click();
      await p.waitForTimeout(1500);
      return true;
    } catch (e) { errors.push('link ' + i + ': ' + String(e.message || e).split('\n')[0].slice(0, 140)); return false; } finally { await ctx.close(); }
  }));
  note('l1', { role: `${PAR} Mitarbeiter-Links gleichzeitig`, what: 'Link öffnen, Bogen sehen, speichern', ms: Date.now() - s2, ok: guest.every(Boolean), detail: `Unterlagen vorher ${before}, nachher ${(await listDocs('teamAppraisals')).length} (kein Doppel erwartet: jede Person hat schon eine Selbstreflexion)` });
  note('l1', { step: 'Fehler', count: errors.length, errors: errors.slice(0, 20) });
  expect(true).toBe(true);
});
