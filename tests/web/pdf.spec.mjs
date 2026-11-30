// Neue App: PDF-Unterlagen (eingescannte Bögen). Dieselbe Unterlage wie in der bisherigen App; Ersetzen und Löschen fragen nach.
import { test, expect, seed, USERS, nav, login, axe, readDoc } from './helpers.mjs';
import { YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const pdf = (name, text = 'x') => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n' + text + '\n%%EOF') });
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);

test('PDF hochladen, ersetzen und löschen: Unterlage wie bisher, Status „Als PDF“, Rückfragen', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
  const before = (await listDocs('teamAppraisals')).length;
  await row(page, 'tm-emil').getByRole('button', { name: 'Aktionen für Emil Probe' }).click();
  await page.getByRole('menuitem', { name: 'PDF-Unterlagen', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const item = (kind) => dialog.getByTestId('pdf-list').locator(`li[data-kind="${kind}"]`);
  await expect(item('review')).toContainText(`Beurteilung ${YEAR}`);
  await expect(item('goals')).toContainText(`Zielvereinbarung ${NEXT_YEAR}`);
  await expect(item('review')).toContainText('Kein PDF');
  expect(await axe(page)).toEqual([]);

  // falscher Dateityp
  await item('review').locator('input[type=file]').setInputFiles({ name: 'bild.png', mimeType: 'image/png', buffer: Buffer.from('x') });
  await expect(page.getByRole('status').filter({ hasText: 'Bitte nur PDF-Dateien hochladen.' })).toBeVisible();
  expect((await listDocs('teamAppraisals')).length).toBe(before);

  await item('review').locator('input[type=file]').setInputFiles(pdf('bogen-emil.pdf'));
  const id = `review_pdf_tm-emil_${YEAR}`;
  await expect.poll(async () => await readDoc('teamAppraisals/' + id)).not.toBeNull();
  const d = await readDoc('teamAppraisals/' + id);
  const anna = (await readDoc('teamMembers/tm-emil')).userId;
  expect([d.id, d.type, d.isPdfUpload, d.pdfFileName, d.storagePath, d.storageMethod, d.employeeId, d.employeeName, d.userId, d.period, d.status, d.uploadedBy])
    .toEqual([id, 'review_pdf', true, 'bogen-emil.pdf', null, 'base64_firestore', 'tm-emil', 'Emil Probe', anna, YEAR, 'pdf_uploaded', USERS.managerA.email]);
  expect(d.pdfUrl).toMatch(/^data:application\/pdf;base64,/);
  await expect(item('review')).toContainText('bogen-emil.pdf');
  await expect(row(page, 'tm-emil').locator('[data-col="review"]')).toContainText('Als PDF');

  await expect(item('review').locator('input[type=file]')).toBeEnabled();
  // ersetzen: mit Rückfrage, es bleibt bei einer Unterlage
  await item('review').locator('input[type=file]').setInputFiles(pdf('bogen-emil-neu.pdf', 'neu'));
  await page.getByRole('dialog').last().getByRole('button', { name: 'PDF ersetzen' }).click();
  await expect.poll(async () => (await readDoc('teamAppraisals/' + id)).pdfFileName).toBe('bogen-emil-neu.pdf');
  expect((await listDocs('teamAppraisals')).length).toBe(before + 1);

  // löschen: mit Rückfrage
  await item('review').getByRole('button', { name: 'PDF für Beurteilung löschen' }).click();
  await page.getByRole('dialog').last().getByRole('button', { name: 'PDF löschen' }).click();
  await expect.poll(async () => await readDoc('teamAppraisals/' + id)).toBeNull();
  expect((await listDocs('teamAppraisals')).length).toBe(before);
  await expect(item('review')).toContainText('Kein PDF');
  expect(guard.errors).toEqual([]);
});
