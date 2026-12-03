// Neue App: In jedem Bogen ist sichtbar, wo man ihn als PDF ansehen, drucken und herunterladen kann (Wunsch vom 03.12.2026).
import { test, expect, seed, USERS, login } from './helpers.mjs';

test.beforeEach(async () => { await seed(); });
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);

test('Beurteilung und Zielvereinbarung: PDF-Knopf im Kopf, zeigt den gespeicherten Stand in der Lese-Ansicht und führt zurück in den Bogen', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto('/team');
  await expect(row(page, 'tm-david')).toBeVisible({ timeout: 15000 });
  await row(page, 'tm-david').getByRole('link', { name: /^Beurteilung: David Muster/ }).click();
  const s1 = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
  await expect(s1).toBeVisible({ timeout: 15000 });
  const pdf = page.getByTestId('form-pdf');
  await expect(pdf).toBeVisible();
  await expect(pdf).toHaveText('PDF / Drucken');
  // ungespeicherte Eingaben: erst speichern, das PDF zeigt den gespeicherten Stand
  await s1.fill('Steht nach dem Speichern im PDF');
  if (await pdf.isEnabled()) { await pdf.click(); await expect(page.getByRole('status').filter({ hasText: 'Bitte zuerst speichern.' }).first()).toBeVisible(); await expect(page.getByTestId('doc-reader')).toHaveCount(0); }
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect(page.getByTestId('form-dirty')).toHaveCount(0, { timeout: 15000 });
  await expect(pdf).toBeEnabled({ timeout: 15000 });
  await pdf.click();
  const reader = page.getByTestId('doc-reader');
  await expect(reader).toBeVisible();
  await expect(reader).toContainText('Steht nach dem Speichern im PDF');
  await expect(reader).toContainText('David Muster');
  await expect(reader.getByTestId('reader-print')).toHaveText('Drucken oder als PDF speichern');
  await reader.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ })).toHaveValue('Steht nach dem Speichern im PDF');

  // Zielvereinbarung: derselbe Knopf an derselben Stelle
  await page.goto('/team');
  await expect(row(page, 'tm-david')).toBeVisible({ timeout: 15000 });
  await row(page, 'tm-david').getByRole('link', { name: /^Zielvereinbarung/ }).first().click();
  await expect(page.getByTestId('sec-talk')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('form-pdf')).toBeVisible();
});

test('Selbstreflexion: PDF-Knopf im Kopf', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('form-pdf')).toBeVisible({ timeout: 20000 });
});
