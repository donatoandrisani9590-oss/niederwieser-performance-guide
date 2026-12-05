// Neue App, U19: Die Rückfrage beim Verlassen eines Bogens bietet im einfachen Entwurfsfall einen dritten Weg
// „Speichern und schließen“. Gespeichert wird über denselben Weg wie „Entwurf speichern“ (ohne das Fenster „Als Entwurf
// gespeichert“); erst danach wird gewechselt. Schlägt das Speichern fehl, bleibt die Seite. Ohne Speicherfunktion
// (abgeschlossen, Leseprobe, offline) sieht die Rückfrage aus wie bisher.
import { test, expect, seed, USERS, login, axe, nav, readDoc, patchDoc } from './helpers.mjs';
import { YEAR, createUser } from '../e2e/seed.mjs';

// Ein fälschlich geöffnetes Fenster „Als Entwurf gespeichert“ soll auffallen, nicht von selbst bestätigt werden
test.use({ draftInfo: 'keep' });
test.beforeEach(async () => { await seed(); });

const ask = (page) => page.getByRole('dialog', { name: 'Bogen schließen?' });
const strengths = (page) => page.getByTestId('sec-strengths').getByRole('textbox', { name: /Fachliche Stärken/ });
const closeButton = (page) => page.getByTestId('form-bar').getByRole('button', { name: 'Schließen', exact: true });
// Merkt, ob das Fenster „Als Entwurf gespeichert“ auch nur kurz erschienen ist (der Wechsel ist eine Navigation ohne Neuladen)
const watchDraftInfo = (page) => page.evaluate(() => {
  window.__draftInfoSeen = false;
  new MutationObserver(() => { if (document.querySelector('[data-testid="draft-info"]')) window.__draftInfoSeen = true; }).observe(document.body, { childList: true, subtree: true });
});
// Rückfrage am Handy (375 px): nichts ragt heraus, Barriere-Prüfung ohne Befund
async function checkDialog(page) {
  await page.setViewportSize({ width: 375, height: 740 });
  const dialog = ask(page);
  await expect(dialog).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  for (const button of await dialog.getByRole('button').all()) {
    const box = await button.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(375);
  }
  expect(await axe(page)).toEqual([]);
}

test('Beurteilung: über die Leiste wechseln, „Speichern und schließen“ speichert den Entwurf und wechselt', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(strengths(page)).toBeVisible({ timeout: 15000 });
  await strengths(page).fill('Langer Beurteilungstext, der nicht verloren gehen darf');
  await expect(page.getByTestId('form-dirty')).toBeVisible();
  await nav(page).getByRole('link', { name: 'Wissen', exact: true }).click();
  const dialog = ask(page);
  await expect(dialog).toBeVisible();
  // drei Wege; rot bleibt allein „Schließen ohne Speichern“; der Fokus steht auf dem sicheren neuen Knopf
  const save = dialog.getByRole('button', { name: 'Speichern und schließen' });
  await expect(save).toBeVisible();
  await expect(save).toBeFocused();
  await expect(dialog.getByRole('button', { name: 'Schließen ohne Speichern' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Weiter bearbeiten' })).toBeVisible();
  // ohne Netz fehlt der Knopf (die Rückfrage sieht dann aus wie bisher), mit Netz ist er wieder da
  await page.context().setOffline(true);
  await expect(dialog.getByTestId('leave-save')).toHaveCount(0);
  await page.context().setOffline(false);
  await expect(save).toBeVisible();
  await checkDialog(page);
  await watchDraftInfo(page);
  await save.click();
  await expect(page).toHaveURL(/\/wissen$/);
  await expect(page.getByText(/Beurteilung für David Muster als Entwurf gespeichert/)).toBeVisible();
  const doc = await readDoc('teamAppraisals/ap-david-draft');
  expect(doc.status).toBe('draft');
  expect(doc.formData.strengths1).toBe('Langer Beurteilungstext, der nicht verloren gehen darf');
  expect(await page.evaluate(() => window.__draftInfoSeen)).toBe(false);
  expect(guard.errors).toEqual([]);
});

test('Beurteilung: Abmelden als Ziel speichert erst, dann geht es zur Anmeldung', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(strengths(page)).toBeVisible({ timeout: 15000 });
  await strengths(page).fill('Vor dem Abmelden gesichert');
  await page.getByRole('button', { name: 'Abmelden' }).filter({ visible: true }).click();
  await expect(ask(page)).toBeVisible();
  await checkDialog(page);
  await ask(page).getByRole('button', { name: 'Speichern und schließen' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  const doc = await readDoc('teamAppraisals/ap-david-draft');
  expect(doc.status).toBe('draft');
  expect(doc.formData.strengths1).toBe('Vor dem Abmelden gesichert');
  expect(guard.errors).toEqual([]);
});

test('Beurteilung: Konflikt beim Speichern zeigt den Konflikt-Dialog, die Seite bleibt mit allen Eingaben', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(strengths(page)).toBeVisible({ timeout: 15000 });
  await strengths(page).fill('Meine Fassung');
  // jemand anderes speichert inzwischen
  await patchDoc('teamAppraisals/ap-david-draft', { lastEditedAt: new Date().toISOString(), lastEditedBy: 'jemand.anderes@niederwiesergroup.com' });
  await closeButton(page).click();
  await expect(ask(page)).toBeVisible();
  await checkDialog(page);
  await ask(page).getByRole('button', { name: 'Speichern und schließen' }).click();
  const conflict = page.getByRole('dialog', { name: 'Inzwischen geändert' });
  await expect(conflict).toBeVisible();
  await expect(ask(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/team\/beurteilung\?/);
  await conflict.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(conflict).toHaveCount(0);
  await expect(strengths(page)).toHaveValue('Meine Fassung');
  await expect(page.getByTestId('form-dirty')).toBeVisible();
  expect((await readDoc('teamAppraisals/ap-david-draft')).formData.strengths1).toBeUndefined();
  expect(guard.errors).toEqual([]);
});

// Meldung, wenn die Wartezeit auf ein laufendes Speichern abläuft (N3: „Entwurf speichern“ ist solange gesperrt, deshalb
// heißt es warten, nicht noch einmal speichern)
const BUSY = 'Noch nicht gespeichert. Deine Eingaben stehen noch im Bogen. Warte, bis das Speichern fertig ist, und versuch es dann noch einmal.';

// N2a: Hängt ein früheres Speichern länger als die Wartezeit (10 s), wird nicht noch einmal gespeichert. Die Rückfrage
// schließt, die Seite bleibt mit allen Eingaben, und eine Meldung sagt, warum und was zu tun ist. Die Uhr des Browsers
// wird dafür vorgespult (keine echten 10 s Wartezeit); Schreibanfragen an den Emulator bleiben dazu unbeantwortet.
test('Beurteilung: hängt ein früheres Speichern, sagt „Speichern und schließen“ nach der Wartezeit, warum die Seite bleibt', async ({ page, guard }) => {
  await page.clock.install();
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(strengths(page)).toBeVisible({ timeout: 15000 });
  await strengths(page).fill('Eingabe während eines hängenden Speicherns');
  await page.route('**/google.firestore.v1.Firestore/Write/**', () => {});
  await page.getByTestId('form-bar').getByRole('button', { name: 'Entwurf speichern' }).click();
  await nav(page).getByRole('link', { name: 'Wissen', exact: true }).click();
  await ask(page).getByRole('button', { name: 'Speichern und schließen' }).click();
  await expect(ask(page).getByTestId('leave-save')).toHaveAttribute('aria-busy', 'true');
  await page.clock.fastForward(11_000);
  await expect(page.getByText(BUSY)).toBeVisible();
  await expect(ask(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/team\/beurteilung\?/);
  await expect(strengths(page)).toHaveValue('Eingabe während eines hängenden Speicherns');
  await expect(page.getByTestId('form-dirty')).toBeVisible();
  expect((await readDoc('teamAppraisals/ap-david-draft')).formData.strengths1).toBeUndefined();
  expect(guard.errors).toEqual([]);
});

// N3: Wählt die Person während der Wartezeit „Weiter bearbeiten“, wartet die Rückfrage nicht mehr auf diesen Lauf. Läuft
// die Zeit danach ab, erscheint keine Meldung, und eine inzwischen wieder geöffnete Rückfrage bleibt offen.
test('Beurteilung: „Weiter bearbeiten“ während der Wartezeit, danach meldet der Zeitablauf nichts', async ({ page, guard }) => {
  await page.clock.install();
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(strengths(page)).toBeVisible({ timeout: 15000 });
  await strengths(page).fill('Eingabe während eines hängenden Speicherns');
  await page.route('**/google.firestore.v1.Firestore/Write/**', () => {});
  await page.getByTestId('form-bar').getByRole('button', { name: 'Entwurf speichern' }).click();
  await nav(page).getByRole('link', { name: 'Wissen', exact: true }).click();
  await ask(page).getByRole('button', { name: 'Speichern und schließen' }).click();
  await expect(ask(page).getByTestId('leave-save')).toHaveAttribute('aria-busy', 'true');
  await ask(page).getByRole('button', { name: 'Weiter bearbeiten' }).click();
  await expect(ask(page)).toHaveCount(0);
  // Merkt, ob die Meldung auch nur kurz erscheint
  await page.evaluate((text) => {
    window.__busySeen = false;
    new MutationObserver(() => { if (document.body.textContent.includes(text)) window.__busySeen = true; }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }, BUSY);
  await page.clock.fastForward(11_000);
  // erneut wechseln wollen: Der alte Lauf ist zu Ende, sobald der Knopf nicht mehr lädt; er schließt die neue Rückfrage nicht
  await nav(page).getByRole('link', { name: 'Wissen', exact: true }).click();
  await expect(ask(page)).toBeVisible();
  await expect(ask(page).getByTestId('leave-save')).not.toHaveAttribute('aria-busy', 'true');
  await expect(ask(page)).toBeVisible();
  expect(await page.evaluate(() => window.__busySeen)).toBe(false);
  await expect(page.getByText(BUSY)).toHaveCount(0);
  await ask(page).getByRole('button', { name: 'Weiter bearbeiten' }).click();
  await expect(page).toHaveURL(/\/team\/beurteilung\?/);
  await expect(strengths(page)).toHaveValue('Eingabe während eines hängenden Speicherns');
  await expect(page.getByTestId('form-dirty')).toBeVisible();
  expect((await readDoc('teamAppraisals/ap-david-draft')).formData.strengths1).toBeUndefined();
  expect(guard.errors).toEqual([]);
});

test('Abgeschlossene Beurteilung (entsperrt und geändert): die Rückfrage hat keinen Speichern-Knopf', async ({ page, guard }) => {
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-clara&jahr=${YEAR}&id=ap-clara-review`);
  await expect(strengths(page)).toBeVisible({ timeout: 15000 });
  await strengths(page).fill('Geändert nach Abschluss');
  await closeButton(page).click();
  const dialog = ask(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId('leave-save')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Weiter bearbeiten' })).toBeFocused();
  await checkDialog(page);
  await dialog.getByRole('button', { name: 'Weiter bearbeiten' }).click();
  await expect(strengths(page)).toHaveValue('Geändert nach Abschluss');
  expect((await readDoc('teamAppraisals/ap-clara-review')).formData.strengths1).toBe('Verhandlungsgeschick');
  expect(guard.errors).toEqual([]);
});

test('Leseprobe: die Rückfrage hat keinen Speichern-Knopf', async ({ page, guard }) => {
  await page.addInitScript(() => window.sessionStorage.setItem('nw_web_readonly', '1'));
  await login(page, USERS.managerA);
  await page.goto(`/team/beurteilung?m=tm-david&jahr=${YEAR}&id=ap-david-draft`);
  await expect(strengths(page)).toBeVisible({ timeout: 15000 });
  await strengths(page).fill('Nur angesehen');
  await closeButton(page).click();
  await expect(ask(page)).toBeVisible();
  await expect(ask(page).getByTestId('leave-save')).toHaveCount(0);
  await checkDialog(page);
  await ask(page).getByRole('button', { name: 'Weiter bearbeiten' }).click();
  expect((await readDoc('teamAppraisals/ap-david-draft')).formData.strengths1).toBeUndefined();
  expect(guard.errors).toEqual([]);
});

test('Selbstreflexion: „Speichern und schließen“ speichert den Entwurf und führt zu „Mein Bereich“', async ({ page, guard }) => {
  const DAVID = { email: 'test.d.muster@niederwiesergroup.com', password: 'Test-1234', name: 'David Muster' };
  await createUser({ ...DAVID, verified: true });
  await patchDoc('teamMembers/tm-david', { email: DAVID.email });
  await login(page, DAVID);
  await page.goto('/ich/selbstreflexion');
  await expect(strengths(page)).toBeVisible({ timeout: 20000 });
  await strengths(page).fill('Planung und Ruhe unter Druck');
  await expect(page.getByTestId('self-state')).toHaveText('Nicht gespeicherte Änderungen');
  await closeButton(page).click();
  await expect(ask(page)).toBeVisible();
  await checkDialog(page);
  await watchDraftInfo(page);
  await ask(page).getByRole('button', { name: 'Speichern und schließen' }).click();
  await expect(page).toHaveURL(/\/ich$/);
  const doc = await readDoc('teamAppraisals/ap-david-self-draft');
  expect(doc.status).toBe('draft');
  expect(doc.formData.strengths1).toBe('Planung und Ruhe unter Druck');
  expect(await page.evaluate(() => window.__draftInfoSeen)).toBe(false);
  expect(guard.errors).toEqual([]);
});
