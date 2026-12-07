// Neue App, Etappe 3: Sicherung laden und wiederherstellen (nur HR). Was aktuell neuer ist, wird nie stillschweigend überschrieben.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const ids = async (coll) => (await listDocs(coll)).map((d) => d.name.split('/').pop());
const file = (content) => ({ name: 'sicherung.json', mimeType: 'application/json', buffer: Buffer.from(typeof content === 'string' ? content : JSON.stringify(content)) });

// U05: Eine Sicherung ohne Unterlagen sagt genau das (vorher hieß es „Kein Eintrag passt zur Suche.“, auch ohne Suche).
// Bei Suche zeigt der Kopf „n von gesamt“, ohne Treffer bringt „Alle anzeigen“ die Liste zurück. Es wird nichts geschrieben.
test('Sicherung: leere Datei mit eigenem Hinweis; Suche mit Trefferzahl und Ausweg', async ({ page, guard }) => {
  const appraisals = [];
  for (const id of await ids('teamAppraisals')) appraisals.push({ id, ...(await readDoc('teamAppraisals/' + id)) });
  const before = JSON.stringify(await listDocs('teamAppraisals'));
  const base = { exportedAt: '2026-11-01T08:00:00.000Z', exportedBy: USERS.hr.email, formatVersion: 2 };
  await login(page, USERS.hr);
  await page.goto('/hr/sicherung');
  await page.getByLabel('Sicherungsdatei wählen').setInputFiles(file({ ...base, data: { teamAppraisals: [], teamMembers: [], salaryReviewData: [], salaryReviewAccess: [] } }));
  await expect(page.getByText('Die Sicherung enthält keine Unterlagen.')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Kein Eintrag passt zur Suche.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Alle anzeigen' })).toHaveCount(0);

  await page.getByLabel('Sicherungsdatei wählen').setInputFiles(file({ ...base, data: { teamAppraisals: appraisals, teamMembers: [], salaryReviewData: [], salaryReviewAccess: [] } }));
  const n = appraisals.length;
  const rows = page.getByTestId('backup-table').locator('tbody tr');
  await expect(rows).toHaveCount(Math.min(n, 50));
  await expect(page.getByTestId('list-shown')).toHaveCount(0);
  const search = page.getByLabel('In der Sicherung nach Namen suchen');
  const clara = appraisals.filter((a) => String(a.employeeName || '').toLowerCase().includes('clara')).length;
  expect(clara).toBeGreaterThan(0);
  expect(clara).toBeLessThan(n);
  await search.fill('clara');
  await expect(rows).toHaveCount(clara);
  await expect(page.getByTestId('list-shown')).toHaveText(`${clara} von ${n}`);
  await search.fill('niemand-xyz');
  await expect(page.getByText('Kein Eintrag passt zur Suche.')).toBeVisible();
  await expect(page.getByTestId('list-shown')).toHaveText(`0 von ${n}`);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(rows).toHaveCount(Math.min(n, 50));
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(page.getByTestId('list-shown')).toHaveCount(0);
  expect(JSON.stringify(await listDocs('teamAppraisals'))).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Sicherung laden: Prüfung der Datei, Vergleich, einzeln und gesammelt wiederherstellen', async ({ page, guard }) => {
  // Sicherung des Ausgangsstands
  const appraisals = [];
  for (const id of await ids('teamAppraisals')) appraisals.push({ id, ...(await readDoc('teamAppraisals/' + id)) });
  const backup = { exportedAt: '2026-11-01T08:00:00.000Z', exportedBy: USERS.hr.email, formatVersion: 2, data: { teamAppraisals: appraisals, teamMembers: [{ id: 'x' }], salaryReviewData: [], salaryReviewAccess: [] } };
  const original = Object.fromEntries(appraisals.map((a) => [a.id, a]));
  // Danach ändert sich der Bestand: eine Unterlage fehlt, eine ist neuer, eine wurde ohne neues Datum verändert
  await fetch('http://127.0.0.1:8080/v1/projects/performance-manager-b0967/databases/(default)/documents/teamAppraisals/ap-emil-goals', { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
  await patchDoc('teamAppraisals/ap-clara-review', { gpsScore: 1.1, updatedAt: '2031-01-01T00:00:00.000Z' });
  await patchDoc('teamAppraisals/ap-frieda-review', { gpsScore: 2.2 });

  await login(page, USERS.hr);
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await page.getByTestId('hr-tools').getByRole('link', { name: 'Sicherung laden' }).click();
  await expect(page).toHaveTitle('Sicherung · Performance Manager · Niederwieser');
  // falsche Dateien
  await page.getByLabel('Sicherungsdatei wählen').setInputFiles(file('{kaputt'));
  await expect(page.getByRole('status').filter({ hasText: 'kein gültiges JSON' })).toBeVisible();
  await page.getByLabel('Sicherungsdatei wählen').setInputFiles(file({ member: {}, appraisals: [] }));
  await expect(page.getByRole('status').filter({ hasText: 'keine vollständige Sicherung dieser App' })).toBeVisible();
  await expect(page.getByTestId('backup-compare')).toHaveCount(0);

  await page.getByLabel('Sicherungsdatei wählen').setInputFiles(file(backup));
  const n = appraisals.length;
  await expect(page.getByTestId('backup-counts')).toContainText(`Unterlagen${n}`);
  await expect(page.getByTestId('backup-compare')).toContainText('1 neu (gibt es aktuell nicht)');
  await expect(page.getByTestId('backup-compare')).toContainText(`${n - 2} werden durch den Stand der Sicherung ersetzt`);
  await expect(page.getByTestId('backup-compare')).toContainText('1 sind aktuell NEUER als in der Sicherung');
  const row = (id) => page.getByTestId('backup-table').locator(`tr[data-doc="${id}"]`);
  await expect(row('ap-emil-goals')).toContainText('fehlt aktuell');
  await expect(row('ap-clara-review')).toContainText('Bestand neuer');
  expect(await axe(page)).toEqual([]);

  // einzeln: die fehlende Unterlage kommt Feld für Feld zurück, mit Vermerk
  await row('ap-emil-goals').getByRole('button', { name: /wiederherstellen$/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Wiederherstellen', exact: true }).click();
  await expect.poll(async () => await readDoc('teamAppraisals/ap-emil-goals')).not.toBeNull();
  const emil = await readDoc('teamAppraisals/ap-emil-goals');
  const { id: _id, ...emilBefore } = original['ap-emil-goals'];
  expect(emil).toEqual({ ...emilBefore, restoredAt: emil.restoredAt, restoredBy: USERS.hr.email });
  await expect(row('ap-emil-goals')).toContainText('wird ersetzt');

  // bei einer neueren Unterlage warnt der Dialog
  await row('ap-clara-review').getByRole('button', { name: /wiederherstellen$/ }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('NEUER als die Sicherung');
  await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();

  // gesammelt: die neuere Unterlage wird übersprungen, solange sie nicht ausdrücklich gewählt ist
  await page.getByRole('button', { name: `${n} Unterlagen wiederherstellen` }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(`${n - 1} Unterlagen aus der Sicherung wiederherstellen?`);
  await dialog.getByRole('button', { name: `${n - 1} Unterlagen wiederherstellen` }).click();
  await expect(page.getByRole('status').filter({ hasText: `Wiederhergestellt: ${n - 1}, fehlgeschlagen: 0, übersprungen (Bestand neuer): 1` })).toBeVisible({ timeout: 20000 });
  expect((await readDoc('teamAppraisals/ap-frieda-review')).gpsScore).toBe(3.8);
  expect((await readDoc('teamAppraisals/ap-clara-review')).gpsScore).toBe(1.1);
  expect((await ids('teamAppraisals')).sort()).toEqual(appraisals.map((a) => a.id).sort());
  expect(guard.errors).toEqual([]);

  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await login(page, USERS.managerA);
  await page.goto('/hr/sicherung');
  await expect(page.getByTestId('hr-denied')).toBeVisible();
});
