// Neue App, Etappe 2: Selbstreflexion in „Mein Bereich“. Gleiche Form wie in der bisherigen App;
// die Führungskraft sieht sie in beiden Apps am selben Platz.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, listDocs, createUser } from '../e2e/seed.mjs';

const PERSON = {
  david: { id: 'tm-david', email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' },
  emil: { id: 'tm-emil', email: 'test.e.probe@niederwiesergroup.com', password: 'Test-1234', name: 'Emil Probe' },
};
async function account(p) {
  await createUser({ email: p.email, password: p.password, name: p.name, verified: true });
  await patchDoc('teamMembers/' + p.id, { email: p.email });
}
const selfIds = async () => (await listDocs('teamAppraisals')).filter((d) => /^self/.test(d.fields.type?.stringValue || '')).map((d) => d.name.split('/').pop()).sort();
async function openSelf(page, user, button) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Bereich' }).click();
  await page.getByTestId('my-next').getByRole('link', { name: button }).click();
  await expect(page).toHaveURL(/\/ich\/selbstreflexion$/);
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 15000 });
}

test.beforeEach(async () => { await seed(); });

test('Entwurf weiterführen: Ziele aus der Vereinbarung, speichern ohne Doppel, abschicken; die Führungskraft sieht sie in der bisherigen App', async ({ page, browser, guard }) => {
  await account(PERSON.david);
  const before = await selfIds();
  await openSelf(page, PERSON.david, 'Weiter ausfüllen');
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText(`Selbstreflexion ${YEAR}`);
  await expect(page).toHaveTitle('Selbstreflexion · Performance Manager · Niederwieser');
  // der gespeicherte Entwurf ist geladen (auch die Stufen einer älteren Fassung ohne Liste)
  await expect(page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/)).toHaveValue('Planung');
  const fach = page.getByTestId('self-core').locator('[data-comp="fach"]');
  await expect(fach.getByRole('button', { name: /: 4$/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(fach.getByLabel('Kommentar')).toHaveValue('Entwurf-Kommentar');
  expect(await axe(page)).toEqual([]);

  // vereinbarte Ziele übernehmen und selbst einschätzen
  await expect(page.getByTestId('take-goals')).toContainText('Deine Zielvereinbarung enthält 2 Ziele.');
  await page.getByTestId('take-goals').getByRole('button', { name: 'Ziele übernehmen' }).click();
  const goals = page.getByTestId('goal-rows').getByRole('listitem');
  await expect(goals).toHaveCount(2);
  await expect(goals.nth(0).getByLabel('Ziel', { exact: true })).toHaveValue('OEE auf 85 %');
  await goals.nth(0).getByLabel('Erreichung in %').fill('115');
  await goals.nth(1).getByLabel('Erreichung in %').fill('95');
  await expect(page.getByTestId('self-gps')).toHaveText('3,65'); // WAS 3,5 und WIE 3,8

  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Entwurf gespeichert' })).toBeVisible();
  expect(await selfIds()).toEqual(before); // dieselbe Unterlage, kein Doppel
  const draft = await readDoc('teamAppraisals/ap-david-self-draft');
  const anna = (await readDoc('teamMembers/tm-david')).userId;
  expect([draft.type, draft.status, draft.employeeId, draft.userId, draft.isSelfAssessment, draft.period]).toEqual(['self_assessment', 'draft', 'tm-david', anna, true, YEAR]);
  expect(draft.goals.map((g) => [g.name, g.weight, g.achievement, g.fromAgreement])).toEqual([['OEE auf 85 %', 50, 115, true], ['Team-Schulungen', 50, 95, true]]);
  expect([draft.selfCoreScores, draft.selfCoreComments.fach, draft.formData.strengths1]).toEqual([{ fach: 4, komm: 3, prob: 4, adapt: 3, orga: 5 }, 'Entwurf-Kommentar', 'Planung']);

  // abschicken: Übersicht, was noch leer ist; danach sieht die Führungskraft sie als eingegangen
  await page.getByRole('button', { name: 'Abschicken' }).click();
  await expect(page.getByRole('dialog')).toContainText('Noch leer (alles freiwillig):');
  await expect(page.getByRole('dialog')).toContainText('Entwicklungsfelder');
  await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
  await expect(page).toHaveURL(/\/ich$/);
  await expect(page.getByTestId('my-year-' + YEAR).getByTestId('row-self')).toContainText('Abgeschickt am');
  const sent = await readDoc('teamAppraisals/ap-david-self-draft');
  expect([sent.status, sent.createdAt, sent.pendingForEmail, typeof sent.submittedAt]).toEqual(['completed', draft.createdAt, null, 'string']);
  expect(await selfIds()).toEqual(before);

  const old = await openOldApp(browser, USERS.managerA);
  await expect(old.getByText('4 Mitarbeiter')).toBeVisible();
  await expect(oldMemberRow(old, 'David Muster')).toContainText('Eingegangen');
  await old.context().close();
  expect(guard.errors).toEqual([]);
});

test('Neu beginnen: automatisch gespeichert, eine einzige Unterlage am Mitarbeiter-Eintrag; abgeschickt bleibt abgeschickt', async ({ page }) => {
  await account(PERSON.emil);
  const before = await selfIds();
  await page.clock.install();
  await openSelf(page, PERSON.emil, 'Selbstreflexion starten');
  await expect(page.getByTestId('sec-about').getByLabel('Mitarbeiter')).toHaveValue('Emil Probe');
  await expect(page.getByTestId('sec-about').getByLabel('E-Mail-Adresse deiner Führungskraft')).toHaveCount(0); // direkte Zuordnung
  await page.getByTestId('sec-strengths').getByLabel(/Fachliche Stärken/).fill('Anlagen im Griff');
  await expect(page.getByTestId('self-state')).toHaveText('Nicht gespeicherte Änderungen');
  await page.clock.fastForward(31_000);
  await expect(page.getByTestId('self-state')).toContainText('Automatisch gespeichert um', { timeout: 10000 });
  const created = (await selfIds()).filter((id) => !before.includes(id));
  expect(created).toHaveLength(1);
  const auto = await readDoc('teamAppraisals/' + created[0]);
  const anna = (await readDoc('teamMembers/tm-emil')).userId;
  expect([auto.type, auto.status, auto.isAutoSave, auto.employeeId, auto.userId, auto.period, auto.formData.strengths1, typeof auto.createdAt])
    .toEqual(['self_assessment', 'draft', true, 'tm-emil', anna, String(new Date().getFullYear()), 'Anlagen im Griff', 'string']);

  await page.getByRole('button', { name: 'Abschicken' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
  await expect(page).toHaveURL(/\/ich$/);
  expect((await selfIds()).filter((id) => !before.includes(id))).toEqual(created);
  expect((await readDoc('teamAppraisals/' + created[0])).status).toBe('completed');

  // erneut öffnen: abgeschickt, kein „Entwurf speichern“, kein automatisches Zurücksetzen
  await page.getByTestId('my-next').getByRole('link', { name: 'Ändern' }).click();
  await expect(page.getByTestId('self-submitted')).toContainText('Abgeschickt am');
  await expect(page.getByRole('button', { name: 'Entwurf speichern' })).toHaveCount(0);
  await page.getByTestId('sec-strengths').getByLabel(/Persönliche Stärken/).fill('Ruhig');
  await page.clock.fastForward(61_000);
  expect((await readDoc('teamAppraisals/' + created[0])).status).toBe('completed');
  expect((await readDoc('teamAppraisals/' + created[0])).formData.strengths2).toBe('');
  await page.getByRole('button', { name: 'Erneut abschicken' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
  await expect(page).toHaveURL(/\/ich$/);
  expect((await readDoc('teamAppraisals/' + created[0])).formData.strengths2).toBe('Ruhig');
});

test('Ohne Mitarbeiter-Eintrag: die Adresse der Führungskraft ist Pflicht; die Unterlage gehört dem Konto', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const before = await selfIds();
  await login(page, USERS.managerB);
  await page.goto('/ich/selbstreflexion');
  await expect(page.getByTestId('sec-about').getByLabel('E-Mail-Adresse deiner Führungskraft')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await page.getByTestId('sec-about').getByLabel('Mitarbeiter').fill('Bernd Testmann');
  await page.getByRole('button', { name: 'Abschicken' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Bitte trag die E-Mail-Adresse deiner Führungskraft ein' })).toBeVisible();
  expect(await selfIds()).toEqual(before);
  await page.getByTestId('sec-about').getByLabel('E-Mail-Adresse deiner Führungskraft').fill('Test.FK.Anna@niederwiesergroup.com');
  await page.getByRole('button', { name: 'Abschicken' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
  await expect(page).toHaveURL(/\/ich$/);
  const created = (await selfIds()).filter((id) => !before.includes(id));
  expect(created).toHaveLength(1);
  const doc = await readDoc('teamAppraisals/' + created[0]);
  expect([doc.type, doc.status, doc.isStandalone, doc.pendingForEmail, doc.pendingStatus, doc.employeeName, doc.employeeId]).toEqual(['self_assessment_standalone', 'completed', true, USERS.managerA.email, 'pending_claim', 'Bernd Testmann', undefined]);
  expect(typeof doc.createdByUid).toBe('string');
});
