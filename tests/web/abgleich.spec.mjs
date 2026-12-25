// Abgleich mit dem Personalsystem (Rollen-Durchgang H3, 21.12.2026): HR liest eine Liste ein, sieht Unterschiede und
// übernimmt sie nach eigener Auswahl. Ohne Schalter gibt es die Seite nicht. Einlesen und Vergleichen schreibt nichts.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

const A = USERS.managerA, B = USERS.managerB, D = 'niederwiesergroup.com';
const all = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals'), await listDocs('auditLog')]);
const appraisals = async () => JSON.stringify(await listDocs('teamAppraisals'));
const HEAD = 'Gesellschaft;Personalnummer;Nachname;Vorname;E-Mail;E-Mail Vorgesetzter\r\n';
const line = (no, last, first, mail, boss) => `NW;${no};${last};${first};${mail};${boss}\r\n`;
// Clara: stimmt; David: laut Liste bei Bernd; Emil: in der App ohne Adresse; Neu: nur in der Liste; Frieda: nur in der App
const LIST = HEAD + line(1, 'Beispiel', 'Clara', `test.c.beispiel@${D}`, A.email) + line(2, 'Muster', 'David', `test.d.muster@${D}`, B.email) + line(3, 'Probe', 'Emil', `test.e.probe@${D}`, B.email) + line(4, 'Müller', 'Nina', `test.n.mueller@${D}`, A.email);
const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_abgleich', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const put = (page, text, name = 'liste.csv', encoding = 'utf8') => page.getByLabel('Datei auswählen (CSV)').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(text, encoding) });
async function open(page) {
  await on(page);
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Abgleich mit dem Personalsystem' }).click();
  await expect(page).toHaveURL(/\/hr\/abgleich$/);
  await expect(page.getByTestId('sync-screen')).toBeVisible({ timeout: 15000 });
}

test.beforeEach(async () => {
  await seed();
  await patchDoc('teamMembers/tm-clara', { email: `test.c.beispiel@${D}` });
  await patchDoc('teamMembers/tm-david', { email: `test.d.muster@${D}` });
  await patchDoc('teamMembers/tm-emil', { email: '' });
});

test('Ohne Schalter: kein Verweis auf die Seite, auch nicht in der Suche; die Adresse sagt, dass sie nicht freigeschaltet ist', async ({ page, guard }) => {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page.getByTestId('hr-tools')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('link', { name: 'Abgleich mit dem Personalsystem' })).toHaveCount(0);
  await page.goto('/hr/abgleich');
  await expect(page.getByTestId('sync-off')).toContainText('noch nicht freigeschaltet', { timeout: 15000 });
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('Führungskraft ohne HR-Rolle kommt auch mit Schalter nicht auf die Seite', async ({ page }) => {
  await on(page);
  await login(page, A);
  await page.goto('/hr/abgleich');
  await expect(page.getByTestId('hr-denied')).toBeVisible({ timeout: 15000 });
});

test('Einlesen zeigt Unterschiede und schreibt nichts; übernommen wird nur die Auswahl, mit Verlauf und Protokoll; Unterlagen bleiben gleich', async ({ page, guard }) => {
  const before = await all(), docsBefore = await appraisals(), davidBefore = await readDoc('teamMembers/tm-david');
  await open(page);
  expect(await axe(page)).toEqual([]);
  await put(page, LIST);
  await expect(page.getByTestId('sync-loaded')).toHaveText('liste.csv: 4 Personen gelesen');
  // Das Dateifeld nennt die Datei weiter, solange die Liste offen ist
  await expect(page.getByLabel('Datei auswählen (CSV)')).toHaveValue(/liste\.csv$/);
  await expect(page.getByTestId('sync-counts')).toHaveText(/Andere Führungskraft\s*1\s*Bitte prüfen\s*1\s*Stimmt überein\s*1\s*Nicht in der App\s*1\s*Nicht in der Liste\s*1/);
  const row = page.getByTestId('sync-changes').locator('tbody tr');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('David Muster');
  await expect(row).toContainText('Anna Testleiterin');
  await expect(row).toContainText('Bernd');
  await expect(page.getByTestId('sync-checks').getByRole('listitem')).toHaveCount(1);
  await expect(page.getByTestId('sync-checks').getByRole('listitem')).toContainText('Prüfe, ob es dieselbe Person ist.');
  await expect(page.getByTestId('sync-same')).toContainText('(1)');
  await page.getByTestId('sync-notInApp').locator('summary').click();
  await expect(page.getByTestId('sync-notInApp')).toContainText('Nina Müller');
  await page.getByTestId('sync-notInList').locator('summary').click();
  await expect(page.getByTestId('sync-notInList')).toContainText('Frieda Geteilt');
  await expect(page.getByTestId('sync-columns')).not.toHaveAttribute('open', '');
  // Nichts ist vorausgewählt: Der Knopf ist gesperrt, bis jemand etwas auswählt
  await expect(page.getByTestId('sync-apply')).toBeDisabled();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('checkbox', { name: 'David Muster auswählen' }).check();
  await page.getByTestId('sync-apply').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Die bisherige sieht sie nicht mehr.');
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();
  expect(await all()).toBe(before);

  await page.getByTestId('sync-apply').click();
  await dialog.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByText('Bei allen Personen, die eindeutig zu erkennen sind, stimmt die Führungskraft.')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('sync-same')).toContainText('(2)');
  await expect.poll(async () => (await readDoc('teamMembers/tm-david')).ownerEmail, { timeout: 15000 }).toBe(B.email);
  const david = await readDoc('teamMembers/tm-david');
  const last = david.managerHistory.at(-1);
  expect([last.fromEmail, last.toEmail, last.by, last.keptAccess, /^Abgleich mit dem Personalsystem, Liste vom \d{2}\.\d{2}\.\d{4}$/.test(last.reason)]).toEqual([A.email, B.email, USERS.hr.email, false, true]);
  // Am Eintrag ändern sich nur Führungskraft und Verlauf, und die Personalnummer wird nirgends gespeichert
  const rest = ({ userId, ownerEmail, managerHistory, ...x }) => x;
  expect(rest(david)).toEqual(rest(davidBefore));
  expect(await appraisals()).toBe(docsBefore);
  await expect.poll(async () => JSON.stringify(await listDocs('auditLog')).includes('member_reassigned'), { timeout: 15000 }).toBe(true);
  expect(guard.errors).toEqual([]);
});

test('Gleicher Name ohne Adresse: HR bestätigt dieselbe Person, erst danach zählt sie als Wechsel; Einblick der bisherigen bleibt auf Wunsch', async ({ page, guard }) => {
  await open(page);
  await put(page, LIST);
  await page.getByRole('button', { name: `Emil Probe: dieselbe Person, Adresse test.e.probe@${D} ergänzen` }).click();
  await expect(page.getByTestId('sync-address-dialog')).toContainText(`test.e.probe@${D}`);
  await page.getByRole('dialog').getByRole('button', { name: 'Adresse ergänzen' }).click();
  const rows = page.getByTestId('sync-changes').locator('tbody tr');
  await expect(rows).toHaveCount(2, { timeout: 15000 });
  await expect(page.getByTestId('sync-checks')).toHaveCount(0);
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).email, { timeout: 15000 }).toBe(`test.e.probe@${D}`);
  expect((await readDoc('teamMembers/tm-emil')).userId).toBe((await readDoc('teamMembers/tm-clara')).userId); // die Führungskraft ist noch die alte
  await page.getByRole('checkbox', { name: 'Alle auswählen' }).check();
  await page.getByTestId('sync-apply').click();
  await expect(page.getByRole('dialog')).toContainText('Führungskraft bei 2 Personen wechseln?');
  await page.getByRole('dialog').getByRole('checkbox').check();
  await expect(page.getByRole('dialog')).not.toContainText('Die bisherige sieht sie nicht mehr.');
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await expect.poll(async () => { const m = await readDoc('teamMembers/tm-emil'); return [m.ownerEmail, m.sharedWith]; }, { timeout: 15000 }).toEqual([B.email, [A.email]]);
  expect(guard.errors).toEqual([]);
});

test('Unbekannte Spalten, Windows-Zeichensatz und unlesbare Dateien: klare Hinweise, Zuordnung von Hand', async ({ page, guard }) => {
  await open(page);
  await put(page, 'nur ein Text ohne Spalten');
  await expect(page.getByTestId('sync-screen').getByRole('alert')).toContainText('keine Liste');
  await expect(page.getByTestId('sync-counts')).toHaveCount(0);
  await put(page, `Wer;Post;Chef\r\nMüller Nina;test.n.mueller@${D};${A.email}\r\nMuster David;test.d.muster@${D};${B.email}\r\n`, 'fremd.csv', 'latin1');
  await expect(page.getByTestId('sync-missing')).toBeVisible();
  await page.getByLabel('Name oder Nachname').selectOption({ label: 'Wer' });
  await page.getByLabel('E-Mail', { exact: true }).selectOption({ label: 'Post' });
  await page.getByLabel('E-Mail des Vorgesetzten').selectOption({ label: 'Chef' });
  await expect(page.getByTestId('sync-missing')).toHaveCount(0);
  await expect(page.getByTestId('sync-changes').locator('tbody tr')).toHaveCount(1);
  await page.getByTestId('sync-notInApp').locator('summary').click();
  await expect(page.getByTestId('sync-notInApp')).toContainText('Müller Nina');
  await page.getByRole('button', { name: 'Liste schließen' }).click();
  await expect(page.getByLabel('Datei auswählen (CSV)')).toHaveValue('');
  await expect(page.getByTestId('sync-counts')).toHaveCount(0);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Leere Vorlage herunterladen' }).click()]);
  expect(file.suggestedFilename()).toBe('Vorlage_Abgleich.csv');
  expect(guard.errors).toEqual([]);
});

for (const [lang, title] of [['de', 'Andere Führungskraft'], ['en', 'Different manager'], ['it', 'Responsabile diverso']]) {
  test(`Handy 320 px ohne seitliches Rollen der Seite (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await on(page);
    await login(page, USERS.hr);
    await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
    await page.goto('/hr/abgleich');
    await expect(page.getByTestId('sync-screen')).toBeVisible({ timeout: 15000 });
    await page.locator('#sync-file').setInputFiles({ name: 'liste.csv', mimeType: 'text/csv', buffer: Buffer.from(LIST) });
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}
