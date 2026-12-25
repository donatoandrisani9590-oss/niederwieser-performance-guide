// Neue App, Etappe 2: Aktionen der Team-Übersicht. Geschrieben werden dieselben Felder wie in der bisherigen App.
import { test, expect, seed, USERS, nav, login, axe, readDoc, patchDoc, openOldApp, oldMemberRow } from './helpers.mjs';
import { YEAR, PREV_YEAR, NEXT_YEAR, listDocs } from '../e2e/seed.mjs';

test.beforeEach(async () => { await seed(); });

const row = (page, id) => page.getByTestId('team-table').locator(`tr[data-member="${id}"]`);
const menu = async (page, id, name, item) => {
  await row(page, id).getByRole('button', { name: `Aktionen für ${name}` }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
};
async function openTeam(page, user) {
  await login(page, user);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await expect(page.getByTestId('team-table')).toBeVisible({ timeout: 15000 });
}

test('Mitarbeiter anlegen: erscheint sofort, mit Zugangscode und Eigentümer; die bisherige App zeigt ihn auch', async ({ page, browser, guard }) => {
  await openTeam(page, USERS.managerA);
  const before = (await listDocs('teamMembers')).length;
  await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Hinzufügen' })).toBeDisabled();
  await dialog.locator('#add-name').fill('Greta Neu');
  await dialog.locator('#add-pos').fill('Planerin');
  await dialog.locator('#add-email').fill('greta');
  await expect(dialog.getByRole('status')).toHaveText('Das ist keine gültige E-Mail-Adresse.');
  await expect(dialog.getByRole('button', { name: 'Hinzufügen' })).toBeDisabled();
  await dialog.locator('#add-email').fill('Greta.Neu@niederwiesergroup.com');
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(5);
  const docs = await listDocs('teamMembers');
  expect(docs).toHaveLength(before + 1);
  const id = docs.map((d) => d.name.split('/').pop()).find((x) => !x.startsWith('tm-'));
  const greta = await readDoc('teamMembers/' + id);
  const anna = (await readDoc('teamMembers/tm-clara')).userId;
  expect([greta.name, greta.position, greta.email, greta.userId, greta.ownerEmail, greta.department, greta.invitedAt, greta.lastReminderAt]).toEqual(['Greta Neu', 'Planerin', 'greta.neu@niederwiesergroup.com', anna, USERS.managerA.email, '', null, null]);
  expect(greta.accessCode).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  await expect(row(page, id).locator('[data-col="next"]')).toContainText('Selbstreflexion anfordern');

  const old = await openOldApp(browser, USERS.managerA);
  await expect(old.getByText('5 Mitarbeiter')).toBeVisible();
  await expect(oldMemberRow(old, 'Greta Neu')).toBeVisible();
  await old.context().close();
  expect(guard.errors).toEqual([]);
});

test('Termin planen und löschen; „Gespräch geführt“ je Jahr, ohne den Haken eines anderen Jahres zu verlieren', async ({ page }) => {
  await openTeam(page, USERS.managerA);
  // David: kein Termin, Gespräch offen
  await expect(row(page, 'tm-david').locator('[data-col="meeting"]')).toHaveText('Offen');
  await menu(page, 'tm-david', 'David Muster', 'Termin planen');
  await page.getByRole('dialog').getByLabel('Datum und Uhrzeit').fill(`${YEAR}-12-05T14:30`);
  await page.getByRole('dialog').getByRole('button', { name: 'Termin speichern' }).click();
  await expect(row(page, 'tm-david').locator('[data-col="meeting"]')).toHaveText(`Termin 05.12.${YEAR}`);
  // Die Oberfläche zeigt eine Änderung sofort; auf dem Server steht sie einen Augenblick später
  await expect.poll(async () => (await readDoc('teamMembers/tm-david')).scheduledSource).toBe('manual');
  let david = await readDoc('teamMembers/tm-david');
  expect([david.scheduledSource, david.scheduledByName, new Date(david.scheduledAt).getFullYear()]).toEqual(['manual', 'Anna Testleiterin', Number(YEAR)]);

  await menu(page, 'tm-david', 'David Muster', 'Gespräch geführt');
  await expect(row(page, 'tm-david').locator('[data-col="meeting"]')).toHaveText('Geführt');
  await expect.poll(async () => (await readDoc('teamMembers/tm-david')).meetingDone).toBe(true);
  david = await readDoc('teamMembers/tm-david');
  expect([david.meetingDone, david.meetingDoneByName, david.meetingsByYear[YEAR].reviewDone, typeof david.meetingsByYear[YEAR].reviewDoneAt]).toEqual([true, 'Anna Testleiterin', true, 'string']);

  // Termin löschen nimmt den Haken nicht mit
  await menu(page, 'tm-david', 'David Muster', 'Termin ändern');
  await page.getByRole('dialog').getByRole('button', { name: 'Termin löschen' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Termin gelöscht' })).toBeVisible();
  david = await readDoc('teamMembers/tm-david');
  expect([david.scheduledAt, david.scheduledSource, david.meetingDone]).toEqual([null, null, true]);
  await expect(row(page, 'tm-david').locator('[data-col="meeting"]')).toHaveText('Geführt');

  // Clara hat ihren Haken für das laufende Jahr nur in den alten Feldern. Ein Haken im Vorjahr darf ihn nicht kosten.
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: PREV_YEAR }).click();
  await expect(row(page, 'tm-clara').locator('[data-col="meeting"]')).toHaveText('Offen');
  await menu(page, 'tm-clara', 'Clara Beispiel', 'Gespräch geführt');
  await expect(row(page, 'tm-clara').locator('[data-col="meeting"]')).toHaveText('Geführt');
  await expect.poll(async () => !!(await readDoc('teamMembers/tm-clara')).meetingsByYear).toBe(true);
  const clara = await readDoc('teamMembers/tm-clara');
  expect([clara.meetingsByYear[PREV_YEAR].reviewDone, clara.meetingsByYear[YEAR].reviewDone, clara.meetingsByYear[YEAR].reviewDoneAt.slice(0, 10)]).toEqual([true, true, `${YEAR}-11-20`]);
  await page.getByRole('group', { name: 'Jahr' }).getByRole('button', { name: YEAR }).click();
  await expect(row(page, 'tm-clara').locator('[data-col="meeting"]')).toHaveText('Geführt');
});

// U11 (Entscheidung des Auftraggebers vom 04.12.2026): Die Gesprächs-Plakette öffnet die drei Gesprächseinträge aus
// „Aktionen“ direkt in der Zeile (gleiche Texte, Reihenfolge, Schreibwege und Meldungen). Ist das Gespräch der nächste
// Schritt, steht dort der Knopf „Gespräch führen“ (eigene testid next-meeting; next-step bleibt der Link in einen Bogen),
// und das Chevron an der Plakette entfällt. „Aktionen“ bleibt vollständig (die Tests oben und unten).
test('Gespräch direkt in der Zeile: Plakette und „Gespräch führen“ öffnen Termin und Vermerk, auch am Handy', async ({ page, guard }) => {
  await openTeam(page, USERS.managerA);
  const cell = (id) => row(page, id).locator('[data-col="meeting"]');
  const items = page.getByRole('menu').getByRole('menuitem');
  // David: Gespräch offen, dran ist die Beurteilung. Die Plakette ist ein Menüknopf mit Chevron, sein Name nennt den sichtbaren Stand
  const david = cell('tm-david').getByRole('button', { name: 'Gespräch: David Muster – Offen' });
  await expect(david).toHaveAttribute('aria-haspopup', 'menu');
  await expect(david.locator('svg')).toHaveCount(1);
  await expect(cell('tm-david')).toHaveText('Offen');
  await david.click();
  await expect(david).toHaveAttribute('aria-expanded', 'true');
  await expect(items).toHaveText(['Termin planen', 'Gespräch geführt', 'Zielgespräch geführt']);
  await expect(page.getByRole('menuitem', { name: 'Termin planen', exact: true })).toBeFocused();
  expect(await axe(page)).toEqual([]);
  await page.getByRole('menuitem', { name: 'Termin planen', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Datum und Uhrzeit').fill(`${YEAR}-12-05T14:30`);
  await page.getByRole('dialog').getByRole('button', { name: 'Termin speichern' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Termin für David Muster gespeichert' })).toBeVisible();
  await expect(cell('tm-david')).toHaveText(`Termin 05.12.${YEAR}`);
  await expect(cell('tm-david').getByRole('button', { name: `Gespräch: David Muster – Termin 05.12.${YEAR}` })).toBeVisible();
  await expect.poll(async () => (await readDoc('teamMembers/tm-david')).scheduledSource).toBe('manual');
  const d = await readDoc('teamMembers/tm-david');
  expect([d.scheduledByName, new Date(d.scheduledAt).getFullYear(), !!d.meetingDone]).toEqual(['Anna Testleiterin', Number(YEAR), false]);

  // Frieda (geteilt): Das Gespräch ist der nächste Schritt. Dort steht der Knopf, die Plakette bleibt anklickbar, ohne Chevron
  const frieda = row(page, 'tm-frieda');
  const next = frieda.getByTestId('next-meeting');
  await expect(next).toHaveText('Gespräch führen');
  await expect(frieda.getByTestId('next-step')).toHaveCount(0);
  await expect(cell('tm-frieda').getByRole('button', { name: 'Gespräch: Frieda Geteilt – Offen' }).locator('svg')).toHaveCount(0);
  await next.click();
  await expect(next).toHaveAttribute('aria-expanded', 'true');
  await expect(items).toHaveText(['Termin planen', 'Gespräch geführt', 'Zielgespräch geführt']);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('menuitem', { name: 'Gespräch geführt', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: `Gespräch ${YEAR} mit Frieda Geteilt als geführt vermerkt` })).toBeVisible();
  await expect(cell('tm-frieda')).toHaveText('Geführt');
  await expect.poll(async () => (await readDoc('teamMembers/tm-frieda')).meetingDone).toBe(true);
  const f = await readDoc('teamMembers/tm-frieda');
  expect([f.meetingDoneByName, f.meetingsByYear[YEAR].reviewDone]).toEqual(['Anna Testleiterin', true]);
  // Danach ist die Zielvereinbarung dran (wieder ein Link in den Bogen); der Fokus geht nicht verloren, er steht auf der Plakette
  await expect(frieda.getByTestId('next-meeting')).toHaveCount(0);
  await expect(frieda.getByTestId('next-step')).toHaveText(`Ziele für ${NEXT_YEAR} vereinbaren`);
  const done = cell('tm-frieda').getByRole('button', { name: 'Gespräch: Frieda Geteilt – Geführt' });
  await expect(done).toBeFocused();
  await expect(done.locator('svg')).toHaveCount(2); // Haken der Plakette und Chevron

  // Handy: dieselben Knöpfe in der Karte, ohne Überlauf
  await page.setViewportSize({ width: 390, height: 844 });
  const card = page.getByTestId('team-cards').locator('li[data-member="tm-david"]');
  await card.getByRole('button', { name: `Gespräch: David Muster – Termin 05.12.${YEAR}` }).click();
  await expect(items).toHaveText(['Termin ändern', 'Gespräch geführt', 'Zielgespräch geführt']);
  expect(await axe(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(card.getByRole('button', { name: `Gespräch: David Muster – Termin 05.12.${YEAR}` })).toBeFocused();
  expect(guard.errors).toEqual([]);
});

// N2b: Am Handy sind die Gesprächs-Plakette und der Knopf im „Nächster Schritt“ Tippflächen von mindestens 44 px Höhe wie
// die übrigen Knöpfe; die Plakette steht darin mittig, die Zeilen der Karte bleiben bündig. Am Rechner unverändert.
test('Handy: Gesprächs-Plakette und nächster Schritt sind 44 px hohe Tippflächen, am Rechner bleibt alles, wie es war', async ({ page, guard }) => {
  await openTeam(page, USERS.managerA);
  const height = async (loc) => { await expect(loc).toBeVisible(); return Math.round((await loc.boundingBox()).height); };
  const mid = (b) => b.y + b.height / 2;
  // Rechner: Tabelle wie bisher (Plakette so hoch wie ihr Inhalt, Knöpfe mindestens 32 px, Zeilenmenü 28 px). Gemessen wird
  // die Mindesthöhe: In der schmalen Spalte bricht „Beurteilung abschließen“ um, der Knopf wird dann von selbst höher.
  const minHeight = (loc) => loc.evaluate((el) => getComputedStyle(el).minHeight);
  const meeting = (id) => row(page, id).locator('[data-col="meeting"]').getByRole('button');
  expect(await height(meeting('tm-david'))).toBeLessThan(32);
  expect(await minHeight(meeting('tm-david'))).not.toBe('44px');
  expect(await height(row(page, 'tm-david').getByTestId('next-step'))).toBeGreaterThanOrEqual(32);
  expect(await minHeight(row(page, 'tm-david').getByTestId('next-step'))).toBe('32px');
  expect(await minHeight(row(page, 'tm-frieda').getByTestId('next-meeting'))).toBe('32px');
  expect(await height(row(page, 'tm-david').getByRole('button', { name: 'Aktionen für David Muster' }))).toBe(28);
  // N3: Plaketten-Links (Selbstreflexion, Beurteilung, Zielvereinbarung) und „Beurteilung schon beginnen“ am Rechner wie bisher
  const cellLinks = (scope) => [
    scope('tm-clara').getByRole('link', { name: /^Selbstreflexion: Clara Beispiel/ }),
    scope('tm-clara').getByRole('link', { name: /^Beurteilung: Clara Beispiel/ }),
    scope('tm-clara').getByRole('link', { name: /^Ziele für .*: Clara Beispiel/ }),
    scope('tm-emil').getByTestId('next-early'),
  ];
  for (const target of cellLinks((id) => row(page, id))) { await expect(target).toBeVisible(); expect(await minHeight(target)).not.toBe('44px'); }

  // Handy: dieselben Ziele in der Karte, jeweils mindestens 44 px hoch
  await page.setViewportSize({ width: 390, height: 844 });
  const card = (id) => page.getByTestId('team-cards').locator(`li[data-member="${id}"]`);
  // N3: auch die Plaketten-Links der Zeilen und „Beurteilung schon beginnen“; die Zeilen der Karte überlappen sich nicht
  for (const target of cellLinks(card)) expect(await height(target)).toBeGreaterThanOrEqual(44);
  const claraRows = await card('tm-clara').locator('dl > div').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }));
  for (let i = 1; i < claraRows.length; i++) expect(claraRows[i].top).toBeGreaterThanOrEqual(claraRows[i - 1].bottom);
  const david = card('tm-david').getByRole('button', { name: 'Gespräch: David Muster – Offen' });
  const frieda = card('tm-frieda').getByRole('button', { name: 'Gespräch: Frieda Geteilt – Offen' }); // ohne Chevron
  for (const target of [david, frieda, card('tm-david').getByTestId('next-step'), card('tm-frieda').getByTestId('next-meeting')]) expect(await height(target)).toBeGreaterThanOrEqual(44);
  // Maß statt Bild: Plakette mittig im Knopf, Beschriftung „Gespräch“ auf derselben Höhe, keine Zeile überlappt die nächste
  const box = await david.boundingBox();
  expect(Math.abs(mid((await david.locator(':scope > *').first().boundingBox())) - mid(box))).toBeLessThanOrEqual(1);
  const rows = card('tm-david').locator('dl > div');
  const label = rows.filter({ has: page.getByText('Gespräch', { exact: true }) }).locator('dt');
  expect(Math.abs(mid(await label.boundingBox()) - mid(box))).toBeLessThanOrEqual(1);
  const boxes = await rows.evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }));
  expect(boxes).toHaveLength(5);
  for (let i = 1; i < boxes.length; i++) expect(boxes[i].top).toBeGreaterThanOrEqual(boxes[i - 1].bottom);
  const cardBox = await card('tm-david').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(cardBox.x);
  expect(box.x + box.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect(await axe(page)).toEqual([]);
  // Die Tippfläche öffnet weiter das Gesprächs-Menü
  await david.click();
  await expect(page.getByRole('menu').getByRole('menuitem')).toHaveText(['Termin planen', 'Gespräch geführt', 'Zielgespräch geführt']);
  await page.keyboard.press('Escape');
  expect(guard.errors).toEqual([]);
});

// U29: Die Karten stehen bis 767 px (auch Handy quer). Dort sind die Links und Knöpfe der Stände, der Name und „Geteilt
// mit …“ mindestens 44 px hoch; „Aktionen“ steht mittig auf der Höhe des Namens (der Knopf selbst ist erst unter 640 px
// 44 px hoch, darüber wie am Rechner). Die Tabelle am Rechner bleibt, wie sie war.
test('Handy quer: bis 767 px sind die Stände der Karte, Name und „Geteilt mit“ 44 px hoch; am Rechner unverändert', async ({ page, guard }) => {
  await patchDoc('teamMembers/tm-david', { sharedWith: [USERS.managerB.email] }); // synthetisch: David ist mit Bernd geteilt
  await openTeam(page, USERS.managerA);
  const height = async (loc) => { await expect(loc).toBeVisible(); return Math.round((await loc.boundingBox()).height); };
  const minHeight = (loc) => loc.evaluate((el) => getComputedStyle(el).minHeight);
  const mid = (b) => b.y + b.height / 2;
  const targets = (scope) => [
    scope('tm-clara').getByRole('link', { name: /^Selbstreflexion: Clara Beispiel/ }),
    scope('tm-clara').getByRole('link', { name: /^Beurteilung: Clara Beispiel/ }),
    scope('tm-clara').getByRole('link', { name: /^Ziele für .*: Clara Beispiel/ }),
    scope('tm-emil').getByTestId('next-early'),
    scope('tm-david').getByTestId('next-step'),
    scope('tm-frieda').getByTestId('next-meeting'),
    scope('tm-david').getByRole('button', { name: /^Gespräch: David Muster/ }),
    scope('tm-david').getByTestId('person-link'),
    scope('tm-david').getByTestId('shared-with'),
  ];

  // Rechner (1280 px): keine 44-px-Mindesthöhe in der Tabelle; Plaketten-Link, Name und „Geteilt mit“ bleiben niedriger
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const target of targets((id) => row(page, id))) { await expect(target).toBeVisible(); expect(await minHeight(target)).not.toBe('44px'); }
  expect(await height(row(page, 'tm-david').getByRole('link', { name: /^Beurteilung: David Muster/ }))).toBeLessThan(44);
  expect(await height(row(page, 'tm-david').getByTestId('person-link'))).toBeLessThan(44);
  expect(await height(row(page, 'tm-david').getByTestId('shared-with'))).toBeLessThan(44);

  // Handy quer (700 px) und hochkant (390 px): diese Tippflächen der Karte mindestens 44 px hoch, Kopfzeile bündig
  const card = (id) => page.getByTestId('team-cards').locator(`li[data-member="${id}"]`);
  for (const width of [700, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByTestId('team-table')).toBeHidden();
    for (const target of targets(card)) expect(await height(target), `${width} px`).toBeGreaterThanOrEqual(44);
    for (const id of ['tm-clara', 'tm-david']) {
      const name = await card(id).getByTestId('person-link').boundingBox();
      const actions = await card(id).getByRole('button', { name: /^Aktionen für / }).boundingBox();
      expect(Math.abs(mid(name) - mid(actions)), `${width} px`).toBeLessThanOrEqual(1);
    }
    // „Geteilt mit“ überlappt weder den Namen noch die Zeilen darunter
    const nameBox = await card('tm-david').getByTestId('person-link').boundingBox();
    const sharedBox = await card('tm-david').getByTestId('shared-with').boundingBox();
    expect(sharedBox.y).toBeGreaterThanOrEqual(nameBox.y + nameBox.height);
    expect((await card('tm-david').locator('dl').boundingBox()).y).toBeGreaterThanOrEqual(sharedBox.y + sharedBox.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect(await axe(page)).toEqual([]);
  }
  // Die größeren Flächen führen weiter dorthin, wohin sie vorher führten
  await card('tm-david').getByTestId('shared-with').click();
  await expect(page.getByRole('dialog', { name: 'David Muster ist geteilt mit' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await card('tm-david').getByTestId('person-link').click();
  await expect(page).toHaveURL(/\/team\/akte\?m=tm-david$/);
  expect(guard.errors).toEqual([]);
});

test('E-Mail ergänzen und Beurteilung freigeben: die Person sieht genau die freigegebene Fassung; zurücknehmen blendet sie aus', async ({ page }) => {
  await patchDoc('teamMembers/tm-clara', { email: '' });
  await openTeam(page, USERS.managerA);
  // ohne Adresse ist die Freigabe gesperrt und sagt warum
  await row(page, 'tm-clara').getByRole('button', { name: 'Aktionen für Clara Beispiel' }).click();
  await expect(page.getByRole('menuitem', { name: 'Beurteilung freigeben' })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('menuitem', { name: 'E-Mail ergänzen' }).click();
  await page.getByRole('dialog').getByLabel('E-Mail-Adresse').fill('Test.C.Beispiel@niederwiesergroup.com');
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'E-Mail für Clara Beispiel gespeichert' })).toBeVisible();
  expect((await readDoc('teamMembers/tm-clara')).email).toBe('test.c.beispiel@niederwiesergroup.com');

  await menu(page, 'tm-clara', 'Clara Beispiel', 'Beurteilung freigeben');
  await expect(page.getByRole('dialog')).toContainText('schreibgeschützte Fassung');
  await page.getByRole('dialog').getByRole('button', { name: 'Freigeben' }).click();
  await expect(row(page, 'tm-clara').locator('[data-col="review"]')).toContainText('Freigegeben');
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-clara-review')).sharedWithEmployee).toBe(true);
  const shared = await readDoc('teamAppraisals/ap-clara-review');
  expect([shared.sharedWithEmployee, shared.sharedEmployeeEmail, shared.sharedWithEmployeeBy, shared.sharedSnapshot.gpsScore, shared.sharedSnapshot.versionHistory, shared.sharedSnapshot.id, shared.gpsScore])
    .toEqual([true, 'test.c.beispiel@niederwiesergroup.com', USERS.managerA.email, 3.9, undefined, undefined, 3.9]);
  await expect.poll(async () => (await listDocs('auditLog')).map((d) => d.fields.action?.stringValue).sort()).toEqual(['member_email_added', 'share_with_employee']);

  // Entwurf: Freigabe gesperrt
  await row(page, 'tm-david').getByRole('button', { name: 'Aktionen für David Muster' }).click();
  await expect(page.getByRole('menuitem', { name: 'Beurteilung freigeben' })).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Escape');

  await menu(page, 'tm-clara', 'Clara Beispiel', 'Freigabe zurücknehmen');
  await page.getByRole('dialog').getByRole('button', { name: 'Freigabe zurücknehmen' }).click();
  await expect(row(page, 'tm-clara').locator('[data-col="review"]')).not.toContainText('Freigegeben');
  await expect.poll(async () => (await readDoc('teamAppraisals/ap-clara-review')).sharedWithEmployee).toBe(false);
  const revoked = await readDoc('teamAppraisals/ap-clara-review');
  expect([revoked.sharedWithEmployee, typeof revoked.sharedRevokedAt, revoked.sharedSnapshot.gpsScore]).toEqual([false, 'string', 3.9]);
});

test('Geteilte Mitarbeiterin: keine Freigabe durch die zweite Führungskraft; Handy zeigt das Menü in der Karte', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, USERS.managerA);
  await page.goto('/team');
  const card = page.getByTestId('team-cards').locator('li[data-member="tm-frieda"]');
  await card.getByRole('button', { name: 'Aktionen für Frieda Geteilt' }).click();
  await expect(page.getByRole('menuitem', { name: 'Termin planen' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Beurteilung freigeben' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

// U18a (Entscheidung des Auftraggebers vom 04.12.2026): Das Zeilenmenü hängt als Portal am Ende der Seite. Solange es
// offen ist, bleibt die zugehörige Zeile (Tabelle) bzw. Karte (Handy) im Ton NW-Blau 6 % markiert, geschlossen ist sie neutral.
const bgOf = (loc) => loc.evaluate((el) => getComputedStyle(el).backgroundColor);
const BLUE_06 = 'rgb(242, 243, 248)'; // --color-nw-blue-06
const CLEAR = 'rgba(0, 0, 0, 0)';
const WHITE = 'rgb(255, 255, 255)';
test('Offenes Zeilenmenü: Zeile und Karte bleiben markiert, bis das Menü schließt', async ({ page, guard }) => {
  await openTeam(page, USERS.managerA);
  const david = row(page, 'tm-david');
  const trigger = david.getByRole('button', { name: 'Aktionen für David Muster' });
  await expect.poll(() => bgOf(david)).toBe(CLEAR);
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.move(0, 0); // kein Hover über der Zeile: die Markierung kommt allein vom offenen Menü
  await expect(page.getByRole('menuitem', { name: 'Termin planen', exact: true })).toBeVisible();
  await expect.poll(() => bgOf(david)).toBe(BLUE_06);
  await expect.poll(() => bgOf(row(page, 'tm-emil'))).toBe(CLEAR);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect.poll(() => bgOf(david)).toBe(CLEAR);

  // Handy: dieselbe Markierung an der Karte
  await page.setViewportSize({ width: 390, height: 844 });
  const card = (id) => page.getByTestId('team-cards').locator(`li[data-member="${id}"]`);
  const cardTrigger = card('tm-david').getByRole('button', { name: 'Aktionen für David Muster' });
  await expect.poll(() => bgOf(card('tm-david'))).toBe(WHITE);
  await cardTrigger.click();
  await expect(cardTrigger).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(() => bgOf(card('tm-david'))).toBe(BLUE_06);
  await expect.poll(() => bgOf(card('tm-emil'))).toBe(WHITE);
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect.poll(() => bgOf(card('tm-david'))).toBe(WHITE);
  expect(guard.errors).toEqual([]);
});

// U18c (Entscheidung des Auftraggebers vom 04.12.2026): Am Tablet rollt die Team-Tabelle seitlich. Der Name bleibt links
// stehen und trägt dabei den Ton seiner Zeile: beim Überfahren dieselbe Mischung wie die Zeile (60 % NW-Blau 6 % auf
// Weiß, nur deckend), bei offenem Zeilenmenü NW-Blau 6 % wie die Zeile (U18a), sonst Weiß.
const rgbOf = (loc) => loc.evaluate((el) => {
  const c = getComputedStyle(el).backgroundColor;
  const n = (c.match(/[\d.]+/g) || []).map(Number);
  return c.startsWith('color(srgb') ? n.slice(0, 3).map((v) => v * 255) : n.slice(0, 3);
});
test('Tablet: Name bleibt beim seitlichen Rollen stehen und trägt den Ton seiner Zeile (Überfahren, offenes Menü)', async ({ page, guard }) => {
  await openTeam(page, USERS.managerA);
  await page.setViewportSize({ width: 768, height: 1024 });
  const hull = page.getByTestId('team-table').locator('xpath=..');
  await expect(hull).toHaveAttribute('data-pin', '');
  await expect(hull).toHaveAttribute('data-edge-end', ''); // am Tablet breiter als die Hülle
  await hull.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }));
  await expect(hull).toHaveAttribute('data-edge-start', '');
  const david = row(page, 'tm-david');
  const name = david.locator('th');
  await expect(name).toContainText('David Muster');
  await expect(david).toHaveAttribute('data-row-hover'); // N2b: der Ton beim Überfahren hängt an diesem Merkmal, nicht am Klassennamen
  const x0 = (await hull.boundingBox()).x;
  expect(Math.round((await name.boundingBox()).x)).toBe(Math.round(x0));
  await expect.poll(() => bgOf(name)).toBe(WHITE);
  expect(await axe(page)).toEqual([]);

  // Überfahren: Zeile durchscheinend, angeheftete Zelle deckend im selben Ton
  await david.locator('td[data-col="next"]').hover();
  await expect.poll(() => bgOf(david)).not.toBe(CLEAR);
  const mixed = [242, 243, 248].map((c) => 0.6 * c + 0.4 * 255);
  await expect.poll(async () => (await rgbOf(name)).every((v, i) => Math.abs(v - mixed[i]) < 0.6)).toBe(true);
  await expect.poll(() => bgOf(row(page, 'tm-emil').locator('th'))).toBe(WHITE);
  await page.mouse.move(0, 0);
  await expect.poll(() => bgOf(name)).toBe(WHITE);

  // Offenes Zeilenmenü: Zeile und angeheftete Zelle in NW-Blau 6 %, die Nachbarzeile bleibt weiß
  const trigger = david.getByRole('button', { name: 'Aktionen für David Muster' });
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.move(0, 0);
  await expect.poll(() => bgOf(david)).toBe(BLUE_06);
  await expect.poll(() => bgOf(name)).toBe(BLUE_06);
  await expect.poll(() => bgOf(row(page, 'tm-emil').locator('th'))).toBe(WHITE);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect.poll(() => bgOf(name)).toBe(WHITE);
  expect(guard.errors).toEqual([]);
});

test('Mit einer zweiten Führungskraft teilen und das Teilen beenden; die geteilte Führungskraft kann sich nur selbst austragen', async ({ page }) => {
  await openTeam(page, USERS.managerA);
  await menu(page, 'tm-emil', 'Emil Probe', 'Mit Führungskraft teilen');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('E-Mail-Adresse der Führungskraft').fill('Test.FK.Bernd@niederwiesergroup.com');
  await dialog.getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'ist jetzt mit test.fk.bernd@niederwiesergroup.com geteilt' })).toBeVisible();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([USERS.managerB.email]);
  // Frieda ist mit Anna geteilt: Die Teilen-Liste gehört Friedas Führungskraft, Anna kann sie nicht ändern
  await row(page, 'tm-frieda').getByRole('button', { name: 'Aktionen für Frieda Geteilt' }).click();
  await expect(page.getByRole('menuitem', { name: 'Termin planen' })).toBeVisible();
  // geändert am 29.11.2026 (Vorgabe des Auftraggebers): Austragen ist möglich, teilen und entfernen weiterhin nicht
  // Text angepasst am 07.12.2026 (Auftrag des Auftraggebers): „Teilen mit mir beenden“ statt „Aus meiner Ansicht entfernen“;
  // dieser Eintrag ist der einzige mit „teilen“, den die geteilte Führungskraft sehen darf
  await expect(page.getByRole('menuitem', { name: 'Teilen mit mir beenden' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: /^(?!Teilen mit mir beenden$).*(teilen|Mitarbeiter entfernen)/i })).toHaveCount(0);
  await page.keyboard.press('Escape');
  // Anna beendet das Teilen von Emil wieder und teilt erneut
  await menu(page, 'tm-emil', 'Emil Probe', 'Mit Führungskraft teilen');
  await page.getByRole('dialog').getByRole('button', { name: `Teilen mit ${USERS.managerB.email} beenden` }).click();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([]);
  // Klick-Prüfung 19.12.2026: das × schließt das Fenster nicht mehr, weiter im offenen Fenster
  await page.getByRole('dialog').getByLabel('E-Mail-Adresse der Führungskraft').fill(USERS.managerB.email);
  await page.getByRole('dialog').getByRole('button', { name: 'Teilen', exact: true }).click();
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([USERS.managerB.email]);

  // Bernd sieht Emil jetzt als geteilt
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await openTeam(page, USERS.managerB);
  await expect(row(page, 'tm-emil').locator('th')).toContainText('Geteilt');
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(2);

  // Bernd trägt sich selbst aus: nur seine Adresse verlässt die Teilen-Liste, sonst ändert sich nichts
  const before = await readDoc('teamMembers/tm-emil');
  await menu(page, 'tm-emil', 'Emil Probe', 'Teilen mit mir beenden');
  await page.getByRole('dialog').getByRole('button', { name: 'Teilen beenden', exact: true }).click();
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(1);
  await expect.poll(async () => (await readDoc('teamMembers/tm-emil')).sharedWith).toEqual([]);
  expect(await readDoc('teamMembers/tm-emil')).toEqual({ ...before, sharedWith: [] });
});

// Direkt gegen die Regeln, mit dem Anmelde-Token der geteilten Führungskraft (ohne Oberfläche)
test('Regeln: Die geteilte Führungskraft kann nur sich selbst austragen, sonst nichts an der Teilen-Liste ändern', async () => {
  const signIn = await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: USERS.managerA.email, password: USERS.managerA.password, returnSecureToken: true }) })).json();
  const str = (v) => ({ stringValue: v });
  const write = async (fields) => (await fetch(`http://127.0.0.1:8080/v1/projects/performance-manager-b0967/databases/(default)/documents/teamMembers/tm-frieda?${Object.keys(fields).map((k) => 'updateMask.fieldPaths=' + k).join('&')}`,
    { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + signIn.idToken }, body: JSON.stringify({ fields }) })).status;
  const list = (...mails) => ({ arrayValue: { values: mails.map(str) } });
  const before = await readDoc('teamMembers/tm-frieda'); // gehört Bernd, geteilt mit Anna
  expect(before.sharedWith).toEqual([USERS.managerA.email]);
  expect(await write({ sharedWith: list(USERS.managerA.email, 'fremd@niederwiesergroup.com') })).toBe(403); // niemanden dazuholen
  expect(await write({ sharedWith: list('fremd@niederwiesergroup.com') })).toBe(403); // nicht austauschen
  expect(await write({ sharedWith: list(), name: str('Umbenannt') })).toBe(403); // nichts nebenbei ändern
  expect(await write({ sharedWith: list(), userId: str(signIn.localId) })).toBe(403); // nicht übernehmen
  expect(await readDoc('teamMembers/tm-frieda')).toEqual(before);
  expect(await write({ sharedWith: list() })).toBe(200); // sich selbst austragen
  expect(await readDoc('teamMembers/tm-frieda')).toEqual({ ...before, sharedWith: [] });
  expect(await write({ sharedWith: list(USERS.managerA.email) })).toBe(403); // und nicht wieder eintragen
});

test('Mitarbeiter entfernen: Name eintippen, Sicherungsdatei, erst Papierkorb, dann löschen; fremde Unterlagen bleiben', async ({ page }) => {
  await openTeam(page, USERS.managerA);
  const docsBefore = (await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop());
  const davids = docsBefore.filter((id) => id.startsWith('ap-david'));
  expect(davids.length).toBeGreaterThan(2);
  await menu(page, 'tm-david', 'David Muster', 'Mitarbeiter entfernen');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(`David Muster und alle ${davids.length} Unterlagen`);
  await expect(dialog.getByRole('button', { name: 'In den Papierkorb' })).toBeDisabled();
  await dialog.getByLabel(/Zum Bestätigen den Namen eintippen/).fill('David');
  await expect(dialog.getByRole('button', { name: 'In den Papierkorb' })).toBeDisabled();
  await dialog.getByLabel(/Zum Bestätigen den Namen eintippen/).fill('david muster');
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'In den Papierkorb' }).click();
  expect((await download).suggestedFilename()).toMatch(/^Sicherung_David_Muster_\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.getByRole('status').filter({ hasText: 'David Muster ist im Papierkorb' })).toBeVisible();
  await expect(page.getByTestId('team-table').locator('tbody tr')).toHaveCount(3);

  await expect.poll(async () => await readDoc('teamMembers/tm-david')).toBeNull();
  const after = (await listDocs('teamAppraisals')).map((d) => d.name.split('/').pop());
  expect(after.filter((id) => id.startsWith('ap-david'))).toEqual([]);
  expect(after.length).toBe(docsBefore.length - davids.length); // nichts anderes ist verschwunden
  const trash = await listDocs('trash');
  expect(trash).toHaveLength(1);
  const head = await readDoc('trash/' + trash[0].name.split('/').pop());
  expect([head.kind, head.status, head.memberId, head.memberName, head.appraisalCount, head.member.name, head.member.accessCode, head.deletedBy, head.restoredAt])
    .toEqual(['teamMember', 'complete', 'tm-david', 'David Muster', davids.length, 'David Muster', 'CODE-tm-david', USERS.managerA.email, null]);
  const items = (await listDocs(`trash/${trash[0].name.split('/').pop()}/items`)).map((d) => d.name.split('/').pop()).sort();
  expect(items).toEqual(davids.slice().sort());
  void PREV_YEAR;
});

test('Mitarbeiter anlegen: Bei gleichem Namen (auch umgedreht) steht ein Hinweis, „Trotzdem hinzufügen“ legt beim ersten Klick an', async ({ page }) => {
  await openTeam(page, USERS.managerA);
  const before = (await listDocs('teamMembers')).length;
  await page.getByRole('button', { name: 'Mitarbeiter hinzufügen' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('#add-name').fill('Beispiel  clara');
  await dialog.locator('#add-pos').fill('Einkauf');
  await expect(dialog.getByTestId('add-twin')).toContainText('In deinem Team gibt es schon „Clara Beispiel“');
  // Entscheidung vom 20.12.2026: Der Hinweis steht schon da, der erste Klick auf „Trotzdem hinzufügen“ legt an.
  // Vorher bestätigte der erste Klick nur, sichtbar geschah nichts.
  await dialog.getByRole('button', { name: 'Trotzdem hinzufügen' }).click();
  await expect.poll(async () => (await listDocs('teamMembers')).length).toBe(before + 1);
  await expect(dialog).toBeHidden();
  expect((await listDocs('teamMembers')).length).toBe(before + 1);
});

test('Sammel-Einladung: je Person ein fertiger Entwurf in Outlook mit persönlichem Link; nichts wird geschrieben', async ({ page }) => {
  const before = JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')]);
  await openTeam(page, USERS.managerA);
  // Nur Emil hat noch nichts begonnen (Clara abgeschickt, David im Entwurf, Frieda gehört Bernd)
  await page.getByTestId('bulk-invite-open').click();
  const dialog = page.getByRole('dialog', { name: 'Einladungen zur Selbstreflexion' });
  const rows = dialog.getByTestId('bulk-invite-list').locator('li');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Emil Probe');
  await expect(rows.first()).toContainText('tm-emil@test.local');
  await expect(dialog.getByRole('status')).toHaveText('0 von 1 geöffnet');
  expect(await axe(page)).toEqual([]);
  await page.context().route('https://outlook.office.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>Outlook</title>' }));
  const popup = page.waitForEvent('popup');
  await rows.first().getByRole('button', { name: 'In Outlook öffnen für Emil Probe' }).click();
  const draft = new URL((await popup).url());
  expect([draft.origin + draft.pathname, draft.searchParams.get('to'), draft.searchParams.get('subject')]).toEqual(['https://outlook.office.com/mail/deeplink/compose', 'tm-emil@test.local', 'Vorbereitung Jahresgespräch – Selbstreflexion']);
  expect(draft.searchParams.get('body')).toContain('/s?accessCode=CODE-tm-emil');
  await expect(rows.first().getByTestId('bulk-opened')).toHaveText('Geöffnet');
  await expect(dialog.getByRole('status')).toHaveText('1 von 1 geöffnet');
  await dialog.getByRole('button', { name: 'Schließen', exact: true }).last().click();
  expect(JSON.stringify([await listDocs('teamMembers'), await listDocs('teamAppraisals')])).toBe(before);

  // Bernd: Frieda hat ihre Beurteilung schon, niemand ist einzuladen, der Knopf fehlt
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  await openTeam(page, USERS.managerB);
  await expect(page.getByTestId('bulk-invite-open')).toHaveCount(0);
});
