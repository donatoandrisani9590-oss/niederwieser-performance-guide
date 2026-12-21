// Neue App, Etappe 0 (Fundament): Anmeldung, Hülle, Startseite, Erklärseite. Plan: docs/konzept/NEXT-APP-PLAN.md.
// Nur Emulator und Testdaten; Anfragen an echte Firebase-Server werden abgebrochen und gezählt.
import { test, expect, seed, USERS, nav, crumbs, login, axe, patchDoc, readDoc } from './helpers.mjs';
import { YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
// U07c: Ab dem Tag nach der Beurteilungsfrist (31.01.) zeigt die offene Selbstreflexion des Teams diese Frist. Für Tests
// mit der echten Uhr: Ist heute schon der 01.02. des Folgejahres oder später?
const reviewOverdue = () => new Date() >= new Date(Number(NEXT_YEAR), 1, 1);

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
  await expect(nav(page).getByRole('link')).toHaveText(['Start', 'Mein Bereich', 'Mein Team', 'Ziel-Dashboard', 'Wissen']); // Anna ist zum Ziel-Dashboard eingeladen
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Start');
  await expect(page.getByTestId('user-card')).toContainText('Anna Testleiterin');
  await expect(page.getByTestId('user-card')).toContainText('Führungskraft');
  // „Jetzt dran“: offene Schritte des Teams in der Reihenfolge des Jahres, jeder führt zum Team
  const now = page.getByTestId('now-list').getByRole('listitem');
  await expect(now).toHaveCount(5);
  await expect(now.nth(0)).toContainText(/Deine Selbstreflexion \d{4}\s*Noch nicht begonnen/); // zuerst das Eigene
  await expect(now.nth(1)).toContainText('1 Selbstreflexion fehlt noch');
  await expect(now.nth(1)).toContainText('Emil Probe');
  await expect(now.nth(2)).toContainText('1 Beurteilung abschließen');
  await expect(now.nth(2)).toContainText('David Muster');
  await expect(now.nth(3)).toContainText('1 Gespräch führen');
  await expect(now.nth(4)).toContainText(/1 Zielvereinbarung für \d{4} beginnen/);
  await expect(now.nth(4)).toContainText('Clara Beispiel');
  // U07: Jeder Schritt des Teams nennt seine Frist (das Datum hängt vom Testtag ab, genau prüft es der Test „Fristen“);
  // die eigene Selbstreflexion bleibt ohne Frist. Angepasst für U07b (Anweisung des Auftraggebers vom 04.12.2026): Die
  // Selbstreflexion des Teams hat erst mit eingetragenem Gesprächstermin eine Frist; Emil hat keinen, also keine Zeile.
  // Angepasst für U07c (Entscheidung des Auftraggebers vom 04.12.2026): Ab 01.02. steht dort die abgelaufene
  // Beurteilungsfrist; dieser Test läuft mit der echten Uhr (genau prüft es der Test „… ab 01.02. …“)
  await expect(now.nth(0).getByTestId('due-note')).toHaveCount(0);
  await expect(now.nth(1).getByTestId('due-note')).toHaveCount(reviewOverdue() ? 1 : 0);
  for (const i of [2, 3, 4]) await expect(now.nth(i).getByTestId('due-note')).toContainText(/Frist \d{2}\.\d{2}\.\d{4}/);
  const cycle = page.getByTestId('year-cycle').getByRole('listitem');
  await expect(cycle).toHaveCount(5);
  await expect(page.getByTestId('year-cycle').locator('[aria-current="step"]')).toHaveCount(1);
  await expect(page.locator('h1:visible')).toHaveCount(1);
  expect(await axe(page)).toEqual([]);
  // Angepasst für U10 (Entscheidung des Auftraggebers vom 04.12.2026): Der Schritt öffnet die Team-Liste schon gefiltert
  // (vorher /team ohne Filter). „Beurteilung abschließen“ liegt bei der Führungskraft, also „Bei mir offen“: Clara, David
  // und Frieda. Das Framework hält die vorige Seite unsichtbar bereit; deshalb nur Sichtbares prüfen.
  await now.nth(2).getByRole('link').first().click();
  await expect(page).toHaveURL(/\/team\?filter=mine$/);
  await expect(page.getByTestId('team-filter').filter({ visible: true }).getByRole('button', { name: 'Bei mir offen (3)' })).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
  await expect(page.getByTestId('team-table').filter({ visible: true }).locator('tbody tr')).toHaveCount(3);
  expect(guard.errors).toEqual([]);
});

// U10 (Entscheidung des Auftraggebers vom 04.12.2026): „Jetzt dran“ öffnet die Team-Liste passend gefiltert. Die
// Selbstreflexion führt auf „Wartet auf Mitarbeiter“ (genau dieselben Personen), jeder andere Schritt auf „Bei mir offen“.
// Der Filter kommt aus der Adresse, auch wenn das Framework eine früher besuchte Team-Seite samt Zustand bereithält; der
// Menüpunkt bleibt die volle Liste. Next hält zuvor besuchte Seiten versteckt im DOM: geprüft wird nur das Sichtbare.
test('Führungskraft: „Jetzt dran“ öffnet die passend gefilterte Team-Liste, auch nach einem früheren Besuch mit anderem Filter', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  const now = page.getByTestId('now-list').filter({ visible: true }).getByRole('listitem');
  const filter = page.getByTestId('team-filter').filter({ visible: true });
  const table = page.getByTestId('team-table').filter({ visible: true });
  const ids = () => table.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => tr.getAttribute('data-member')));
  const all = filter.getByRole('button', { name: 'Alle (4)' });
  const waiting = filter.getByRole('button', { name: 'Wartet auf Mitarbeiter (1)' });
  const done = filter.getByRole('button', { name: 'Fertig (0)' });
  // Ziele der Einträge: Selbstreflexion „Wartet auf Mitarbeiter“, Beurteilung, Gespräch und Ziele „Bei mir offen“; Text bleibt
  await expect(now.nth(1)).toContainText('1 Selbstreflexion fehlt noch');
  await expect(now.nth(1).getByRole('link').first()).toHaveAttribute('href', '/team?filter=waiting');
  for (const i of [2, 3, 4]) await expect(now.nth(i).getByRole('link').first()).toHaveAttribute('href', '/team?filter=mine');
  for (const i of [1, 2, 3, 4]) await expect(now.nth(i).getByRole('link').first()).toContainText('Zum Team');
  // Selbstreflexion fehlt (Emil): genau diese eine Zeile
  await now.nth(1).getByRole('link').first().click();
  await expect(page).toHaveURL(/\/team\?filter=waiting$/);
  await expect(waiting).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
  await expect(all).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(ids).toEqual(['tm-emil']);
  expect(await axe(page)).toEqual([]);

  // Team-Seite über den Menüpunkt (volle Liste), dort „Fertig“ wählen, zurück zur Startseite und den Eintrag anklicken:
  // Es gilt der Filter aus der Adresse, nicht der zuletzt gewählte
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page).toHaveURL(/\/team$/);
  await expect(all).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
  await expect(table.locator('tbody tr')).toHaveCount(4);
  await done.click();
  await expect(page).toHaveURL(/\/team\?filter=done$/);
  await expect(done).toHaveAttribute('aria-pressed', 'true');
  await nav(page).getByRole('link', { name: 'Start', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await now.nth(1).getByRole('link').first().click();
  await expect(page).toHaveURL(/\/team\?filter=waiting$/);
  await expect(waiting).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
  await expect(done).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(ids).toEqual(['tm-emil']);

  // Ebenso von „Fertig“ zu „Bei mir offen“ über einen Schritt der Führungskraft
  await done.click();
  await expect(page).toHaveURL(/\/team\?filter=done$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await now.nth(3).getByRole('link').first().click();
  await expect(page).toHaveURL(/\/team\?filter=mine$/);
  await expect(filter.getByRole('button', { name: 'Bei mir offen (3)' })).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
  await expect.poll(ids).toEqual(['tm-clara', 'tm-david', 'tm-frieda']);

  // /team ohne Parameter bleibt die volle Liste
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page).toHaveURL(/\/team$/);
  await expect(all).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
  await expect(table.locator('tbody tr')).toHaveCount(4);
  expect(guard.errors).toEqual([]);
});

// U10: Der Knopf im Kopf der Startseite führt zur eigenen Selbstreflexion, solange sie fällig ist (unverändert), sonst in
// die gefilterte Team-Liste. Die abgeschickte eigene Selbstreflexion ist ein Testdatensatz, nur im Emulator.
test('Führungskraft: Ist die eigene Selbstreflexion abgeschickt, öffnet der Knopf „Zum Team“ die Liste „Bei mir offen“', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  const cta = page.getByTestId('start-cta');
  await expect(cta).toHaveAttribute('href', '/ich/selbstreflexion', { timeout: 15000 });
  await expect(cta).toContainText('Selbstreflexion ausfüllen');
  const anna = (await listDocs('registeredUsers')).map((d) => Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, Object.values(v)[0]]))).find((u) => u.email === USERS.managerA.email).uid;
  await patchDoc('teamAppraisals/self-anna', { type: 'self_assessment_standalone', status: 'submitted_self', period: YEAR, createdByUid: anna, isSelfAssessment: true, createdAt: `${YEAR}-11-10T09:00:00.000Z`, updatedAt: `${YEAR}-11-12T09:00:00.000Z`, formData: { employee: 'Anna Testleiterin', date: `${YEAR}-11-10` } });
  await page.reload();
  await expect(cta).toHaveAttribute('href', '/team?filter=mine', { timeout: 15000 });
  await expect(cta).toContainText('Zum Team');
  await expect(page.getByTestId('now-self')).toHaveCount(0);
  await cta.click();
  await expect(page).toHaveURL(/\/team\?filter=mine$/);
  await expect(page.getByTestId('team-filter').filter({ visible: true }).getByRole('button', { name: 'Bei mir offen (3)' })).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 });
  await expect(page.getByTestId('team-table').filter({ visible: true }).locator('tbody tr')).toHaveCount(3);
  expect(guard.errors).toEqual([]);
});

// U07 (04.12.2026): „Jetzt dran“ nennt je Schritt des Teams die Frist. Die Uhr des Browsers steht fest (4. Dezember des
// Testjahres), damit Datum und Tage nicht vom Testtag abhängen; das Beurteilungsjahr der Testdaten bleibt dasselbe.
// Angepasst für U07b (Anweisung des Auftraggebers vom 04.12.2026: Frist der Selbstreflexion erst ab 2 Tage vor dem
// eingetragenen Gesprächstermin): ohne Termin keine Zeile; mit Termin die dringendste Frist der Gruppe, bei mehreren
// Personen mit dem Namen in Klammern. Termine und die zweite Person sind Testdaten, nur im Emulator.
test('Führungskraft: „Jetzt dran“ nennt die Frist je Schritt, überfällig mit Warnsymbol; am Handy in drei Sprachen ohne Überlauf', async ({ page, guard }) => {
  await page.clock.setFixedTime(new Date(`${YEAR}-12-04T10:00:00`));
  await login(page, USERS.managerA);
  const now = page.getByTestId('now-list').getByRole('listitem');
  const due = (text) => now.filter({ hasText: text }).getByTestId('due-note');
  // weiter entfernte Fristen: nur das Datum, kein Tageszähler
  await expect(due('Beurteilung abschließen')).toHaveText(`Frist 31.01.${NEXT_YEAR}`);
  await expect(due('Gespräch führen')).toHaveText(`Frist 31.01.${NEXT_YEAR}`);
  await expect(due('Zielvereinbarung für')).toHaveText(`Frist ${new Date(Number(NEXT_YEAR), 2, 0).getDate()}.02.${NEXT_YEAR}`);
  await expect(page.getByTestId('now-self').getByTestId('due-note')).toHaveCount(0);
  // Selbstreflexion: Emil hat keinen Gesprächstermin, also keine Frist (früher stand hier der 30.11.)
  await expect(now.filter({ hasText: '1 Selbstreflexion fehlt noch' })).toContainText('Emil Probe');
  await expect(due('Selbstreflexion fehlt noch')).toHaveCount(0);
  // Termin in 2 Tagen: heute fällig; bei einer Person ohne Namen (der steht schon in der Zeile darüber)
  await patchDoc('teamMembers/tm-emil', { scheduledAt: new Date(`${YEAR}-12-06T09:00:00`).toISOString(), scheduledSource: 'manual' });
  await page.reload();
  await expect(due('Selbstreflexion fehlt noch')).toHaveText(`Frist 04.12.${YEAR} · heute fällig`, { timeout: 15000 });
  // Zweite Person ohne Selbstreflexion, Termin gestern: Die Gruppe zeigt die dringendere Frist mit ihrem Namen
  const emil = await readDoc('teamMembers/tm-emil');
  await patchDoc('teamMembers/tm-greta', { ...emil, name: 'Greta Probe', email: 'tm-greta@test.local', accessCode: 'CODE-tm-greta', scheduledAt: new Date(`${YEAR}-12-03T09:00:00`).toISOString() });
  await page.reload();
  const selfs = due('2 Selbstreflexionen fehlen noch');
  await expect(now.filter({ hasText: '2 Selbstreflexionen fehlen noch' })).toContainText('Emil Probe, Greta Probe', { timeout: 15000 });
  await expect(selfs).toContainText(`Frist 01.12.${YEAR} (Greta Probe)`);
  // überfällig: das Warnsymbol unterscheidet den Chip vom „Entwurf“
  const chip = selfs.getByText('seit 3 Tagen überfällig');
  await expect(chip).toBeVisible();
  await expect(chip.locator('svg')).toHaveCount(1);
  await expect(due('Beurteilung abschließen')).toHaveText(`Frist 31.01.${NEXT_YEAR}`);
  expect(await axe(page)).toEqual([]);
  // Handy (320 px): Datum, Name und Chip passen in die Zeile, auch auf Italienisch und Englisch
  await page.setViewportSize({ width: 320, height: 720 });
  for (const [lang, text, label] of [['de', 'seit 3 Tagen überfällig', `Frist 01.12.${YEAR} (Greta Probe)`], ['it', 'in ritardo da 3 giorni', `Scadenza 01/12/${YEAR} (Greta Probe)`], ['en', '3 days overdue', `Due 01/12/${YEAR} (Greta Probe)`]]) {
    await page.evaluate((l) => localStorage.setItem('nw_web_lang', l), lang);
    await page.reload();
    await expect(page.getByTestId('now-list').getByText(text)).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('now-list').getByText(label)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), lang).toBe(0);
  }
  expect(guard.errors).toEqual([]);
});

// U07c (Entscheidung des Auftraggebers vom 04.12.2026): Ab 01.02. zeigt die Gruppe Selbstreflexion die abgelaufene
// Beurteilungsfrist einmal ohne Namen, solange in der Gruppe niemand eine Frist aus dem Gesprächstermin hat; die hat
// Vorrang. Feste Uhr wie oben (angemeldet am 4. Dezember, dann vorgestellt). Termine und die zweite Person sind
// Testdaten, nur im Emulator.
test('Führungskraft: „Jetzt dran“ zeigt ab 01.02. bei offener Selbstreflexion die abgelaufene Beurteilungsfrist ohne Namen', async ({ page, guard }) => {
  await page.clock.setFixedTime(new Date(`${YEAR}-12-04T10:00:00`));
  await login(page, USERS.managerA);
  const now = page.getByTestId('now-list').getByRole('listitem');
  const due = (text) => now.filter({ hasText: text }).getByTestId('due-note');
  // 31.01.: Die Beurteilung ist heute fällig, die Gruppe Selbstreflexion (Emil, ohne Termin) noch ohne Frist
  await page.clock.setFixedTime(new Date(`${NEXT_YEAR}-01-31T10:00:00`));
  await page.reload();
  await expect(due('Beurteilung abschließen')).toHaveText(`Frist 31.01.${NEXT_YEAR} · heute fällig`, { timeout: 15000 });
  await expect(now.filter({ hasText: '1 Selbstreflexion fehlt noch' })).toContainText('Emil Probe');
  await expect(due('Selbstreflexion fehlt noch')).toHaveCount(0);
  // 01.02.: die abgelaufene Beurteilungsfrist mit Bezug und Warnsymbol; die eigene Selbstreflexion bleibt ohne Frist
  await page.clock.setFixedTime(new Date(`${NEXT_YEAR}-02-01T10:00:00`));
  await page.reload();
  await expect(due('Selbstreflexion fehlt noch')).toContainText(`Beurteilung: Frist 31.01.${NEXT_YEAR}`, { timeout: 15000 });
  const chip = due('Selbstreflexion fehlt noch').getByText('seit 1 Tag überfällig');
  await expect(chip).toBeVisible();
  await expect(chip.locator('svg')).toHaveCount(1);
  await expect(due('Beurteilung abschließen')).toContainText('seit 1 Tag überfällig');
  await expect(page.getByTestId('now-self').getByTestId('due-note')).toHaveCount(0);
  // Zweite Person ohne Selbstreflexion, Termin in 10 Tagen: niemand hat eine Frist aus dem Termin, also eine Zeile ohne Namen
  const emil = await readDoc('teamMembers/tm-emil');
  await patchDoc('teamMembers/tm-greta', { ...emil, name: 'Greta Probe', email: 'tm-greta@test.local', accessCode: 'CODE-tm-greta', scheduledAt: new Date(`${NEXT_YEAR}-02-11T09:00:00`).toISOString(), scheduledSource: 'manual' });
  await page.reload();
  await expect(now.filter({ hasText: '2 Selbstreflexionen fehlen noch' })).toContainText('Emil Probe, Greta Probe', { timeout: 15000 });
  const selfs = due('2 Selbstreflexionen fehlen noch');
  await expect(selfs).toHaveCount(1);
  await expect(selfs).toContainText(`Beurteilung: Frist 31.01.${NEXT_YEAR}`);
  await expect(selfs).not.toContainText('Greta Probe');
  expect(await axe(page)).toEqual([]);
  // Termin in 2 Tagen: Die Frist aus dem Termin hat Vorrang (U07b), mit dem Namen in Klammern
  await patchDoc('teamMembers/tm-greta', { scheduledAt: new Date(`${NEXT_YEAR}-02-03T09:00:00`).toISOString() });
  await page.reload();
  await expect(selfs).toHaveText(`Frist 01.02.${NEXT_YEAR} (Greta Probe) · heute fällig`, { timeout: 15000 });
  expect(guard.errors).toEqual([]);
});

// geändert am 29.11.2026: Die Gehaltsrunde ist umgezogen, es gibt keinen Platzhalter „zieht gerade um“ mehr
test('HR sieht zusätzlich HR und Gehaltsrunde', async ({ page }) => {
  await login(page, USERS.hr);
  await expect(nav(page).getByRole('link')).toHaveText(['Start', 'Mein Bereich', 'Mein Team', 'HR', 'Gehaltsrunde', 'Ziel-Dashboard', 'Wissen']);
  await expect(page.getByTestId('user-card')).toContainText('HR');
  await expect(page.getByTestId('now-list').getByRole('listitem')).toHaveCount(1); // ohne eigenes Team nur das Eigene
  await expect(page.getByTestId('now-list')).toContainText('Deine Selbstreflexion');
  await nav(page).getByRole('link', { name: 'Gehaltsrunde', exact: true }).click();
  await expect(page).toHaveURL(/\/gehalt$/);
  // Das Framework hält die vorige Seite unsichtbar bereit; deshalb nur Sichtbares prüfen
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText(`Gehaltsrunde ${new Date().getFullYear()}`);
  await expect(page.getByText('Dieser Bereich zieht gerade um').filter({ visible: true })).toHaveCount(0);
  await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Gehaltsrunde');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
});

test('Erklärseite „So entsteht dein GPS“: Wegweiser, markierter Menüpunkt, die Rechnung reagiert sofort', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Wissen' }).click();
  await page.locator('main a[href="/wissen/gps"]').filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/wissen\/gps$/);
  await expect(crumbs(page)).toHaveText(/Wissen\s*So entsteht dein GPS/);
  // Angepasst für U24: Auf der Unterseite markiert „Wissen“ nur den Ort (aria-current="true"), „page“ trägt der Wegweiser
  await expect(nav(page).locator('[aria-current="true"]')).toHaveText('Wissen');
  await expect(nav(page).locator('[aria-current="page"]')).toHaveCount(0);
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
  await expect(main.locator('a[href^="/wissen/"]').filter({ visible: true })).toHaveCount(5);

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

test('Sprache: Italienisch und Englisch auf allen Seiten, die Wahl bleibt gemerkt, Zahlen im Format der Sprache', async ({ page, guard }) => {
  await page.goto('/anmelden');
  // Sprachwahl oben: Knopf mit Flagge und Kürzel, aufgeklappt die drei Sprachen mit Flagge und Namen
  // (Wunsch vom 30.11.2026: prominenter und selbsterklärend; vorher drei Kürzel-Knöpfe unten links)
  const sw = page.getByTestId('lang-switch').filter({ visible: true }).first();
  await expect(sw.getByRole('button', { name: 'Sprache: Deutsch' })).toHaveText('DE');
  await expect(sw.locator('img[src="/flags/de.svg"]')).toBeVisible();
  await sw.getByRole('button', { name: 'Sprache: Deutsch' }).click();
  await expect(sw.getByRole('menuitemradio')).toHaveText(['Deutsch', 'Italiano', 'English']);
  await expect(sw.getByRole('menuitemradio', { name: 'Deutsch' })).toHaveAttribute('aria-checked', 'true');
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape'); // Esc schließt, ohne zu ändern
  await expect(sw.getByRole('menu')).toHaveCount(0);
  await sw.getByRole('button', { name: 'Sprache: Deutsch' }).click();
  await sw.getByRole('menuitemradio', { name: 'Italiano' }).click();
  await expect(sw.getByRole('button', { name: 'Lingua: Italiano' })).toHaveText('IT');
  await expect(page).toHaveTitle(/^Accedi · /); // auch der Titel im Browser-Reiter folgt der Sprache
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accedi');
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await page.getByLabel('Indirizzo e-mail').fill(USERS.managerA.email);
  await page.getByLabel('Password').fill(USERS.managerA.password);
  await page.getByRole('button', { name: 'Accedi' }).click();
  const h1 = page.getByRole('heading', { level: 1 }).filter({ visible: true });
  await expect(h1).toHaveText('Ciao Anna', { timeout: 15000 });
  const navIt = page.getByRole('navigation', { name: 'Navigazione principale' });
  await expect(navIt.getByRole('link')).toHaveText(['Inizio', 'La mia area', 'Il mio team', 'Dashboard obiettivi', 'Guida']);
  await expect(page.getByTestId('now-list').getByRole('listitem').first()).toContainText('La tua autovalutazione');
  await expect(page.getByTestId('now-list').getByRole('listitem').nth(1)).toContainText('Manca ancora 1 autovalutazione');
  // U07b: Die Selbstreflexion des Teams hat ohne Gesprächstermin keine Frist; die Frist auf Italienisch zeigt die Beurteilung.
  // Angepasst für U07c (Entscheidung des Auftraggebers vom 04.12.2026): ab 01.02. die abgelaufene Beurteilungsfrist (echte Uhr)
  await expect(page.getByTestId('now-list').getByRole('listitem').nth(1).getByTestId('due-note')).toHaveCount(reviewOverdue() ? 1 : 0);
  await expect(page.getByTestId('now-list').getByRole('listitem').nth(2).getByTestId('due-note')).toContainText(/Scadenza \d{2}\/\d{2}\/\d{4}/);

  // nach dem Neuladen noch Italienisch
  await page.reload();
  await expect(h1).toHaveText('Ciao Anna', { timeout: 15000 });
  await navIt.getByRole('link', { name: 'Il mio team' }).click();
  await expect(page.getByTestId('team-table').locator('thead th').first()).toHaveText('Collaboratore');
  await expect(page.getByTestId('team-table').locator('tr[data-member="tm-clara"] [data-col="review"]')).toHaveText(/Conclusa\s*Apri\s*GPS 3,90/);
  await expect(page).toHaveTitle('Il mio team · Performance Manager · Niederwieser');
  expect(await axe(page)).toEqual([]);

  // Kompetenz-Inhalte in der gewählten Sprache
  await page.goto('/wissen/kompetenzen');
  await expect(page.getByTestId('comp-detail').getByRole('heading', { level: 2 })).toHaveText('Competenza tecnica & Applicazione');
  await expect(page.getByTestId('comp-detail').locator('li[data-level="3"]')).toContainText('Livello 3');

  // Englisch: Dezimalpunkt statt Komma
  // angemeldet sitzt die Sprachwahl oben in der Seitenleiste, in einer Zeile mit der Suche
  const top = page.getByTestId('lang-switch').filter({ visible: true }).first();
  expect((await top.boundingBox()).y).toBeLessThan(200);
  await top.getByRole('button', { name: 'Lingua: Italiano' }).click();
  await top.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link')).toHaveText(['Home', 'My area', 'My team', 'Goal dashboard', 'Guide']);
  await expect(page.getByTestId('comp-detail').getByRole('heading', { level: 2 })).toHaveText('Technical Expertise & Application');
  await page.goto('/wissen/gps');
  await expect(page.getByTestId('gps-formula')).toContainText('0.5 × 3.60 + 0.5 × 3.60 = 3.60');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Ohne Internet erscheint ein Hinweis, der wieder verschwindet', async ({ page, context }) => {
  await login(page, USERS.managerA);
  await expect(page.getByTestId('offline-banner')).toHaveCount(0);
  await context.setOffline(true);
  await expect(page.getByTestId('offline-banner')).toContainText('Keine Internetverbindung.');
  await context.setOffline(false);
  await expect(page.getByTestId('offline-banner')).toHaveCount(0);
});

test('Wissen: Glossar erklärt die Fachbegriffe im Wortlaut der bisherigen App, mit Suche', async ({ page }) => {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Wissen', exact: true }).click();
  await page.getByRole('link', { name: /Glossar/ }).click();
  await expect(page).toHaveURL(/\/wissen\/glossar$/);
  await expect(page.getByTestId('glossary').locator('dt')).toHaveCount(4);
  await expect(page.getByTestId('glossary')).toContainText('GPS: Global Performance Score');
  await expect(page.getByTestId('glossary')).toContainText('50 % WAS (Zielerreichung) und 50 % WIE (Kompetenzen)');
  expect(await axe(page)).toEqual([]);
  await page.getByLabel('Begriff suchen').fill('gibtesnicht');
  await expect(page.getByText('Kein Begriff gefunden.')).toBeVisible();
  // U05: „Alle anzeigen“ leert die Suche, alle Begriffe sind zurück, der Fokus steht im Suchfeld
  await page.getByRole('button', { name: 'Alle anzeigen' }).click();
  await expect(page.getByTestId('glossary').locator('dt')).toHaveCount(4);
  await expect(page.getByLabel('Begriff suchen')).toHaveValue('');
  await expect(page.getByLabel('Begriff suchen')).toBeFocused();
});

test('Dunkelmodus des Browsers: die App bleibt hell und im NW-Blau, statt umgefärbt zu werden', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:5174', colorScheme: 'dark' });
  const page = await context.newPage();
  await page.goto('/anmelden');
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'only light');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toMatch(/^(only light|light only)$/);
  // Überschrift im NW-Blau (#243186), Formularfläche weiß
  expect(await page.getByRole('heading', { level: 1 }).evaluate((el) => getComputedStyle(el).color)).toBe('rgb(36, 49, 134)');
  expect(await page.locator('main').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
  await context.close();
});
