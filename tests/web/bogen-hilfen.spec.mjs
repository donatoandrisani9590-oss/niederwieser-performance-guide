// Neue App: Hilfen im Beurteilungsbogen. Stufen-Erklärung je Kompetenz, Selbstreflexion daneben, Blick ins Vorjahr.
// Alles nur Anzeige: Beim Ansehen wird nichts geschrieben.
import { test, expect, seed, USERS, nav, login, axe } from './helpers.mjs';
import { YEAR, PREV_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const snapshot = async () => JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
async function openReview(page) {
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-clara"] [data-col="review"]').getByRole('link').click();
  await expect(page).toHaveURL(/id=ap-clara-review$/);
  await expect(page.getByTestId('context-bar')).toBeVisible({ timeout: 15000 });
}

test('Stufen erklärt: Beschreibung beim Überfahren und mit der Tastatur; alle Stufen aufklappen und per Klick wählen', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  const fach = page.locator('[data-comp="fach"]');
  // Überfahren zeigt die Beschreibung der Stufe, ohne etwas zu wählen
  await fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 2' }).hover();
  await expect(fach.getByTestId('level-tip')).toContainText('Verbesserungsbedarf');
  await expect(fach.getByTestId('level-tip')).toContainText('Klick wählt diese Stufe');
  await expect(fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 4' })).toHaveAttribute('aria-pressed', 'true');
  // in mehreren Schritten wegfahren, wie eine echte Maus (die Beschreibung bleibt offen, solange man zu ihr hinüberfährt)
  await page.mouse.move(5, 5, { steps: 8 });
  await expect(fach.getByTestId('level-tip')).toHaveCount(0);
  // Tastatur: Fokus zeigt dieselbe Beschreibung
  await fach.getByTestId('guide-toggle').focus();
  await page.keyboard.press('Tab');
  await expect(fach.getByTestId('level-tip')).toContainText('Erfüllt nicht');
  await page.keyboard.press('Escape');
  await expect(fach.getByTestId('level-tip')).toHaveCount(0);
  // Legende: Selbsteinschätzung und Vorjahr stehen an der Stufenwahl
  await expect(fach.getByTestId('level-legend')).toContainText('Selbsteinschätzung: 4');
  await expect(fach.getByTestId('level-legend')).toContainText('Vorjahr: 4');
  // Alle Stufen vergleichen und eine wählen
  await fach.getByTestId('guide-toggle').click();
  const guide = fach.getByTestId('level-guide');
  await expect(guide).toContainText('Bewertet spezifisches Fachwissen');
  await expect(guide.getByRole('button', { name: 'Stufe 4 wählen' })).toHaveAttribute('aria-pressed', 'true');
  await guide.getByRole('button', { name: 'Stufe 3 wählen' }).click();
  await expect(fach.getByRole('button', { name: 'Stufe für Fachkompetenz & Anwendung: 3' })).toHaveAttribute('aria-pressed', 'true');
  await expect(fach.getByTestId('anchor')).toContainText('Baseline');
  // Leitfaden Produktion zeigt die andere Beschreibung
  await guide.getByRole('button', { name: 'Produktion und Logistik' }).click();
  await expect(guide).not.toContainText('Bewertet spezifisches Fachwissen');
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});

test('Selbstreflexion danebenlegen und Vorjahr je Feld: nur Anzeige, abschaltbar, am Handy ohne Querlauf', async ({ page, guard }) => {
  const before = await snapshot();
  await openReview(page);
  // Selbstreflexion als Leiste daneben; der Bogen bleibt bedienbar
  await page.getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
  const peek = page.getByTestId('self-peek');
  await expect(peek).toContainText('Abgeschickt am');
  await expect(peek).toContainText('Lieferantenbasis erweitern');
  await expect(peek).toContainText('105 %');
  await expect(peek).toContainText('Ich kenne mich gut aus');
  await expect(peek).toContainText('Verhandeln unter Zeitdruck');
  await expect(peek).toContainText('Mehr Verantwortung im Einkauf');
  await page.keyboard.press('Escape');
  await expect(peek).toHaveCount(0);
  // An den Feldern: Selbstsicht und Vorjahr
  await expect(page.getByTestId('self-goals')).toContainText('Lieferantenbasis erweitern: 105 %');
  const strengths = page.getByTestId('sec-strengths');
  await expect(strengths.getByTestId('self-strength')).toContainText('Verhandeln unter Zeitdruck');
  await expect(strengths.getByTestId('self-development')).toContainText('Englisch in Verhandlungen');
  await expect(strengths.getByTestId('last-year').first()).toContainText(`Beurteilung ${PREV_YEAR}`);
  await expect(strengths.getByTestId('last-year').first()).toContainText('Marktkenntnis');
  await expect(strengths.getByTestId('last-measures')).toContainText('Verhandlungstraining');
  await expect(strengths.getByTestId('last-measures')).toContainText('Offen');
  await expect(page.locator('[data-comp="fach"]').getByTestId('last-comp')).toContainText(`Beurteilung ${PREV_YEAR}: Stufe 4`);
  await expect(page.locator('[data-comp="fach"]').getByTestId('last-comp')).toContainText('Kennt die Warengruppen sehr gut');
  await expect(page.getByTestId('sec-career')).toContainText('Projektleitung übernehmen');
  // Abschalten blendet das Vorjahr aus, die Selbstsicht bleibt
  await page.getByTestId('context-bar').getByText(`Vorjahr ${PREV_YEAR} einblenden`).click();
  await expect(page.getByTestId('last-comp')).toHaveCount(0);
  await expect(strengths.getByTestId('last-measures')).toHaveCount(0);
  await expect(strengths.getByTestId('self-strength')).toBeVisible();
  // Handy
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Selbstreflexion danebenlegen' }).click();
  await expect(page.getByTestId('self-peek')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axe(page)).toEqual([]);
  expect(await snapshot()).toBe(before);
  expect(guard.errors).toEqual([]);
});
