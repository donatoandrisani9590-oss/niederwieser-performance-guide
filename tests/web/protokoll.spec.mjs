// Neue App, Ausbau: zentrales Protokoll (nur HR, nur lesen).
import { test, expect, seed, USERS, nav, login, axe } from './helpers.mjs';
import { setDoc, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

test('HR: Protokoll zeigt die Einträge lesbar, neueste zuerst, mit Suche und Bereich; nichts wird geschrieben', async ({ page, guard }) => {
  await setDoc('auditLog/e1', { at: '2026-03-01T08:00:00.000Z', by: USERS.hr.email, byUid: 'x', action: 'review_changed_by_hr', target: 'ap-clara-review', employeeId: 'tm-clara', reason: 'Tippfehler im Ziel', gpsBefore: 3.9, gpsAfter: 3.8 });
  await setDoc('auditLog/e2', { at: '2026-02-01T08:00:00.000Z', by: USERS.hr.email, byUid: 'x', action: 'user_renamed', target: 'registeredUsers/u', targetEmail: 'neu@niederwiesergroup.com', from: 'N. Eu', to: 'Nora Eu' });
  await setDoc('auditLog/e3', { at: '2026-01-01T08:00:00.000Z', by: USERS.managerA.email, byUid: 'y', action: 'aktion_aus_der_zukunft', target: 'x/1' });
  const before = JSON.stringify(await listDocs('auditLog'));
  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Protokoll' }).click();
  await expect(page).toHaveURL(/\/hr\/protokoll$/);
  await expect(page).toHaveTitle('Protokoll · Performance Manager · Niederwieser');
  const rows = page.getByTestId('audit-table').locator('tbody tr');
  await expect(rows).toHaveCount(3, { timeout: 15000 });
  await expect(rows.nth(0)).toContainText('Abgeschlossene Beurteilung durch HR geändert');
  await expect(rows.nth(0)).toContainText('Tippfehler im Ziel · GPS 3.9 → 3.8');
  await expect(rows.nth(1)).toContainText('Name geändert');
  await expect(rows.nth(1)).toContainText('N. Eu → Nora Eu');
  await expect(rows.nth(2)).toContainText('aktion_aus_der_zukunft'); // Unbekanntes bleibt sichtbar
  await expect(page.getByRole('group', { name: 'Bereich' }).getByRole('button')).toHaveText(['Alle (3)', 'Unterlagen (1)', 'Mitarbeiter (0)', 'Konten (1)', 'Sonstiges (1)']);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('group', { name: 'Bereich' }).getByRole('button', { name: 'Konten (1)' }).click();
  await expect(rows).toHaveCount(1);
  await expect(page.getByTestId('list-shown')).toHaveCount(0); // nur ein Bereich gewählt: die Zahl steht schon im Knopf
  await page.getByRole('group', { name: 'Bereich' }).getByRole('button', { name: 'Alle (3)' }).click();
  await page.getByLabel('Nach Person, Ziel oder Grund suchen').fill('tippfehler');
  await expect(rows).toHaveCount(1);
  await expect(page.getByTestId('list-shown')).toHaveText('1 von 3');
  await page.getByLabel('Nach Person, Ziel oder Grund suchen').fill('gibt es nicht');
  await expect(page.getByText('Kein Eintrag passt.')).toBeVisible();
  // U05: Trefferzahl „n von gesamt“; kein Treffer hat einen Ausweg, der Suche und Bereich zurücksetzt
  await expect(page.getByTestId('list-shown')).toHaveText('0 von 3');
  await page.getByRole('group', { name: 'Bereich' }).getByRole('button', { name: 'Konten (1)' }).click();
  await expect(page.getByText('Kein Eintrag passt.')).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(rows).toHaveCount(3);
  await expect(page.getByRole('group', { name: 'Bereich' }).getByRole('button', { name: 'Alle (3)' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Nach Person, Ziel oder Grund suchen')).toHaveValue('');
  await expect(page.getByLabel('Nach Person, Ziel oder Grund suchen')).toBeFocused();
  await expect(page.getByTestId('list-shown')).toHaveCount(0);
  expect(JSON.stringify(await listDocs('auditLog'))).toBe(before);
  expect(guard.errors).toEqual([]);
});

// U05: Ohne Einträge hilft Zurücksetzen nicht. Der Hinweis nennt die Ursache, einen Knopf gibt es nicht.
test('Protokoll ohne Einträge: der Hinweis sagt es, ein Knopf zum Zurücksetzen fehlt', async ({ page, guard }) => {
  await login(page, USERS.hr);
  await page.goto('/hr/protokoll');
  await expect(page.getByText('Noch keine Einträge.')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nach Person, Ziel oder Grund suchen').fill('irgendwas');
  await expect(page.getByText('Noch keine Einträge.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Alle anzeigen' })).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('Ohne HR-Rolle ist das Protokoll gesperrt', async ({ page }) => {
  await login(page, USERS.managerA);
  await page.goto('/hr/protokoll');
  await expect(page.getByTestId('hr-denied')).toContainText('Dieser Bereich ist HR vorbehalten.', { timeout: 15000 });
});
