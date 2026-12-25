// HR-Liste „Alle Personen“ (Januar-Paket, 24.12.2026, docs/konzept/JANUAR-PAKET.md): Stand und nächster Schritt je Person,
// nur lesend, nur für HR und nur mit Schalter. Kein Verweis öffnet einen neuen Bogen.
import { test, expect, seed, USERS, nav, login, axe, patchDoc } from './helpers.mjs';
import { listDocs, YEAR, PREV_YEAR, NEXT_YEAR } from '../e2e/seed.mjs';

const on = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_alle_personen', '1'); } catch { /* ohne Speicher bleibt der Schalter aus */ } });
const all = async () => JSON.stringify(await Promise.all(['teamMembers', 'teamAppraisals', 'auditLog', 'registeredUsers'].map(listDocs)));
const at = (page, day) => page.clock.setFixedTime(new Date(`${day}T10:00:00`));
const row = (page, id) => page.getByTestId('people-list').locator(`tr[data-member="${id}"]`);
const names = (page) => page.getByTestId('people-list').locator('tbody th').getByTestId('person-link');
async function open(page, day = `${YEAR}-12-24`) {
  await on(page);
  await at(page, day);
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Alle Personen' }).click();
  await expect(page).toHaveURL(/\/hr\/personen$/);
  await expect(page.getByTestId('people-list')).toBeVisible({ timeout: 15000 });
}

test.beforeEach(async () => { await seed(); });

test('Ohne Schalter: kein Verweis auf die Seite; die Adresse sagt, dass sie nicht freigeschaltet ist', async ({ page, guard }) => {
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page.getByTestId('hr-tools')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('link', { name: /Alle Personen/ })).toHaveCount(0);
  await page.goto('/hr/personen');
  await expect(page.getByTestId('people-off')).toContainText('noch nicht freigeschaltet', { timeout: 15000 });
  expect(guard.errors).toEqual([]);
});

test('Führungskraft ohne HR-Rolle kommt auch mit Schalter nicht auf die Seite', async ({ page }) => {
  await on(page);
  await login(page, USERS.managerA);
  await page.goto('/hr/personen');
  await expect(page.getByTestId('hr-denied')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('people-screen')).toHaveCount(0);
});

test('Stand, nächster Schritt, Frist und Überfälliges je Person; nichts wird geschrieben und kein Verweis öffnet einen Bogen', async ({ page, guard }) => {
  const before = await all();
  await open(page);
  await expect(names(page)).toHaveText(['Clara Beispiel', 'David Muster', 'Emil Probe', 'Frieda Geteilt']);
  const next = (id) => row(page, id).getByTestId('people-next');
  // Clara: Beurteilung und Gespräch erledigt, es fehlen die Ziele
  await expect(row(page, 'tm-clara')).toContainText(/Eingereicht.*Abgeschlossen.*Noch nicht freigegeben.*Geführt.*Offen/s);
  await expect(next('tm-clara')).toHaveText(new RegExp(`^Ziele für ${NEXT_YEAR} vereinbarenFrist \\d\\d\\.02\\.${NEXT_YEAR}$`));
  // David: beides begonnen, die Selbstreflexion ist überfällig, obwohl schon die Beurteilung dran ist
  await expect(row(page, 'tm-david')).toContainText(/Begonnen.*Entwurf/s);
  await expect(next('tm-david')).toHaveText(`Beurteilung abschließenFrist 31.01.${NEXT_YEAR}Überfällig: Selbstreflexion`);
  await expect(next('tm-emil')).toHaveText(`Selbstreflexion ausfüllenFrist 30.11.${YEAR}Überfällig: Selbstreflexion`);
  await expect(next('tm-frieda')).toContainText('Gespräch führen');
  await expect(page.getByTestId('people-summary')).toHaveText('Bei 0 von 4 Personen ist alles erledigt. Bei 3 Personen ist etwas überfällig.');
  // Verweise: Akte und Team der Führungskraft, nie ein Bogen (eine dort begonnene Unterlage gehörte HR)
  const hrefs = await page.getByTestId('people-screen').getByRole('link').evaluateAll((l) => l.map((a) => a.getAttribute('href')));
  expect(hrefs.length).toBe(8);
  expect(hrefs.filter((h) => !/^\/(team\/akte\?m=|hr\/teams\?fk=)/.test(h))).toEqual([]);
  expect(await axe(page)).toEqual([]);
  expect(await all()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Auswahl und Suche: bleibt beim Zurück aus der Akte stehen, die Suche steht nie in der Adresse', async ({ page }) => {
  await open(page);
  await page.getByLabel('Führungskraft', { exact: true }).selectOption({ label: 'Anna Testleiterin' });
  await expect(names(page)).toHaveText(['Clara Beispiel', 'David Muster', 'Emil Probe']);
  await page.getByText('Nur Überfällige (3)').click();
  await expect(names(page)).toHaveText(['David Muster', 'Emil Probe']);
  await expect(page.getByTestId('list-shown')).toHaveText('2 von 4');
  await page.getByLabel('Nächster Schritt').selectOption('self');
  await expect(names(page)).toHaveText(['Emil Probe']);
  await expect(page).toHaveURL(/fk=[^&]+&schritt=self&nur=ueberfaellig$/);
  await names(page).first().click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-emil$/);
  await page.goBack();
  await expect(names(page)).toHaveText(['Emil Probe'], { timeout: 15000 });
  await page.getByRole('searchbox', { name: /suchen/ }).fill('clara');
  await expect(page.getByText('Keine Person passt zu dieser Auswahl.')).toBeVisible();
  expect(page.url()).not.toContain('clara');
  await page.getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(names(page)).toHaveCount(4);
  await expect(page).toHaveURL(/\/hr\/personen$/);
});

test('Sortieren nach nächstem Schritt, anderes Jahr und Freigabe', async ({ page }) => {
  await patchDoc('teamAppraisals/ap-clara-review', { sharedWithEmployee: true, sharedWithEmployeeAt: `${YEAR}-12-01T10:00:00.000Z`, employeeAcknowledgedAt: `${YEAR}-12-02T10:00:00.000Z` });
  await open(page);
  await expect(row(page, 'tm-clara').getByTestId('people-shared')).toHaveText('Freigegeben und bestätigt');
  await page.getByRole('columnheader', { name: 'Nächster Schritt' }).getByRole('button').click();
  await expect(names(page)).toHaveText(['Emil Probe', 'David Muster', 'Frieda Geteilt', 'Clara Beispiel']);
  await page.getByTestId('year-bar').getByRole('button', { name: PREV_YEAR, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`jahr=${PREV_YEAR}$`));
  await expect(row(page, 'tm-david')).toContainText('Abgeschlossen'); // im Januar geführt, steht beim Vorjahr
});

test('Von „Stand je Führungskraft“ mit dem gewählten Jahr in die Liste; am Handy ohne Überlauf der Seite', async ({ page, guard }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await on(page);
  await login(page, USERS.hr);
  await page.goto('/hr');
  await page.getByTestId('year-bar').getByRole('button', { name: PREV_YEAR, exact: true }).click({ timeout: 15000 });
  await page.getByTestId('hr-people-link').click();
  await expect(page).toHaveURL(new RegExp(`/hr/personen\\?jahr=${PREV_YEAR}$`));
  await expect(page.getByTestId('people-list')).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});
