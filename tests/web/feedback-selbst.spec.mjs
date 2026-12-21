// Neue App, UX U5: Die Antworten aus der Selbstreflexion stehen in der Beurteilung direkt an den Feedback-Fragen (Abschnitt 6).
// Wie in den Abschnitten 2 bis 5 gibt es dafür einen Knopf „Selbstreflexion“, beim Öffnen aus; der Schalter oben schaltet ihn
// mit. Einen Knopf „Vorjahr“ gibt es in Abschnitt 6 nicht. Nur Anzeige: nichts wird übernommen, nichts wird gespeichert.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc } from './helpers.mjs';
import { listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
async function openReview(page) {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-clara"] [data-col="review"]').getByRole('link').click();
  await expect(page).toHaveURL(/id=ap-clara-review$/);
  await expect(page.getByTestId('context-bar')).toBeVisible({ timeout: 15000 });
}
// Testdaten nur hier: Die verknüpfte Selbstreflexion bekommt Antworten zu zwei Feedback-Fragen und zur Work-Life-Balance
async function selfAnswers(extra = {}) {
  const self = await readDoc('teamAppraisals/ap-clara-self');
  await patchDoc('teamAppraisals/ap-clara-self', { formData: { ...self.formData, feedbackQ2: 'Ein gemeinsames Ablagesystem für Angebote', feedbackQ5: 'Die neue Strategie ist mir noch unklar', feedbackQ7: 2, ...extra } });
}
const WLB_2 = '2 – Häufig zu viel: Mehrarbeit oder Erreichbarkeit außerhalb der Arbeitszeit sind eher die Regel.';

test('Feedback-Fragen: Knopf „Selbstreflexion“ in Abschnitt 6, beim Öffnen aus; an zeigt die Antworten unter den richtigen Fragen', async ({ page, guard }) => {
  await selfAnswers();
  const before = await snapshot();
  await openReview(page);
  const sec = page.getByTestId('sec-feedback');
  const q = (key) => sec.locator(`[data-q="${key}"]`);
  // Knopf nur für die Selbstreflexion, beim Öffnen aus; kein Vorjahr
  await expect(sec.getByTestId('hint-self')).toHaveText('Selbstreflexion');
  await expect(sec.getByTestId('hint-self')).toHaveAttribute('aria-pressed', 'false');
  await expect(sec.getByTestId('hint-self')).toHaveAccessibleName('Selbstreflexion: Feedback des Mitarbeiters');
  await expect(sec.getByTestId('hint-prev')).toHaveCount(0);
  for (const id of ['self-feedback', 'self-wlb']) await expect(page.getByTestId(id)).toHaveCount(0);

  // an: jede Antwort unter ihrer Frage, die übrigen Fragen ohne Hinweis
  await sec.getByTestId('hint-self').click();
  await expect(sec.getByTestId('hint-self')).toHaveAttribute('aria-pressed', 'true');
  await expect(q('feedbackQ2')).toContainText('2. Welche Verbesserungsvorschläge hast du');
  await expect(q('feedbackQ2').getByTestId('self-feedback')).toContainText('Antwort aus der Selbstreflexion');
  await expect(q('feedbackQ2').getByTestId('self-feedback')).toContainText('Ein gemeinsames Ablagesystem für Angebote');
  await expect(q('feedbackQ5')).toContainText('5. Wie nimmst du die Änderung der Unternehmensstrategie wahr?');
  await expect(q('feedbackQ5').getByTestId('self-feedback')).toContainText('Die neue Strategie ist mir noch unklar');
  for (const key of ['feedbackQ1', 'feedbackQ3', 'feedbackQ4', 'feedbackQ6']) await expect(q(key).getByTestId('self-feedback')).toHaveCount(0);
  await expect(sec.getByTestId('self-feedback')).toHaveCount(2);
  // Work-Life-Balance als Stufe mit Beschreibung, unter der Skala; die eigene Wahl im Bogen bleibt (Stufe 4)
  await expect(q('feedbackQ7').getByTestId('wlb')).toBeVisible();
  await expect(q('feedbackQ7').getByTestId('self-wlb')).toContainText('Antwort aus der Selbstreflexion');
  await expect(q('feedbackQ7').getByTestId('self-wlb')).toContainText(WLB_2);
  await expect(q('feedbackQ7').getByRole('button', { name: /: 4$/ })).toHaveAttribute('aria-pressed', 'true');
  // nur Anzeige: kein Knopf zum Übernehmen, die Felder bleiben leer
  await expect(sec.getByTestId('self-feedback').getByRole('button')).toHaveCount(0);
  await expect(sec.getByTestId('self-wlb').getByRole('button')).toHaveCount(0);
  await expect(q('feedbackQ2').locator('textarea')).toHaveValue('');
  // die anderen Abschnitte bleiben aus
  for (const id of ['self-goal', 'self-strength', 'self-wish']) await expect(page.getByTestId(id)).toHaveCount(0);
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
  // nicht im Druck
  await page.emulateMedia({ media: 'print' });
  await expect(q('feedbackQ2').getByTestId('self-feedback')).toBeHidden();
  await expect(q('feedbackQ7').getByTestId('self-wlb')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  // wieder aus
  await sec.getByTestId('hint-self').click();
  for (const id of ['self-feedback', 'self-wlb']) await expect(page.getByTestId(id)).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Feedback-Fragen: der Schalter oben schaltet Abschnitt 6 mit und zählt ihn mit', async ({ page, guard }) => {
  await selfAnswers();
  const before = await snapshot();
  await openReview(page);
  const sec = (id) => page.getByTestId(id);
  const bar = page.getByTestId('context-bar');
  const selfAll = bar.getByRole('checkbox', { name: 'Selbstreflexion im Bogen einblenden' });
  await expect(selfAll).not.toBeChecked();
  // alle anderen Abschnitte einzeln an: der Schalter oben ist erst an, wenn auch Abschnitt 6 an ist
  for (const id of ['sec-goals', 'sec-comps', 'sec-strengths', 'sec-career']) await sec(id).getByTestId('hint-self').click();
  await expect(selfAll).not.toBeChecked();
  await sec('sec-feedback').getByTestId('hint-self').click();
  await expect(selfAll).toBeChecked();
  // der Schalter oben blendet alles aus, auch die Antworten an den Feedback-Fragen
  await bar.getByText('Selbstreflexion im Bogen einblenden').click();
  await expect(selfAll).not.toBeChecked();
  await expect(sec('sec-feedback').getByTestId('hint-self')).toHaveAttribute('aria-pressed', 'false');
  for (const id of ['self-feedback', 'self-wlb', 'self-goal', 'self-strength']) await expect(page.getByTestId(id)).toHaveCount(0);
  // und wieder ein
  await bar.getByText('Selbstreflexion im Bogen einblenden').click();
  await expect(selfAll).toBeChecked();
  await expect(sec('sec-feedback').getByTestId('hint-self')).toHaveAttribute('aria-pressed', 'true');
  await expect(sec('sec-feedback').getByTestId('self-feedback')).toHaveCount(2);
  await expect(sec('sec-feedback').getByTestId('self-wlb')).toContainText(WLB_2);
  await expect(page.getByTestId('self-goal')).toBeVisible(); // UX U12: am Ziel statt in einer Liste
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Feedback-Fragen: ohne Antworten in der Selbstreflexion gibt es in Abschnitt 6 keinen Knopf', async ({ page, guard }) => {
  // nur Leerzeichen, keine Stufe und nur das Feedback an die Führungskraft (dazu hat die Beurteilung keine Frage)
  await selfAnswers({ feedbackQ2: '   ', feedbackQ5: '', feedbackQ7: 0, feedbackManager: 'Danke für die Unterstützung' });
  const before = await snapshot();
  await openReview(page);
  await expect(page.getByTestId('sec-goals').getByTestId('hint-self')).toBeVisible();
  await expect(page.getByTestId('sec-feedback').getByTestId('section-tools')).toHaveCount(0);
  // der Schalter oben zählt Abschnitt 6 dann nicht mit
  for (const id of ['sec-goals', 'sec-comps', 'sec-strengths', 'sec-career']) await page.getByTestId(id).getByTestId('hint-self').click();
  await expect(page.getByTestId('context-bar').getByRole('checkbox', { name: 'Selbstreflexion im Bogen einblenden' })).toBeChecked();
  for (const id of ['self-feedback', 'self-wlb']) await expect(page.getByTestId(id)).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Feedback an die Führungskraft: steht am Ende von Abschnitt 6, ohne Schalter, nur Anzeige', async ({ page, guard }) => {
  await selfAnswers({ feedbackManager: 'Danke für die Unterstützung im Projekt' });
  const before = await snapshot();
  await openReview(page);
  const box = page.getByTestId('sec-feedback').getByTestId('self-feedback-manager');
  await expect(box).toBeVisible();
  await expect(box).toContainText('Feedback an die Führungskraft (aus der Selbstreflexion)');
  await expect(box).toContainText('Danke für die Unterstützung im Projekt');
  // steht nach der letzten Frage (Work-Life-Balance), die Fragen bleiben an ihrem Platz
  const order = await page.getByTestId('sec-feedback').evaluate((el) => [...el.querySelectorAll('[data-q], [data-testid="self-feedback-manager"]')].map((n) => n.getAttribute('data-q') || 'fb'))
  expect(order).toEqual(['feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6', 'feedbackQ7', 'fb']);
  // die Antworten zu den Fragen bleiben hinter dem Schalter (aus)
  await expect(page.getByTestId('self-feedback')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Feedback an die Führungskraft: leer oder Selbstreflexion nicht abgeschickt, dann kein Hinweis', async ({ page, guard }) => {
  await selfAnswers({ feedbackManager: '   ' });
  await openReview(page);
  await expect(page.getByTestId('sec-feedback')).toBeVisible();
  await expect(page.getByTestId('self-feedback-manager')).toHaveCount(0);
  const self = await readDoc('teamAppraisals/ap-clara-self');
  await patchDoc('teamAppraisals/ap-clara-self', { status: 'draft', formData: { ...self.formData, feedbackManager: 'Noch nicht abgeschickt' } });
  await page.reload();
  await expect(page.getByTestId('context-bar')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('sec-feedback')).toBeVisible();
  await expect(page.getByTestId('self-feedback-manager')).toHaveCount(0);
  expect(guard.errors).toEqual([]);
});

test.describe('Lesemodus', () => {
  test.use({ readMode: 'keep' });
  test('Feedback-Fragen im Lesemodus: derselbe Knopf, dieselben Antworten wie in den anderen Abschnitten', async ({ page, guard }) => {
    await selfAnswers();
    const before = await snapshot();
    await openReview(page);
    await expect(page.getByTestId('form-edit')).toBeVisible();
    const sec = page.getByTestId('sec-feedback');
    await expect(sec.getByTestId('hint-self')).toHaveAttribute('aria-pressed', 'false');
    await sec.getByTestId('hint-self').click();
    await expect(sec.locator('[data-q="feedbackQ2"]').getByTestId('self-feedback')).toContainText('Ein gemeinsames Ablagesystem für Angebote');
    await expect(sec.locator('[data-q="feedbackQ7"]').getByTestId('self-wlb')).toContainText(WLB_2);
    await expect(page.getByTestId('form-edit')).toBeVisible();
    expect(await axe(page)).toEqual([]);
    expect(await snapshot()).toBe(before);
    expect(guard.errors).toEqual([]);
  });
});
