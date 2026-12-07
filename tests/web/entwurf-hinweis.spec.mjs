// Neue App: Entwurf heißt „noch nicht gesendet“. Die Führungskraft liest eine Selbstreflexion erst nach dem
// Abschicken; nach „Entwurf speichern“ erklärt ein Fenster in beiden Bögen, wer den Entwurf (nicht) sieht.
import { test, expect, seed, USERS, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, createUser } from '../e2e/seed.mjs';

test.use({ draftInfo: 'keep' });
test.beforeEach(async () => { await seed(); });
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);

test('Führungskraft: Entwurf der Selbstreflexion ist sichtbar als Stand, aber nicht lesbar; nach dem Abschicken lesbar', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto('/team');
  const self = row(page, 'tm-david').locator('[data-col="self"]');
  // U26: angefangen, aber nicht abgeschickt heißt „Begonnen“ (der Vorlesetext „noch nicht abgeschickt“ zählt zum Text)
  await expect(self).toHaveText('Begonnen, noch nicht abgeschickt', { timeout: 15000 });
  await expect(self.getByRole('link')).toHaveCount(0);
  await page.goto(`/team/selbst?m=tm-david&jahr=${YEAR}`);
  await expect(page.getByTestId('form-notice')).toContainText('Die Selbstreflexion wurde begonnen, aber noch nicht abgeschickt. Den Inhalt siehst du, sobald sie abgeschickt wurde.', { timeout: 15000 });
  await expect(page.locator('main')).not.toContainText('Entwurf-Kommentar');
  // im Beurteilungsbogen: Hinweis auf den Entwurf, aber keine Inhalte daneben
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('self-note')).toContainText('Den Inhalt siehst du nach dem Abschicken.', { timeout: 15000 });
  // U27: auch im Bogen heißt die angefangene Selbstreflexion „begonnen“ wie in Team, Akte und Suche
  await expect(page.getByTestId('self-note')).toContainText(/Die Selbstreflexion wurde begonnen, aber noch nicht abgeschickt \(zuletzt gespeichert am \d{2}\.\d{2}\.\d{4}\)\. Den Inhalt siehst du nach dem Abschicken\./);
  await expect(page.getByTestId('self-note')).not.toContainText('Entwurf');
  await expect(page.getByRole('button', { name: 'Selbstreflexion danebenlegen' })).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('Entwurf-Kommentar');
  // abgeschickt: lesbar wie bisher
  await patchDoc('teamAppraisals/ap-david-self-draft', { status: 'completed', submittedAt: new Date().toISOString() });
  await page.goto(`/team/selbst?m=tm-david&jahr=${YEAR}`);
  await expect(page.locator('main')).toContainText('Entwurf-Kommentar', { timeout: 15000 });
  await page.goto('/team');
  await expect(row(page, 'tm-david').locator('[data-col="self"]').getByRole('link')).toContainText('Lesen', { timeout: 15000 });
  expect(guard.errors).toEqual([]);
});

test('HR: Im Beurteilungsbogen, daneben und beim Lesen heißt die angefangene Selbstreflexion „begonnen“ (U27)', async ({ page, guard }) => {
  await login(page, USERS.hr);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const note = page.getByTestId('self-note');
  await expect(note).toContainText(/Die Selbstreflexion wurde begonnen, aber noch nicht abgeschickt \(zuletzt gespeichert am \d{2}\.\d{2}\.\d{4}\)\. Als HR siehst du den Zwischenstand; die Führungskraft sieht den Inhalt erst nach dem Abschicken\./, { timeout: 15000 });
  await expect(note).not.toContainText('Entwurf');
  // HR legt den Zwischenstand daneben: gekennzeichnet als begonnen, nicht als Entwurf
  await page.getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
  const peek = page.getByTestId('self-peek');
  await expect(peek).toContainText('Begonnen, noch nicht abgeschickt');
  await expect(peek).not.toContainText('Entwurf, noch nicht abgeschickt');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(peek).toHaveCount(0);
  // Lese-Ansicht: HR sieht den Inhalt, der Hinweis darüber sagt dasselbe
  await page.goto(`/team/selbst?m=tm-david&jahr=${YEAR}`);
  await expect(page.locator('main')).toContainText('Entwurf-Kommentar', { timeout: 15000 });
  await expect(page.locator('main')).toContainText('Begonnen, noch nicht abgeschickt.');
  await expect(page.locator('main')).not.toContainText('Entwurf: noch nicht abgeschickt');
  // N4: Auch die Plakette im Kopf und der Stand im Druckkopf sagen „Begonnen“, nicht „Entwurf“
  const reader = page.getByTestId('doc-reader');
  // (der Druckkopf ist am Bildschirm verborgen und trägt denselben Text, daher nur das Sichtbare zählen)
  await expect(reader.getByText('Begonnen', { exact: true }).filter({ visible: true })).toHaveCount(1);
  await expect(reader.getByText('Entwurf', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('paper-meta')).toContainText('Begonnen');
  await expect(page.getByTestId('paper-meta')).not.toContainText('Entwurf');
  // nur Anzeige: Die Selbstreflexion bleibt unverändert ein Entwurf des Mitarbeiters
  expect((await readDoc('teamAppraisals/ap-david-self-draft')).status).toBe('draft');
  expect(guard.errors).toEqual([]);
});

// N4: Die Team-Liste folgt derselben Regel wie Leser, Akte und Suche: HR liest auch die begonnene Selbstreflexion, also
// führt der Stand für HR in den Leser (ohne den Hinweis, der nur für Führungskräfte stimmt). Für sie bleibt er gesperrt.
test('Team-Liste: HR öffnet die begonnene Selbstreflexion im Leser, die Führungskraft sieht nur den Stand (N4)', async ({ page, guard }) => {
  await patchDoc('teamMembers/tm-david', { sharedWith: [USERS.hr.email] }); // synthetisch: David ist mit HR geteilt
  await login(page, USERS.hr);
  await page.goto('/team');
  const link = row(page, 'tm-david').getByRole('link', { name: /^Selbstreflexion: David Muster/ });
  await expect(link).toBeVisible({ timeout: 15000 });
  await expect(link).toContainText('Begonnen');
  await expect(link).toHaveAccessibleName('Selbstreflexion: David Muster – Begonnen, noch nicht abgeschickt – Lesen'); // Vorleser hören den Stand
  await expect(row(page, 'tm-david').locator(`[title="Die Selbstreflexion wurde begonnen, aber noch nicht abgeschickt. Den Inhalt siehst du, sobald sie abgeschickt wurde."]`)).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/team/selbst\\?m=tm-david&jahr=${YEAR}$`));
  await expect(page.locator('main')).toContainText('Entwurf-Kommentar', { timeout: 15000 });
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  // Führungskraft: kein Link, der Hinweis erklärt warum
  await login(page, USERS.managerA);
  await page.goto('/team');
  await expect(row(page, 'tm-david')).toBeVisible({ timeout: 15000 });
  await expect(row(page, 'tm-david').getByRole('link', { name: /^Selbstreflexion: David Muster/ })).toHaveCount(0);
  await expect(row(page, 'tm-david').locator(`[title="Die Selbstreflexion wurde begonnen, aber noch nicht abgeschickt. Den Inhalt siehst du, sobald sie abgeschickt wurde."]`)).toHaveCount(1);
  expect((await readDoc('teamAppraisals/ap-david-self-draft')).status).toBe('draft');
  expect(guard.errors).toEqual([]);
});

test('Beurteilung als Entwurf speichern: Fenster erklärt, dass der Mitarbeiter sie nicht sieht', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  const field = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(field).toBeVisible({ timeout: 15000 });
  await field.fill('Zwischenstand');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  const box = page.getByRole('dialog', { name: 'Als Entwurf gespeichert' });
  await expect(box).toContainText('Die Beurteilung ist gespeichert, aber David Muster sieht sie nicht.');
  await expect(box).toContainText('Sichtbar wird sie erst, wenn du sie abschließt und danach in „Mein Team“ freigibst.');
  await box.getByRole('button', { name: 'Verstanden' }).click();
  await expect(box).toHaveCount(0);
  expect((await readDoc('teamAppraisals/ap-david-draft')).status).toBe('draft');
  expect(guard.errors).toEqual([]);
});

test('Selbstreflexion als Entwurf speichern: Fenster erklärt, dass nichts gesendet wurde', async ({ page, guard }) => {
  const DAVID = { email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
  await createUser({ ...DAVID, verified: true });
  await patchDoc('teamMembers/tm-david', { email: DAVID.email });
  await login(page, DAVID);
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('self-who')).toContainText('Bis dahin sehen die Empfänger nur, dass ein Entwurf besteht, nicht den Inhalt.', { timeout: 20000 });
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  const box = page.getByRole('dialog', { name: 'Als Entwurf gespeichert' });
  await expect(box).toContainText('aber noch nicht an deine Führungskraft gesendet');
  await expect(box).toContainText('klicke auf „Abschicken“');
  // Angepasst (03.12.2026): Empfänger stehen mit Namen da, nicht mehr mit der Adresse (wie im Bogen selbst)
  await expect(box).toContainText('Empfänger: Test Fk Anna.');
  await box.getByRole('button', { name: 'Verstanden' }).click();
  expect((await readDoc('teamAppraisals/ap-david-self-draft')).status).toBe('draft');
  expect(guard.errors).toEqual([]);
});
