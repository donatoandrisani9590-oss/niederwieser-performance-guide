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
  expect(lastCall.model).toBe('claude-sonnet-5-6');
  const sent = JSON.stringify(lastCall.messages);
  expect(sent).toContain('[Person 1]');
  // die KI weiß, in welchem Bogen und Feld der Text steht
  expect(sent).toContain('Bogen: Beurteilung');
  expect(sent).toContain('Feld: ');
  // Tipp zur fehlenden Angabe: steht getrennt vom Vorschlag, mit richtigem Namen, und wird nie mit übernommen
  await expect(card.getByTestId('ki-tip')).toHaveText('Tipp: Welches Beispiel von Clara Beispiel passt dazu?');
  await expect(card).not.toContainText('@@');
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
  // „Rückgängig“ holt den eigenen Text zurück
  await box.getByTestId('ki-undo').click();
  await expect(field).toHaveValue(own);
  await expect(box.getByTestId('ki-undo')).toHaveCount(0);
  // Ton ändern: ein neuer Vorschlag, das Feld bleibt unverändert, bis jemand übernimmt
  await box.getByRole('button', { name: 'Formulierung verbessern' }).first().click();
  await box.getByTestId('ki-tone-shorter').click();
  await expect(box.getByTestId('ki-suggestion-text')).toHaveText('Kürzer: Clara Beispiel liefert pünktlich.');
  await expect(field).toHaveValue(own);
  // in der Datenbank steht nichts Neues außer dem Tageszähler
  expect(await snapshot()).toBe(before);
  const counters = await listDocs('aiUsage');
  expect(counters.length).toBe(1);
  const counter = await readDoc('aiUsage/' + counters[0].name.split('/').pop());
  expect(counter.write).toBe(4);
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
  await expect(copilot.getByRole('checkbox', { name: 'Bogen und frühere Unterlagen mitsenden' })).toBeChecked();
  await expect(panel.getByTestId('ki-privacy')).toContainText('Dein Name und die Namen aus deinem Team werden vor dem Senden durch Platzhalter ersetzt.');
  await copilot.getByRole('button', { name: 'Woran erkenne ich Stufe 3?' }).click();
  await expect(copilot.getByTestId('ki-copilot-answer')).toContainText('Woran misst du den Erfolg?');
  let sent = (await (await request.get(MOCK + '/last')).json()).last;
  expect(sent.model).toBe('claude-sonnet-5-6');
  // der Assistent hat das Handbuch vor sich: Ablauf, Seiten der App und die Kompetenzen mit Verhaltensankern
  const system = JSON.stringify(sent.system);
  expect(system).toContain('Aufgabe: Assistent im Performance Manager');
  expect(system).toContain('Handbuch Performance Manager');
  expect(system).toContain('Jahr abschließen');
  expect(system).toContain('Fachkompetenz & Anwendung');
  expect(system).toContain('90 bis unter 111 %');
  // mit der Frage gehen Rolle, Bogen und die früheren Unterlagen der Person mit: ohne Namen, ohne Kennungen, ohne Bonus
  const asked = JSON.stringify(sent.messages);
  expect(asked).toContain('<kontext>');
  expect(asked).toContain('Rolle: Führungskraft');
  expect(asked).toContain('Unterlagen der Person im geöffneten Bogen aus allen Jahren');
  expect(asked).toContain('Fachliche Stärken: Marktkenntnis');
  expect(asked).toContain('Rahmenverträge neu verhandeln');
  expect(asked).toContain('Kennt die Warengruppen sehr gut');
  expect(asked).not.toContain('Clara');
  expect(asked).not.toContain('Testleiterin');
  expect(asked).not.toContain('tm-clara');
  expect(asked).not.toMatch(/Bonus|plannedBonus/i);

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
  expect(sent.model).toBe('claude-sonnet-5-6');
  const text = JSON.stringify(sent.messages);
  // der Leitfaden kennt auch die Selbstreflexion und frühere Unterlagen, nicht aber den gespeicherten Stand dieses Bogens
  expect(text).toContain('Ich kenne mich gut aus');
  expect(text).not.toContain('## Beurteilung 2026');
  expect(text).not.toContain('Clara');
  expect(text).not.toMatch(/Bonus|plannedBonus/i);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
});

test('Abgleich und Rückmeldung: Selbstreflexion gegen Beurteilung im eigenen Reiter; Daumen speichert nur Zahlen, keine Inhalte', async ({ page, request }) => {
  await kiOn(page);
  await openReview(page);
  const before = await snapshot();
  await page.getByTestId('ki-open').click();
  const panel = page.getByRole('dialog', { name: 'KI-Assistent' });
  await panel.getByRole('group', { name: 'Bereich' }).getByRole('button', { name: 'Abgleich' }).click();
  const compare = panel.getByTestId('ki-compare');
  await compare.getByTestId('ki-compare-start').click();
  const answer = compare.getByTestId('ki-compare-answer');
  await expect(answer.getByRole('heading', { name: 'Deutliche Unterschiede' })).toBeVisible();
  // der Name kam als Platzhalter in Stücken zurück und steht wieder richtig da
  await expect(answer).toContainText('Fachkompetenz: Clara Beispiel sieht Stufe 4, die Führungskraft Stufe 3.');
  const sent = (await (await request.get(MOCK + '/last')).json()).last;
  expect(sent.stream).toBe(true);
  expect(JSON.stringify(sent.system)).toContain('Aufgabe: Abgleich');
  const asked = JSON.stringify(sent.messages);
  expect(asked).toContain('Entwurf der Beurteilung (Sicht der Führungskraft)');
  expect(asked).toContain('Selbstreflexion (Sicht der Person)');
  expect(asked).toContain('Ich kenne mich gut aus');
  expect(asked).not.toContain('Clara');
  expect(asked).not.toMatch(/Bonus|plannedBonus/i);
  // Rückmeldung: Daumen runter fragt nach dem Grund; gespeichert werden nur Funktion, Sprache, Daumen, Grund, Zeit
  await answer.getByTestId('ki-vote-down').click();
  await answer.getByTestId('ki-vote-language').click();
  await expect(answer.getByTestId('ki-vote-thanks')).toHaveText('Danke für die Rückmeldung.');
  await expect.poll(async () => (await listDocs('kiFeedback')).length).toBe(1);
  const fb = await readDoc('kiFeedback/' + (await listDocs('kiFeedback'))[0].name.split('/').pop());
  expect(Object.keys(fb).sort()).toEqual(['at', 'lang', 'mode', 'reason', 'vote']);
  expect([fb.mode, fb.vote, fb.reason, fb.lang]).toEqual(['compare', 'down', 'language', 'de']);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('form-dirty')).toHaveCount(0);
  expect(await snapshot()).toBe(before);
});

test('Zielvereinbarung: SMART-Prüfung stellt Rückfragen und schlägt eine Formulierung vor; das Ziel ändert sich erst mit „Übernehmen“', async ({ page, request }) => {
  await kiOn(page);
  await login(page, USERS.managerA);
  await nav(page).getByRole('link', { name: 'Mein Team' }).click();
  await page.getByTestId('team-table').locator('tr[data-member="tm-clara"] [data-col="goals"]').getByRole('link').first().click();
  const rows = page.getByTestId('goal-rows');
  await expect(rows).toBeVisible({ timeout: 15000 });
  const first = rows.locator('li').first();
  const name = first.getByLabel('Ziel', { exact: true });
  if (!(await name.inputValue())) await name.fill('Lieferantenquote verbessern');
  const value = await name.inputValue();
  await first.getByRole('button', { name: 'Ziel 1 mit KI auf SMART prüfen' }).click();
  const card = first.getByTestId('ki-smart-answer');
  await expect(card).toContainText('Terminiert: Bis wann soll es erreicht sein?');
  await expect(card).not.toContainText('@@');
  await expect(card).not.toContainText('**');
  await expect(card.getByTestId('ki-goal-draft')).toContainText('Lieferantenquote bis 30.09.2027 auf ___ % steigern');
  await expect(card.getByTestId('ki-goal-draft')).toContainText('Die Stellen „___“ füllst du selbst aus.');
  await expect(name).toHaveValue(value);
  // der ganze Bogen geht als Hintergrund mit, ohne Namen und ohne Bonus
  const sent = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(sent).toContain('Ziel-Karte: ja');
  expect(sent).toContain('Bogen: Zielvereinbarung');
  expect(sent).not.toContain('Clara');
  expect(sent).not.toMatch(/Bonus|plannedBonus/i);
  await card.getByTestId('ki-goal-apply').click();
  await expect(name).toHaveValue('Lieferantenquote bis 30.09.2027 auf ___ % steigern');
  await expect(first.getByLabel('Messgröße oder Zielwert', { exact: true })).toHaveValue('Quote aus dem Monatsbericht');
  await first.getByTestId('ki-undo').click();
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
  // ohne Bogen gehen die eigenen Unterlagen mit (hier gibt es keine); ausgeschaltet geht nur noch Rolle und Verlauf mit
  expect(JSON.stringify(sent.messages)).toContain('Meine Unterlagen aus allen Jahren');
  expect(JSON.stringify(sent.messages)).toContain('Es gibt keine Unterlagen.');
  await panel.getByText('Meine Unterlagen mitsenden').click();
  await expect(panel.getByRole('checkbox', { name: 'Meine Unterlagen mitsenden' })).not.toBeChecked();
  await panel.getByLabel('Deine Frage').fill('Und was ist WAS?');
  await page.keyboard.press('Enter');
  await expect(panel.getByTestId('ki-chat-answer')).toHaveCount(1);
  const second = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(second).toContain('Rolle: Führungskraft');
  expect(second).not.toContain('Meine Unterlagen aus allen Jahren');
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});

test('Team-Wissen: die KI weiß, wer fragt und wer zum Team gehört; wird jemand genannt, gehen dessen Unterlagen mit, Namen bleiben ersetzt', async ({ page, request }) => {
  // Wunsch des Auftraggebers vom 03.12.2026
  const before = await snapshot();
  await kiOn(page);
  await login(page, USERS.managerA);
  await page.getByTestId('ki-nav').filter({ visible: true }).click();
  const panel = page.getByRole('dialog', { name: 'KI-Assistent' });
  await panel.getByLabel('Deine Frage').fill('Wer gehört zu meinem Team?');
  await panel.getByRole('button', { name: 'Fragen', exact: true }).click();
  await expect(panel.getByTestId('ki-copilot-answer')).toBeVisible();
  const first = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(first).toContain('Angemeldet ist');
  expect(first).toContain('Mein Team (4 Mitarbeiter, eigene und mit mir geteilte)');
  expect(first).toContain('(Teamleiter Produktion)');
  expect(first).not.toContain('Unterlagen von');
  // Namen des Teams und der eigene Name gehen nie im Klartext hinaus
  for (const name of ['Clara Beispiel', 'David Muster', 'Emil Probe', 'Frieda Geteilt', 'Anna Testleiterin']) expect(first).not.toContain(name);
  await panel.getByLabel('Deine Frage').fill('Welche Stärken stehen in der Beurteilung von Clara Beispiel?');
  await page.keyboard.press('Enter');
  await expect(panel.getByTestId('ki-chat-answer')).toHaveCount(1);
  const second = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(second).toMatch(/Unterlagen von \[Person \d+\] \(Sachbearbeiterin Einkauf\) aus allen Jahren/);
  expect(second).toContain('Beurteilung');
  expect(second).not.toContain('Clara Beispiel');
  // gelesen wird nur; keine Unterlage ändert sich
  expect(await snapshot()).toBe(before);
});

test('Die KI kennt den Stand: Knopf auf jeder Seite, „Das steht bei dir an“, offene Schritte und nächster Schritt gehen als Kontext mit', async ({ page, request }) => {
  // Wunsch des Auftraggebers vom 03.12.2026: Führungskräfte mit wenig Zeit fragen die KI, was zu tun ist
  const before = await snapshot();
  await kiOn(page);
  await login(page, USERS.managerA);
  const launch = page.getByTestId('ki-launch');
  await expect(launch).toBeVisible({ timeout: 15000 });
  await expect(launch).toHaveAccessibleName('KI-Assistent');
  await page.goto('/team');
  await expect(launch).toBeVisible({ timeout: 15000 }); // auf jeder Seite
  await launch.click();
  const panel = page.getByRole('dialog', { name: 'KI-Assistent' });
  await expect(launch).toHaveCount(0);
  const todo = panel.getByTestId('ki-todo');
  await expect(todo).toContainText('Das steht bei dir an', { timeout: 15000 });
  await expect(todo.getByRole('link').first()).toBeVisible();
  // N2b: dieselben Ziele wie „Jetzt dran“ auf der Startseite: die passend gefilterte Team-Liste, nie die ungefilterte
  await expect(todo.getByRole('link', { name: /1 Selbstreflexion fehlt noch/ })).toHaveAttribute('href', '/team?filter=waiting');
  // N3: Die eigene Selbstreflexion steht zugleich mit dem Team-Schritt „Selbstreflexion“ da. Die Eindeutigkeit der
  // React-Schlüssel selbst prüft der Test nicht (der Produktions-Build warnt bei doppelten Schlüsseln nicht).
  await expect(todo.getByRole('link', { name: /Deine Selbstreflexion/ })).toHaveAttribute('href', '/ich/selbstreflexion');
  const hrefs = await todo.getByRole('link').evaluateAll((links) => links.map((l) => l.getAttribute('href')));
  expect(hrefs.filter((h) => h.startsWith('/team?filter=mine')).length).toBeGreaterThan(0);
  for (const h of hrefs) expect(['/ich/selbstreflexion', '/team?filter=waiting', '/team?filter=mine']).toContain(h);
  await panel.getByTestId('ki-ask-next').click();
  await expect(panel.getByTestId('ki-chat-me')).toHaveText('Was muss ich als Nächstes tun?');
  await expect(panel.getByTestId('ki-copilot-answer')).toBeVisible();
  const sent = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(sent).toContain('Stand heute im Geschäftsjahr');
  expect(sent).toContain('Mein Team: 4 Personen');
  expect(sent).toMatch(/\[Person \d+\]: Selbstreflexion (offen|Entwurf|abgeschlossen|als PDF vorhanden); Beurteilung /);
  expect(sent).toContain('Nächster Schritt: ');
  expect(sent).toContain('Hinweis für die Antwort');
  for (const name of ['Clara Beispiel', 'David Muster', 'Emil Probe', 'Frieda Geteilt', 'Anna Testleiterin']) expect(sent).not.toContain(name);
  // Folgefragen zum Anklicken halten das Gespräch in Gang
  await expect(panel.getByTestId('ki-follow').getByRole('button')).toHaveCount(2);
  // ausgeschaltet geht auch der Stand nicht mit
  await panel.getByText('Meine Unterlagen mitsenden').click();
  await panel.getByTestId('ki-follow').getByRole('button', { name: 'Wo klicke ich dafür?' }).click();
  await expect(panel.getByTestId('ki-chat-answer')).toHaveCount(1);
  expect(JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages)).not.toContain('Stand heute im Geschäftsjahr');
  // gelesen wird nur; keine Unterlage ändert sich
  expect(await snapshot()).toBe(before);
});

test('Chat-Fenster: sperrt die Seite nicht, lässt sich verschieben, aus- und einblenden; der Verlauf bleibt und geht bei Nachfragen mit', async ({ page, request }) => {
  await kiOn(page);
  await openReview(page);
  const before = await snapshot();
  await page.getByTestId('ki-open').click();
  const win = page.getByTestId('ki-window');
  await expect(win).toBeVisible();
  // kein Schleier, die Seite bleibt bedienbar: Der Bogen lässt sich bei offenem Fenster weiter ausfüllen
  await expect(win).not.toHaveAttribute('aria-modal', 'true');
  await strengths(page).fill('Geschrieben, während das Fenster offen ist.');
  await expect(strengths(page)).toHaveValue('Geschrieben, während das Fenster offen ist.');
  // erste Frage mit Enter, Antwort als Sprechblase
  await win.getByLabel('Deine Frage').fill('Was bedeutet Baseline?');
  await page.keyboard.press('Enter');
  await expect(win.getByTestId('ki-chat-me')).toHaveText('Was bedeutet Baseline?');
  await expect(win.getByTestId('ki-copilot-answer')).toBeVisible();
  // verschieben an der Kopfzeile: Das Fenster folgt dem Zeiger und bleibt ganz im sichtbaren Bereich
  const start = await win.boundingBox();
  const grip = await win.getByTestId('ki-drag').boundingBox();
  await page.mouse.move(grip.x + 60, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(300, 200, { steps: 8 });
  await page.mouse.up();
  const moved = await win.boundingBox();
  expect(Math.abs(moved.x - start.x)).toBeGreaterThan(200);
  expect(moved.x).toBeLessThan(300);
  await page.mouse.move(grip.x + 60 - (start.x - moved.x), moved.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(-500, -500, { steps: 5 });
  await page.mouse.up();
  const edge = await win.boundingBox();
  expect(edge.x).toBeGreaterThanOrEqual(0);
  expect(edge.y).toBeGreaterThanOrEqual(0);
  // mit Pfeiltasten verschieben
  await win.getByTestId('ki-move').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  const keyed = await win.boundingBox();
  expect(keyed.x).toBe(edge.x + 16);
  expect(keyed.y).toBe(edge.y + 16);
  // ausblenden: Fenster weg, kleiner Knopf zum Einblenden; Verlauf und Platz bleiben
  await win.getByRole('button', { name: 'Ausblenden' }).click();
  await expect(win).toBeHidden();
  await page.getByRole('button', { name: 'KI-Assistent einblenden' }).click();
  await expect(win).toBeVisible();
  await expect(win.getByTestId('ki-chat-me')).toHaveText('Was bedeutet Baseline?');
  expect(await win.boundingBox()).toEqual(keyed);
  // Nachfrage: der bisherige Verlauf geht als Kontext mit, weiterhin ohne Namen
  await win.getByLabel('Deine Frage').fill('Und wie bei Clara Beispiel?');
  await win.getByTestId('ki-chat-send').click();
  await expect(win.getByTestId('ki-chat-me')).toHaveCount(2);
  await expect(win.getByTestId('ki-chat-answer')).toHaveCount(1);
  await expect(win.getByTestId('ki-copilot-answer')).toHaveCount(1);
  const sent = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(sent).toContain('Bisheriger Verlauf');
  expect(sent).toContain('Was bedeutet Baseline?');
  expect(sent).not.toContain('Clara');
  // neues Gespräch leert den Verlauf; danach gibt es ausgeblendet keinen Knopf mehr
  await win.getByRole('button', { name: 'Neues Gespräch' }).click();
  await expect(win.getByTestId('ki-chat-me')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(win).toBeHidden();
  await expect(page.getByTestId('ki-show')).toHaveCount(0);
  // der Knopf im Bogen blendet wieder ein und beim zweiten Klick aus
  await page.getByTestId('ki-open').click();
  await expect(win).toBeVisible();
  await page.getByTestId('ki-open').click();
  await expect(win).toBeHidden();
  expect(await snapshot()).toBe(before);
});

test('Chat-Fenster am Handy: Blatt am unteren Rand über die ganze Breite, ausblendbar', async ({ page }) => {
  await kiOn(page);
  await openReview(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId('ki-open').click();
  const win = page.getByTestId('ki-window');
  await expect(win).toBeVisible();
  const box = await win.boundingBox();
  expect(box.x).toBe(0);
  expect(box.width).toBe(390);
  expect(Math.round(box.y + box.height)).toBe(844);
  await win.getByRole('button', { name: 'Ausblenden' }).click();
  await expect(win).toBeHidden();
});

test('Gesprächstermin über die KI: Hinweis beim Öffnen, Vorschlag als Karte, gespeichert wird erst mit dem Klick und nur der Termin', async ({ page, request }) => {
  // Wunsch des Auftraggebers vom 03.12.2026
  await kiOn(page);
  await login(page, USERS.managerA);
  await page.getByTestId('ki-nav').filter({ visible: true }).click();
  const panel = page.getByRole('dialog', { name: 'KI-Assistent' });
  // Empfehlung beim Öffnen: füllt nur das Eingabefeld, sendet nichts
  await panel.getByTestId('ki-termin-hint').click();
  await expect(panel.getByLabel('Deine Frage')).toHaveValue(/Trag einen Gesprächstermin ein/);
  expect((await (await request.get(MOCK + '/last')).json()).count).toBe(0);
  const before = await readDoc('teamMembers/tm-david');
  const others = JSON.stringify([await readDoc('teamMembers/tm-clara'), await listDocs('teamAppraisals')]);
  await panel.getByLabel('Deine Frage').fill('TERMINTEST mit David Muster am 14.01.2027 um 10:30 Uhr');
  await page.keyboard.press('Enter');
  const answer = panel.getByTestId('ki-copilot-answer');
  await expect(answer.getByTestId('ki-termin-what')).toContainText('David Muster');
  await expect(answer.getByTestId('ki-termin-what')).toContainText('14.01.2027');
  // die Marke der KI ist nicht zu sehen; die KI kennt das heutige Datum, aber keinen Namen im Klartext
  await expect(answer).not.toContainText('@@');
  const sent = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(sent).toContain('Heute: ');
  expect(sent).not.toContain('David Muster');
  // bis zum Klick ist nichts gespeichert
  expect((await readDoc('teamMembers/tm-david')).scheduledAt ?? null).toBe(before.scheduledAt ?? null);
  await answer.getByTestId('ki-termin-save').click();
  await expect(answer.getByTestId('ki-termin-saved')).toBeVisible();
  const after = await readDoc('teamMembers/tm-david');
  expect(new Date(after.scheduledAt).getTime()).toBe(await page.evaluate(() => new Date(2027, 0, 14, 10, 30).getTime()));
  expect([after.scheduledSource, after.scheduledByName]).toEqual(['manual', 'Anna Testleiterin']);
  // sonst ändert sich am Eintrag nichts, und keine andere Unterlage
  const strip = ({ scheduledAt, scheduledSource, scheduledByName, ...rest }) => rest;
  expect(strip(after)).toEqual(strip(before));
  expect(JSON.stringify([await readDoc('teamMembers/tm-clara'), await listDocs('teamAppraisals')])).toBe(others);
  // der Termin steht in der Team-Übersicht
  await page.goto('/team');
  await expect(page.getByTestId('team-table').locator('tr[data-member="tm-david"]')).toContainText('14.01.', { timeout: 15000 });
});

test('Antwort im Chat: Schritte und Fettes sauber gesetzt, Verweis nur auf eigene Seiten, passende Anschlussfragen, kopieren ohne Zeichen', async ({ page, request, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await kiOn(page);
  await login(page, USERS.managerA);
  await page.getByTestId('ki-nav').filter({ visible: true }).click();
  const panel = page.getByRole('dialog', { name: 'KI-Assistent' });
  await panel.getByLabel('Deine Frage').fill('SEITENTEST Wie lade ich ein?');
  await page.keyboard.press('Enter');
  const answer = panel.getByTestId('ki-copilot-answer');
  await expect(answer.locator('ol > li')).toHaveCount(2);
  await expect(answer.locator('strong').first()).toHaveText('Mein Team');
  await expect(answer).not.toContainText('**');
  await expect(answer).not.toContainText('@@');
  // die KI nannte auch eine HR-Seite: Für eine Führungskraft entsteht daraus kein Verweis
  await expect(answer.getByTestId('ki-pages').getByRole('link')).toHaveCount(1);
  await expect(answer.getByRole('link', { name: 'Mein Team öffnen' })).toHaveAttribute('href', '/team');
  const sent = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(sent).toContain('Seiten für diese Person');
  expect(sent).toContain('/team = Mein Team');
  expect(sent).not.toContain('/hr/');
  await expect(panel.getByTestId('ki-follow').getByRole('button')).toHaveText(['Wer fehlt noch?', 'Was schreibe ich in die Einladung?']);
  await answer.getByTestId('ki-copy').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('So lädst du dein Team ein:\n1. Öffne Mein Team.\n2. Klick bei der Person auf Aktionen.');
  await answer.getByRole('link', { name: 'Mein Team öffnen' }).click();
  await expect(page).toHaveURL(/\/team$/);
  // das Gespräch bleibt beim Seitenwechsel stehen; der Verweis auf die Seite, auf der man schon ist, fällt weg
  await expect(panel.getByTestId('ki-chat-me')).toHaveCount(1);
  await expect(answer.getByTestId('ki-pages')).toHaveCount(0);
});

test('Anhalten und noch einmal versuchen: Der Anfang bleibt stehen, eine Ablehnung lässt sich neu stellen, danach geht es normal weiter', async ({ page, request }) => {
  await kiOn(page);
  await login(page, USERS.managerA);
  await page.getByTestId('ki-nav').filter({ visible: true }).click();
  const panel = page.getByRole('dialog', { name: 'KI-Assistent' });
  await panel.getByLabel('Deine Frage').fill('LANGSAM bitte');
  await page.keyboard.press('Enter');
  await expect(panel.getByText('Erster Satz')).toBeVisible();
  await panel.getByTestId('ki-chat-stop').click();
  await expect(panel.getByTestId('ki-stopped')).toHaveText('Angehalten.');
  await expect(panel.getByTestId('ki-copilot-answer')).toContainText('Erster Satz');
  await expect(panel.getByTestId('ki-chat-send')).toBeVisible();
  const before = (await (await request.get(MOCK + '/last')).json()).count;
  await panel.getByLabel('Deine Frage').fill('ABLEHNEN');
  await page.keyboard.press('Enter');
  await expect(panel.getByTestId('ki-error')).toContainText('Dazu kann die KI nichts vorschlagen.');
  await panel.getByTestId('ki-retry').click();
  await expect.poll(async () => (await (await request.get(MOCK + '/last')).json()).count).toBe(before + 2);
  await expect(panel.getByTestId('ki-error')).toHaveCount(1);
  await expect(panel.getByTestId('ki-chat-me')).toHaveCount(2); // die Frage steht nicht doppelt da
  // die abgelehnte Frage geht nicht als Verlauf mit: Die nächste Frage wird normal beantwortet
  await panel.getByLabel('Deine Frage').fill('Was bedeutet Baseline?');
  await page.keyboard.press('Enter');
  await expect(panel.getByTestId('ki-copilot-answer')).toContainText('Woran misst du den Erfolg?');
  const history = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(history).toContain('LANGSAM bitte');
  expect(history).not.toContain('ABLEHNEN');
  // „Neues Gespräch“ während einer laufenden Antwort: Es kommt nichts mehr nach
  await panel.getByLabel('Deine Frage').fill('LANGSAM noch einmal');
  await page.keyboard.press('Enter');
  await expect(panel.getByTestId('ki-chat-stop')).toBeVisible();
  await panel.getByRole('button', { name: 'Neues Gespräch' }).click();
  await expect(panel.getByTestId('ki-chat-send')).toBeVisible();
  await page.waitForTimeout(800);
  await expect(panel.getByTestId('ki-chat-me')).toHaveCount(0);
  await expect(panel.getByTestId('ki-copilot-answer')).toHaveCount(0);
  await expect(panel.getByTestId('ki-stopped')).toHaveCount(0);
});

test('Großes Fenster: umschaltbar, bleibt ganz im Bild und wird gemerkt; am Handy gibt es den Knopf nicht', async ({ page }) => {
  await kiOn(page);
  await login(page, USERS.managerA);
  await page.getByTestId('ki-nav').filter({ visible: true }).click();
  const win = page.getByTestId('ki-window');
  await expect(win).toBeVisible();
  const inView = async () => { const b = await win.boundingBox(), v = page.viewportSize(); return b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width && b.y + b.height <= v.height; };
  const small = await win.boundingBox();
  expect(small.width).toBe(440);
  expect(await inView()).toBe(true);
  await win.getByRole('button', { name: 'Fenster vergrößern' }).click();
  await expect.poll(async () => (await win.boundingBox()).width).toBe(680);
  expect(await inView()).toBe(true);
  await page.reload();
  await page.getByTestId('ki-nav').filter({ visible: true }).click();
  await expect.poll(async () => (await win.boundingBox()).width).toBe(680);
  await win.getByRole('button', { name: 'Fenster verkleinern' }).click();
  await expect.poll(async () => (await win.boundingBox()).width).toBe(440);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(win.getByTestId('ki-wide')).toBeHidden();
});

test('Selbstreflexion: Der Assistent kennt den offenen Bogen; abgeschaltet geht nichts daraus mit', async ({ page, request }) => {
  await kiOn(page);
  await login(page, USERS.managerA);
  await page.goto('/ich/selbstreflexion');
  const box = page.getByTestId('sec-strengths');
  await expect(box).toBeVisible({ timeout: 15000 });
  await box.locator('textarea').first().fill('Ich habe das Lager neu organisiert.');
  await page.getByTestId('ki-launch').click();
  const panel = page.getByRole('dialog', { name: 'KI-Assistent' });
  await panel.getByRole('button', { name: 'Was gehört in eine gute Selbstreflexion?' }).click();
  await expect(panel.getByTestId('ki-copilot-answer')).toBeVisible();
  const first = JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages);
  expect(first).toContain('Bogen: Selbstreflexion');
  expect(first).toContain('Ich habe das Lager neu organisiert.');
  expect(first).not.toMatch(/Anna Testleiterin|Bonus|test\.fk\.anna/i);
  await panel.getByText('Bogen und frühere Unterlagen mitsenden').click();
  await panel.getByLabel('Deine Frage').fill('Und jetzt?');
  await page.keyboard.press('Enter');
  await expect(panel.getByTestId('ki-chat-answer')).toHaveCount(1);
  expect(JSON.stringify((await (await request.get(MOCK + '/last')).json()).last.messages)).not.toContain('Lager neu organisiert');
});
