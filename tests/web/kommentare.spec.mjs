// Neue App: Kommentare zur Beurteilung (wie in einem Word-Dokument). Führungskräfte, die sich eine Person teilen,
// schreiben an eine Stelle des Bogens, was sie anders sehen, antworten einander und erledigen den Kommentar.
// Die Beurteilung selbst bleibt dabei Feld für Feld unverändert; wer die Person nicht führt, kommt nicht heran.
import { test, expect, seed, USERS, login, readDoc, erstAbStufe2 } from './helpers.mjs';
import { listDocs, PROJECT } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).click(); await expect(page).toHaveURL(/\/anmelden$/); };
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const openReview = async (page) => {
  await page.goto('/team');
  await row(page, 'tm-david').getByRole('link', { name: /^Beurteilung: David Muster/ }).click();
  await expect(page.getByTestId('sec-comps')).toBeVisible({ timeout: 15000 });
};
const mark = (page, key) => page.locator(`[data-testid="comment-mark"][data-anchor="${key}"]`);
const FS = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const token = async (u) => (await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: u.email, password: u.password, returnSecureToken: true }) })).json());
const s = (v) => ({ stringValue: v });
const stored = async () => Promise.all((await listDocs('reviewComments')).map(async (d) => ({ id: d.name.split('/').pop(), ...(await readDoc('reviewComments/' + d.name.split('/').pop())) })));

test('Kommentar an einer Kompetenz: sehe ich anders mit Vorschlag, Antwort, erledigt; der Bogen bleibt unverändert', async ({ page, guard }) => {
  erstAbStufe2('Kommentare zur Beurteilung');
  const reviewId = 'ap-david-draft';
  const before = JSON.stringify(await readDoc('teamAppraisals/' + reviewId));

  // Bernd führt David (noch) nicht: weder lesen noch anlegen, auch nicht an der Oberfläche vorbei
  const bernd = await token(USERS.managerB);
  const direct = await fetch(`${FS}/reviewComments?documentId=fremd`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + bernd.idToken },
    body: JSON.stringify({ fields: { appraisalId: s(reviewId), employeeId: s('tm-david'), createdByUid: s(bernd.localId), status: s('open') } }) });
  expect(direct.ok).toBe(false);

  // Anna teilt David mit Bernd; an jeder Stelle steht die Marke, noch ohne Kommentar
  await login(page, USERS.managerA);
  await page.goto('/team');
  await row(page, 'tm-david').getByRole('button', { name: 'Aktionen für David Muster' }).click();
  await page.getByRole('menuitem', { name: 'Mit Führungskraft teilen', exact: true }).filter({ visible: true }).click();
  await page.getByRole('dialog').getByLabel('E-Mail-Adresse der Führungskraft').fill(USERS.managerB.email);
  await page.getByRole('dialog').getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await openReview(page);
  await expect(mark(page, 'core:komm')).toHaveText('Kommentieren');
  await expect(page.getByTestId('comments-bar')).toHaveCount(0);
  await page.goto('/team'); await logout(page);

  // Bernd sieht es anders: Begründung ist Pflicht, der Vorschlag freiwillig
  await login(page, USERS.managerB);
  await openReview(page);
  await mark(page, 'core:komm').click();
  const dlg = page.getByTestId('comments-dialog');
  await expect(dlg.getByTestId('comments-empty')).toBeVisible();
  await expect(dlg.getByRole('radio', { name: 'Sehe ich anders' })).toHaveAttribute('aria-checked', 'true');
  const save = dlg.getByRole('button', { name: 'Kommentar speichern' });
  await expect(save).toBeDisabled();
  await dlg.getByTestId('comment-new').getByRole('button', { name: /: 2$/ }).first().click();
  await dlg.getByLabel('Begründung').fill('In Besprechungen kommt er oft nicht zum Punkt.');
  await save.click();
  await expect(dlg.getByTestId('comment-thread')).toHaveCount(1);
  await expect(dlg.getByTestId('comment-thread')).toContainText('Vorschlag: Stufe 2');
  await expect(dlg.getByTestId('comment-post')).toContainText('Du');
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).last().click();
  await expect(mark(page, 'core:komm')).toHaveText('1 offener Kommentar');
  await expect(mark(page, 'core:fach')).toHaveText('Kommentieren');
  await expect(page.getByTestId('comments-bar')).toContainText('1 offener Kommentar');
  // Der Bogen ist unverändert; der Kommentar liegt in der eigenen Sammlung
  expect(JSON.stringify(await readDoc('teamAppraisals/' + reviewId))).toBe(before);
  const first = await stored();
  expect(first).toHaveLength(1);
  expect(first[0]).toMatchObject({ appraisalId: reviewId, employeeId: 'tm-david', kind: 'differ', proposal: 2, status: 'open', createdBy: USERS.managerB.email });
  await page.goto('/team'); await logout(page);

  // Anna sieht sofort, dass es etwas Neues gibt, antwortet und erledigt
  await login(page, USERS.managerA);
  await openReview(page);
  await expect(page.getByTestId('comments-bar')).toContainText('1 offener Kommentar · 1 neu für dich');
  await expect(mark(page, 'core:komm').getByTestId('comment-unread')).toBeVisible();
  await page.getByTestId('comments-bar').getByRole('button', { name: 'Alle ansehen' }).click();
  const thread = page.getByTestId('comments-dialog').getByTestId('comment-thread');
  await expect(thread).toContainText('Kommunikation');
  await expect(thread.getByTestId('comment-post')).toContainText('Bernd Testmann');
  await thread.getByPlaceholder('Antwort schreiben …').fill('Stimmt, ich nehme das ins Gespräch mit.');
  await thread.getByRole('button', { name: 'Antworten' }).click();
  await expect(thread.getByTestId('comment-post')).toHaveCount(2);
  await thread.getByRole('button', { name: 'Erledigt', exact: true }).click();
  await expect(thread).toHaveAttribute('data-status', 'resolved');
  await expect(thread.getByTestId('comment-resolved')).toContainText('Erledigt von');
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).last().click();
  await expect(page.getByTestId('comments-bar')).toContainText('1 Kommentar, erledigt');
  await expect(mark(page, 'core:komm')).toHaveText('1 Kommentar, erledigt');
  expect(JSON.stringify(await readDoc('teamAppraisals/' + reviewId))).toBe(before);
  const after = (await stored())[0];
  expect(after.status).toBe('resolved');
  expect(after.posts).toHaveLength(2);
  // Niemand löscht einen Kommentar, auch nicht die Verfasserin
  const anna = await token(USERS.managerA);
  expect((await fetch(`${FS}/reviewComments/${after.id}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + anna.idToken } })).ok).toBe(false);
  expect(guard.errors).toEqual([]);
});
