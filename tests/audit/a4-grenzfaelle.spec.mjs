// Audit A4: Grenzfälle. Versucht, die App mit realistischem Fehlverhalten aus dem Tritt zu bringen.
import { test, expect, seed, readDoc } from '../web/helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';
import { personas, signIn, signOut, watch, note, shot, EMIL, USERS, YEAR, NEXT_YEAR } from './lib.mjs';

const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const team = async (page) => { await page.goto('/team'); await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 20000 }); };
const count = async (c) => (await listDocs(c)).length;
const toasts = async (page) => (await page.locator('[role="status"]:visible, [role="alert"]:visible').allInnerTexts()).join(' | ').replace(/\s+/g, ' ').slice(0, 200);

test('A4 Grenzfälle', async ({ page, context }) => {
  await seed(); await personas();
  const w = watch(page); let n = 0;
  const FROM = Number(process.env.AUDIT_FROM || 1);
  const step = async (area, name, fn) => {
    n++; if (n < FROM) return;
    try { const detail = await fn(); const x = w.take(); note('a4', { n, area, step: name, result: x.errors.length ? 'PARTIAL' : 'PASS', detail: detail || '', errors: x.errors, failed: x.failed }); }
    catch (e) { const x = w.take(); await shot(page, 'a4-' + String(n).padStart(2, '0')); note('a4', { n, area, step: name, result: 'FAIL', detail: String(e.message || e).split('\n').slice(0, 6).join(' | ').slice(0, 500), errors: x.errors, failed: x.failed }); }
  };

  // ---------- Anmeldung ----------
  await step('Anmeldung', 'Leeres Formular absenden', async () => {
    await page.goto('/anmelden'); await page.getByRole('button', { name: 'Anmelden' }).click(); await page.waitForTimeout(800);
    expect(page.url()).toContain('/anmelden'); return await toasts(page) || (await page.locator('#login-error').innerText().catch(() => '(keine Meldung)'));
  });
  await step('Anmeldung', 'Falsches Passwort, fremde Adresse, Sonderzeichen', async () => {
    const out = [];
    for (const [m, pw] of [[USERS.managerA.email, 'falsch'], ['jemand@gmail.com', 'Test-1234'], ["' OR 1=1 --@niederwiesergroup.com", 'x'], ['<script>alert(1)</script>@niederwiesergroup.com', 'x']]) {
      await page.getByLabel('E-Mail-Adresse').fill(m); await page.getByLabel('Passwort').fill(pw); await page.getByRole('button', { name: 'Anmelden' }).click(); await page.waitForTimeout(1500);
      out.push((await page.locator('#login-error').innerText().catch(() => '(keine Meldung)')).slice(0, 70));
      expect(page.url()).toContain('/anmelden');
    }
    return out.join(' ‖ ');
  });
  await step('Anmeldung', 'Fünfmal falsches Passwort: Konto bleibt nutzbar oder klare Sperrmeldung', async () => {
    for (let i = 0; i < 5; i++) { await page.getByLabel('E-Mail-Adresse').fill(USERS.managerB.email); await page.getByLabel('Passwort').fill('falsch' + i); await page.getByRole('button', { name: 'Anmelden' }).click(); await page.waitForTimeout(700); }
    return (await page.locator('#login-error').innerText().catch(() => '')).slice(0, 100);
  });

  // ---------- Führungskraft: Team ----------
  await signIn(page, USERS.managerA);
  await step('Team', 'Mitarbeiter mit Skript-Text und Sonderzeichen im Namen: wird als Text gezeigt, nichts wird ausgeführt', async () => {
    await team(page);
    await page.evaluate(() => { window.__xss = 0; });
    await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
    const d = page.getByRole('dialog');
    await d.locator('#add-name').fill('<img src=x onerror="window.__xss=1"> O\'Brien & „Söhne“ 😀'); await d.locator('#add-pos').fill('<b>fett</b>');
    await d.getByRole('button', { name: 'Hinzufügen' }).click();
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__xss)).toBe(0);
    await expect(page.getByTestId('team-table')).toContainText("O'Brien & „Söhne“");
    expect(await page.getByTestId('team-table').locator('img[src="x"]').count()).toBe(0);
  });
  await step('Team', 'Sehr langer Name (300 Zeichen): Tabelle läuft nicht aus dem Bild', async () => {
    await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
    const d = page.getByRole('dialog');
    await d.locator('#add-name').fill('Langer Name '.repeat(25)); await d.locator('#add-pos').fill('P');
    const ok = d.getByRole('button', { name: /Hinzufügen/ }); await ok.click(); await page.waitForTimeout(1200);
    if (await d.count()) { const again = d.getByRole('button', { name: /Trotzdem|Hinzufügen/ }).last(); if (await again.isEnabled()) await again.click(); await page.waitForTimeout(1000); }
    const stored = (await listDocs('teamMembers')).map((x) => x.fields.name?.stringValue || '').find((x) => x.startsWith('Langer Name'));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    return 'gespeicherte Länge: ' + (stored ? stored.length : 'nicht gespeichert: ' + await toasts(page));
  });
  await step('Team', 'Doppelklick auf „Hinzufügen“: nur ein Eintrag', async () => {
    const before = await count('teamMembers');
    await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
    const d = page.getByRole('dialog');
    await d.locator('#add-name').fill('Doppel Klick'); await d.locator('#add-pos').fill('Test');
    await d.getByRole('button', { name: 'Hinzufügen' }).dblclick().catch(() => {});
    await page.waitForTimeout(2000);
    expect(await count('teamMembers')).toBe(before + 1);
  });

  // ---------- Zielvereinbarung ----------
  await step('Zielvereinbarung', 'Gewichte ungleich 100 %: Abschließen wird aufgehalten oder klar gewarnt', async () => {
    await page.goto(`/team/ziele?m=tm-david&jahr=${NEXT_YEAR}`); await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    const goals = page.getByTestId('goal-rows').locator('> li');
    await goals.nth(0).getByLabel('Ziel', { exact: true }).fill('A'); await goals.nth(0).getByLabel('Gewicht in %').fill('80');
    await goals.nth(1).getByLabel('Ziel', { exact: true }).fill('B'); await goals.nth(1).getByLabel('Gewicht in %').fill('80');
    const sum = await page.getByTestId('weight-sum').innerText();
    const before = await count('teamAppraisals');
    await page.getByRole('button', { name: 'Abschließen' }).first().click(); await page.waitForTimeout(800);
    const dlg = (await page.getByRole('dialog').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200);
    const btns = await page.getByRole('dialog').getByRole('button').allInnerTexts().catch(() => []);
    await page.keyboard.press('Escape');
    expect(await count('teamAppraisals')).toBe(before);
    return `Summe „${sum}“ · Dialog: ${dlg} · Knöpfe: ${btns.join('/')}`;
  });
  await step('Zielvereinbarung', 'Gewicht negativ, Text, riesig', async () => {
    const g = page.getByTestId('goal-rows').locator('> li').nth(0).getByLabel('Gewicht in %');
    const out = [];
    for (const v of ['-20', 'abc', '99999', '33,5', '']) { await g.fill(v).catch(() => {}); await g.blur(); out.push(`„${v}“→„${await g.inputValue()}“ (${await page.getByTestId('weight-sum').innerText()})`); }
    return out.join(' · ');
  });
  await step('Zielvereinbarung', 'Über das Menü weggehen mit ungespeicherten Eingaben: Nachfrage, „Weiter bearbeiten“ behält alles', async () => {
    await page.getByTestId('goal-rows').locator('> li').nth(0).getByLabel('Ziel', { exact: true }).fill('Nicht verlieren');
    await page.getByRole('navigation', { name: 'Hauptnavigation' }).filter({ visible: true }).getByRole('link', { name: 'Start' }).click();
    const d = page.getByRole('dialog'); await expect(d).toBeVisible({ timeout: 5000 });
    await d.getByRole('button', { name: 'Weiter bearbeiten' }).click();
    await expect(page.getByTestId('goal-rows').locator('> li').nth(0).getByLabel('Ziel', { exact: true })).toHaveValue('Nicht verlieren');
  });
  await step('Zielvereinbarung', 'Seite neu laden mit ungespeicherten Eingaben: Browser fragt nach', async () => {
    await page.goto(`/team/ziele?m=tm-david&jahr=${NEXT_YEAR}`); await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    await page.getByTestId('goal-rows').locator('> li').nth(0).getByLabel('Ziel', { exact: true }).fill('Nicht verlieren');
    let asked = false; page.once('dialog', (d) => { asked = true; d.accept().catch(() => {}); });
    await page.reload({ timeout: 6000 }).catch(() => {}); await page.waitForTimeout(2500);
    return asked ? 'Browser hat nachgefragt' : 'KEINE Nachfrage; Eingaben nach dem Laden: „' + (await page.getByTestId('goal-rows').locator('> li').nth(0).getByLabel('Ziel', { exact: true }).inputValue().catch(() => '?')) + '“';
  });

  // ---------- Beurteilung ----------
  await step('Beurteilung', 'Erreichung -5, 999, Text, Komma', async () => {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`); await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    const a = page.getByTestId('goal-rows').locator('> li').nth(0).getByLabel('Erreichung in %');
    const out = [];
    for (const v of ['-5', '999', 'abc', '110,5', '']) { await a.fill(v).catch(() => {}); await a.blur(); out.push(`„${v}“→„${await a.inputValue()}“ GPS ${await page.getByTestId('review-gps').filter({ visible: true }).first().innerText()}`); }
    return out.join(' · ');
  });
  await step('Beurteilung', '10 000 Zeichen und Emoji in der Begründung: speichern und wieder laden', async () => {
    await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}`); await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    const long = 'Lang 😀 äöü ß <b>x</b> '.repeat(500);
    await page.locator('[data-comp="fach"]').getByLabel(/Begründung/).fill(long);
    await page.getByRole('button', { name: 'Entwurf speichern' }).first().click(); await page.waitForTimeout(600);
    const dlg = page.getByRole('dialog'); if (await dlg.count()) await dlg.getByRole('button').last().click();
    await page.waitForTimeout(2000);
    const msg = await toasts(page);
    const doc = (await listDocs('teamAppraisals')).find((d) => d.fields.employeeId?.stringValue === 'tm-david' && d.fields.type?.stringValue === 'review');
    const stored = doc?.fields.coreComments?.mapValue?.fields?.fach?.stringValue || '';
    expect(stored.length).toBe(long.trim().length);
    return msg;
  });
  await step('Beurteilung', 'Doppelklick auf „Entwurf speichern“ bei neuer Beurteilung: keine doppelte Unterlage', async () => {
    const reviews = async () => (await listDocs('teamAppraisals')).filter((d) => d.fields.employeeId?.stringValue === 'tm-emil' && d.fields.type?.stringValue === 'review').length;
    const before = await reviews();
    await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`); await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('x');
    await page.getByRole('button', { name: 'Entwurf speichern' }).first().dblclick().catch(() => {});
    await page.waitForTimeout(2500);
    await page.getByRole('button', { name: 'Entwurf speichern' }).first().click().catch(() => {});
    await page.waitForTimeout(2000);
    expect(await reviews()).toBe(before + 1);
  });
  await step('Beurteilung', 'Ohne Netz speichern: klare Meldung, Eingaben bleiben stehen, nach Rückkehr speicherbar', async () => {
    await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Offline getippt');
    await context.setOffline(true); await page.waitForTimeout(500);
    await page.getByRole('button', { name: 'Entwurf speichern' }).first().click(); await page.waitForTimeout(3000);
    const msg = await toasts(page);
    const banner = await page.getByTestId('offline-banner').count();
    await context.setOffline(false); await page.waitForTimeout(1500);
    await expect(page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/)).toHaveValue('Offline getippt');
    await page.getByRole('button', { name: 'Entwurf speichern' }).first().click(); await page.waitForTimeout(2500);
    const doc = (await listDocs('teamAppraisals')).find((d) => d.fields.employeeId?.stringValue === 'tm-emil' && d.fields.type?.stringValue === 'review');
    expect(doc.fields.formData.mapValue.fields.strengths1.stringValue).toBe('Offline getippt');
    return `Hinweis-Leiste: ${banner ? 'ja' : 'nein'} · Meldung: ${msg}`;
  });
  await step('Beurteilung', 'Zwei Fenster bearbeiten dieselbe Beurteilung: Was passiert mit der ersten Änderung?', async () => {
    const url = `/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`;
    const p2 = await context.newPage();
    await page.goto(url); await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    await p2.goto(url); await expect(p2.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    const save = async (pg) => { await pg.getByRole('button', { name: 'Abschließen' }).first().click(); await pg.waitForTimeout(700); const d = pg.getByRole('dialog'); for (let i = 0; i < 2 && await d.count(); i++) { await d.getByRole('button').last().click(); await pg.waitForTimeout(700); } await pg.waitForTimeout(1500); };
    await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Fenster 1');
    await page.getByTestId('sec-strengths').getByLabel(/Persönliche Stärken/).fill('Nur in Fenster 1 geändert');
    await save(page);
    await p2.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Fenster 2');
    await save(p2);
    const msg2 = (await p2.locator('[role="status"]:visible, [role="alert"]:visible, [role="dialog"]:visible').allInnerTexts()).join('|').replace(/\s+/g, ' ').slice(0, 160);
    await p2.close();
    const d = await readDoc('teamAppraisals/ap-clara-review');
    const lost = d.formData.strengths2 !== 'Nur in Fenster 1 geändert';
    return `gespeichert: strengths1=„${d.formData.strengths1}“, strengths2=„${d.formData.strengths2}“ · ${lost ? 'ÄNDERUNG AUS FENSTER 1 ÜBERSCHRIEBEN' : 'beide Änderungen erhalten'} · Fenster 2 meldete: ${msg2} · Fassungen im Verlauf: ${(d.versionHistory || []).length}`;
  });

  // ---------- Adressen von Hand ändern ----------
  await step('Adressen', 'Unterlage einer anderen Person in den Bogen schmuggeln; unbekannte Kennungen; unsinniges Jahr', async () => {
    const out = [];
    for (const u of [`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-clara-review`, `/team/beurteilung?m=tm-frieda&jahr=${YEAR}&id=ap-frieda-review`, '/team/beurteilung?m=gibt-es-nicht&jahr=' + YEAR, `/team/beurteilung?m=tm-clara&jahr=abcd`, `/team/beurteilung?m=tm-clara&jahr=1900`, '/team/akte?m=', '/team/ziele?m=tm-clara&jahr=' + YEAR + '&id=ap-clara-review', '/team/zwischenstand?m=../../hr']) {
      await page.goto(u); await page.waitForTimeout(2200);
      out.push(u.replace(/^\/team\//, '') + ' → ' + (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 70));
    }
    return out.join(' ‖ ');
  });
  await signOut(page);

  // ---------- Mitarbeiter ----------
  await signIn(page, EMIL);
  await step('Selbstreflexion', 'Abschicken ohne jede Eingabe: Übersicht, was leer ist; danach erneut öffnen und noch einmal abschicken', async () => {
    const selfs = async () => (await listDocs('teamAppraisals')).filter((d) => d.fields.employeeId?.stringValue === 'tm-emil' && /self/.test(d.fields.type?.stringValue)).length;
    await page.goto('/ich/selbstreflexion'); await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 20000 });
    const gpsBefore = await page.getByTestId('self-gps').innerText();
    await page.getByRole('button', { name: 'Abschicken' }).click();
    const dlg = (await page.getByRole('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 220);
    await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
    await expect(page).toHaveURL(/\/ich$/, { timeout: 15000 });
    await page.goto('/ich/selbstreflexion'); await page.waitForTimeout(2500);
    const again = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 160);
    const b = page.getByRole('button', { name: 'Abschicken' });
    if (await b.count() && await b.isEnabled()) { await b.click(); const d2 = page.getByRole('dialog'); await page.waitForTimeout(500); if (await d2.count()) await d2.getByRole('button').last().click(); await page.waitForTimeout(2000); }
    expect(await selfs()).toBe(1);
    return `GPS-Vorschau mit vorbelegten Zielen ohne Erreichung: ${gpsBefore} · Prüf-Dialog: ${dlg} · nach dem Abschicken: ${again}`;
  });
  await step('Selbstreflexion', 'Mitarbeiter-Link derselben Person ohne Anmeldung: dieselbe Unterlage, kein Doppel', async () => {
    await signOut(page);
    await page.goto('/s?accessCode=CODE-tm-emil'); await page.waitForTimeout(3500);
    const txt = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200);
    const n2 = (await listDocs('teamAppraisals')).filter((d) => d.fields.employeeId?.stringValue === 'tm-emil' && /self/.test(d.fields.type?.stringValue)).length;
    expect(n2).toBe(1);
    return txt;
  });

  // ---------- HR ----------
  await signIn(page, USERS.hr);
  await step('HR', 'Sich selbst sperren oder löschen ist nicht möglich', async () => {
    await page.goto('/hr/benutzer'); await page.waitForTimeout(2500);
    const r = page.locator('main tr', { hasText: USERS.hr.email });
    await r.getByRole('button', { name: /^Aktionen für/ }).click();
    const items = await page.getByRole('menuitem').filter({ visible: true }).allInnerTexts();
    await page.keyboard.press('Escape');
    expect(items.some((i) => /sperren|löschen/i.test(i))).toBe(false);
    return items.join(', ');
  });
  await step('HR', 'Gehaltsrunde: negative Zahl, Text, riesige Zahl', async () => {
    await page.goto('/gehalt'); await expect(page.getByTestId('salary-table')).toBeVisible({ timeout: 20000 });
    const inp = page.getByTestId('salary-table').locator('tbody tr').first().locator('input').first();
    const out = [];
    for (const v of ['-5000', 'abc', '99999999999', '42000']) { await inp.fill(v).catch(() => {}); await inp.blur(); await page.waitForTimeout(500); out.push(`„${v}“→„${await inp.inputValue()}“ Budget: ${(await page.getByTestId('salary-budget').innerText()).replace(/\s+/g, ' ').slice(0, 50)}`); }
    return out.join(' · ');
  });
  await step('HR', 'CSV-Export: Zelle, die mit „=“ beginnt, wird nicht als Formel ausgegeben', async () => {
    await page.goto('/hr'); await page.waitForTimeout(2500);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'CSV exportieren' }).click()]);
    const fs = await import('node:fs'); const txt = fs.readFileSync(await dl.path(), 'utf8');
    const bad = txt.split('\n').filter((l) => /(^|;|,)"?[=+\-@]/.test(l) && /img src|Langer|Doppel/.test(l));
    return `Zeilen: ${txt.split('\n').length} · Trennzeichen: ${txt.includes(';') ? ';' : ','} · beginnt mit BOM: ${txt.charCodeAt(0) === 0xfeff} · verdächtige Zeilen: ${bad.length}`;
  });
  await step('HR', 'Sicherung laden mit kaputter Datei: klare Meldung, nichts wird geändert', async () => {
    const before = await count('teamAppraisals');
    await page.goto('/hr/sicherung'); await page.waitForTimeout(2000);
    const input = page.locator('input[type="file"]').first();
    await input.setInputFiles({ name: 'kaputt.json', mimeType: 'application/json', buffer: Buffer.from('{ das ist kein json') });
    await page.waitForTimeout(1500);
    const msg = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 200) + ' | ' + await toasts(page);
    expect(await count('teamAppraisals')).toBe(before);
    return msg;
  });
  await step('HR', 'Suche in der HR-Liste mit Sonderzeichen', async () => {
    await page.goto('/hr'); await page.waitForTimeout(2000);
    const out = [];
    for (const q of ['.*', '(', "'; drop", '%', 'ÄÖÜ']) { await page.getByLabel('Nach Name suchen').fill(q); await page.waitForTimeout(400); out.push(`„${q}“: ${await page.locator('main table').last().locator('tbody tr').count()} Zeilen`); }
    return out.join(' · ');
  });
  expect(true).toBe(true);
});
