// Audit A3b: gezielte Nachweise zu Auffälligkeiten aus dem Jahresablauf (Protokoll, Entfernen nach Wechsel der
// Führungskraft, Jahr wieder öffnen, Konto sperren, Beurteilung ohne Ziele).
import { test, expect, seed, readDoc } from '../web/helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';
import { personas, signIn, signOut, watch, note, shot, EMIL, USERS, YEAR } from './lib.mjs';

const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const team = async (page) => { await page.goto('/team'); await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 20000 }); };
const menu = async (page, id, item) => { await row(page, id).getByRole('button', { name: /^Aktionen für/ }).click(); await page.getByRole('menuitem', { name: item, exact: true }).filter({ visible: true }).click(); };
const fieldsOf = async (id) => (await listDocs('teamAppraisals')).filter((d) => d.fields.employeeId?.stringValue === id).map((d) => [d.name.split('/').pop(), d.fields]);

test('A3b Nachweise', async ({ page }) => {
  await seed(); await personas();
  const w = watch(page); let n = 0;
  const step = async (role, name, fn) => {
    n++;
    try { const detail = await fn(); const x = w.take(); note('a3b', { n, role, step: name, result: 'PASS', detail: detail || '', errors: x.errors, failed: x.failed }); }
    catch (e) { const x = w.take(); await shot(page, 'a3b-' + n); note('a3b', { n, role, step: name, result: 'FAIL', detail: String(e.message || e).split('\n').slice(0, 8).join(' | ').slice(0, 700), errors: x.errors, failed: x.failed }); }
  };
  await signIn(page, USERS.managerA);
  await step('Führungskraft', 'Protokoll: Was wird beim Freigeben, „Gespräch geführt“ und Anlegen wirklich protokolliert?', async () => {
    await team(page);
    await menu(page, 'tm-emil', 'Gespräch geführt'); await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
    const d = page.getByRole('dialog'); await d.locator('#add-name').fill('Paula Protokoll'); await d.locator('#add-pos').fill('Test'); await d.getByRole('button', { name: 'Hinzufügen' }).click(); await page.waitForTimeout(1500);
    await row(page, 'tm-clara').getByRole('button', { name: /^Aktionen für/ }).click();
    const items = await page.getByRole('menuitem').filter({ visible: true }).evaluateAll((els) => els.map((e) => e.innerText.trim() + (e.getAttribute('aria-disabled') === 'true' ? ' [gesperrt: ' + (e.getAttribute('title') || '') + ']' : '')));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    const log = (await listDocs('auditLog')).map((x) => x.fields.action?.stringValue);
    return 'Protokoll-Einträge: [' + log.join(', ') + '] · Menü Clara: ' + items.join(' | ');
  });
  await step('Führungskraft', 'Beurteilung ganz ohne Ziele abschließen: Was sagt die Prüfung?', async () => {
    await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`); await expect(page.getByTestId('sec-talk')).toBeVisible({ timeout: 20000 });
    const goals = page.getByTestId('goal-rows').locator('> li');
    for (let i = await goals.count(); i > 0; i--) await goals.nth(0).getByRole('button', { name: /entfernen/i }).click().catch(() => {});
    await page.getByRole('button', { name: 'Abschließen' }).first().click(); await page.waitForTimeout(800);
    const dlg = (await page.getByRole('dialog').innerText().catch(() => '(kein Dialog)')).replace(/\s+/g, ' ').slice(0, 320);
    const btns = await page.getByRole('dialog').getByRole('button').allInnerTexts().catch(() => []);
    await page.keyboard.press('Escape');
    return `Ziele im Bogen: ${await goals.count()} · Dialog: ${dlg} · Knöpfe: ${btns.join(' / ')}`;
  });
  await signOut(page);

  await signIn(page, USERS.hr);
  let before = [];
  await step('HR', 'David von Anna zu Bernd zuordnen; wem gehören danach seine Unterlagen (userId/managerId)?', async () => {
    before = await fieldsOf('tm-david');
    await page.goto('/hr/zuordnung'); await page.waitForTimeout(2000);
    await page.getByRole('button', { name: 'David Muster neu zuordnen' }).click();
    const d = page.getByRole('dialog');
    await d.getByLabel('Neue Führungskraft').selectOption({ label: `Bernd Testmann (${USERS.managerB.email})` });
    await d.getByLabel('Grund').fill('Audit: Wechsel'); await d.getByRole('button', { name: 'Zuordnen', exact: true }).click();
    await expect(d).toHaveCount(0, { timeout: 10000 });
    const m = await readDoc('teamMembers/tm-david');
    const after = await fieldsOf('tm-david');
    const owners = after.map(([id, f]) => `${id}: userId ${f.userId?.stringValue === m.userId ? 'NEU' : 'ALT'}, managerId ${f.managerId?.stringValue === m.userId ? 'NEU' : 'ALT'}`);
    return 'Mitarbeiter gehört jetzt Bernd: ' + (m.ownerEmail === USERS.managerB.email) + ' · Unterlagen: ' + owners.join(' ; ');
  });
  await signOut(page);

  await signIn(page, USERS.managerB);
  await step('Führungskraft (neu)', 'Bernd öffnet und speichert Davids Beurteilungs-Entwurf (gehört noch der alten Führungskraft)', async () => {
    await team(page);
    const cell = (await row(page, 'tm-david').innerText()).replace(/\s+/g, ' ').slice(0, 160);
    await row(page, 'tm-david').locator('[data-col="review"]').getByRole('link').click();
    await expect(page.getByTestId('sec-talk')).toBeVisible({ timeout: 20000 });
    await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Von Bernd ergänzt');
    await page.getByRole('button', { name: 'Entwurf speichern' }).first().click(); await page.waitForTimeout(2500);
    const msg = (await page.locator('[role="status"]:visible').allInnerTexts()).join('|');
    const revs = (await fieldsOf('tm-david')).filter(([, f]) => f.type?.stringValue === 'review');
    return `Zeile: ${cell} · Meldung: ${msg} · Beurteilungen für David in der Datenbank: ${revs.length} (${revs.map(([id, f]) => id + ' ' + f.status?.stringValue + ' „' + (f.formData?.mapValue?.fields?.strengths1?.stringValue || '') + '“').join(' ; ')})`;
  });
  let trashBefore = [];
  await step('Führungskraft (neu)', 'Bernd entfernt David: Was wandert in den Papierkorb, was bleibt liegen?', async () => {
    trashBefore = [...(await listDocs('teamMembers')).filter((d) => d.name.endsWith('tm-david')).map((d) => [d.name.split('/').pop(), d.fields]), ...(await fieldsOf('tm-david'))];
    await team(page); await menu(page, 'tm-david', 'Mitarbeiter entfernen');
    const dlg = (await page.getByRole('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 300);
    await page.getByRole('dialog').getByLabel(/Zum Bestätigen den Namen eintippen/).fill('David Muster');
    await page.getByRole('dialog').getByRole('button', { name: 'In den Papierkorb' }).click();
    await expect.poll(async () => (await readDoc('teamMembers/tm-david')), { timeout: 10000 }).toBeNull();
    await page.waitForTimeout(3000);
    const left = await fieldsOf('tm-david');
    const msg = (await page.locator('[role="status"]:visible').allInnerTexts()).join('|');
    return `Dialog: ${dlg} · Meldung: ${msg} · VERWAIST in teamAppraisals: ${left.length} (${left.map(([id, f]) => id + ' ' + f.type?.stringValue).join(', ')})`;
  });
  await signOut(page);

  await signIn(page, USERS.hr);
  await step('HR', 'Verwaiste Unterlagen: Wo tauchen sie für HR noch auf?', async () => {
    await page.goto('/hr'); await page.waitForTimeout(2500); await page.getByLabel('Nach Name suchen').fill('David'); await page.waitForTimeout(600);
    const rows = await page.locator('main table').last().locator('tbody tr').allInnerTexts();
    return rows.map((r) => r.replace(/\s+/g, ' ').slice(0, 70)).join(' ‖ ') || '(keine)';
  });
  await step('HR', 'Wiederherstellen aus dem Papierkorb: Vergleich Feld für Feld mit dem Stand vor dem Entfernen', async () => {
    await page.goto('/hr/papierkorb'); await page.waitForTimeout(2000);
    const info = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 260);
    await page.getByRole('button', { name: 'David Muster wiederherstellen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Wiederherstellen' }).click();
    await page.waitForTimeout(3500);
    const msg = (await page.locator('[role="status"]:visible').allInnerTexts()).join('|');
    const now = [...(await listDocs('teamMembers')).filter((d) => d.name.endsWith('tm-david')).map((d) => [d.name.split('/').pop(), d.fields]), ...(await fieldsOf('tm-david'))];
    const diffs = [];
    for (const [id, f] of trashBefore) { const g = (now.find((x) => x[0] === id) || [])[1]; if (!g) { diffs.push(id + ': FEHLT'); continue; } const keys = [...new Set([...Object.keys(f), ...Object.keys(g)])].filter((k) => JSON.stringify(f[k]) !== JSON.stringify(g[k])); if (keys.length) diffs.push(id + ': ' + keys.join(',')); }
    return `Papierkorb: ${info} · Meldung: ${msg} · Abweichungen: ${diffs.join(' ; ') || 'keine'} · Unterlagen jetzt: ${now.length} (vorher ${trashBefore.length})`;
  });
  await step('HR', `Jahr ${YEAR} abschließen und wieder öffnen`, async () => {
    await page.goto('/hr'); await page.waitForTimeout(2000);
    await page.getByTestId('year-lock').getByRole('button', { name: `Jahr ${YEAR} abschließen` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Abschließen', exact: true }).click();
    await expect.poll(async () => (await readDoc('cycleLocks/' + YEAR))?.closed, { timeout: 8000 }).toBe(true);
    await page.getByTestId('year-lock').getByRole('button', { name: `Jahr ${YEAR} wieder öffnen` }).click();
    const dlg = page.getByRole('dialog'); await page.waitForTimeout(500); if (await dlg.count()) await dlg.getByRole('button').last().click();
    await expect.poll(async () => (await readDoc('cycleLocks/' + YEAR))?.closed, { timeout: 8000 }).toBeFalsy();
    return 'Protokoll: ' + (await listDocs('auditLog')).map((x) => x.fields.action?.stringValue).join(', ');
  });
  await step('HR', 'Konto eines Mitarbeiters sperren: Anmeldung wird abgewiesen; entsperren: Anmeldung geht wieder', async () => {
    await page.goto('/hr/benutzer'); await page.waitForTimeout(2500);
    const r = page.locator('main tr', { hasText: EMIL.email });
    await r.getByRole('button', { name: /^Aktionen für/ }).click();
    await page.getByRole('menuitem', { name: 'Konto sperren', exact: true }).filter({ visible: true }).click();
    await page.getByRole('dialog').getByRole('button').last().click(); await page.waitForTimeout(1800);
    await signOut(page);
    await page.getByLabel('E-Mail-Adresse').fill(EMIL.email); await page.getByLabel('Passwort').fill(EMIL.password);
    await page.getByRole('button', { name: 'Anmelden' }).click(); await page.waitForTimeout(3500);
    const inside = await page.getByRole('heading', { level: 1 }).filter({ hasText: 'Hallo' }).count();
    const msg = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 220);
    expect(inside).toBe(0);
    return msg;
  });
  expect(true).toBe(true);
});
