// Begründung bei HR-Änderungen an abgeschlossenen Beurteilungen (Schalter changeReason, standardmäßig aus).
// Aus dem Vergleich mit drei Open-Source-Projekten (docs/benchmark/BENCHMARK.md, Vorschlag V3). Nur Emulator und Testdaten.
import { test, expect, openApp } from './fixtures.mjs';
import { seed, USERS, getDoc, listDocs } from './seed.mjs';

const DOC = 'teamAppraisals/ap-frieda-review'; // abgeschlossen, gehört Führungskraft B
const REASON = 'Tippfehler im Kommentar korrigiert';
const nav = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
const field = (doc, name) => { const v = doc && doc.fields && doc.fields[name]; return v ? Object.values(v)[0] : undefined; };
const history = (doc) => ((doc.fields.versionHistory || {}).arrayValue || {}).values || [];
const hv = (entry, name) => { const v = entry.mapValue.fields[name]; return v ? Object.values(v)[0] : undefined; };
const audits = async () => (await listDocs('auditLog')).filter((d) => field(d, 'action') === 'review_changed_by_hr');
// Inhalt ohne Zeitstempel und Verlauf, zum Vergleich „nichts gespeichert“
const content = (doc) => JSON.stringify(Object.fromEntries(Object.entries(doc.fields).filter(([k]) => !['updatedAt', 'versionHistory'].includes(k))));

async function login(page, user, features) {
  await page.addInitScript((f) => { window.__NW_FEATURES__ = f; }, features);
  await openApp(page);
  await page.getByText('Team-Übersicht', { exact: true }).first().click();
  await page.locator('input[type="email"]').fill(user.email);
  await page.locator('input[type="password"]').first().fill(user.password);
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByTestId('user-card')).toBeVisible({ timeout: 15000 });
  await expect(nav(page).getByText(user === USERS.hr ? 'HR Dashboard' : 'Team-Übersicht', { exact: true })).toBeVisible();
  await page.waitForTimeout(500);
}
// Beantwortet Nachfragen: die Begründungs-Frage nach Vorgabe, alles andere mit Ja. Merkt sich, was gefragt wurde.
function dialogs(page) {
  const state = { asked: [], reason: null };
  page.removeAllListeners('dialog');
  page.on('dialog', (d) => {
    state.asked.push(d.message());
    if (/Warum änderst du diese abgeschlossene Beurteilung/.test(d.message())) return (state.reason === null ? d.dismiss() : d.accept(state.reason)).catch(() => {});
    return d.accept().catch(() => {});
  });
  state.reasonAsked = () => state.asked.filter((m) => /Warum änderst du/.test(m)).length;
  return state;
}
async function hrOpensReview(page) {
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'Frieda Geteilt' }).filter({ hasText: /Review|Beurteilung/ }).first();
  await row.getByRole('button', { name: /Weitere Aktionen/ }).click();
  await page.getByRole('menuitem', { name: /Im Formular bearbeiten/ }).click();
  await expect(page.getByRole('button', { name: 'Abschließen' }).first()).toBeVisible();
  await page.waitForTimeout(600);
}
const complete = (page) => page.getByRole('button', { name: 'Abschließen' }).first().click();
const changeSomething = (page, text) => page.locator('main textarea:visible').first().fill(text);

test.beforeEach(async () => { await seed(); });

test('HR ändert eine abgeschlossene Beurteilung: ohne Begründung wird nichts gespeichert, mit Begründung steht sie im Verlauf und im Protokoll', async ({ page }) => {
  const before = await getDoc(DOC);
  const gpsBefore = Number(field(before, 'gpsScore'));
  await login(page, USERS.hr, { changeReason: true });
  const dlg = dialogs(page);
  await hrOpensReview(page);
  await changeSomething(page, 'Geänderter Kommentar von HR');

  // Abbrechen der Begründung: nichts gespeichert, man bleibt im Bogen
  await complete(page);
  await expect.poll(() => dlg.reasonAsked()).toBe(1);
  await page.waitForTimeout(800);
  expect(content(await getDoc(DOC))).toBe(content(before));
  await expect(page.getByRole('button', { name: 'Abschließen' }).first()).toBeVisible();

  // Zu kurze Begründung: nichts gespeichert, Hinweis
  dlg.reason = 'zu kurz';
  await complete(page);
  await expect(page.getByText('Bitte eine Begründung mit mindestens 10 Zeichen angeben')).toBeVisible();
  expect(content(await getDoc(DOC))).toBe(content(before));
  expect((await audits()).length).toBe(0);

  // Mit Begründung: gespeichert, bisheriger Stand samt Begründung im Verlauf
  dlg.reason = REASON;
  await complete(page);
  await expect.poll(async () => history(await getDoc(DOC)).length, { timeout: 15000 }).toBe(history(before).length + 1);
  const after = await getDoc(DOC);
  const entry = history(after)[0];
  expect(hv(entry, 'changeReason')).toBe(REASON);
  expect(hv(entry, 'changedBy')).toBe(USERS.hr.email);
  expect(hv(entry, 'changedByRole')).toBe('hr');
  expect(Number(hv(entry, 'gpsScore'))).toBe(gpsBefore); // der Eintrag hält den Stand VOR der Änderung fest
  expect(hv(entry, 'savedStatus')).toBe('completed');
  // Besitzer, Person, Art und Jahr der Unterlage bleiben, wie sie waren
  for (const k of ['userId', 'employeeId', 'type', 'period', 'createdAt']) expect(field(after, k)).toBe(field(before, k));
  await expect.poll(async () => (await audits()).length).toBe(1);
  const log = (await audits())[0];
  expect(field(log, 'reason')).toBe(REASON);
  expect(field(log, 'by')).toBe(USERS.hr.email);
  expect(field(log, 'target')).toBe('ap-frieda-review');

  // HR sieht die Begründung im Reiter „Versionen“
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  await page.getByRole('tab', { name: 'Versionen' }).click();
  await page.locator('main [data-nw-kbd]').filter({ hasText: 'Frieda Geteilt' }).first().click();
  await expect(page.getByTestId('version-reason').first()).toContainText(REASON);
  await expect(page.getByTestId('version-reason').first()).toContainText(USERS.hr.email);
});

test('Begründung abgebrochen: Die Änderung bleibt ungespeichert, beim Verlassen fragt die App nach', async ({ page }) => {
  const before = await getDoc(DOC);
  await login(page, USERS.hr, { changeReason: true });
  const dlg = dialogs(page);
  await hrOpensReview(page);
  await changeSomething(page, 'Geänderter Kommentar von HR');
  await complete(page);
  await expect.poll(() => dlg.reasonAsked()).toBe(1);
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  await expect.poll(() => dlg.asked.join(' ')).toContain('Formular verlassen?');
  await page.waitForTimeout(800);
  expect(content(await getDoc(DOC))).toBe(content(before));
});

test('Begründung zu kurz: nichts gespeichert, die Änderung bleibt ungespeichert, beim Verlassen fragt die App nach', async ({ page }) => {
  // Zweiter Abbruch-Weg (Befund der Prüfung vom 07.12.2026): weniger als 10 Zeichen gelten wie Abbrechen
  const before = await getDoc(DOC);
  await login(page, USERS.hr, { changeReason: true });
  const dlg = dialogs(page);
  dlg.reason = 'zu kurz';
  await hrOpensReview(page);
  await changeSomething(page, 'Geänderter Kommentar von HR');
  await complete(page);
  await expect(page.getByText(/mindestens 10 Zeichen angeben/).first()).toBeVisible();
  await nav(page).getByText('HR Dashboard', { exact: true }).click();
  await expect.poll(() => dlg.asked.join(' ')).toContain('Formular verlassen?');
  await page.waitForTimeout(800);
  expect(content(await getDoc(DOC))).toBe(content(before));
});

test('Keine Begründung nötig: HR speichert ohne inhaltliche Änderung; die Führungskraft ändert ihre eigene Beurteilung', async ({ page }) => {
  await login(page, USERS.hr, { changeReason: true });
  const dlg = dialogs(page);
  await hrOpensReview(page);
  await complete(page);
  await expect(page.getByRole('heading', { name: 'HR Admin Dashboard' })).toBeVisible({ timeout: 15000 }); // gespeichert, zurück im HR Dashboard
  expect(dlg.reasonAsked()).toBe(0);
  expect((await audits()).length).toBe(0);
});

test('Führungskraft ändert ihre eigene abgeschlossene Beurteilung: keine Begründung, kein HR-Vermerk', async ({ page }) => {
  const before = await getDoc(DOC);
  await login(page, USERS.managerB, { changeReason: true });
  const dlg = dialogs(page);
  await nav(page).getByText('Team-Übersicht', { exact: true }).click();
  await page.getByRole('row').filter({ hasText: 'Frieda Geteilt' }).getByRole('button', { name: 'Öffnen' }).first().click();
  await expect(page.getByRole('button', { name: 'Abschließen' }).first()).toBeVisible();
  await page.waitForTimeout(600);
  await changeSomething(page, 'Nachtrag der Führungskraft');
  await complete(page);
  await expect.poll(async () => field(await getDoc(DOC), 'updatedAt'), { timeout: 15000 }).not.toBe(field(before, 'updatedAt'));
  expect(dlg.reasonAsked()).toBe(0);
  expect(history(await getDoc(DOC)).some((e) => hv(e, 'changeReason'))).toBe(false);
  expect((await audits()).length).toBe(0);
});

test('Schalter aus: HR speichert wie bisher, ohne Frage und ohne neue Felder', async ({ page }) => {
  const before = await getDoc(DOC);
  await login(page, USERS.hr, {});
  const dlg = dialogs(page);
  await hrOpensReview(page);
  await changeSomething(page, 'Änderung ohne Schalter');
  await complete(page);
  await expect.poll(async () => field(await getDoc(DOC), 'updatedAt'), { timeout: 15000 }).not.toBe(field(before, 'updatedAt'));
  expect(dlg.reasonAsked()).toBe(0);
  expect(history(await getDoc(DOC)).some((e) => hv(e, 'changeReason') || hv(e, 'changedBy'))).toBe(false);
  expect((await audits()).length).toBe(0);
});
