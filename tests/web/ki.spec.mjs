// Neue App: KI-Assistent (Schreibhilfe, Copilot, Coach). Anthropic ist im Test nachgebildet (web/ki-mock.mjs).
// Geprüft wird: sichtbar nur mit Schalter und nur für die Pilotgruppe; der Vorschlag steht getrennt und wird nur
// per Klick übernommen; Namen gehen nie hinaus; gespeichert wird nichts außer dem Tageszähler.
import { test, expect, seed, USERS, nav, login, readDoc } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

const MOCK = 'http://127.0.0.1:5175';
test.beforeEach(async ({ request }) => { await seed(); await request.post(MOCK + '/reset'); });

const kiOn = (page) => page.addInitScript(() => { try { window.sessionStorage.setItem('nw_web_ki', '1'); } catch { /* ohne Speicher bleibt die KI aus */ } });
const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
async function openReview(page, user = USERS.managerA) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-clara"] [data-col="review"]').getByRole('link').click();
  await expect(page).toHaveURL(/id=ap-clara-review$/);
  await expect(page.getByTestId('sec-strengths')).toBeVisible({ timeout: 15000 });
}
const strengths = (page) => page.getByTestId('sec-strengths').locator('textarea').first();

test('Ohne Schalter ist von der KI nichts zu sehen, und es geht keine Anfrage hinaus', async ({ page, request }) => {
  await openReview(page);
  await strengths(page).fill('Clara Beispiel arbeitet sehr genau und liefert pünktlich.');
  await expect(page.getByTestId('ki-write')).toHaveCount(0);
  await expect(page.getByTestId('ki-open')).toHaveCount(0);
  await expect(page.getByTestId('ki-nav')).toHaveCount(0);
  expect((await (await request.get(MOCK + '/last')).json()).count).toBe(0);
});

test('Schreibhilfe: Vorschlag steht getrennt, Namen gehen nicht hinaus, übernommen wird nur per Klick, gespeichert wird nichts', async ({ page, request }) => {
  await kiOn(page);
  await openReview(page);
  const before = await snapshot();
  const field = strengths(page);
  const own = 'Clara Beispiel bestellt immer alles richtig und auch pünktlich, clara@test.local.';
  await field.fill(own);
  const box = page.getByTestId('sec-strengths');
  // ein einziges, ruhiges Symbol am Feld statt eines Knopfs mit Text
  await expect(box.getByTestId('ki-write').first()).toHaveText('');
  await box.getByRole('button', { name: 'Formulierung verbessern' }).first().click();
  const card = box.getByTestId('ki-suggestion');
  await expect(card).toContainText('Überarbeitet: Clara Beispiel liefert Bestellungen zuverlässig');
  await expect(card.getByTestId('ki-note')).toContainText('KI-Vorschlag, bitte prüfen. Die Bewertung triffst du.');
  // der eigene Text ist unverändert, solange niemand übernimmt
  await expect(field).toHaveValue(own);
  // hinausgegangen ist nur der Text mit Platzhaltern: kein Name, keine Adresse
  const lastCall = (await (await request.get(MOCK + '/last')).json()).last;
  expect(lastCall.model).toBe('claude-haiku-5-5');
  const sent = JSON.stringify(lastCall.messages);
  expect(sent).toContain('[Person 1]');
  expect(sent).toContain('[E-Mail]');
  expect(sent).not.toContain('Clara');
  expect(sent).not.toContain('Beispiel');
  expect(sent).not.toContain('test.local');
  // verwerfen lässt alles, wie es war
  await card.getByRole('button', { name: 'Verwerfen' }).click();
  await expect(field).toHaveValue(own);
  // neuer Vorschlag, diesmal übernehmen
  await box.getByRole('button', { name: 'Formulierung verbessern' }).first().click();
  await box.getByTestId('ki-suggestion').getByRole('button', { name: 'Übernehmen' }).click();
  await expect(field).toHaveValue('Überarbeitet: Clara Beispiel liefert Bestellungen zuverlässig und pünktlich ab.');
  await expect(page.getByTestId('form-dirty')).toBeVisible();
  // in der Datenbank steht nichts Neues außer dem Tageszähler
  expect(await snapshot()).toBe(before);
  const counters = await listDocs('aiUsage');
  expect(counters.length).toBe(1);
  const counter = await readDoc('aiUsage/' + counters[0].name.split('/').pop());
  expect(counter.write).toBe(2);
  expect(Object.keys(counter).sort()).toEqual(['date', 'uid', 'updatedAt', 'write']);
});

test('Ablehnung der KI wird als klare Meldung gezeigt, das Feld bleibt unverändert', async ({ page }) => {
  await kiOn(page);
  await openReview(page);
  const field = strengths(page);
  await field.fill('ABLEHNEN: dieser Text führt im Test zu einer Ablehnung.');
  const box = page.getByTestId('sec-strengths');
  await box.getByRole('button', { name: 'Formulierung verbessern' }).first().click();
  await expect(box.getByTestId('ki-error')).toHaveText('Dazu kann die KI nichts vorschlagen. Bitte selbst formulieren.');
  await expect(field).toHaveValue('ABLEHNEN: dieser Text führt im Test zu einer Ablehnung.');
});

test('Copilot und Coach: Antwort im Fenster, Bonus geht nicht mit, am Bogen ändert sich nichts', async ({ page, request }) => {
  await kiOn(page);
  await openReview(page);
  const before = await snapshot();
  // ein Knopf im Kopf des Bogens, ein Fenster für beides
  await page.getByTestId('ki-open').click();
  const panel = page.getByRole('dialog', { name: 'KI-Assistent' });
  const copilot = panel.getByTestId('ki-copilot');
  await expect(copilot.getByRole('checkbox', { name: 'Stand dieses Bogens mitsenden' })).toBeChecked();
  await copilot.getByRole('button', { name: 'Woran erkenne ich Stufe 3?' }).click();
  await expect(copilot.getByTestId('ki-copilot-answer')).toContainText('Woran misst du den Erfolg?');
  let sent = (await (await request.get(MOCK + '/last')).json()).last;
  expect(JSON.stringify(sent.system)).toContain('Aufgabe: Copilot');
  expect(JSON.stringify(sent.messages)).toContain('<kontext>');
  expect(JSON.stringify(sent.messages)).not.toContain('Clara');

  await panel.getByRole('group', { name: 'Bereich' }).getByRole('button', { name: 'Gesprächsleitfaden' }).click();
  const coach = panel.getByTestId('ki-coach');
  await coach.getByTestId('ki-coach-start').click();
  const answer = coach.getByTestId('ki-coach-answer');
  await expect(answer.getByRole('heading', { name: 'Heikle Punkte' })).toBeVisible();
  await expect(answer).toContainText('Dank an Clara Beispiel für das Jahr.');
  await expect(answer.getByTestId('ki-note')).toContainText('Die Bewertung triffst du.');
  // der Wechsel zurück verwirft die erste Antwort nicht
  await panel.getByRole('group', { name: 'Bereich' }).getByRole('button', { name: 'Fragen' }).click();
  await expect(copilot.getByTestId('ki-copilot-answer')).toBeVisible();
  sent = (await (await request.get(MOCK + '/last')).json()).last;
  expect(sent.model).toBe('claude-sonnet-5-5');
  const text = JSON.stringify(sent.messages);
  expect(text).not.toContain('Clara');
  expect(text).not.toMatch(/Bonus|plannedBonus/i);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
});

test('Zielvereinbarung: SMART-Prüfung je Ziel stellt Rückfragen und ändert das Ziel nicht', async ({ page }) => {
  await kiOn(page);
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-clara"] [data-col="goals"]').getByRole('link').first().click();
  const rows = page.getByTestId('goal-rows');
  await expect(rows).toBeVisible({ timeout: 15000 });
  const first = rows.locator('li').first();
  const name = first.locator('input').first();
  if (!(await name.inputValue())) await name.fill('Lieferantenquote verbessern');
  const value = await name.inputValue();
  await first.getByRole('button', { name: 'Ziel 1 mit KI auf SMART prüfen' }).click();
  await expect(first.getByTestId('ki-smart-answer')).toContainText('Bis wann soll es erreicht sein?');
  await expect(name).toHaveValue(value);
});

test('Nicht in der Pilotgruppe: keine Knöpfe trotz Schalter; die Route lehnt ab und sagt ohne Anmeldung nichts', async ({ page, request }) => {
  await kiOn(page);
  await login(page, USERS.managerB);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('[data-col="review"]').getByRole('link').first().click();
  await expect(page.getByTestId('sec-strengths')).toBeVisible({ timeout: 15000 });
  await strengths(page).fill('Ein Text, der lang genug für die Schreibhilfe wäre.');
  await expect(page.getByTestId('ki-write')).toHaveCount(0);
  await expect(page.getByTestId('ki-open')).toHaveCount(0);
  await expect(page.getByTestId('ki-nav')).toHaveCount(0);
  const token = (await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: USERS.managerB.email, password: USERS.managerB.password, returnSecureToken: true }) })).json()).idToken;
  const denied = await request.post('/api/ki', { headers: { authorization: 'Bearer ' + token }, data: { mode: 'write', text: 'Ein Text.', lang: 'de' } });
  expect(denied.status()).toBe(403);
  expect((await denied.json()).code).toBe('nw/ki-not-in-pilot');
  expect((await request.get('/api/ki')).status()).toBe(401);
  expect((await request.post('/api/ki', { data: { mode: 'write', text: 'Ein Text.', lang: 'de' } })).status()).toBe(401);
  expect((await (await request.get(MOCK + '/last')).json()).count).toBe(0);
});

test('Seitenleiste: derselbe Assistent von jeder Seite, dort ohne Bogen und ohne Gesprächsleitfaden', async ({ page, request }) => {
  await kiOn(page);
  await login(page, USERS.managerA);
  await page.getByTestId('ki-nav').filter({ visible: true }).click();
  const panel = page.getByRole('dialog', { name: 'KI-Assistent' });
  await expect(panel.getByRole('group', { name: 'Bereich' })).toHaveCount(0);
  await expect(panel.getByRole('checkbox', { name: 'Stand dieses Bogens mitsenden' })).toHaveCount(0);
  await panel.getByLabel('Deine Frage').fill('Was bedeutet Baseline?');
  await panel.getByRole('button', { name: 'Fragen', exact: true }).click();
  await expect(panel.getByTestId('ki-copilot-answer')).toBeVisible();
  const sent = (await (await request.get(MOCK + '/last')).json()).last;
  expect(JSON.stringify(sent.messages)).not.toContain('<kontext>');
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});
