// Neue App: Rundgang. Beim ersten Besuch einer Seite wird eine Stelle nach der anderen hervorgehoben und erklärt.
// Automatisch gesteuerte Browser bekommen ihn nicht von selbst (sonst läge er über jedem Test); hier wird er eingeschaltet.
import { test, expect, seed, USERS, login, axe } from './helpers.mjs';

// Seit 03.12.2026 (UX-Auftrag, Punkt 9) startet der Rundgang nicht mehr von selbst als Fenster: Ein Hinweis am Rand
// bietet ihn an. Die Tests nehmen das Angebot gleich an (außer dort, wo der Hinweis selbst geprüft wird).
test.beforeEach(async ({ page }) => { await seed(); await page.addInitScript(() => { window.__nwTourAuto = true; new MutationObserver(() => { if (!window.__nwOfferManual) document.querySelector('[data-testid="tour-offer-start"]')?.click(); }).observe(document, { childList: true, subtree: true }); }); });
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
  // „Alle Bereiche“ entfällt am großen Bildschirm (UX-Auftrag 03.12.2026, Punkt 14): Die Liste wiederholte dort die Seitenleiste
  expect(seen).toEqual(['Hier wechselst du den Bereich', 'Suche', 'Jetzt dran', 'Der Ablauf im Jahr', 'Rundgang noch einmal ansehen']);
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
    // UX-Auftrag vom 03.12.2026, Punkt 9: Seiten, auf denen es außer der Einleitung nichts zu zeigen gibt (hier: HR ohne
    // eigenes Team, leerer Papierkorb, Wissen-Übersicht), bieten keinen Rundgang mehr an (kein Fenster mit einem Schritt).
    if (['/team', '/team/kalibrierung', '/hr/papierkorb', '/wissen'].includes(path) && !(await card(page).waitFor({ state: 'visible', timeout: 6000 }).then(() => true, () => false))) continue;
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

test('Bedienung: Fokus auf „Weiter“, Tasten gelten auch nach einem Klick auf die abgedunkelte Seite, die Seite darunter bleibt gesperrt', async ({ page }) => {
  await login(page, USERS.managerA);
  await expect(title(page)).toHaveText('Willkommen im Performance Manager', { timeout: 15000 });
  // Eingabetaste geht weiter, weil „Weiter“ den Fokus hat
  await expect(page.getByTestId('tour-next')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Hier wechselst du den Bereich');
  await expect(page.getByTestId('tour-next')).toBeFocused();
  // Klick auf die abgedunkelte Seite: nichts dahinter reagiert, der Fokus bleibt in der Karte
  const url = page.url();
  await page.mouse.click(900, 500);
  await page.getByTestId('tour-spot').click({ force: true });
  expect(page.url()).toBe(url);
  await expect(card(page)).toBeVisible();
  expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="tour-card"]'))).toBe(true);
  // Selbst wenn der Fokus die Karte verliert, holt Tab ihn zurück und die Pfeiltasten und Esc gelten weiter
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('ArrowRight');
  await expect(title(page)).toHaveText('Suche');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('[data-testid="tour-card"]'))).toBe(true);
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
});

test('Stelle fest am Fensterrand: Die Knopfleiste des Bogens wird gezeigt, ohne dass die Seite wegrollt; ändert sich die Seite, wandert die Hervorhebung mit', async ({ page }) => {
  await login(page, USERS.managerA);
  await skip(page);
  await page.goto('/ich/selbstreflexion');
  await expect(title(page)).toHaveText('Deine Selbstreflexion', { timeout: 20000 });
  await page.getByTestId('tour-next').click();
  await expect(page.getByTestId('tour-spot')).toBeVisible();
  const settled = async () => { let a, b; do { a = await page.evaluate(() => window.scrollY); await page.waitForTimeout(250); b = await page.evaluate(() => window.scrollY); } while (a !== b); return b; };
  // Die Hervorhebung sitzt auf der Stelle, auch nachdem sich darüber etwas einschiebt (ohne Rollen, ohne Größenänderung des Fensters)
  const offset = async () => page.evaluate(() => { const s = document.querySelector('[data-testid="tour-spot"]').getBoundingClientRect(), e = document.querySelector('[data-testid="self-who"]').getBoundingClientRect(); return Math.round(s.top - e.top); });
  await settled();
  const before = await offset();
  await page.evaluate(() => { const d = document.createElement('div'); d.style.height = '37px'; document.getElementById('nw-main').prepend(d); });
  await expect.poll(offset).toBe(before);
  // bis zur Knopfleiste; sie klebt am unteren Rand, die Seite bleibt, wo sie ist
  await page.getByTestId('tour-next').click();
  const y = await settled();
  await page.getByTestId('tour-next').click();
  await expect(title(page)).toHaveText('Entwurf oder Abschicken');
  expect(await settled()).toBe(y);
});

test.describe('Hinweis statt Fenster', () => {
  test.beforeEach(async ({ page }) => { await page.addInitScript(() => { window.__nwOfferManual = true; }); });
  test('Erster Besuch: dezenter Hinweis, die Seite bleibt bedienbar; „Schließen“ merkt es sich, „Rundgang starten“ öffnet ihn', async ({ page, guard }) => {
    await login(page, USERS.managerA);
    const offer = page.getByTestId('tour-offer');
    await expect(offer).toBeVisible({ timeout: 15000 });
    await expect(card(page)).toHaveCount(0);
    await expect(page.getByTestId('tour-spot')).toHaveCount(0);
    expect(await axe(page)).toEqual([]);
    // Die Seite darunter ist nicht gesperrt
    await page.getByTestId('search-open').click();
    await page.keyboard.press('Escape');
    await expect(offer).toBeVisible();
    await page.getByTestId('tour-offer-start').click();
    await expect(title(page)).toHaveText('Willkommen im Performance Manager');
    await skip(page);
    // andere Seite: Hinweis schließen, danach kommt er dort nicht wieder
    await page.goto('/team');
    await expect(offer).toBeVisible({ timeout: 15000 });
    await offer.getByRole('button', { name: 'Hinweis schließen' }).click();
    await expect(offer).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(2500);
    await expect(offer).toHaveCount(0);
    await expect(card(page)).toHaveCount(0);
    expect(guard.errors).toEqual([]);
  });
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
