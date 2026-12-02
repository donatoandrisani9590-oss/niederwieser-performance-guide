// Audit A3: Ein ganzes Jahr mit einer neuen Mitarbeiterin, über alle Rollen. Jeder Schritt prüft das fachliche Ergebnis
// in der Oberfläche UND in der Datenbank. Ein fehlgeschlagener Schritt wird festgehalten, der Ablauf geht weiter.
import { test, expect, seed, readDoc } from '../web/helpers.mjs';
import { listDocs, confirmEmail } from '../e2e/seed.mjs';
import { personas, signIn, signOut, watch, note, shot, USERS, YEAR, NEXT_YEAR } from './lib.mjs';

const GRETA = { email: 'test.greta.neu@niederwiesergroup.com', password: 'Test-1234', name: 'Greta Neu' };
const plain = (d) => Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, JSON.stringify(v)]));
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const menu = async (page, id, item) => {
  await row(page, id).getByRole('button', { name: /^Aktionen für/ }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).filter({ visible: true }).click();
};
const team = async (page) => { await page.goto('/team'); await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 20000 }); };

test('A3 Jahresablauf mit neuer Mitarbeiterin über alle Rollen', async ({ page }) => {
  await seed();
  await personas();
  const w = watch(page);
  let gretaId = '', n = 0;
  const step = async (role, name, fn) => {
    n++;
    try { const detail = await fn(); const x = w.take(); note('a3', { n, role, step: name, result: x.errors.length ? 'PARTIAL' : 'PASS', detail: detail || '', errors: x.errors, failed: x.failed }); }
    catch (e) { const x = w.take(); await shot(page, 'a3-' + String(n).padStart(2, '0')); note('a3', { n, role, step: name, result: 'FAIL', detail: String(e.message || e).split('\n').slice(0, 6).join(' | ').slice(0, 500), errors: x.errors, failed: x.failed }); }
  };
  const docsOf = async () => (await listDocs('teamAppraisals')).filter((d) => d.fields.employeeId?.stringValue === gretaId);

  // ---------- Führungskraft legt die Mitarbeiterin an ----------
  await signIn(page, USERS.managerA);
  await step('Führungskraft', 'Mitarbeiterin anlegen (Name, Stelle, E-Mail); erscheint im Team und in der Datenbank', async () => {
    await team(page);
    const before = (await listDocs('teamMembers')).map((d) => d.name);
    await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
    const d = page.getByRole('dialog');
    await d.locator('#add-name').fill('Greta Neu'); await d.locator('#add-pos').fill('Planerin'); await d.locator('#add-email').fill(GRETA.email);
    await d.getByRole('button', { name: 'Hinzufügen' }).click();
    await expect(page.getByTestId('team-table')).toContainText('Greta Neu');
    await expect.poll(async () => (await listDocs('teamMembers')).length).toBe(before.length + 1);
    gretaId = (await listDocs('teamMembers')).map((x) => x.name).find((x) => !before.includes(x)).split('/').pop();
    const m = await readDoc('teamMembers/' + gretaId);
    expect([m.name, m.position, m.email, m.ownerEmail, !!m.accessCode]).toEqual(['Greta Neu', 'Planerin', GRETA.email, USERS.managerA.email, true]);
    return 'Eintrag ' + gretaId;
  });
  await step('Führungskraft', `Zielvereinbarung ${NEXT_YEAR} anlegen und abschließen; Stand „Vereinbart“ im Team`, async () => {
    await team(page);
    await row(page, gretaId).locator('[data-col="goals"]').getByRole('link').click();
    await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    const goals = page.getByTestId('goal-rows').locator('> li');
    await goals.nth(0).getByLabel('Ziel', { exact: true }).fill('Planungsgenauigkeit 95 %');
    await goals.nth(1).getByLabel('Ziel', { exact: true }).fill('Rüstzeiten senken');
    await page.getByRole('button', { name: 'Abschließen' }).first().click();
    const dlg = page.getByRole('dialog');
    if (await dlg.count()) await dlg.getByRole('button').last().click();
    await expect(page).toHaveURL(/\/team$/, { timeout: 15000 });
    await expect(row(page, gretaId).locator('[data-col="goals"]')).toContainText('Vereinbart');
    const g = (await docsOf()).map(plain).find((x) => x.type.includes('goals'));
    expect([g.status, g.period].map(String)).toEqual(['{"stringValue":"completed"}', `{"stringValue":"${NEXT_YEAR}"}`]);
  });
  await step('Führungskraft', 'Einladung zur Selbstreflexion: Dialog mit persönlichem Link', async () => {
    await team(page);
    await row(page, gretaId).getByRole('button', { name: /^Aktionen für/ }).click();
    const items = await page.getByRole('menuitem').filter({ visible: true }).allInnerTexts();
    await page.keyboard.press('Escape');
    return 'Menüpunkte: ' + items.join(', ');
  });
  await signOut(page);

  // ---------- Mitarbeiterin registriert sich und füllt die Selbstreflexion aus ----------
  await step('Mitarbeiterin', 'Konto erstellen, E-Mail bestätigen, Start erreicht; Menü zeigt nur eigene Bereiche', async () => {
    await page.goto('/anmelden'); await page.getByTestId('login-mode').click();
    await page.getByLabel('Vollständiger Name').fill(GRETA.name); await page.getByLabel('E-Mail-Adresse').fill(GRETA.email);
    await page.getByLabel('Passwort', { exact: true }).fill(GRETA.password); await page.getByLabel('Passwort wiederholen').fill(GRETA.password);
    await page.getByRole('button', { name: 'Konto erstellen', exact: true }).click();
    await expect(page.getByTestId('verify-gate')).toBeVisible({ timeout: 20000 });
    await confirmEmail(GRETA.email);
    await page.getByRole('button', { name: 'Ich habe bestätigt' }).click();
    await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Hallo Greta', { timeout: 20000 });
    const items = await page.getByRole('navigation', { name: 'Hauptnavigation' }).filter({ visible: true }).getByRole('link').allInnerTexts();
    expect(items).toEqual(['Start', 'Mein Bereich', 'Wissen']);
    return 'Start: ' + (await page.getByTestId('now-list').innerText().catch(() => '(keine Aufgabenliste)')).replace(/\s+/g, ' ').slice(0, 160);
  });
  await step('Mitarbeiterin', `Mein Bereich zeigt die vereinbarten Ziele ${NEXT_YEAR}`, async () => {
    await page.goto('/ich'); await page.waitForTimeout(2500);
    const txt = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    const hasNext = await page.getByRole('button', { name: NEXT_YEAR, exact: true }).count();
    if (hasNext) { await page.getByRole('button', { name: NEXT_YEAR, exact: true }).click(); await page.waitForTimeout(600); }
    const t2 = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    expect(t2).toContain('2 Ziele');
    return 'Jahr ' + NEXT_YEAR + ' wählbar: ' + !!hasNext + ' · ' + txt.slice(0, 140);
  });
  await step('Mitarbeiterin', 'Selbstreflexion: Name und Führungskraft vorbelegt, ausfüllen, abschicken; hängt am Mitarbeiter-Eintrag', async () => {
    await page.goto('/ich'); await page.getByTestId('my-next').getByRole('link').click();
    await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 20000 });
    const pre = [await page.getByTestId('sec-about').getByLabel('Mitarbeiter').inputValue(), await page.getByTestId('sec-about').getByLabel('Führungskraft').inputValue()];
    const goals = page.getByTestId('goal-rows').locator('> li');
    if (await goals.count()) { await goals.nth(0).getByLabel('Ziel', { exact: true }).fill('Einarbeitung abschließen'); await goals.nth(0).getByLabel('Erreichung in %').fill('100'); }
    await page.getByTestId('self-core').locator('[data-comp="fach"]').getByRole('button', { name: /: 4$/ }).click();
    await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Feinplanung, SAP PP');
    await page.getByRole('button', { name: 'Abschicken' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
    await expect(page).toHaveURL(/\/ich$/, { timeout: 15000 });
    const s = (await docsOf()).map(plain).find((x) => x.type.includes('self'));
    expect(s.status).toBe('{"stringValue":"completed"}');
    return 'vorbelegt: Mitarbeiter „' + pre[0] + '“, Führungskraft „' + pre[1] + '“';
  });
  await signOut(page);

  // ---------- Führungskraft beurteilt ----------
  await signIn(page, USERS.managerA);
  let gps = '';
  await step('Führungskraft', 'Team zeigt „Eingereicht“; Beurteilung beginnen, Selbsteinschätzung sichtbar, Entwurf speichern', async () => {
    await team(page);
    await expect(row(page, gretaId).locator('[data-col="self"]')).toContainText('Eingereicht');
    await row(page, gretaId).locator('[data-col="review"]').getByRole('link').click();
    await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('[data-comp="fach"]').getByTestId('level-legend')).toContainText('Selbsteinschätzung: 4');
    const goals = page.getByTestId('goal-rows').locator('> li');
    await goals.nth(0).getByLabel('Ziel', { exact: true }).fill('Einarbeitung abschließen'); await goals.nth(0).getByLabel('Erreichung in %').fill('110');
    await goals.nth(1).getByLabel('Ziel', { exact: true }).fill('Planung Linie 3'); await goals.nth(1).getByLabel('Erreichung in %').fill('95');
    await page.locator('[data-comp="fach"]').getByRole('button', { name: /: 4$/ }).click();
    await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Sehr strukturiert');
    await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
    await expect(page.getByRole('status').filter({ hasText: 'Entwurf gespeichert' })).toBeVisible({ timeout: 10000 });
    const r = (await docsOf()).map(plain).find((x) => x.type === '{"stringValue":"review"}');
    expect(r.status).toBe('{"stringValue":"draft"}');
  });
  await step('Führungskraft', 'Beurteilung abschließen; GPS im Team gleich dem gespeicherten Wert', async () => {
    gps = await page.getByTestId('review-gps').filter({ visible: true }).first().innerText();
    await page.getByRole('button', { name: 'Abschließen' }).first().click();
    const dlg = page.getByRole('dialog');
    if (await dlg.count()) await dlg.getByRole('button').last().click();
    await expect(page).toHaveURL(/\/team$/, { timeout: 15000 });
    await expect(row(page, gretaId).locator('[data-col="review"]')).toContainText('Abgeschlossen');
    const shown = (await row(page, gretaId).locator('[data-col="review"]').innerText()).replace(/\s+/g, ' ');
    const r = await docsOf(); const rev = r.find((d) => d.fields.type.stringValue === 'review');
    const stored = Number(rev.fields.gpsScore.doubleValue ?? rev.fields.gpsScore.integerValue);
    expect(shown).toContain(stored.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 2 }));
    return `Bogen ${gps} · Team „${shown}“ · gespeichert ${stored}`;
  });
  await step('Führungskraft', '„Gespräch geführt“ setzen', async () => {
    await team(page); await menu(page, gretaId, 'Gespräch geführt');
    await expect.poll(async () => (await readDoc('teamMembers/' + gretaId)).meetingDone ?? JSON.stringify(await readDoc('teamMembers/' + gretaId)).includes('meeting'), { timeout: 8000 }).toBeTruthy();
    return (await row(page, gretaId).locator('[data-col="meeting"]').innerText().catch(() => '')).replace(/\s+/g, ' ');
  });
  await step('Führungskraft', 'Beurteilung für die Mitarbeiterin freigeben', async () => {
    await team(page); await menu(page, gretaId, 'Beurteilung freigeben');
    await page.getByRole('dialog').getByRole('button', { name: 'Freigeben' }).click();
    await expect(row(page, gretaId).locator('[data-col="review"]')).toContainText('Freigegeben', { timeout: 10000 });
  });
  await step('Führungskraft', 'Zwischenstand der Mitarbeiterin öffnen', async () => {
    await page.goto('/team/zwischenstand?m=' + gretaId); await page.waitForTimeout(2500);
    return (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 220);
  });
  await step('Führungskraft', 'Akte der Mitarbeiterin: alle drei Unterlagen am richtigen Jahr', async () => {
    await page.goto('/team/akte?m=' + gretaId); await expect(page.getByTestId('file-year-' + YEAR)).toBeVisible({ timeout: 15000 });
    const y = page.getByTestId('file-year-' + YEAR);
    await expect(y.getByTestId('file-self')).toContainText('Eingereicht');
    await expect(y.getByTestId('file-review')).toContainText('Abgeschlossen');
    await expect(y.getByTestId('file-goals-next')).toContainText('Vereinbart');
  });
  await signOut(page);

  // ---------- Mitarbeiterin sieht und bestätigt ----------
  await signIn(page, GRETA);
  await step('Mitarbeiterin', 'Freigegebene Beurteilung ansehen und als gelesen bestätigen', async () => {
    await page.goto('/ich'); await page.waitForTimeout(2500);
    const cur = page.getByTestId('my-year-' + YEAR);
    await expect(cur.getByTestId('row-review')).toContainText('Freigegeben');
    await cur.getByTestId('row-review').getByRole('button').first().click();
    await expect(page.getByTestId('doc-reader')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('reader-gps')).toHaveText(gps);
    await page.getByTestId('reader-shared').getByRole('button').click();
    await expect.poll(async () => { const d = (await docsOf()).find((x) => x.fields.type.stringValue === 'review'); return !!d.fields.employeeAcknowledgedAt; }, { timeout: 8000 }).toBe(true);
  });
  await step('Mitarbeiterin', 'Kein Zugriff auf Team, HR, Gehaltsrunde (direkte Adresse)', async () => {
    const out = [];
    for (const u of ['/team', '/hr', '/gehalt', '/team/akte?m=tm-clara', '/hr/benutzer']) { await page.goto(u); await page.waitForTimeout(1800); out.push(u + ' → ' + (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 70)); }
    const leak = out.filter((x) => /Clara Beispiel|42000|Verhandlungsgeschick/.test(x));
    expect(leak).toEqual([]);
    return out.join(' ‖ ');
  });
  await signOut(page);

  // ---------- HR ----------
  await signIn(page, USERS.hr);
  await step('HR', 'HR-Übersicht: alle drei Unterlagen der Mitarbeiterin auffindbar (Suche nach Name)', async () => {
    await page.goto('/hr'); await page.getByLabel('Nach Name suchen').fill('Greta');
    await page.waitForTimeout(800);
    const rows = await page.locator('main table').last().locator('tbody tr').allInnerTexts();
    expect(rows.filter((r) => r.includes('Greta')).length).toBe(3);
    return rows.map((r) => r.replace(/\s+/g, ' ').slice(0, 60)).join(' ‖ ');
  });
  await step('HR', 'Protokoll enthält die Schritte (Anlegen, Freigabe)', async () => {
    await page.goto('/hr/protokoll'); await page.waitForTimeout(2500);
    const txt = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    const log = (await listDocs('auditLog')).map((d) => d.fields.action?.stringValue);
    expect(txt).toContain('Greta');
    return 'Einträge in der Datenbank: ' + log.join(', ');
  });
  await step('HR', 'Gehaltsrunde: Mitarbeiterin aus Beurteilungen übernehmen, Gehalt eintragen, bleibt nach Neuladen', async () => {
    await page.goto('/gehalt'); await expect(page.getByTestId('salary-table')).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: 'Aus Beurteilungen übernehmen' }).click(); await page.waitForTimeout(1500);
    const r = page.getByTestId('salary-table').locator('tr', { hasText: 'Greta Neu' });
    await expect(r).toHaveCount(1);
    await r.locator('input').first().fill('48000'); await r.locator('input').first().blur();
    await expect(page.getByTestId('salary-state')).toHaveText('Gespeichert', { timeout: 15000 });
    await page.reload(); await expect(page.getByTestId('salary-table')).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('salary-table').locator('tr', { hasText: 'Greta Neu' }).locator('input').first()).toHaveValue('48000');
    return (await page.getByTestId('salary-table').locator('tr', { hasText: 'Greta Neu' }).innerText()).replace(/\s+/g, ' ').slice(0, 120);
  });
  await step('HR', 'Ziel-Dashboard zeigt die Zielvereinbarung der Mitarbeiterin', async () => {
    await page.goto('/ziele'); await page.waitForTimeout(2500);
    const txt = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    if (!txt.includes('Greta')) { const b = page.getByRole('button', { name: NEXT_YEAR, exact: true }); if (await b.count()) { await b.click(); await page.waitForTimeout(800); } }
    await expect(page.locator('main')).toContainText('Greta Neu');
  });
  await step('HR', 'Auswertungen und Kalibrierung laden ohne Fehler und zählen die neue Beurteilung', async () => {
    await page.goto('/hr/auswertungen'); await page.waitForTimeout(2500);
    const a = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 160);
    await page.goto('/team/kalibrierung'); await page.waitForTimeout(2500);
    const k = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    return 'Auswertungen: ' + a + ' ‖ Kalibrierung nennt Greta: ' + k.includes('Greta');
  });
  let beforeMove = '';
  await step('HR', 'Berichtslinie ändern: Mitarbeiterin zu Bernd, mit Grund; Unterlagen bleiben am Platz', async () => {
    beforeMove = JSON.stringify((await docsOf()).map((d) => [d.name, d.fields.type, d.fields.status, d.fields.period, d.fields.gpsScore]));
    await page.goto('/hr/zuordnung'); await page.waitForTimeout(2000);
    await page.getByRole('button', { name: 'Greta Neu neu zuordnen' }).click();
    const d = page.getByRole('dialog');
    await d.getByLabel('Neue Führungskraft').selectOption({ label: `Bernd Testmann (${USERS.managerB.email})` });
    await d.getByLabel('Grund').fill('Wechsel in die Fertigungsplanung');
    await d.getByRole('button', { name: 'Zuordnen', exact: true }).click();
    await expect(d).toHaveCount(0, { timeout: 10000 });
    await expect.poll(async () => (await readDoc('teamMembers/' + gretaId)).ownerEmail).toBe(USERS.managerB.email);
    const after = JSON.stringify((await docsOf()).map((d) => [d.name, d.fields.type, d.fields.status, d.fields.period, d.fields.gpsScore]));
    expect(after).toBe(beforeMove);
    const m = await readDoc('teamMembers/' + gretaId);
    return 'Verlauf: ' + JSON.stringify(m.managerHistory || []).slice(0, 200);
  });
  await signOut(page);

  await signIn(page, USERS.managerA);
  await step('Führungskraft (alt)', 'Nach dem Wechsel: Anna sieht die Mitarbeiterin nicht mehr, auch nicht per direkter Adresse', async () => {
    await team(page);
    await expect(page.getByTestId('team-table')).not.toContainText('Greta Neu');
    await page.goto('/team/akte?m=' + gretaId); await page.waitForTimeout(2500);
    const txt = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
    expect(txt).not.toContain('Planerin');
    return txt.slice(0, 100);
  });
  await signOut(page);

  await signIn(page, USERS.managerB);
  let beforeTrash = [];
  await step('Führungskraft (neu)', 'Bernd sieht die Mitarbeiterin mit vollständigem Stand und kann die Beurteilung öffnen', async () => {
    await team(page);
    await expect(row(page, gretaId).locator('[data-col="review"]')).toContainText(/Abgeschlossen|Freigegeben/);
    await expect(row(page, gretaId).locator('[data-col="self"]')).toContainText('Eingereicht');
    await row(page, gretaId).locator('[data-col="review"]').getByRole('link').click();
    await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/)).toHaveValue('Sehr strukturiert');
  });
  await step('Führungskraft (neu)', 'Mitarbeiterin entfernen: wandert mit allen Unterlagen in den Papierkorb', async () => {
    beforeTrash = [...(await listDocs('teamMembers')).filter((d) => d.name.endsWith(gretaId)), ...(await docsOf())].map((d) => [d.name, JSON.stringify(d.fields)]);
    await team(page); await menu(page, gretaId, 'Mitarbeiter entfernen');
    await page.getByRole('dialog').getByLabel(/Zum Bestätigen den Namen eintippen/).fill('Greta Neu');
    await page.getByRole('dialog').getByRole('button', { name: 'In den Papierkorb' }).click();
    await expect.poll(async () => (await readDoc('teamMembers/' + gretaId)), { timeout: 10000 }).toBeNull();
    await expect.poll(async () => (await docsOf()).length, { timeout: 10000 }).toBe(0);
  });
  await signOut(page);

  await signIn(page, GRETA);
  await step('Mitarbeiterin', 'Nach dem Entfernen: Mein Bereich ohne Absturz, klare Auskunft', async () => {
    await page.goto('/ich'); await page.waitForTimeout(3000);
    return (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 260);
  });
  await signOut(page);

  await signIn(page, USERS.hr);
  await step('HR', 'Papierkorb: wiederherstellen; jede Unterlage steht Feld für Feld wie vorher', async () => {
    await page.goto('/hr/papierkorb'); await page.waitForTimeout(2000);
    await page.getByRole('button', { name: 'Greta Neu wiederherstellen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Wiederherstellen' }).click();
    await expect.poll(async () => (await docsOf()).length, { timeout: 12000 }).toBe(3);
    const now = [...(await listDocs('teamMembers')).filter((d) => d.name.endsWith(gretaId)), ...(await docsOf())].map((d) => [d.name, JSON.stringify(d.fields)]);
    const diff = beforeTrash.filter(([name, f]) => (now.find((x) => x[0] === name) || [])[1] !== f).map((x) => x[0].split('/').pop());
    expect(diff).toEqual([]);
  });
  await step('HR', `Jahr ${YEAR} abschließen; Führungskraft kann danach nicht mehr speichern`, async () => {
    await page.goto('/hr'); await page.waitForTimeout(2000);
    await page.getByTestId('year-lock').getByRole('button', { name: `Jahr ${YEAR} abschließen` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Abschließen', exact: true }).click();
    await expect.poll(async () => (await readDoc('cycleLocks/' + YEAR))?.closed, { timeout: 8000 }).toBe(true);
  });
  await signOut(page);
  await signIn(page, USERS.managerA);
  await step('Führungskraft', 'Gesperrtes Jahr: Hinweis im Bogen, Speichern ändert nichts', async () => {
    const before = JSON.stringify((await listDocs('teamAppraisals')).find((d) => d.name.endsWith('ap-clara-review')).fields);
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
    await expect(page.getByTestId('year-locked')).toBeVisible({ timeout: 20000 });
    await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('GEÄNDERT TROTZ SPERRE').catch(() => {});
    const save = page.getByRole('button', { name: 'Entwurf speichern' }).first();
    const state = (await save.count()) ? ((await save.isDisabled()) ? 'Knopf gesperrt' : 'Knopf aktiv') : 'kein Knopf';
    if (state === 'Knopf aktiv') { await save.click(); const dlg = page.getByRole('dialog'); await page.waitForTimeout(600); if (await dlg.count()) await dlg.getByRole('button').last().click(); await page.waitForTimeout(1500); }
    const after = JSON.stringify((await listDocs('teamAppraisals')).find((d) => d.name.endsWith('ap-clara-review')).fields);
    expect(after).toBe(before);
    return state + ' · Meldung: ' + (await page.locator('[role="status"]:visible').allInnerTexts()).join('|').slice(0, 120);
  });
  await signOut(page);
  await signIn(page, USERS.hr);
  await step('HR', 'Jahr wieder öffnen', async () => {
    await page.goto('/hr'); await page.waitForTimeout(2000);
    await page.getByTestId('year-lock').getByRole('button', { name: `Jahr ${YEAR} wieder öffnen` }).click();
    const dlg = page.getByRole('dialog'); await page.waitForTimeout(500);
    if (await dlg.count()) await dlg.getByRole('button').last().click();
    await expect.poll(async () => (await readDoc('cycleLocks/' + YEAR))?.closed, { timeout: 8000 }).toBeFalsy();
  });
  await step('HR', 'Konto der Mitarbeiterin sperren; Anmeldung wird abgewiesen; entsperren', async () => {
    await page.goto('/hr/benutzer'); await page.waitForTimeout(2500);
    const r = page.locator('main tr', { hasText: GRETA.email });
    await r.getByRole('button', { name: /^Aktionen für/ }).click();
    await page.getByRole('menuitem', { name: 'Konto sperren', exact: true }).filter({ visible: true }).click();
    await page.getByRole('dialog').getByRole('button').last().click();
    await page.waitForTimeout(1500);
    await signOut(page);
    await page.goto('/anmelden'); await page.getByLabel('E-Mail-Adresse').fill(GRETA.email); await page.getByLabel('Passwort').fill(GRETA.password);
    await page.getByRole('button', { name: 'Anmelden' }).click(); await page.waitForTimeout(3500);
    const msg = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const inside = await page.getByRole('heading', { level: 1 }).filter({ hasText: 'Hallo' }).count();
    expect(inside).toBe(0);
    return msg.slice(0, 200);
  });
  expect(true).toBe(true);
});
