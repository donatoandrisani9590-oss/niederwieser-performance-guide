// UI/UX-Audit (29.11.2026): Orientierung, Tastatur und Einblendungen. Bericht: docs/audit/UX-AUDIT.md.
// Nur Darstellung; Emulator und Testdaten.
import { test, expect, openApp } from './fixtures.mjs';
import { seed, USERS } from './seed.mjs';

const nav = (page) => page.getByRole('navigation', { name: 'Hauptnavigation' });
const crumbs = (page) => page.getByTestId('crumbs');
const row = (page, name) => page.getByRole('row').filter({ hasText: name });
async function login(page, user) {
  await openApp(page);
  await page.getByText('Team-Übersicht', { exact: true }).first().click();
  await page.locator('input[type="email"]').fill(user.email);
  await page.locator('input[type="password"]').first().fill(user.password);
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByTestId('user-card')).toBeVisible({ timeout: 15000 });
  // Das Menü lädt nach der Anmeldung Einträge nach und rutscht dabei (Befund im UX-Audit): erst klicken, wenn es steht
  await expect(nav(page).getByText(user === USERS.hr ? 'HR Dashboard' : 'Kalibrierung', { exact: true })).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(400);
}
const go = async (page, label) => { await nav(page).getByText(label, { exact: true }).first().click(); };
const h1s = (page) => page.locator('h1:visible');

test.beforeEach(async () => { await seed(); });

test('Bogen: Wegweiser, markierter Menüpunkt, eine Hauptüberschrift, Fenstertitel; der Wegweiser führt zurück', async ({ page, consoleErrors }) => {
  await login(page, USERS.managerA);
  await go(page, 'Team-Übersicht');
  await expect(crumbs(page)).toHaveCount(0); // Hauptseite: Seitenleiste und Seitenkopf genügen
  await expect(page).toHaveTitle(/^Team-Übersicht · Performance Manager/);
  await row(page, 'David Muster').getByRole('button', { name: 'Fortsetzen' }).click();
  await expect(crumbs(page)).toHaveText(/Team-Übersicht\s*Beurteilung/);
  await expect(crumbs(page).locator('[aria-current="page"]')).toHaveText('Beurteilung');
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Team-Übersicht');
  await expect(h1s(page)).toHaveCount(1);
  await expect(h1s(page)).toHaveText('David Muster');
  await expect(page).toHaveTitle(/^Beurteilung · Performance Manager/);
  await crumbs(page).getByRole('button', { name: 'Team-Übersicht' }).click();
  await expect(h1s(page)).toHaveText('Team-Übersicht');
  await expect(crumbs(page)).toHaveCount(0);
  // Zielvereinbarung und Selbstreflexion: gleiche Führung
  await row(page, 'Clara Beispiel').getByRole('button', { name: 'Erstellen' }).click();
  await expect(crumbs(page)).toHaveText(/Team-Übersicht\s*Zielvereinbarung/);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Team-Übersicht');
  await crumbs(page).getByRole('button', { name: 'Team-Übersicht' }).click();
  await row(page, 'Clara Beispiel').getByRole('button', { name: 'Ansehen' }).click();
  await expect(crumbs(page)).toHaveText(/Team-Übersicht\s*Selbstreflexion/);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Team-Übersicht');
  expect(consoleErrors).toEqual([]);
});

test('Wegweiser fragt bei ungespeichertem Bogen nach, bevor er die Seite verlässt', async ({ page }) => {
  await login(page, USERS.managerA);
  await go(page, 'Team-Übersicht');
  await row(page, 'David Muster').getByRole('button', { name: 'Fortsetzen' }).click();
  await expect(crumbs(page)).toBeVisible();
  await page.locator('main textarea').first().fill('Ungespeicherte Eingabe');
  let asked = '';
  page.removeAllListeners('dialog');
  page.on('dialog', (d) => { asked = d.message(); d.dismiss().catch(() => {}); });
  await crumbs(page).getByRole('button', { name: 'Team-Übersicht' }).click();
  await expect.poll(() => asked).toContain('Formular verlassen?');
  await expect(crumbs(page)).toHaveText(/Beurteilung/); // abgebrochen: man bleibt im Bogen
});

test('Kompetenzen: drei Ebenen mit Wegweiser, Karten per Tastatur bedienbar, je Seite eine Hauptüberschrift', async ({ page }) => {
  await login(page, USERS.managerA);
  await go(page, 'Kompetenzen');
  await expect(h1s(page)).toHaveText('Kompetenzen');
  await expect(crumbs(page)).toHaveCount(0);
  const card = page.locator('main [data-nw-kbd]').filter({ hasText: 'Verwaltung' }).first();
  await expect(card).toHaveAttribute('role', 'button');
  await expect(card).toHaveAttribute('tabindex', '0');
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(crumbs(page)).toHaveText(/Kompetenzen\s*Verwaltung/);
  await expect(h1s(page)).toHaveCount(1);
  const comp = page.locator('main [data-nw-kbd]').filter({ hasText: 'Fachkompetenz' }).first();
  await comp.focus();
  await page.keyboard.press(' ');
  await expect(crumbs(page)).toHaveText(/Kompetenzen\s*Verwaltung\s*Fachkompetenz/);
  await expect(h1s(page)).toHaveCount(1);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Kompetenzen');
  await crumbs(page).getByRole('button', { name: 'Verwaltung' }).click();
  await expect(crumbs(page)).toHaveText(/Kompetenzen\s*Verwaltung$/);
  await crumbs(page).getByRole('button', { name: 'Kompetenzen' }).click();
  await expect(crumbs(page)).toHaveCount(0);
});

test('HR Dashboard: Reiter als zweite Ebene im Wegweiser, Pfeiltasten wechseln den Reiter', async ({ page }) => {
  await login(page, USERS.hr);
  await go(page, 'HR Dashboard');
  await expect(crumbs(page)).toHaveCount(0);
  const tab = (name) => page.getByRole('tab', { name, exact: true });
  await tab('Übersicht').focus();
  await page.keyboard.press('ArrowRight');
  await expect(tab('Normalverteilung')).toHaveAttribute('aria-selected', 'true');
  await expect(tab('Normalverteilung')).toBeFocused();
  await expect(crumbs(page)).toHaveText(/HR Dashboard\s*Normalverteilung/);
  await page.keyboard.press('End');
  await expect(tab('Papierkorb')).toHaveAttribute('aria-selected', 'true');
  await expect(crumbs(page)).toHaveText(/HR Dashboard\s*Papierkorb/);
  await page.keyboard.press('Home');
  await expect(tab('Übersicht')).toHaveAttribute('aria-selected', 'true');
  await expect(crumbs(page)).toHaveCount(0);
  await tab('Versionen').click();
  await crumbs(page).getByRole('button', { name: 'HR Dashboard' }).click();
  await expect(tab('Übersicht')).toHaveAttribute('aria-selected', 'true');
});

test('Dialog „Termin planen“: Rolle und Name, Hintergrund deckt die ganze Fläche, Esc schließt, Fokus kehrt zurück', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, USERS.managerA);
  await go(page, 'Team-Übersicht');
  const trigger = row(page, 'David Muster').getByRole('button', { name: 'Termin planen' });
  expect((await trigger.boundingBox()).height).toBeGreaterThanOrEqual(24); // Treffläche
  await trigger.click();
  const dlg = page.getByRole('dialog', { name: 'Gesprächstermin festlegen' });
  await expect(dlg).toBeVisible();
  await expect(dlg).toHaveAttribute('aria-modal', 'true');
  const top = await page.evaluate(() => [...document.querySelectorAll('div.fixed.inset-0')].pop().getBoundingClientRect().top);
  expect(top).toBe(0);
  await expect.poll(() => page.evaluate(() => !!document.activeElement.closest('[role=dialog]'))).toBe(true); // Fokus im Dialog
  await page.keyboard.press('Escape');
  await expect(dlg).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('Tastatur: Sprunglink als erstes Ziel führt in den Inhalt', async ({ page }) => {
  await login(page, USERS.managerA);
  await go(page, 'Team-Übersicht');
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
  const skip = page.getByTestId('skip-link');
  await skip.focus();
  await expect(skip).toBeVisible();
  await expect(skip).toHaveText('Zum Inhalt springen');
  await page.keyboard.press('Enter');
  await expect(page.locator('#nw-main')).toBeFocused();
});

test('Salary Review: Hauptüberschrift, „Entfernen“ als benannter Knopf in ausreichender Größe', async ({ page }) => {
  await login(page, USERS.hr);
  await go(page, 'Salary Review');
  await expect(h1s(page)).toHaveCount(1);
  await expect(h1s(page)).toContainText('Salary Review');
  const remove = page.getByRole('button', { name: /^Aus Gehaltsrunde entfernen: / }).first();
  if (await remove.count()) {
    const box = await remove.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  }
});

test('⋯-Menü folgt seinem Knopf, wenn die Seite nach dem Öffnen noch nachlädt und die Zeile rutscht', async ({ page }) => {
  await login(page, USERS.managerA);
  await go(page, 'Team-Übersicht');
  const btn = row(page, 'David Muster').getByRole('button', { name: /Weitere Aktionen/ });
  await btn.click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  const before = await btn.boundingBox();
  // Nachladen nachstellen: über der Tabelle wächst der Inhalt um 30 px
  await page.evaluate(() => { const t = document.querySelector('main table'); const spacer = document.createElement('div'); spacer.style.height = '30px'; t.parentElement.insertBefore(spacer, t); });
  await expect.poll(async () => Math.round((await btn.boundingBox()).y - before.y)).toBe(30);
  await expect.poll(async () => { const b = await btn.boundingBox(), m = await menu.boundingBox(); return Math.abs(m.y - (b.y + b.height + 4)); }).toBeLessThan(2);
  await expect(menu).toBeVisible(); // bleibt offen
});
