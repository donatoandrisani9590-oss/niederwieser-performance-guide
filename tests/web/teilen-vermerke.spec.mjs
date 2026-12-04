// Neue App: Mitarbeiter mit mehreren Führungskräften teilen; im Beurteilungsbogen steht je Feld, wer es eingetragen
// hat (nur für Führungskräfte und HR). Dazu: In „Mein Team“ ist sichtbar, was sich anklicken lässt.
import { test, expect, seed, USERS, login, readDoc } from './helpers.mjs';
import { YEAR } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });
const logout = async (page) => { await page.getByRole('button', { name: 'Abmelden' }).click(); await expect(page).toHaveURL(/\/anmelden$/); };
const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const share = async (page, mail) => {
  await row(page, 'tm-david').getByRole('button', { name: 'Aktionen für David Muster' }).click();
  await page.getByRole('menuitem', { name: 'Mit Führungskraft teilen', exact: true }).filter({ visible: true }).click();
  await page.getByRole('dialog').getByLabel('E-Mail-Adresse der Führungskraft').fill(mail);
  await page.getByRole('dialog').getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
};

test('Mit zwei Führungskräften teilen; jede sieht den Entwurf und wer was eingetragen hat', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto('/team');
  await expect(row(page, 'tm-david')).toBeVisible({ timeout: 15000 });
  await expect(row(page, 'tm-david').getByTestId('shared-with')).toHaveCount(0);
  await share(page, USERS.managerB.email);
  await share(page, 'test.fk.carla@niederwiesergroup.com');
  // Auf einen Blick: mit wie vielen geteilt; die Adressen stehen im Hinweis und im Dialog
  const tag = row(page, 'tm-david').getByTestId('shared-with');
  // seit 03.12.2026 stehen die Namen direkt in der Zeile; ein Klick zeigt die Liste, dort lässt sich jede Person entfernen
  await expect(tag).toHaveText('Geteilt mit Test Fk Bernd, Test Fk Carla');
  await tag.click();
  const sharedDlg = page.getByRole('dialog', { name: 'David Muster ist geteilt mit' });
  await expect(sharedDlg.getByTestId('shared-list').locator('li')).toHaveCount(2);
  await expect(sharedDlg.getByRole('button', { name: 'Teilen mit test.fk.carla@niederwiesergroup.com beenden' })).toBeVisible();
  await sharedDlg.getByRole('button', { name: 'Schließen' }).last().click();
  await expect(row(page, 'tm-david').locator('[title*="test.fk.carla@niederwiesergroup.com"]')).toHaveCount(1);
  expect((await readDoc('teamMembers/tm-david')).sharedWith).toEqual([USERS.managerB.email, 'test.fk.carla@niederwiesergroup.com']);

  // Anna trägt etwas ein und speichert den Entwurf
  await row(page, 'tm-david').getByRole('link', { name: /^Beurteilung: David Muster/ }).click();
  const s1 = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }), s2 = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Persönliche Stärken/ });
  await expect(s1).toBeVisible({ timeout: 15000 });
  await s1.fill('Von Anna: plant vorausschauend');
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect(page.getByTestId('sec-strengths').getByTestId('author-note').first()).toContainText('Eingetragen von dir', { timeout: 10000 });
  await page.goto('/team'); await logout(page);

  // Bernd sieht den geteilten Mitarbeiter, den Inhalt des Entwurfs und von wem er stammt
  await login(page, USERS.managerB);
  await page.goto('/team');
  await expect(row(page, 'tm-david').locator('th')).toContainText('Geteilt', { timeout: 15000 });
  await row(page, 'tm-david').getByRole('link', { name: /^Beurteilung: David Muster/ }).click();
  await expect(s1).toHaveValue('Von Anna: plant vorausschauend', { timeout: 15000 });
  await expect(page.getByTestId('sec-strengths').getByTestId('author-note').first()).toContainText('Eingetragen von Anna Testleiterin');
  await expect(page.getByTestId('authors-bar')).toContainText('Anna Testleiterin (1 Feld)');
  await expect(page.getByTestId('authors-bar')).toContainText('Der Mitarbeiter sieht nie, wer was eingetragen hat.');
  await s2.fill('Von Bernd: bleibt ruhig');
  await page.locator('[data-comp="fach"]').getByRole('button', { name: /: 5$/ }).first().click();
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect(page.getByTestId('authors-bar')).toContainText('Bernd Testmann (2 Felder)', { timeout: 10000 });
  const notes = page.getByTestId('sec-strengths').getByTestId('author-note');
  await expect(notes.nth(0)).toContainText('Eingetragen von Anna Testleiterin');
  await expect(notes.nth(1)).toContainText('Eingetragen von dir');
  await expect(page.locator('[data-comp="fach"]').getByTestId('author-note')).toContainText('Eingetragen von dir');

  // Gespeichert in der eigenen Sammlung; die Beurteilung selbst trägt keine Vermerke
  const a = await readDoc('appraisalAuthors/ap-david-draft');
  expect(a.employeeId).toBe('tm-david');
  expect(a.fields['fd:strengths1'].by).toBe(USERS.managerA.email);
  expect(a.fields['fd:strengths2'].by).toBe(USERS.managerB.email);
  expect(a.fields['core:fach'].name).toBe('Bernd Testmann');
  const review = await readDoc('teamAppraisals/ap-david-draft');
  expect(Object.keys(review).filter((k) => /author/i.test(k))).toEqual([]);
  expect(review.formData.strengths2).toBe('Von Bernd: bleibt ruhig');
  expect(guard.errors).toEqual([]);
});

test('Mein Team zeigt, was sich anklicken lässt: Aktion je Stand und der nächste Schritt als Knopf', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto('/team');
  await expect(page.getByTestId('team-hint')).toContainText('Ein Klick auf einen Stand öffnet den Bogen.', { timeout: 15000 });
  // Ein Hauptschritt je Person (Feinschliff Punkt 11): Die Zelle, die zum selben Bogen führt wie der Knopf „nächster Schritt“,
  // wiederholt das Aktionswort nicht mehr; sie bleibt anklickbar. Andere Zellen zeigen ihr Aktionswort weiter.
  await expect(row(page, 'tm-emil').locator('[data-col="review"]').getByRole('link')).toBeVisible();
  await expect(row(page, 'tm-david').locator('[data-col="review"]').getByRole('link')).toBeVisible();
  await expect(row(page, 'tm-clara').locator('[data-col="review"]').getByRole('link')).toContainText('Öffnen');
  await expect(row(page, 'tm-clara').locator('[data-col="self"]').getByRole('link')).toContainText('Lesen');
  const next = row(page, 'tm-david').getByTestId('next-step');
  await expect(next).toBeVisible();
  await next.click();
  await expect(page).toHaveURL(new RegExp(`/team/(beurteilung|ziele)\\?m=tm-david&jahr=\\d{4}`));
  expect(guard.errors).toEqual([]);
});

test('Selbstreflexion sagt klar: Entwurf oder abgeschickt, und wer sie bekommt (auch bei mehreren Führungskräften)', async ({ page, guard }) => {
  const { createUser } = await import('../e2e/seed.mjs');
  const { patchDoc } = await import('./helpers.mjs');
  const DAVID = { email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
  await createUser({ ...DAVID, verified: true });
  await patchDoc('teamMembers/tm-david', { email: DAVID.email, sharedWith: [USERS.managerB.email] });
  await login(page, DAVID);
  await page.goto('/ich/selbstreflexion');
  const who = page.getByTestId('self-who');
  await expect(who).toContainText('Entwurf: noch nicht abgeschickt', { timeout: 20000 });
  // seit 03.12.2026 stehen dort Namen statt Adressen (Wunsch des Auftraggebers); die Adressen bleiben als Tooltip
  const nm = (m) => m.split('@')[0].split(/[._-]+/).map((x) => (x.length === 1 ? x.toUpperCase() + '.' : x[0].toUpperCase() + x.slice(1))).join(' ');
  await expect(page.getByTestId('self-receivers')).toHaveText(`Empfänger: ${nm(USERS.managerA.email)} und ${nm(USERS.managerB.email)} (weitere Führungskräfte, die für dich zuständig sind).`);
  await expect(page.getByTestId('self-receivers')).toHaveAttribute('title', `${USERS.managerA.email}, ${USERS.managerB.email}`);
  await expect(who).toContainText('Als fertig gilt die Selbstreflexion erst mit „Abschicken“.');
  await page.getByRole('button', { name: 'Abschicken', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText(`Empfänger: ${nm(USERS.managerA.email)} und ${nm(USERS.managerB.email)}`);
  await page.getByRole('dialog').getByRole('button').last().click();
  await expect(page).toHaveURL(/\/ich$/, { timeout: 15000 });
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('self-who')).toContainText('Abgeschickt am', { timeout: 20000 });
  await expect(page.getByTestId('self-who')).toContainText('Du kannst sie ändern und erneut abschicken.');
  expect(guard.errors).toEqual([]);
});

test('Ziele der Vereinbarung stehen von selbst in der Beurteilung: neu und im Entwurf ohne Ziele; vorhandene Ziele bleiben', async ({ page, guard }) => {
  const { patchDoc } = await import('./helpers.mjs');
  await login(page, USERS.managerA);
  const names = async () => (await page.getByTestId('goal-rows').getByLabel('Ziel', { exact: true }).evaluateAll((els) => els.map((e) => e.value))).filter(Boolean);
  // 1) Neue Beurteilung für Emil: Ziele seiner Zielvereinbarung für dieses Jahr sind da
  await page.goto(`/team/beurteilung?m=tm-emil&jahr=${YEAR}`);
  await expect(page.getByTestId('take-goals')).toHaveText(`Ziele aus der Zielvereinbarung ${YEAR} übernommen`, { timeout: 15000 });
  const agreed = (await readDoc('teamAppraisals/ap-emil-goals')).goals.map((g) => g.name);
  expect(await names()).toEqual(agreed);
  // 2) Vorhandener Entwurf ohne ein einziges Ziel (David): Ziele werden vorbelegt, gespeichert wird erst auf Knopfdruck
  const davidAgreed = (await readDoc('teamAppraisals/ap-david-goals')).goals.map((g) => g.name);
  await patchDoc('teamAppraisals/ap-david-draft', { goals: [{ id: 1, name: '', weight: 100, achievement: 0 }] });
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('take-goals')).toHaveText(`Ziele aus der Zielvereinbarung ${YEAR} übernommen`, { timeout: 15000 });
  expect(await names()).toEqual(davidAgreed);
  expect((await readDoc('teamAppraisals/ap-david-draft')).goals.map((g) => g.name)).toEqual(['']); // noch nichts geschrieben
  await page.getByRole('button', { name: 'Entwurf speichern' }).first().click();
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-david-draft')).goals.map((g) => g.name)).toEqual(davidAgreed);
  // 3) Entwurf mit eigenen Zielen: bleibt unangetastet, der Knopf wird angeboten
  await patchDoc('teamAppraisals/ap-david-draft', { goals: [{ id: 7, name: 'Eigenes Ziel', weight: 100, achievement: 80 }] });
  await page.goto(`/team/akte?m=tm-david`);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(page.getByTestId('take-goals').getByRole('button', { name: 'Ziele übernehmen' })).toBeVisible({ timeout: 15000 });
  expect(await names()).toEqual(['Eigenes Ziel']);
  // Team-Übersicht: Auch ohne Selbstreflexion lässt sich die Beurteilung beginnen
  await page.goto('/team');
  const early = row(page, 'tm-emil').getByTestId('next-early');
  await expect(early).toHaveText('Beurteilung schon beginnen', { timeout: 15000 });
  await early.click();
  await expect(page).toHaveURL(new RegExp(`/team/beurteilung\\?m=tm-emil&jahr=${YEAR}`));
  expect(guard.errors).toEqual([]);
});
