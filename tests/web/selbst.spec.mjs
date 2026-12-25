// Neue App, Etappe 2: Selbstreflexion in „Mein Bereich“. Gleiche Form wie in der bisherigen App;
// die Führungskraft sieht sie in beiden Apps am selben Platz.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs, createUser, setDoc } from '../e2e/seed.mjs';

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
  await expect(page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ })).toHaveValue('Planung');
  const fach = page.getByTestId('self-core').locator('[data-comp="fach"]');
  await expect(fach.getByRole('button', { name: /: 4$/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(fach.getByLabel('Kommentar')).toHaveValue('Entwurf-Kommentar');
  // U25: Unter dem GPS steht dezent die Einordnung; noch ohne Ziele zählt nur das WIE (4, 3, 4, 3, 5 → 3,80)
  await expect(page.getByTestId('self-gps')).toHaveText('3,80');
  await expect(page.getByTestId('self-gps-band')).toHaveText('Stufe 4 · Übertrifft die Erwartungen');
  expect(await axe(page)).toEqual([]);

  // vereinbarte Ziele übernehmen und selbst einschätzen
  await expect(page.getByTestId('take-goals')).toContainText('Deine Zielvereinbarung enthält 2 Ziele.');
  await page.getByTestId('take-goals').getByRole('button', { name: 'Ziele übernehmen' }).click();
  const goals = page.getByTestId('goal-rows').getByRole('listitem');
  await expect(goals).toHaveCount(2);
  await expect(goals.nth(0).getByLabel('Ziel', { exact: true })).toHaveValue('OEE auf 85 %');
  // übernommen, noch nicht eingeschätzt: beide Ziele Stufe 1 → WAS 1 und WIE 3,8 → 2,40; die Einordnung wechselt mit
  await expect(page.getByTestId('self-gps')).toHaveText('2,40');
  await expect(page.getByTestId('self-gps-band')).toHaveText('Stufe 2 · Verbesserungsbedarf');
  await goals.nth(0).getByLabel('Erreichung in %').fill('115');
  await goals.nth(1).getByLabel('Erreichung in %').fill('95');
  await expect(page.getByTestId('self-gps')).toHaveText('3,65'); // WAS 3,5 und WIE 3,8
  await expect(page.getByTestId('self-gps-band')).toHaveText('Stufe 4 · Übertrifft die Erwartungen');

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
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Anlagen im Griff');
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
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Persönliche Stärken/ }).fill('Ruhig');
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
  // Angepasst (03.12.2026): Am Handy zeigt die Fußleiste „Weiter“; „Abschicken“ steht vor dem letzten Schritt unter „Weitere Aktionen“
  const send = async () => { await page.getByRole('button', { name: 'Weitere Aktionen' }).click(); await page.getByRole('menuitem', { name: 'Abschicken' }).click(); };
  await send();
  await expect(page.getByRole('status').filter({ hasText: 'Bitte trag die E-Mail-Adresse deiner Führungskraft ein' })).toBeVisible();
  expect(await selfIds()).toEqual(before);
  await page.getByTestId('sec-about').getByLabel('E-Mail-Adresse deiner Führungskraft').fill('Test.FK.Anna@niederwiesergroup.com');
  await send();
  await page.getByRole('dialog').getByRole('button', { name: 'Jetzt abschicken' }).click();
  await expect(page).toHaveURL(/\/ich$/);
  const created = (await selfIds()).filter((id) => !before.includes(id));
  expect(created).toHaveLength(1);
  const doc = await readDoc('teamAppraisals/' + created[0]);
  expect([doc.type, doc.status, doc.isStandalone, doc.pendingForEmail, doc.pendingStatus, doc.employeeName, doc.employeeId]).toEqual(['self_assessment_standalone', 'completed', true, USERS.managerA.email, 'pending_claim', 'Bernd Testmann', undefined]);
  expect(typeof doc.createdByUid).toBe('string');
});

// Vorjahr: die eigene abgeschickte Selbstreflexion des Jahres davor steht zum Nachlesen an den Feldern
async function lastYearSelf(memberId, name) {
  const draft = await readDoc('teamAppraisals/ap-david-self-draft');
  const member = await readDoc('teamMembers/' + memberId);
  await setDoc(`teamAppraisals/ap-${memberId}-self-prev`, {
    ...draft, employeeId: memberId, employeeName: name, userId: member.userId, status: 'completed', isAutoSave: false, period: PREV_YEAR,
    createdAt: `${PREV_YEAR}-11-10T10:00:00.000Z`, updatedAt: `${PREV_YEAR}-11-12T10:00:00.000Z`, submittedAt: `${PREV_YEAR}-11-12T10:00:00.000Z`,
    goals: [{ id: 1, name: 'Rüstzeit senken', weight: 100, achievement: 90 }], careerChecks: [true, false, false, false],
    selfCoreScores: { fach: 2, komm: 3, prob: 3, adapt: 3, orga: 3 }, selfCoreComments: { fach: 'Damals noch neu an der Anlage' },
    formData: { employee: name, date: `${PREV_YEAR}-11-10`, strengths1: 'Sorgfalt', careerComment: 'Schichtleitung reizt mich', wishesNextYear: 'Schulung SPS', feedbackQ1: 'Gute Einarbeitung', feedbackManager: 'Mehr Rückmeldung' },
  });
}

test('Vorjahr in der Selbstreflexion: eigene Eingaben des Vorjahres an den Feldern, abschaltbar, nichts wird übernommen', async ({ page, guard }) => {
  await account(PERSON.david);
  await lastYearSelf('tm-david', PERSON.david.name);
  const before = await selfIds();
  await openSelf(page, PERSON.david, 'Weiter ausfüllen');
  const tag = `Selbstreflexion ${PREV_YEAR}`;
  // der Bogen dieses Jahres bleibt der Entwurf dieses Jahres
  await expect(page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ })).toHaveValue('Planung');
  // Hinweise je Abschnitt sind beim Öffnen aus (Wunsch des Auftraggebers vom 07.12.2026); der Schalter oben blendet alle Abschnitte ein
  await expect(page.getByTestId('last-goals')).toHaveCount(0);
  await page.getByTestId('context-bar').getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(page.getByTestId('last-goals')).toContainText(`${tag}: Ziele`);
  await expect(page.getByTestId('last-goals')).toContainText('Rüstzeit senken · Erreichung 90 %');
  const fach = page.getByTestId('self-core').locator('[data-comp="fach"]');
  await expect(fach.getByTestId('last-comp')).toContainText('Damals noch neu an der Anlage');
  await expect(fach.getByTestId('level-legend')).toContainText('Vorjahr: 2');
  await expect(page.getByTestId('sec-strengths').getByTestId('last-year').first()).toContainText('Sorgfalt');
  await expect(page.getByTestId('last-career')).toContainText('Schichtleitung reizt mich');
  await expect(page.getByTestId('last-career-checks').getByRole('listitem')).toHaveCount(1);
  await expect(page.getByTestId('sec-career').getByTestId('last-year')).toContainText('Schulung SPS');
  await expect(page.getByTestId('last-feedback')).toHaveCount(2);
  await expect(page.getByTestId('last-feedback').first()).toContainText('Gute Einarbeitung');
  expect(await axe(page)).toEqual([]);
  // UX U5: die eingeblendeten Vorjahres-Hinweise stehen nicht im Druck (wie in der Beurteilung)
  await page.emulateMedia({ media: 'print' });
  for (const el of [page.getByTestId('last-goals'), fach.getByTestId('last-comp'), page.getByTestId('last-career-checks'), page.getByTestId('last-feedback').first()]) await expect(el).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(page.getByTestId('last-goals')).toBeVisible();

  // abschalten blendet alles aus; der eigene Bogen bleibt unberührt und gilt nicht als geändert
  await page.getByTestId('context-bar').getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  for (const id of ['last-goals', 'last-comp', 'last-career', 'last-career-checks', 'last-feedback', 'last-year']) await expect(page.getByTestId(id)).toHaveCount(0);
  // Angepasst (Kompetenz-Karte K5, Antwort 2 des Auftraggebers vom 08.12.2026): die eigene Vorjahresstufe steht immer da,
  // ausgeblendet wird nur der Kommentar vom letzten Mal
  await expect(fach.getByTestId('level-legend')).toContainText('Vorjahr: 2');
  await expect(page.getByTestId('self-state')).toHaveText('');
  await page.getByTestId('context-bar').getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(page.getByTestId('last-goals')).toBeVisible();

  // speichern ändert die Unterlage des Vorjahres nicht und legt nichts Neues an
  const prevBefore = await readDoc('teamAppraisals/ap-tm-david-self-prev');
  await page.getByRole('button', { name: 'Entwurf speichern' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Entwurf gespeichert' })).toBeVisible();
  expect(await selfIds()).toEqual(before);
  expect(await readDoc('teamAppraisals/ap-tm-david-self-prev')).toEqual(prevBefore);
  expect((await readDoc('teamAppraisals/ap-david-self-draft')).formData.strengths1).toBe('Planung');
});

test('Ohne Selbstreflexion im Vorjahr gibt es keinen Schalter und keine Vorjahres-Hinweise', async ({ page }) => {
  await account(PERSON.david);
  await openSelf(page, PERSON.david, 'Weiter ausfüllen');
  await expect(page.getByTestId('context-bar')).toHaveCount(0);
  await expect(page.getByTestId('last-goals')).toHaveCount(0);
});

// Hinweise je Abschnitt (Wunsch des Auftraggebers vom 07.12.2026): das Vorjahr lässt sich in jedem Kasten ein- und ausblenden
test('Vorjahr je Abschnitt in der Selbstreflexion: Knopf nur, wo es etwas gibt; ein- und ausblenden, ohne den Bogen zu ändern', async ({ page, guard }) => {
  await account(PERSON.david);
  await lastYearSelf('tm-david', PERSON.david.name);
  await openSelf(page, PERSON.david, 'Weiter ausfüllen');
  const sec = (id) => page.getByTestId(id);
  const all = page.getByTestId('context-bar').getByRole('checkbox', { name: `Vorjahr ${PREV_YEAR} einblenden` });
  await expect(all).not.toBeChecked();
  await expect(sec('sec-about').getByTestId('section-tools')).toHaveCount(0);
  for (const id of ['sec-goals', 'sec-comps', 'sec-strengths', 'sec-career', 'sec-feedback']) {
    await expect(sec(id).getByTestId('hint-prev')).toHaveAttribute('aria-pressed', 'false');
    await expect(sec(id).getByTestId('hint-self')).toHaveCount(0); // in der eigenen Selbstreflexion gibt es nur das Vorjahr
  }
  for (const id of ['last-goals', 'last-comp', 'last-career', 'last-feedback', 'last-year']) await expect(page.getByTestId(id)).toHaveCount(0);
  // nur der gewählte Abschnitt
  await sec('sec-feedback').getByTestId('hint-prev').click();
  await expect(page.getByTestId('last-feedback')).toHaveCount(2);
  await expect(page.getByTestId('last-goals')).toHaveCount(0);
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await sec('sec-goals').getByTestId('hint-prev').click();
  await expect(page.getByTestId('last-goals')).toContainText('Rüstzeit senken · Erreichung 90 %');
  await expect(all).not.toBeChecked();
  // alle einzeln an: der Schalter oben steht auf an; einer aus: nicht mehr
  for (const id of ['sec-comps', 'sec-strengths', 'sec-career']) await sec(id).getByTestId('hint-prev').click();
  await expect(all).toBeChecked();
  await expect(sec('sec-comps').locator('[data-comp="fach"]').getByTestId('last-comp')).toContainText('Damals noch neu an der Anlage');
  await expect(page.getByTestId('last-career')).toContainText('Schichtleitung reizt mich');
  await sec('sec-goals').getByTestId('hint-prev').click();
  await expect(all).not.toBeChecked();
  await expect(page.getByTestId('last-goals')).toHaveCount(0);
  await expect(page.getByTestId('last-career')).toBeVisible();
  // nur Anzeige: der eigene Bogen gilt nicht als geändert
  await expect(page.getByTestId('self-state')).toHaveText('');
  expect(await axe(page)).toEqual([]);
  expect(guard.errors).toEqual([]);
});

test('Vorjahr aus dem Link der bisherigen App (Stufen unter c1 bis c5): kein leerer Knopf bei den Kompetenzen; ein Kommentar ohne Stufe hat einen', async ({ page, guard }) => {
  await account(PERSON.david);
  await lastYearSelf('tm-david', PERSON.david.name);
  await patchDoc('teamAppraisals/ap-tm-david-self-prev', { selfCoreScores: { c1: 3, c2: 3, c3: 3, c4: 3, c5: 3 }, selfCoreComments: {} });
  await openSelf(page, PERSON.david, 'Weiter ausfüllen');
  const all = page.getByTestId('context-bar').getByRole('checkbox', { name: `Vorjahr ${PREV_YEAR} einblenden` });
  await expect(page.getByTestId('sec-comps').getByTestId('section-tools')).toHaveCount(0);
  for (const id of ['sec-goals', 'sec-strengths', 'sec-career', 'sec-feedback']) await page.getByTestId(id).getByTestId('hint-prev').click();
  await expect(all).toBeChecked(); // zählt nur Abschnitte, in denen es etwas zu zeigen gibt
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  // Kommentar ohne Stufe: Knopf da, der Kommentar erscheint
  await patchDoc('teamAppraisals/ap-tm-david-self-prev', { selfCoreComments: { komm: 'Nur ein Kommentar' } });
  await page.reload();
  await expect(page.getByTestId('sec-about')).toBeVisible({ timeout: 15000 });
  await page.getByTestId('sec-comps').getByTestId('hint-prev').click();
  await expect(page.getByTestId('self-core').locator('[data-comp="komm"]').getByTestId('last-comp')).toContainText('Nur ein Kommentar');
  await expect(page.getByTestId('self-state')).toHaveText('');
  expect(guard.errors).toEqual([]);
});
