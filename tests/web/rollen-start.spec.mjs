// Rollen-Durchgang (Auftrag vom 21.12.2026, docs/konzept/ANALYSE-ROLLEN-2026-12.md): Startseite und Verweise.
// M1: Die beurteilte Person sieht nach dem Abschicken, wie es weitergeht, und findet die freigegebene Beurteilung sofort.
// F1: Führungskräfte kommen von der Startseite direkt in den Bogen einer Person. H1/H2: HR kommt vom Stand zum Team.
// Alles nur Anzeige: Kein Aufruf dieser Seiten schreibt etwas.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, createUser, listDocs } from '../e2e/seed.mjs';

const CLARA = { id: 'tm-clara', email: 'test.c.beispiel@niederwiesergroup.com', password: 'Test-1234', name: 'Clara Beispiel' };
const step = (page, name) => page.getByTestId('my-path').filter({ visible: true }).locator(`li[data-step="${name}"]`);
const states = (page) => page.getByTestId('my-path').filter({ visible: true }).getByRole('listitem').evaluateAll((l) => l.map((x) => `${x.dataset.step}:${x.dataset.state}`).join(' '));
const docs = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
const claraAccount = async () => { await createUser({ email: CLARA.email, password: CLARA.password, name: CLARA.name, verified: true }); await patchDoc('teamMembers/tm-clara', { email: CLARA.email }); };
async function share(extra = {}) {
  const snap = { ...(await readDoc('teamAppraisals/ap-clara-review')) }; delete snap.versionHistory;
  await patchDoc('teamAppraisals/ap-clara-review', { sharedWithEmployee: true, sharedWithEmployeeAt: `${YEAR}-12-01T10:00:00.000Z`, sharedWithEmployeeBy: USERS.managerA.email, sharedEmployeeEmail: CLARA.email, sharedSnapshot: snap, ...extra });
}

test.beforeEach(async () => { await seed(); });

test('M1: Nach dem Abschicken steht da, wie es weitergeht; dass die Beurteilung schon fertig ist, verrät die Seite nicht', async ({ page, guard }) => {
  await claraAccount();
  const before = await docs();
  await login(page, CLARA);
  await expect(page.getByTestId('my-path')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('heading', { name: 'So geht es weiter' })).toBeVisible();
  // Claras Beurteilung ist bei der Führungskraft schon abgeschlossen, aber nicht freigegeben: Für Clara bleibt es „im Gang“
  expect(await states(page)).toBe('self:done review:now share:later read:later');
  await expect(step(page, 'self')).toContainText(/Abgeschickt am \d{2}\.\d{2}\.\d{4}/);
  await expect(step(page, 'review')).toContainText('Du musst dafür nichts tun.');
  await expect(step(page, 'share')).toContainText('Mitteilung in der Glocke');
  await expect(page.getByTestId('now-review')).toHaveCount(0);
  await expect(page.getByTestId('my-path')).not.toContainText(/abgeschlossen|fertig/i);
  expect(await axe(page)).toEqual([]);
  expect(await docs()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('M1: Freigegebene Beurteilung steht unter „Jetzt dran“ und öffnet sich direkt; nach der Bestätigung ist der Weg fertig', async ({ page, guard }) => {
  await claraAccount(); await share();
  await login(page, CLARA);
  const row = page.getByTestId('now-review').filter({ visible: true });
  await expect(row).toContainText(`Deine Beurteilung ${YEAR} ist freigegeben`, { timeout: 15000 });
  await expect(row).toContainText('bestätige, dass ihr darüber gesprochen habt');
  await expect(page.getByTestId('start-cta')).toHaveText(/Beurteilung lesen/);
  expect(await states(page)).toBe('self:done review:done share:done read:now');
  await expect(step(page, 'share')).toContainText(`Freigegeben am 01.12.${YEAR}`);
  await row.click();
  await expect(page).toHaveURL(new RegExp(`/ich\\?beurteilung=${YEAR}$`));
  const reader = page.getByTestId('doc-reader');
  await expect(reader).toBeVisible({ timeout: 15000 });
  await reader.getByRole('button', { name: 'Gelesen und besprochen' }).click();
  await expect(reader.getByTestId('reader-shared')).toContainText('Gelesen und besprochen am');
  // „Zurück“ der Ansicht führt zu „Mein Bereich“, die Adresse ist wieder die gewohnte
  await reader.getByRole('button', { name: 'Zurück' }).first().click();
  await expect(page).toHaveURL(/\/ich$/);
  await expect(page.getByTestId('my-area').filter({ visible: true })).toBeVisible();
  await nav(page).getByRole('link', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Im Moment ist nichts zu tun.').filter({ visible: true })).toHaveCount(1, { timeout: 15000 });
  await expect.poll(() => states(page)).toBe('self:done review:done share:done read:done');
  await expect(page.getByTestId('now-review').filter({ visible: true })).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('M1: Nach einer nachträglichen Änderung steht die Beurteilung wieder an; eine Adresse ohne passende Beurteilung zeigt „Mein Bereich“', async ({ page, guard }) => {
  await claraAccount();
  await share({ employeeAcknowledgedAt: `${YEAR}-12-02T09:00:00.000Z`, employeeAcknowledgedBy: CLARA.email, sharedChangedAt: `${YEAR}-12-10T09:00:00.000Z`, sharedChangedBy: USERS.managerA.email, sharedChangedByName: USERS.managerA.name });
  await login(page, CLARA);
  await expect(page.getByTestId('now-review')).toContainText('nach deiner Bestätigung geändert', { timeout: 15000 });
  expect(await states(page)).toBe('self:done review:done share:done read:now');
  await page.goto('/ich?beurteilung=1999');
  await expect(page.getByTestId('my-area')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('doc-reader')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

for (const [lang, title] of [['de', 'So geht es weiter'], ['en', 'What happens next'], ['it', 'Come si prosegue']]) {
  test(`M1: Handy 320 px ohne seitliches Rollen (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await claraAccount(); await share();
    await login(page, CLARA);
    await expect(page.getByTestId('my-path')).toBeVisible({ timeout: 15000 });
    if (lang !== 'de') { await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang); await page.reload(); }
    await expect(page.getByRole('heading', { name: title })).toBeVisible({ timeout: 15000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('F1: Namen unter „Jetzt dran“ öffnen den Bogen der Person direkt; die Zeile führt weiter in die gefilterte Liste', async ({ page, guard }) => {
  const before = await docs();
  await login(page, USERS.managerA);
  const now = page.getByTestId('now-list').filter({ visible: true }).getByRole('listitem');
  await expect(now.nth(2)).toContainText('1 Beurteilung abschließen', { timeout: 15000 });
  await expect(now.nth(2).getByRole('link').first()).toHaveAttribute('href', '/team?filter=mine');
  const david = now.nth(2).getByRole('link', { name: 'David Muster: Bogen öffnen' });
  await expect(david).toHaveText('David Muster');
  // Wo der Schritt nicht in einem Bogen erledigt wird (Selbstreflexion der Person), bleibt der Name reiner Text
  await expect(now.nth(1).getByRole('link')).toHaveCount(1);
  await expect(page.getByTestId('my-path')).toHaveCount(0); // mit eigenem Team zeigt die Seite wie bisher das Team
  expect(await axe(page)).toEqual([]);
  await david.click();
  await expect(page).toHaveURL(/\/team\/beurteilung\?m=tm-david/);
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toContainText('Beurteilung', { timeout: 15000 });
  expect(await docs()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('H1 und H2: Vom Stand je Führungskraft direkt zum Team; die Wahl steht in der Adresse und bleibt beim Neuladen', async ({ page, guard }) => {
  const before = await docs();
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  const link = page.getByTestId('hr-manager-link').filter({ hasText: 'Anna Testleiterin' });
  await expect(link).toBeVisible({ timeout: 15000 });
  await link.click();
  await expect(page).toHaveURL(/\/hr\/teams\?fk=[^&]+$/);
  const select = page.getByLabel('Führungskraft', { exact: true });
  await expect(select.locator('option:checked')).toContainText('Anna Testleiterin', { timeout: 15000 });
  await expect(page.getByTestId('teams-own').locator('li')).toHaveCount(3);
  await page.reload();
  await expect(page.getByTestId('teams-own').locator('li')).toHaveCount(3, { timeout: 15000 });
  await select.selectOption({ label: await select.locator('option', { hasText: 'Bernd' }).innerText() });
  await expect(page.getByTestId('teams-own').locator('li[data-member="tm-frieda"]')).toBeVisible();
  await page.goBack(); // die Wahl ersetzt den Eintrag im Verlauf: „Zurück“ führt zur HR-Seite
  await expect(page).toHaveURL(/\/hr$/);
  await page.goto('/hr/teams?fk=gibt-es-nicht');
  await expect(page.getByTestId('teams-screen')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('teams-own')).toHaveCount(0);
  expect(await docs()).toBe(before);
  expect(guard.errors).toEqual([]);
});
