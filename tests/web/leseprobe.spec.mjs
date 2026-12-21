// Neue App, Etappe 5: Leseprobe. Mit eingeschalteter Sperre lässt sich alles ansehen, aber nichts schreiben.
// (Im Teststand wird die Sperre über einen Browser-Vermerk eingeschaltet; mit echten Daten entscheidet allein der Schalter.)
import { test, expect, seed, USERS, nav, login } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const COLLS = ['teamMembers', 'teamAppraisals', 'salaryReviewData', 'salaryReviewAccess', 'registeredUsers', 'trash', 'auditLog'];
const snapshot = async () => JSON.stringify(await Promise.all(COLLS.map((c) => listDocs(c))));

test('Leseprobe: Hinweis sichtbar, Ansichten laden, jede schreibende Aktion ist gesperrt und ändert nichts', async ({ page }) => {
  await page.addInitScript(() => window.sessionStorage.setItem('nw_web_readonly', '1'));
  const before = await snapshot();
  await login(page, USERS.hr);
  await expect(page.getByTestId('readonly-banner')).toContainText('Gespeichert, gelöscht oder verschickt wird nichts.');

  // ansehen geht
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page.getByTestId('hr-docs').locator('tbody tr').first()).toBeVisible({ timeout: 15000 });

  // Gehaltsrunde: Eingabe wird nicht gespeichert
  await nav(page).getByRole('link', { name: 'Gehaltsrunde', exact: true }).click();
  await page.getByTestId('salary-table').locator('tr[data-row="1"]').getByLabel('Erhöhung % für Clara Beispiel').fill('9');
  await expect(page.getByRole('alert').filter({ hasText: 'Speichern fehlgeschlagen' })).toBeVisible({ timeout: 10000 });

  // Sammel-Freigabe, Sperren eines Kontos, Neu-Zuordnen: alles gesperrt
  // Angepasst am 21.12.2026: Seit D5 (Entscheidung vom 20.12.2026) fragt die Gehaltsrunde in der Leseprobe vor dem
  // Verlassen mit nicht gespeicherter Eingabe wie jeder Bogen nach; ohne Speichern schließen und weiter
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  const leave = page.getByRole('dialog', { name: 'Bogen schließen?' });
  await expect(leave.getByRole('button', { name: 'Speichern und schließen' })).toHaveCount(0);
  await leave.getByRole('button', { name: 'Schließen ohne Speichern' }).click();
  await page.getByTestId('hr-bulk').getByRole('button').click();
  await page.getByRole('dialog').getByRole('button', { name: /freigeben/ }).click();
  await expect(page.getByRole('status').filter({ hasText: '0 Beurteilungen' })).toBeVisible({ timeout: 10000 });
  await page.goto('/hr/zuordnung');
  await page.getByTestId('lines-table').locator('tr[data-member="tm-emil"]').getByRole('button', { name: 'Emil Probe neu zuordnen' }).click();
  await page.getByRole('dialog').getByLabel('Neue Führungskraft').selectOption({ index: 1 });
  await page.getByRole('dialog').getByRole('button', { name: 'Zuordnen', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Zuordnen fehlgeschlagen' })).toBeVisible();

  // Team: Mitarbeiter anlegen
  await page.goto('/team');
  await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
  await page.getByRole('dialog').locator('#add-name').fill('Neu Angelegt');
  await page.getByRole('dialog').locator('#add-pos').fill('Test');
  await page.getByRole('dialog').getByRole('button', { name: 'Hinzufügen' }).click();
  await page.waitForTimeout(1500);

  expect(await snapshot()).toBe(before);
});
