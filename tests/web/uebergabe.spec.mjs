// Übergabe an das Personalsystem vorbereiten (docs/konzept/UEBERGABE.md, 22.12.2026): HR sieht, welche abgeschlossenen
// Unterlagen bereit sind, was übergeben würde, und lädt eine Datei herunter. Ohne Schalter gibt es die Seite nicht. Sie
// schreibt nichts. Eine Beurteilung ist erst bereit, wenn die Person genau diese Fassung lesen kann. Bonus, Sonderaufstockung und Feedback an die Führungskraft kommen nie vor.
import { readFileSync } from 'node:fs';
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { listDocs, YEAR, PREV_YEAR, NEXT_YEAR } from '../e2e/seed.mjs';

const D = 'niederwiesergroup.com';
const all = async () => JSON.stringify(await Promise.all(['teamMembers', 'teamAppraisals', 'auditLog', 'registeredUsers', 'accessLinks', 'trash'].map(listDocs)));
const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_uebergabe', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
async function open(page) {
  await on(page);
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Übergabe' }).click();
  await expect(page).toHaveURL(/\/hr\/uebergabe$/);
  await expect(page.getByTestId('handover-screen')).toBeVisible({ timeout: 15000 });
}
const row = (page, id) => page.getByTestId('handover-list').locator(`tr[data-doc="${id}"]`);
const search = async (page) => {
  await page.getByTestId('search-open').click();
  await page.getByRole('dialog', { name: 'Suchen' }).getByRole('combobox').fill('Übergabe');
};
/** Beurteilung freigeben wie die App: Die Lese-Fassung der Person ist der Stand von jetzt. */
const share = async (id) => {
  const { id: _, versionHistory, sharedSnapshot, ...copy } = await readDoc(`teamAppraisals/${id}`);
  await patchDoc(`teamAppraisals/${id}`, { sharedWithEmployee: true, sharedWithEmployeeAt: new Date().toISOString(), sharedSnapshot: copy });
};
const SECRET = ['77123', 'Geheime Begründung', 'Geheimes Feedback', 'Geheime Antwort', 'TESTCODE'];

test.beforeEach(async () => {
  await seed();
  await patchDoc('teamMembers/tm-clara', { email: `Test.C.Beispiel@${D}` });
  await patchDoc('teamMembers/tm-david', { email: '' });
  await patchDoc('teamMembers/tm-emil', { email: `test.e.probe@${D}` });
  const r = await readDoc('teamAppraisals/ap-clara-review');
  await patchDoc('teamAppraisals/ap-clara-review', { formData: { ...r.formData, plannedBonus: '77123', bonusTopUp: 77123, bonusTopUpReason: 'Geheime Begründung', feedbackQ1: 'Geheime Antwort' } });
  await share('ap-clara-review');
  await share('ap-clara-review-prev');
  const s = await readDoc('teamAppraisals/ap-clara-self');
  await patchDoc('teamAppraisals/ap-clara-self', { finalGPS: 3.8, formData: { ...s.formData, feedbackManager: 'Geheimes Feedback', feedbackQ2: 'Geheime Antwort' } });
});

test('Ohne Schalter: kein Verweis auf die Seite, auch nicht in der Suche; die Adresse sagt, dass sie nicht freigeschaltet ist', async ({ page, guard }) => {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page.getByTestId('hr-tools')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('link', { name: 'Übergabe' })).toHaveCount(0);
  await search(page);
  await expect(page.getByTestId('search-results').getByRole('option', { name: /^Übergabe/ })).toHaveCount(0);
  await page.goto('/hr/uebergabe');
  await expect(page.getByTestId('handover-off')).toContainText('noch nicht freigeschaltet', { timeout: 15000 });
  await expect(page.getByTestId('handover-create')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('Führungskraft ohne HR-Rolle kommt auch mit Schalter nicht auf die Seite und sieht keinen Verweis', async ({ page }) => {
  await on(page);
  await login(page, USERS.managerA);
  await expect(page.getByRole('link', { name: 'Übergabe' })).toHaveCount(0);
  await page.goto('/hr/uebergabe');
  await expect(page.getByTestId('hr-denied')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('handover-screen')).toHaveCount(0);
});

test('Prüfen, Vorschau und beide Dateien: richtige Gründe, nur bereite Unterlagen, keine geschützten Angaben, nichts wird geschrieben', async ({ page, guard }) => {
  const before = await all();
  await open(page);
  await expect(page.getByTestId('handover-counts')).toHaveText(/Bereit\s*5\s*Bereit mit Hinweis\s*2\s*Es fehlt etwas\s*3\s*Nur als PDF\s*0/i);
  // Entwürfe stehen nicht da
  await expect(page.getByTestId('handover-list').locator('tbody tr')).toHaveCount(8);
  await expect(row(page, 'ap-david-draft')).toHaveCount(0);
  await expect(row(page, 'ap-clara-review')).toHaveAttribute('data-state', 'ready');
  await expect(row(page, 'ap-clara-review')).toContainText(`Beurteilung ${YEAR}`);
  await expect(row(page, 'ap-clara-review')).not.toContainText('freigegeben');
  await expect(row(page, 'ap-clara-review')).toContainText(/Gespeichert ist GPS 3,9, neu gerechnet wären es \d/);
  await expect(row(page, 'ap-clara-review-prev')).toContainText(`Beurteilung ${PREV_YEAR}`);
  await expect(row(page, 'ap-emil-goals-next')).toContainText(`Zielvereinbarung ${NEXT_YEAR}`);
  await expect(row(page, 'ap-david-goals').locator('[data-gap="noEmail"]')).toContainText('Bei der Person fehlt die Firmen-Adresse.');
  await expect(row(page, 'ap-david-goals').getByRole('link', { name: 'Zu den Adressen' })).toHaveAttribute('href', '/hr/zugaenge');
  await expect(row(page, 'ap-frieda-review').locator('[data-gap="foreignEmail"]')).toBeVisible();
  expect(await axe(page)).toEqual([]);

  // Vorschau: genau die erlaubten Angaben
  await page.getByRole('button', { name: `Vorschau: Beurteilung ${YEAR} von Clara Beispiel` }).click();
  const preview = page.getByRole('dialog');
  for (const text of [`test.c.beispiel@${D}`, 'ap-clara-review', 'Lieferantenbasis erweitern', '110 %', 'Fachkompetenz & Anwendung', 'Sehr sicher', 'Verhandlungsgeschick', 'Schulung SAP MM', '3,9']) await expect(preview).toContainText(text);
  for (const bad of SECRET) await expect(preview).not.toContainText(bad);
  expect(await axe(page)).toEqual([]);
  await preview.getByRole('button', { name: 'Schließen' }).last().click();
  await page.getByRole('button', { name: `Vorschau: Selbstreflexion ${YEAR} von Clara Beispiel` }).click();
  await expect(preview).toContainText('Verhandeln unter Zeitdruck');
  await expect(preview).toContainText('Mehr Verantwortung im Einkauf');
  for (const bad of SECRET) await expect(preview).not.toContainText(bad);
  await page.keyboard.press('Escape');
  // Auch bei einer Unterlage, die nicht bereit ist, mit klarem Hinweis
  await row(page, 'ap-frieda-review').getByRole('button').click();
  await expect(preview).toContainText('Diese Unterlage kommt noch nicht in die Datei.');
  await page.keyboard.press('Escape');

  // Datei für die Technik: nur bereite Unterlagen
  await page.getByTestId('handover-create').click();
  await expect(page.getByTestId('handover-dialog')).toContainText('3 Unterlagen der Auswahl sind nicht bereit und fehlen in der Datei.');
  await expect(page.getByTestId('handover-dialog')).toContainText('vertrauliche Personaldaten');
  expect(await axe(page)).toEqual([]);
  const [json] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Datei für die Technik (JSON)' }).click()]);
  expect(json.suggestedFilename()).toMatch(/^Uebergabe_\d{4}-\d\d-\d\d\.json$/);
  const raw = readFileSync(await json.path(), 'utf8'), file = JSON.parse(raw);
  expect(file.format).toBe('performance-handover');
  expect(file.documents.map((d) => d.documentId).sort()).toEqual(['ap-clara-review', 'ap-clara-review-prev', 'ap-clara-self', 'ap-emil-goals', 'ap-emil-goals-next']);
  for (const bad of [...SECRET, 'onus', 'feedback', 'versionHistory', 'accessCode']) expect(raw).not.toContain(bad);
  await expect(page.getByText('Datei mit 5 Unterlagen heruntergeladen')).toBeVisible();

  // Tabelle für Excel mit Auswahl: nur dieses Jahr, nur Beurteilungen; „Stand“ blendet nur Zeilen aus
  await page.getByTestId('handover-screen').getByLabel('Jahr', { exact: true }).selectOption(PREV_YEAR);
  await page.getByTestId('handover-screen').getByLabel('Unterlage', { exact: true }).selectOption('review');
  await page.getByTestId('handover-screen').getByLabel('Stand', { exact: true }).selectOption('open');
  await expect(row(page, 'ap-david-review-legacy')).toBeVisible();
  await expect(row(page, 'ap-clara-review-prev')).toHaveCount(0);
  await expect(page.getByTestId('handover-create')).toHaveText('Datei erstellen (1)');
  await page.getByTestId('handover-create').click();
  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Tabelle für Excel' }).click()]);
  expect(csv.suggestedFilename()).toMatch(new RegExp(`^Uebergabe_${PREV_YEAR}_.*\\.csv$`));
  const table = readFileSync(await csv.path(), 'utf8');
  expect(table.startsWith('\ufeffKennung;Version;Unterlage;Jahr;')).toBe(true);
  expect(table).toContain(`;Beurteilung;${PREV_YEAR};test.c.beispiel@${D};Clara Beispiel;Ziel;Rahmenverträge neu verhandeln;100;;95;`);
  expect(table).toContain(';Angaben zur Unterlage;Führungskraft;;;;Anna Testleiterin');
  expect(table).not.toContain('ap-david');
  for (const bad of SECRET) expect(table).not.toContain(bad);

  // Kein Treffer: ein Knopf führt zurück zu allen
  await page.getByTestId('handover-screen').getByLabel('Stand', { exact: true }).selectOption('pdf');
  await page.getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(page.getByTestId('handover-list').locator('tbody tr')).toHaveCount(8);
  expect(await all()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Freigabe: nicht freigegeben oder danach geändert ist nicht bereit und fehlt in der Datei; mit der Freigabe wird die Beurteilung sofort bereit', async ({ page, guard }) => {
  await patchDoc('teamAppraisals/ap-clara-review', { sharedWithEmployee: false });
  await patchDoc('teamAppraisals/ap-clara-review-prev', { gpsScore: 2.9 });
  await open(page);
  await expect(page.getByTestId('handover-create')).toHaveText('Datei erstellen (3)');
  await expect(row(page, 'ap-clara-review')).toHaveAttribute('data-state', 'open');
  await expect(row(page, 'ap-clara-review').locator('[data-gap="notShared"]')).toHaveText('Die Beurteilung ist noch nicht für die Person freigegeben.');
  await expect(row(page, 'ap-clara-review-prev')).toHaveAttribute('data-state', 'open');
  await expect(row(page, 'ap-clara-review-prev').locator('[data-gap="changedSinceShared"]')).toContainText('nach der Freigabe geändert');
  expect(await axe(page)).toEqual([]);
  await page.getByTestId('handover-create').click();
  const [json] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Datei für die Technik (JSON)' }).click()]);
  expect(JSON.parse(readFileSync(await json.path(), 'utf8')).documents.map((d) => d.documentId).sort()).toEqual(['ap-clara-self', 'ap-emil-goals', 'ap-emil-goals-next']);
  await share('ap-clara-review');
  await share('ap-clara-review-prev');
  await expect(row(page, 'ap-clara-review')).toHaveAttribute('data-state', 'ready');
  await expect(row(page, 'ap-clara-review-prev')).toHaveAttribute('data-state', 'ready');
  await expect(page.getByTestId('handover-create')).toHaveText('Datei erstellen (5)');
  expect(guard.errors).toEqual([]);
});

test('Handy und andere Sprachen: kein seitliches Rollen der Seite, Texte in Italienisch und Englisch, Suche findet die Seite', async ({ page, guard }) => {
  await on(page);
  await login(page, USERS.hr);
  await search(page);
  await page.getByTestId('search-results').getByRole('option', { name: /^Übergabe/ }).click();
  await expect(page).toHaveURL(/\/hr\/uebergabe$/);
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(page.getByTestId('handover-screen')).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const [lang, title, button] of [['it', 'Consegna', 'Crea file (5)'], ['en', 'Handover', 'Create file (5)']]) {
    await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('handover-create')).toHaveText(button);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await axe(page)).toEqual([]);
  }
  expect(guard.errors).toEqual([]);
});
