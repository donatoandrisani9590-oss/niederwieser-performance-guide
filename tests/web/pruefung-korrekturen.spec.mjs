// Neue App: Korrekturen aus der Nutzer-Simulation vom 01.12.2026 (docs/audit/NUTZER-SIMULATION-2026-12-01.md).
// S-01 Bögen nur für Berechtigte · D-01 kein Doppel · D-07 Jahr · D-03 zwei Fenster · D-04 Entfernen nimmt alles mit ·
// D-05/D-06 Protokoll · D-02 Grenzen der Zahlenfelder · deutsche Fehlerseite.
import { test, expect, seed, USERS, login, readDoc, patchDoc, erstAbStufe2 } from './helpers.mjs';
import { YEAR, NEXT_YEAR, listDocs, createUser } from '../e2e/seed.mjs';

const EMIL = { email: 'test.e.probe@niederwiesergroup.com', password: 'Test-1234', name: 'Emil Probe' };
test.beforeEach(async () => { await seed(); });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).click(); await expect(page).toHaveURL(/\/anmelden$/); };
const reviewsOf = async (id) => (await listDocs('teamAppraisals')).filter((d) => d.fields.employeeId?.stringValue === id && d.fields.type?.stringValue === 'review').map((d) => d.name.split('/').pop());
const actions = async () => (await listDocs('auditLog')).map((d) => d.fields.action?.stringValue);
const DENIED = 'Dieser Mitarbeiter gehört nicht zu deinem Team.';

test('Bögen und Selbstreflexion öffnen nur für eigene Führungskraft, eingeladene Führungskraft und HR', async ({ page, guard }) => {
  await createUser({ ...EMIL, verified: true });
  await patchDoc('teamMembers/tm-emil', { email: EMIL.email });
  const before = await snapshot();
  const closed = async (url) => {
    await page.goto(url);
    await expect(page.getByTestId('form-notice')).toContainText(DENIED, { timeout: 15000 });
    await expect(page.getByRole('button', { name: 'Entwurf speichern' })).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('Lieferantenbasis');
  };
  // Mitarbeiter: weder fremde Unterlagen noch der Bogen der Führungskraft zur eigenen Zielvereinbarung
  await login(page, EMIL);
  await closed(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await closed(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}&id=ap-emil-goals-next`);
  await closed(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}`);
  await closed(`/team/selbst?m=tm-clara&jahr=${YEAR}`);
  await logout(page);
  // Führungskraft eines anderen Teams: fremd gesperrt, eigenes offen
  await login(page, USERS.managerB);
  await closed(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await closed(`/team/selbst?m=tm-clara&jahr=${YEAR}`);
  await page.goto(`/team/beurteilung?m=tm-frieda&jahr=${YEAR}&id=ap-frieda-review`);
  await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 15000 });
  await logout(page);
  // Eingeladene Führungskraft und HR
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-frieda&jahr=${YEAR}&id=ap-frieda-review`);
  await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 15000 });
  await logout(page);
  await login(page, USERS.hr);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 15000 });
  await page.goto(`/team/selbst?m=tm-clara&jahr=${YEAR}`);
  await expect(page.locator('main')).toContainText('Lieferantenbasis', { timeout: 15000 });
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Kein Doppel: Adresse ohne Kennung öffnet die vorhandene Beurteilung; neue Beurteilung übersteht das Neuladen', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  const davidBefore = await reviewsOf('tm-david');
  // David hat schon einen Entwurf: Die Adresse ohne Kennung öffnet ihn
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}`);
  await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 15000 });
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Im vorhandenen Entwurf ergänzt');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-david-draft'))?.formData?.strengths1).toBe('Im vorhandenen Entwurf ergänzt');
  expect(await reviewsOf('tm-david')).toEqual(davidBefore);

  // Emil hat noch keine Beurteilung: speichern, neu laden, weiter bearbeiten, wieder speichern -> genau eine Unterlage
  const emilBefore = (await reviewsOf('tm-emil')).length;
  await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`);
  await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 15000 });
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Erster Stand');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await reviewsOf('tm-emil')).length).toBe(emilBefore + 1);
  await page.reload();
  await expect(page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ })).toHaveValue('Erster Stand', { timeout: 15000 });
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Zweiter Stand');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect(page.getByRole('status').filter({ hasText: 'als Entwurf gespeichert' }).first()).toBeVisible();
  await page.waitForTimeout(800);
  expect((await reviewsOf('tm-emil')).length).toBe(emilBefore + 1);

  // Unsinniges Jahr: kein neuer Bogen
  for (const y of ['1900', '2199']) {
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${y}`);
    await expect(page.getByTestId('form-notice')).toBeVisible({ timeout: 15000 });
  }
  expect(guard.errors).toEqual([]);
});

test('Zwei Fenster: Die spätere Speicherung warnt, statt still zu überschreiben', async ({ page, context, guard }) => {
  await login(page, USERS.managerA);
  const url = `/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`;
  const second = await context.newPage();
  // das Hinweis-Fenster „Als Entwurf gespeichert“ auch im zweiten Fenster von selbst bestätigen
  await second.addLocatorHandler(second.getByTestId('draft-info'), async (box) => { await box.getByRole('button').click(); });
  await page.goto(url); await second.goto(url);
  const field = (p) => p.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(field(page)).toBeVisible({ timeout: 15000 }); await expect(field(second)).toBeVisible({ timeout: 15000 });
  await field(page).fill('Fenster 1');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-david-draft'))?.formData?.strengths1).toBe('Fenster 1');
  await field(second).fill('Fenster 2');
  await second.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  const dlg = second.getByRole('dialog', { name: 'Inzwischen geändert' });
  await expect(dlg).toContainText(USERS.managerA.email);
  await dlg.getByRole('button', { name: 'Abbrechen' }).click();
  expect((await readDoc('teamAppraisals/ap-david-draft')).formData.strengths1).toBe('Fenster 1');
  await expect(field(second)).toHaveValue('Fenster 2'); // Eingabe bleibt stehen
  // bewusst überschreiben geht
  await second.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await second.getByRole('dialog', { name: 'Inzwischen geändert' }).getByRole('button', { name: 'Trotzdem speichern' }).click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-david-draft'))?.formData?.strengths1).toBe('Fenster 2');
  // danach ohne Rückfrage weiter speichern
  await field(second).fill('Fenster 2b');
  await second.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-david-draft'))?.formData?.strengths1).toBe('Fenster 2b');
  expect(guard.errors).toEqual([]);
});

test('Entfernen nach neuer Zuordnung nimmt alle Unterlagen mit; Wiederherstellen bringt sie Feld für Feld zurück', async ({ page, guard }) => {
  const mine = async () => (await listDocs('teamAppraisals')).filter((d) => d.fields.employeeId?.stringValue === 'tm-david').map((d) => [d.name.split('/').pop(), d.fields]).sort((a, b) => a[0].localeCompare(b[0]));
  const before = await mine();
  expect(before.length).toBeGreaterThan(1);
  // HR hat David Bernd zugeordnet: Der Eintrag gehört Bernd, die Unterlagen tragen weiter Annas Kennung
  const bernd = (await listDocs('teamMembers')).find((d) => d.name.endsWith('tm-frieda')).fields.userId.stringValue;
  await patchDoc('teamMembers/tm-david', { userId: bernd });
  await login(page, USERS.managerB);
  await page.goto('/team');
  await page.getByTestId('team-table').locator('tr[data-member="tm-david"]').getByRole('button', { name: 'Aktionen für David Muster' }).click();
  await page.getByRole('menuitem', { name: 'Mitarbeiter entfernen' }).click();
  await page.getByRole('dialog').getByLabel(/Zum Bestätigen den Namen eintippen/).fill('David Muster');
  await page.getByRole('dialog').getByRole('button', { name: 'In den Papierkorb' }).click();
  await expect.poll(async () => await readDoc('teamMembers/tm-david')).toBeNull();
  await expect.poll(async () => (await mine()).length).toBe(0);
  const head = (await listDocs('trash')).find((d) => d.fields.memberId?.stringValue === 'tm-david');
  expect(Number(head.fields.appraisalCount.integerValue)).toBe(before.length);
  await logout(page);
  await login(page, USERS.hr);
  await page.goto('/hr/papierkorb');
  await page.getByTestId('trash-table').locator('tr[data-trash="tm-david"]').getByRole('button', { name: 'David Muster wiederherstellen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Wiederherstellen' }).click();
  await expect.poll(async () => (await mine()).length, { timeout: 15000 }).toBe(before.length);
  expect(await mine()).toEqual(before);
  expect(guard.errors).toEqual([]);
});

test('Protokoll: Anlegen, Gespräch geführt, Abschluss, Änderung nach Abschluss, zurück auf Entwurf', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto('/team');
  await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
  await page.locator('#add-name').fill('Greta Neu'); await page.locator('#add-pos').fill('Technikerin');
  await page.getByRole('dialog').getByRole('button', { name: /Hinzufügen/ }).click();
  await expect.poll(actions).toContain('member_added');
  await page.getByTestId('team-table').locator('tr[data-member="tm-emil"]').getByRole('button', { name: 'Aktionen für Emil Probe' }).click();
  await page.getByRole('menuitem', { name: 'Gespräch geführt', exact: true }).filter({ visible: true }).click();
  await expect.poll(actions).toContain('meeting_done');

  // abgeschlossene Beurteilung ändern und erneut abschließen
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  const field = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(field).toBeVisible({ timeout: 15000 });
  await field.fill('Nachträglich korrigiert');
  await page.getByRole('button', { name: 'Abschließen' }).first().click();
  const dlg = page.getByRole('dialog'); await dlg.getByRole('button').last().click();
  await expect.poll(actions).toContain('appraisal_changed_after_completion');
  // Entwurf abschließen, danach zurück auf Entwurf
  await page.goto(`/team/ziele?m=tm-emil&jahr=${NEXT_YEAR}&id=ap-emil-goals-next`);
  await expect(page.getByTestId('goal-rows')).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await page.getByRole('dialog').getByRole('button').last().click();
  await expect.poll(actions).toContain('appraisal_reopened');
  await page.getByRole('button', { name: 'Abschließen' }).first().click();
  await page.getByRole('dialog').getByRole('button').last().click();
  await expect.poll(actions).toContain('appraisal_completed');
  await logout(page);

  await login(page, USERS.hr);
  await page.goto('/hr/protokoll');
  const main = page.locator('main');
  for (const t of ['Mitarbeiter angelegt', 'Gespräch als geführt eingetragen', 'Abgeschlossene Unterlage geändert', 'Abgeschlossene Unterlage zurück auf Entwurf', 'Unterlage abgeschlossen', 'Greta Neu']) await expect(main).toContainText(t, { timeout: 15000 });
  expect(guard.errors).toEqual([]);
});

test('Zahlenfelder halten ihre Grenzen; unbekannte Adresse zeigt eine deutsche Seite', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const rows = page.getByTestId('goal-rows');
  await expect(rows).toBeVisible({ timeout: 15000 });
  const weight = rows.getByLabel('Gewicht in %').first(), reached = rows.getByLabel('Erreichung in %').first();
  await weight.fill('-20'); await expect(weight).toHaveValue('0');
  await weight.fill('99999'); await expect(weight).toHaveValue('100');
  await weight.fill('35'); await expect(weight).toHaveValue('35');
  await reached.fill('-5'); await expect(reached).toHaveValue('0');
  await reached.fill('999'); await expect(reached).toHaveValue('300');
  await reached.fill('110.5'); await expect(reached).toHaveValue('110.5');
  // Der Bogen hat jetzt ungespeicherte Eingaben: Abmelden fragt erst nach (seit „Ungespeicherter Bogen“)
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await page.getByRole('dialog', { name: 'Bogen schließen?' }).getByRole('button', { name: 'Schließen ohne Speichern' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.hr);
  await page.goto('/gehalt');
  const base = page.locator('input[data-field="baseSalary"]').first();
  if (await base.count()) {
    await base.fill('-5000'); await expect(base).toHaveValue('');
    await base.fill('99999999999'); await expect(base).toHaveValue('9999999');
  }
  const res = await page.goto('/gibt-es-nicht');
  expect(res.status()).toBe(404);
  await expect(page.getByTestId('not-found')).toContainText('Diese Seite gibt es nicht');
  await page.getByRole('link', { name: 'Zur Startseite' }).click();
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Hallo');
});

test('Zugangs-Link: neues Dokument je Code beim Anlegen und nachträglich; der Link öffnet darüber nur den eigenen Bogen', async ({ page, guard }) => {
  erstAbStufe2('ein Dokument je Zugangs-Link');
  // Eintrag mit einem Code, zu dem es noch kein Dokument gibt (wie aus der bisherigen App)
  await patchDoc('teamMembers/tm-david', { accessCode: 'ALT-CODE-4711' });
  const before = JSON.stringify(await listDocs('teamMembers'));
  await login(page, USERS.managerA);
  await page.goto('/team');
  await expect.poll(async () => (await readDoc('accessLinks/ALT-CODE-4711'))?.memberId, { timeout: 15000 }).toBe('tm-david');
  expect(JSON.stringify(await listDocs('teamMembers'))).toBe(before); // am Eintrag ändert sich nichts
  await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
  await page.locator('#add-name').fill('Greta Neu'); await page.locator('#add-pos').fill('Technikerin');
  await page.getByRole('dialog').getByRole('button', { name: /Hinzufügen/ }).click();
  let greta;
  await expect.poll(async () => { greta = (await listDocs('teamMembers')).find((d) => d.fields.name?.stringValue === 'Greta Neu'); return !!greta; }).toBe(true);
  const code = greta.fields.accessCode.stringValue, id = greta.name.split('/').pop();
  await expect.poll(async () => (await readDoc('accessLinks/' + code))?.memberId).toBe(id);
  await logout(page);
  // Der Link führt über das Dokument zum eigenen Bogen
  await page.goto('/s?accessCode=ALT-CODE-4711');
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Selbstreflexion', { timeout: 20000 });
  await expect(page.locator('main')).toContainText('Entwurf-Kommentar'); // Davids eigener Entwurf
  await expect.poll(async () => (await listDocs('linkSessions')).some((d) => d.fields.memberId?.stringValue === 'tm-david')).toBe(true);
  expect(guard.errors).toEqual([]);
});
