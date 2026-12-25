// Neue App, Etappe 2: Beurteilung. Gleiche Form und gleiche Zahlen wie in der bisherigen App;
// die Unterlage muss in beiden Apps am selben Platz und mit demselben Ergebnis erscheinen.
import { test, expect, seed, USERS, nav, login, axe, readDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const ids = async (prefix) => (await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop()).filter((id) => id.startsWith(prefix));
async function openTeam(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
}

test('Neue Beurteilung: Ziele aus der Vereinbarung, Ergebnis rechnet mit, abschließen; gleiche Zahl in beiden Apps', async ({ page, browser, guard }) => {
  await openTeam(page, USERS.managerA);
  await row(page, 'tm-emil').locator('[data-col="review"]').getByRole('link').click();
  await expect(page).toHaveURL(new RegExp(`/team/beurteilung\\?m=tm-emil&jahr=${YEAR}$`));
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText(`Beurteilung ${YEAR}`);
  await expect(page).toHaveTitle('Beurteilung · Performance Manager · Niederwieser');

  // Ziele der Zielvereinbarung desselben Jahres sind vorbelegt
  await expect(page.getByTestId('take-goals')).toHaveText(`Ziele aus der Zielvereinbarung ${YEAR} übernommen`);
  const goals = page.getByTestId('goal-rows').getByRole('listitem');
  await expect(goals).toHaveCount(2);
  await expect(goals.nth(0).getByLabel('Ziel', { exact: true })).toHaveValue('Wartungsquote 95 %');
  await expect(goals.nth(0).getByLabel('Gewicht in %')).toHaveValue('70');
  await expect(page.getByTestId('weight-sum')).toHaveText('100 % verteilt');
  await expect(page.getByTestId('self-note')).toContainText('noch keine Selbstreflexion');
  expect(await axe(page)).toEqual([]);

  // Erreichung → Stufe → WAS → GPS, sofort
  // U25: Unter dem GPS steht dezent die Einordnung (Stufe und Bedeutung wie in Wissen › Die fünf Stufen); ohne Bewertung keine
  const band = page.getByTestId('review-gps-band').filter({ visible: true });
  await expect(page.getByTestId('review-gps-empty').filter({ visible: true })).toBeVisible();
  await expect(page.getByTestId('review-gps-band')).toHaveCount(0);
  // 50 % → Stufe 1, das zweite Ziel ist noch leer (Stufe 1): WAS 1, WIE 3 → GPS 2,00
  await goals.nth(0).getByLabel('Erreichung in %').fill('50');
  await expect(page.getByTestId('review-gps').filter({ visible: true })).toHaveText('2,00');
  await expect(band).toHaveText('Stufe 2 · Verbesserungsbedarf');
  await goals.nth(0).getByLabel('Erreichung in %').fill('115');
  await goals.nth(1).getByLabel('Erreichung in %').fill('115');
  await expect(page.getByTestId('goal-level-0')).toHaveText('4');
  await expect(page.getByTestId('review-was').filter({ visible: true })).toHaveText('4,00');
  await expect(page.getByTestId('review-gps').filter({ visible: true })).toHaveText('3,50');
  await expect(band).toHaveText('Stufe 3 · Erfüllt die Erwartungen'); // 3,50 ist die obere Grenze von Stufe 3
  expect(await axe(page)).toEqual([]);
  const fach = page.getByTestId('comp-core').locator('[data-comp="fach"]');
  await expect(fach.getByTestId('anchor')).toContainText('Baseline');
  await fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 5' }).click();
  await expect(fach.getByTestId('anchor')).toContainText('Herausragend');
  await fach.getByLabel('Begründung').fill('Fachliche Instanz im Werk');
  await expect(page.getByTestId('review-gps').filter({ visible: true })).toHaveText('3,70');
  await expect(band).toHaveText('Stufe 4 · Übertrifft die Erwartungen'); // über 3,50: die Einordnung wechselt mit
  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ }).fill('Kennt jede Anlage');
  await page.getByTestId('sec-career').getByLabel('Strebe Fachkarriere an').check();

  await page.getByRole('button', { name: 'Abschließen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Keine Entwicklungsmaßnahme');
  await page.getByRole('dialog').getByRole('button', { name: 'Trotzdem abschließen' }).click();
  await expect(page).toHaveURL(/\/team$/);
  await expect(row(page, 'tm-emil').locator('[data-col="review"]')).toHaveText(/Abgeschlossen\s*Öffnen\s*GPS 3,70/);

  const [id] = await ids('appr_');
  const doc = await readDoc('teamAppraisals/' + id);
  const anna = (await readDoc('teamMembers/tm-emil')).userId;
  expect([doc.type, doc.status, doc.period, doc.employeeId, doc.userId, doc.managerName, doc.includeLeadership]).toEqual(['review', 'completed', YEAR, 'tm-emil', anna, 'Anna Testleiterin', false]);
  expect([doc.wasScore, doc.wieCoreScore, doc.gpsScore].map((n) => n.toFixed(2))).toEqual(['4.00', '3.40', '3.70']);
  expect(doc.coreScores).toEqual({ fach: 5, komm: 3, prob: 3, adapt: 3, orga: 3 });
  expect(doc.coreComments.fach).toBe('Fachliche Instanz im Werk');
  expect(doc.goals.map((g) => [g.name, g.weight, g.achievement, g.comment])).toEqual([['Wartungsquote 95 %', 70, 115, ''], ['Dokumentation digitalisieren', 30, 115, '']]);
  expect([doc.formData.strengths1, doc.formData.feedbackQ7, doc.careerChecks, doc.versionHistory]).toEqual(['Kennt jede Anlage', 0, [false, true, false, false, false], []]);
  // die Zielvereinbarung selbst bleibt unverändert
  expect((await readDoc('teamAppraisals/ap-emil-goals')).goals.map((g) => g.achievement)).toEqual([undefined, undefined]);

  // Die bisherige App zeigt dieselbe Beurteilung mit demselben Ergebnis
  const old = await openOldApp(browser, USERS.managerA);
  await expect(old.getByText('4 Mitarbeiter')).toBeVisible();
  await expect(oldMemberRow(old, 'Emil Probe')).toContainText('GPS 3.7');
  await old.context().close();
  expect(guard.errors).toEqual([]);
});

test('Beurteilung aus der bisherigen App: öffnen, Selbsteinschätzung daneben, ändern; der alte Stand wandert in den Verlauf', async ({ page }) => {
  const before = await readDoc('teamAppraisals/ap-clara-review');
  await openTeam(page, USERS.managerA);
  await row(page, 'tm-clara').locator('[data-col="review"]').getByRole('link').click();
  await expect(page).toHaveURL(/id=ap-clara-review$/);
  const goals = page.getByTestId('goal-rows').getByRole('listitem');
  await expect(goals.nth(0).getByLabel('Ziel', { exact: true })).toHaveValue('Lieferantenbasis erweitern');
  await expect(goals.nth(0).getByLabel('Erreichung in %')).toHaveValue('110');
  await expect(page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ })).toHaveValue('Verhandlungsgeschick');
  await expect(page.getByTestId('measures').getByLabel('Maßnahme', { exact: true })).toHaveValue('Schulung SAP MM');
  await expect(page.getByTestId('self-note')).toContainText('Selbstreflexion vom');
  // Hinweise je Abschnitt sind beim Öffnen aus (Wunsch des Auftraggebers vom 07.12.2026); der Knopf im Abschnitt Kompetenzen blendet die Kommentare der Selbstreflexion dort ein
  await page.getByTestId('sec-comps').getByTestId('hint-self').click();
  await expect(page.getByTestId('comp-core').locator('[data-comp="fach"]').getByTestId('self-rating')).toContainText('Selbsteinschätzung:');
  await expect(page.getByTestId('comp-core').locator('[data-comp="fach"]').getByTestId('self-rating')).toContainText('Ich kenne mich gut aus');
  // die bestehende Unterlage wird nie automatisch mit Zielen überschrieben
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);

  await page.getByTestId('sec-strengths').getByRole('textbox', { name: /Persönliche Stärken/ }).fill('Bleibt ruhig unter Druck');
  await page.getByRole('button', { name: 'Abschließen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /abschließen/i }).click();
  await expect(page).toHaveURL(/\/team$/);
  const after = await readDoc('teamAppraisals/ap-clara-review');
  expect([after.status, after.createdAt, after.period, after.userId, after.formData.strengths1, after.formData.strengths2, after.formData.feedbackQ7])
    .toEqual(['completed', before.createdAt, before.period, before.userId, 'Verhandlungsgeschick', 'Bleibt ruhig unter Druck', 4]);
  expect([after.goals, after.coreScores, after.devPlan, after.careerChecks]).toEqual([before.goals, before.coreScores, before.devPlan, before.careerChecks]);
  expect(after.versionHistory).toHaveLength(1);
  expect([after.versionHistory[0].savedStatus, after.versionHistory[0].gpsScore, after.versionHistory[0].formData.strengths2]).toEqual(['completed', before.gpsScore, before.formData.strengths2]);
  expect((await ids('appr_'))).toEqual([]); // kein Doppel entstanden
});

test('Ziele ersetzen fragt nach; falsche Unterlage wird nicht geöffnet; Handy ohne Überlauf', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  // David: Entwurf mit eigenem Ziel, Zielvereinbarung desselben Jahres vorhanden
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  // Am Handy ist „Schritt für Schritt“ die Vorgabe (ein Abschnitt je Bildschirm); dieser Test prüft den ganzen Bogen
  await expect(page.getByTestId('step-count')).toBeVisible();
  // Angepasst (03.12.2026): Am Handy steht die Wahl der Ansicht in der Liste „Alle Schritte“, nicht mehr über dem Bogen
  await page.getByTestId('step-open').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Alles auf einer Seite' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const goals = page.getByTestId('goal-rows').getByRole('listitem');
  await expect(goals).toHaveCount(1);
  await expect(page.getByTestId('take-goals')).toContainText(`Zielvereinbarung ${YEAR} mit 2 Zielen vorhanden`);
  await page.getByTestId('take-goals').getByRole('button', { name: 'Ziele übernehmen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Bereits bewertete gleichnamige Ziele behalten ihre Erreichung.');
  await page.getByRole('dialog').getByRole('button', { name: 'Ziele ersetzen' }).click();
  await expect(goals).toHaveCount(2);
  await expect(goals.nth(0).getByLabel('Ziel', { exact: true })).toHaveValue('OEE auf 85 %');
  // Führungskompetenzen sind bei David eingeschaltet
  await expect(page.getByTestId('comp-lead').locator('[data-comp]')).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await axe(page)).toEqual([]);
  expect((await readDoc('teamAppraisals/ap-david-draft')).goals).toHaveLength(1); // nichts gespeichert

  await page.getByRole('button', { name: 'Schließen', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Schließen ohne Speichern' }).click();
  await page.goto(`/team/beurteilung?m=tm-emil&jahr=${NEXT_YEAR}&id=ap-emil-goals-next`);
  await expect(page.getByTestId('form-notice')).toContainText('Dieser Bogen wurde nicht geöffnet');
});

test.describe('Lesemodus', () => {
  test.use({ readMode: 'keep' });
  test('Abgeschlossene Beurteilung öffnet nur zum Lesen; „Bearbeiten“ entsperrt sie', async ({ page, guard }) => {
    const before = await readDoc('teamAppraisals/ap-clara-review');
    await login(page, USERS.managerA);
    await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
    await expect(page.getByTestId('sec-goals')).toBeVisible({ timeout: 15000 });
    const bar = page.getByTestId('form-bar');
    await expect(page.getByTestId('form-readonly')).toContainText('Lesemodus');
    await expect(bar.getByRole('button', { name: 'Entwurf speichern' })).toHaveCount(0);
    await expect(bar.getByRole('button', { name: 'Abschließen' })).toHaveCount(0);
    const strength = page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
    await expect(strength).toHaveJSProperty('readOnly', true);
    await expect(page.getByTestId('goal-rows').getByRole('button', { name: /entfernen/i })).toHaveCount(0);
    // U25: Auch im Lesemodus steht unter dem GPS die Einordnung (Ziele 110 % und 90 % → WAS 3, WIE 3,8 → GPS 3,40)
    await expect(page.getByTestId('review-gps').filter({ visible: true })).toHaveText('3,40');
    await expect(page.getByTestId('review-gps-band').filter({ visible: true })).toHaveText('Stufe 3 · Erfüllt die Erwartungen');
    // Stufe anklicken ändert nichts
    const komm = page.locator('[data-comp="komm"]');
    const pressed = await komm.getByRole('button', { pressed: true }).first().textContent();
    await komm.getByRole('group').getByRole('button').first().click({ force: true });
    await expect(komm.getByRole('button', { pressed: true }).first()).toHaveText(pressed);
    await axe(page);
    // Bearbeiten: Felder offen, die gewohnten Knöpfe sind wieder da
    await page.getByTestId('form-edit').click();
    await expect(strength).toHaveJSProperty('readOnly', false);
    await expect(bar.getByRole('button', { name: 'Entwurf speichern' })).toBeVisible();
    await expect(bar.getByRole('button', { name: 'Abschließen' })).toBeVisible();
    expect(await readDoc('teamAppraisals/ap-clara-review')).toEqual(before);
    expect(guard.errors).toEqual([]);
  });
});
