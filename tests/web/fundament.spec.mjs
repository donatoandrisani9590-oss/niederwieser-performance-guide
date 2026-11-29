// Neue App, Etappe 0 (Fundament): Anmeldung, Hülle, Startseite, Erklärseite. Plan: docs/konzept/NEXT-APP-PLAN.md.
// Nur Emulator und Testdaten; Anfragen an echte Firebase-Server werden abgebrochen und gezählt.
import { test, expect, seed, USERS, nav, crumbs, login, axe } from './helpers.mjs';

test.beforeEach(async () => { await seed(); });

test('Ohne Anmeldung führt jede Seite zur Anmeldung; die Seite ist benannt und barrierearm', async ({ page, guard }) => {
  await page.goto('/team');
  await expect(page).toHaveURL(/\/anmelden$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
  await expect(page).toHaveTitle('Anmelden · Performance Manager · Niederwieser');
  await expect(page.getByText('Testdaten').first()).toBeVisible(); // sichtbar, dass dies kein Echtbetrieb ist
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Anmeldung: klare Meldungen bei fremder Adresse, falschem Passwort und „Passwort vergessen“', async ({ page }) => {
  await page.goto('/anmelden');
  await page.getByLabel('E-Mail-Adresse').fill('jemand@example.com');
  await page.getByLabel('Passwort').fill('egal-1234');
  await page.getByRole('button', { name: 'Anmelden' }).click();
  await expect(page.locator('#login-error')).toContainText('Firmen-Adresse');
  await page.getByLabel('E-Mail-Adresse').fill(USERS.managerA.email);
  await page.getByLabel('Passwort').fill('falsch-falsch');
  await page.getByRole('button', { name: 'Anmelden' }).click();
  await expect(page.locator('#login-error')).toContainText('E-Mail-Adresse oder Passwort stimmt nicht');
  await expect(page).toHaveURL(/\/anmelden$/);
  await page.getByRole('button', { name: 'Passwort vergessen?' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Link an' })).toContainText(`Link an ${USERS.managerA.email}`);
});

test('Führungskraft: Startseite mit Begrüßung, Jahreskreis und nur den eigenen Bereichen', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hallo Anna');
  await expect(page).toHaveTitle('Start · Performance Manager · Niederwieser');
  await expect(nav(page).getByRole('link')).toHaveText(['Start', 'Mein Bereich', 'Mein Team', 'Wissen']);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Start');
  await expect(page.getByTestId('user-card')).toContainText('Anna Testleiterin');
  await expect(page.getByTestId('user-card')).toContainText('Führungskraft');
  // „Jetzt dran“: offene Schritte des Teams in der Reihenfolge des Jahres, jeder führt zum Team
  const now = page.getByTestId('now-list').getByRole('listitem');
  await expect(now).toHaveCount(4);
  await expect(now.nth(0)).toContainText('1 Selbstreflexion fehlt noch');
  await expect(now.nth(0)).toContainText('Emil Probe');
  await expect(now.nth(1)).toContainText('1 Beurteilung abschließen');
  await expect(now.nth(1)).toContainText('David Muster');
  await expect(now.nth(2)).toContainText('1 Gespräch führen');
  await expect(now.nth(3)).toContainText(/1 Zielvereinbarung für \d{4} beginnen/);
  await expect(now.nth(3)).toContainText('Clara Beispiel');
  const cycle = page.getByTestId('year-cycle').getByRole('listitem');
  await expect(cycle).toHaveCount(5);
  await expect(page.getByTestId('year-cycle').locator('[aria-current="step"]')).toHaveCount(1);
  await expect(page.locator('h1:visible')).toHaveCount(1);
  expect(await axe(page)).toEqual([]);
  await now.nth(1).getByRole('link').click();
  await expect(page).toHaveURL(/\/team$/);
  expect(guard.errors).toEqual([]);
});

test('HR sieht zusätzlich HR und Gehaltsrunde; Bereiche im Umzug sagen ehrlich, wann sie kommen', async ({ page }) => {
  await login(page, USERS.hr);
  await expect(nav(page).getByRole('link')).toHaveText(['Start', 'Mein Bereich', 'Mein Team', 'HR', 'Gehaltsrunde', 'Wissen']);
  await expect(page.getByTestId('user-card')).toContainText('HR');
  await expect(page.getByText('Im Moment ist nichts zu tun.')).toBeVisible(); // ohne eigenes Team keine Team-Aufgaben
  await nav(page).getByRole('link', { name: 'HR', exact: true }).click();
  await expect(page).toHaveURL(/\/hr$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('HR');
  await expect(page.getByText('Dieser Bereich zieht gerade um').filter({ visible: true })).toHaveCount(1);
  // Das Framework hält die vorige Seite unsichtbar bereit; deshalb nur Sichtbares prüfen
  await expect(page.getByText('Geplant für Etappe 3').filter({ visible: true })).toHaveCount(1);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('HR');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
});

test('Erklärseite „So entsteht dein GPS“: Wegweiser, markierter Menüpunkt, die Rechnung reagiert sofort', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Wissen' }).click();
  await page.locator('main a[href="/wissen/gps"]').filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/wissen\/gps$/);
  await expect(crumbs(page)).toHaveText(/Wissen\s*So entsteht dein GPS/);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Wissen');
  await expect(page).toHaveTitle('So entsteht dein GPS · Performance Manager · Niederwieser');
  // Vorbelegung: 60 % bei 115 % (Stufe 4), 40 % bei 95 % (Stufe 3) → WAS 3,60; Kompetenzen 3,60 → GPS 3,60
  await expect(page.getByTestId('gps-level-0')).toHaveText('4');
  await expect(page.getByTestId('gps-level-1')).toHaveText('3');
  await expect(page.getByTestId('gps-was')).toHaveText('3,60');
  await expect(page.getByTestId('gps-result')).toHaveText('3,60');
  // Zielerreichung auf 131 %: Stufe 5, WAS 4,20, GPS 3,90
  await page.getByLabel('Ziel 1: Zielerreichung in %').fill('131');
  await expect(page.getByTestId('gps-level-0')).toHaveText('5');
  await expect(page.getByTestId('gps-result')).toHaveText('3,90');
  await expect(page.getByTestId('gps-formula')).toContainText('0,5 × 4,20 + 0,5 × 3,60 = 3,90');
  // Mit Führungsverantwortung zählen die Führungskompetenzen mit
  await page.getByText('Mit Führungsverantwortung').click();
  await expect(page.getByTestId('gps-formula')).toContainText('0,5 × 4,20 + 0,25 × 3,60 + 0,25 × 3,40 = 3,85');
  // Gewichte ungleich 100 %: Hinweis statt stillem Fehler
  await page.getByLabel('Ziel 1: Gewichtung in %').fill('50');
  await expect(page.getByRole('status').filter({ hasText: 'Die Gewichtungen ergeben 90 %' })).toBeVisible();
  await crumbs(page).getByRole('link', { name: 'Wissen' }).click();
  await expect(page).toHaveURL(/\/wissen$/);
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Handy: Menü als Schublade, Esc schließt; Abmelden führt zur Anmeldung', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  const drawer = page.getByRole('dialog', { name: 'Hauptnavigation' });
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  await drawer.getByRole('link', { name: 'Mein Team' }).click();
  await expect(page).toHaveURL(/\/team$/);
  await expect(drawer).toHaveCount(0);
  await page.getByRole('button', { name: 'Menü öffnen' }).click();
  await drawer.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
});

test('Wissen: Stufen, Kompetenzen und Ablauf sind erreichbar, benannt und erklären sich selbst', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Wissen' }).click();
  const main = page.locator('main');
  await expect(main.locator('a[href^="/wissen/"]').filter({ visible: true })).toHaveCount(4);

  // Die fünf Stufen: Grenzen aus dem Rechenkern
  await main.locator('a[href="/wissen/stufen"]').filter({ visible: true }).click();
  await expect(page).toHaveTitle('Die fünf Stufen · Performance Manager · Niederwieser');
  await expect(crumbs(page)).toHaveText(/Wissen\s*Die fünf Stufen/);
  await expect(page.getByTestId('levels-comp').getByRole('listitem')).toHaveCount(5);
  await expect(page.getByTestId('levels-goals').locator('tbody tr').first()).toHaveText(/unter 70 %\s*1\s*Nicht erreicht/);
  await expect(page.getByTestId('levels-goals').locator('tbody tr').last()).toHaveText(/ab 131 %\s*5\s*Herausragend/);
  await expect(page.getByTestId('levels-result').locator('tbody tr').nth(2)).toHaveText(/2,51 bis 3,50\s*3\s*Erfüllt die Erwartungen/);
  expect(await axe(page)).toEqual([]);

  // Kompetenzen: Auswahl, fünf Verhaltensanker, Stufe 3 als Standard, Beispiele aufklappbar
  await main.getByRole('link', { name: 'Kompetenzen mit Verhaltensankern ansehen' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/wissen\/kompetenzen$/);
  const detail = page.getByTestId('comp-detail');
  await expect(detail.getByRole('heading', { level: 2 })).toHaveText('Fachkompetenz & Anwendung');
  await expect(detail.locator('li[data-level]')).toHaveCount(5);
  await expect(detail.locator('li[data-level="3"]')).toContainText('Standard');
  await expect(page.getByTestId('comp-nav').getByRole('button')).toHaveCount(10);
  await page.getByTestId('comp-nav').getByRole('button', { name: 'Strategisches Denken' }).click();
  await expect(detail.getByRole('heading', { level: 2 })).toHaveText('Strategisches Denken');
  await expect(detail).toContainText('Nur für Mitarbeiter mit Führungsverantwortung.');
  await detail.locator('li[data-level="3"] summary').click();
  await expect(detail.locator('li[data-level="3"] details ul li').first()).toBeVisible();
  await page.getByRole('group', { name: 'Leitfaden' }).getByRole('button', { name: 'Produktion und Logistik' }).click();
  await expect(page.getByTestId('comp-nav').getByRole('button')).toHaveCount(5);
  await expect(detail.getByRole('heading', { level: 2 })).toHaveText('Fachkompetenz & Qualität');
  expect(await axe(page)).toEqual([]);

  // Ablauf im Jahr
  await page.goto('/wissen/ablauf');
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('Der Ablauf im Jahr');
  await expect(page.getByTestId('cycle-table').locator('tbody tr')).toHaveCount(5);
  await expect(page.getByTestId('cycle-table')).toContainText('Du als Mitarbeiter');
  await expect(main).toContainText('gehört deshalb zum Jahr davor');
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});
