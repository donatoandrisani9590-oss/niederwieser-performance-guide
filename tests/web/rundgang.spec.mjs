// Neue App: Rundgang. Beim ersten Besuch einer Seite wird eine Stelle nach der anderen hervorgehoben und erklärt.
// Automatisch gesteuerte Browser bekommen ihn nicht von selbst (sonst läge er über jedem Test); hier wird er eingeschaltet.
import { test, expect, seed, USERS, login, axe } from './helpers.mjs';

test.beforeEach(async ({ page }) => { await seed(); await page.addInitScript(() => { window.__nwTourAuto = true; }); });
const card = (page) => page.getByTestId('tour-card');
const title = (page) => card(page).getByRole('heading');
const skip = async (page) => { await card(page).getByRole('button', { name: 'Rundgang beenden' }).click(); await expect(card(page)).toHaveCount(0); };

test('Führungskraft: erster Besuch startet den Rundgang, Schritt für Schritt, danach nicht wieder; im Menü erneut startbar', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await expect(title(page)).toHaveText('Willkommen im Performance Manager', { timeout: 15000 });
  // Einleitung in der Fassung für Führungskräfte, ohne hervorgehobene Stelle
  await expect(card(page)).toContainText('für dich und dein Team');
  await expect(page.getByTestId('tour-spot')).toHaveCount(0);
  await expect(page.getByTestId('tour-count')).toContainText('Schritt 1 von');
  expect(await axe(page)).toEqual([]);

  await page.getByTestId('tour-next').click();
  await expect(title(page)).toHaveText('Hier wechselst du den Bereich');
  await expect(page.getByTestId('tour-spot')).toBeVisible();
  // Die Karte liegt vollständig im Fenster
  const box = await card(page).boundingBox(); const view = page.viewportSize();
  expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(view.width); expect(box.y + box.height).toBeLessThanOrEqual(view.height);
  // Tastatur: Pfeil rechts weiter, Pfeil links zurück; der Fokus bleibt in der Karte
  await page.keyboard.press('ArrowRight');
  await expect(title(page)).toHaveText('Suche');
  await page.keyboard.press('ArrowLeft');
  await expect(title(page)).toHaveText('Hier wechselst du den Bereich');
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="tour-card"]'))).toBe(true);
  expect(await axe(page)).toEqual([]);

  // bis zum Ende durchgehen
  const seen = [];
  for (let i = 0; i < 12 && await card(page).count(); i++) { seen.push(await title(page).textContent()); await page.getByTestId('tour-next').click(); }
  expect(seen).toEqual(['Hier wechselst du den Bereich', 'Suche', 'Jetzt dran', 'Der Ablauf im Jahr', 'Alle Bereiche', 'Rundgang noch einmal ansehen']);
  await expect(card(page)).toHaveCount(0);

  // nach dem Neuladen kommt er nicht wieder
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
  await page.waitForTimeout(2500);
  await expect(card(page)).toHaveCount(0);
  // über das Menü startet er erneut; Esc beendet ihn
  await page.getByTestId('tour-replay').click();
  await expect(title(page)).toHaveText('Willkommen im Performance Manager');
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);

  // andere Seite, eigener Rundgang
  await page.goto('/team');
  await expect(title(page)).toHaveText('Mein Team', { timeout: 15000 });
  await page.getByTestId('tour-next').click();
  await expect(title(page)).toHaveText('Geschäftsjahr wählen');
  await card(page).getByRole('button', { name: 'Überspringen' }).click();
  await expect(card(page)).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test('HR: jede Seite hat einen Rundgang mit eigener Einleitung', async ({ page, guard }) => {
  test.setTimeout(180000);
  await login(page, USERS.hr);
  await expect(card(page)).toContainText('Als HR erreichst du zusätzlich', { timeout: 15000 });
  await skip(page);
  const pages = [['/ich', 'Mein Bereich'], ['/team', 'Mein Team'], ['/team/kalibrierung', 'Kalibrierung'], ['/hr', 'HR'], ['/hr/benutzer', 'Benutzer'], ['/hr/zugaenge', 'Zugänge'], ['/hr/zuordnung', 'Berichtslinien'],
    ['/hr/papierkorb', 'Papierkorb'], ['/hr/protokoll', 'Protokoll'], ['/hr/auswertungen', 'Auswertungen'], ['/hr/sicherung', 'Sicherung'], ['/hr/versionen', 'Versionen'], ['/gehalt', 'Gehaltsrunde'], ['/ziele', 'Ziel-Dashboard'],
    ['/wissen', 'Wissen'], ['/wissen/gps', 'So entsteht dein GPS'], ['/wissen/stufen', 'Die fünf Stufen'], ['/wissen/kompetenzen', 'Kompetenzen'], ['/wissen/ablauf', 'Ablauf im Jahr'], ['/wissen/glossar', 'Glossar']];
  for (const [path, name] of pages) {
    await page.goto(path);
    await expect(title(page), path).toHaveText(name, { timeout: 20000 });
    // jede vorhandene Stelle wird erreicht, die Karte bleibt bedienbar
    for (let i = 0; i < 10 && await card(page).count(); i++) await page.getByTestId('tour-next').click();
    await expect(card(page), path).toHaveCount(0);
  }
  expect(guard.errors).toEqual([]);
});

test('Bögen: Beurteilung und Selbstreflexion erklären Entwurf und Abschließen', async ({ page }) => {
  await login(page, USERS.managerA);
  await skip(page);
  await page.goto('/team');
  await skip(page);
  await page.getByTestId('next-step').first().click();
  await expect(card(page)).toBeVisible({ timeout: 20000 });
  const seen = [];
  for (let i = 0; i < 10 && await card(page).count(); i++) { seen.push(await title(page).textContent()); await page.getByTestId('tour-next').click(); }
  expect(seen.length).toBeGreaterThan(1);

  await page.goto('/ich/selbstreflexion');
  await expect(title(page)).toHaveText('Deine Selbstreflexion', { timeout: 20000 });
  const self = [];
  for (let i = 0; i < 10 && await card(page).count(); i++) { self.push(await card(page).textContent()); await page.getByTestId('tour-next').click(); }
  expect(self.join(' ')).toContain('Erst mit „Abschicken“ wird die Selbstreflexion an sie gesendet');
});

test.describe('Handy', () => {
  test.use({ viewport: { width: 390, height: 780 } });
  test('Rundgang passt auf den kleinen Bildschirm; Stellen aus dem eingeklappten Menü entfallen', async ({ page }) => {
    await login(page, USERS.managerA);
    await expect(title(page)).toHaveText('Willkommen im Performance Manager', { timeout: 15000 });
    const seen = [];
    for (let i = 0; i < 12 && await card(page).count(); i++) {
      seen.push(await title(page).textContent());
      const box = await card(page).boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(390);
      await page.getByTestId('tour-next').click();
    }
    expect(seen).not.toContain('Hier wechselst du den Bereich');
    expect(seen).toContain('Jetzt dran');
  });
});

test.describe('ohne Einschalten', () => {
  test.beforeEach(async ({ page }) => { await page.addInitScript(() => { window.__nwTourAuto = false; }); });
  test('automatisch gesteuerter Browser: kein Rundgang von selbst, über das Menü aber startbar', async ({ page }) => {
    await login(page, USERS.managerA);
    await page.waitForTimeout(2500);
    await expect(card(page)).toHaveCount(0);
    await page.getByTestId('tour-replay').click();
    await expect(card(page)).toBeVisible();
  });
});
