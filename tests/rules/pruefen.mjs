// Sicherheitsprüfung der Firestore-Regeln gegen den Emulator (nur Testdaten, nie Produktivdaten).
// Aufruf: npm run rules:aktuell   bzw.   npm run rules:vorschlag   bzw.   npm run rules:1c   bzw.   npm run rules:2
// Versucht gezielt, was erlaubt bzw. verboten sein soll, und vergleicht mit der Erwartung für den Vorschlag.
// Exit-Code 1, wenn der Vorschlag eine Erwartung verfehlt. Für die aktuellen Regeln wird nur berichtet.
import { seed, USERS, PROJECT, createUser } from '../e2e/seed.mjs';

const FS = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const which = process.argv[2] || 'vorschlag';

const token = async (u) => {
  const r = await fetch(`${AUTH}/accounts:signInWithPassword?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: u.email, password: u.password, returnSecureToken: true }) });
  return (await r.json()).idToken;
};
const anonToken = async () => {
  const r = await fetch(`${AUTH}/accounts:signUp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
  return (await r.json()).idToken;
};
const val = (v) => Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: String(v) };
const fields = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)])) });
const call = async (tok, method, path, body, mask) => {
  const q = mask ? '?' + mask.map((m) => 'updateMask.fieldPaths=' + encodeURIComponent(m)).join('&') : '';
  const r = await fetch(`${FS}/${path}${q}`, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: body ? JSON.stringify(body) : undefined });
  return r.ok;
};

const ids = await seed();
// Jemand registriert sich selbst mit einer Adresse, die früher in der HR-Liste der Regeln stand
const signUp = async (email) => {
  const r = await fetch(`${AUTH}/accounts:signUp?key=fake-api-key`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'Irgendwas-1234', returnSecureToken: true }) });
  return (await r.json()).idToken;
};
const fremdHr = await signUp('hr@niederwiesergroup.com');
// Irgendjemand registriert sich mit einer beliebigen Adresse (die App prüft weder Domain noch E-Mail-Bestätigung)
const fremd = await signUp('irgendwer@example.org');
const t = { anon: await anonToken(), a: await token(USERS.managerA), b: await token(USERS.managerB), hr: await token(USERS.hr) };

// Teilen beenden (tm-frieda gehört Bernd): HR stellt die Teilen-Liste her, dann der Versuch, danach wieder der Ausgangsstand
const DRITTE = 'test.fk.dritte@niederwiesergroup.com';
const share = (tok, list, extra = {}) => call(tok, 'PATCH', 'teamMembers/tm-frieda', fields({ sharedWith: list, ...extra }), ['sharedWith', ...Object.keys(extra)]);
const leave = (tok, before, after, extra) => async () => {
  if (!(await share(t.hr, before))) throw new Error('Teilen-Liste nicht vorbereitet');
  const ok = await share(tok, after, extra);
  if (!(await share(t.hr, [USERS.managerA.email]))) throw new Error('Teilen-Liste nicht zurückgesetzt');
  return ok;
};

// [Beschreibung, erwartet im Vorschlag (true = erlaubt), Aufruf]
const checks = [
  ['Mitarbeiter-Link (anonym) liest Gehaltsdaten', false, () => call(t.anon, 'GET', 'salaryReviewData/current')],
  ['Mitarbeiter-Link (anonym) gibt sich Gehalts-Zugriff', false, () => call(t.anon, 'PATCH', 'salaryReviewAccess/hacker', fields({ email: 'x@y.z', role: 'executive' }))],
  ['Mitarbeiter-Link (anonym) löscht eine Beurteilung', false, () => call(t.anon, 'DELETE', 'teamAppraisals/ap-clara-review')],
  ['Mitarbeiter-Link (anonym) legt eine Beurteilung an', false, () => call(t.anon, 'PATCH', 'teamAppraisals/fake-review', fields({ type: 'review', employeeId: 'tm-clara', status: 'completed' }))],
  ['Mitarbeiter-Link (anonym) legt eine Selbstreflexion an', true, () => call(t.anon, 'PATCH', 'teamAppraisals/self-neu', fields({ type: 'self_assessment', employeeId: 'tm-emil', status: 'draft' }))],
  ['Mitarbeiter-Link (anonym) liest die Kontenliste', false, () => call(t.anon, 'GET', 'registeredUsers')],
  ['Führungskraft ohne Einladung liest Gehaltsdaten', false, () => call(t.b, 'GET', 'salaryReviewData/current')],
  ['Eingeladene Führungskraft liest Gehaltsdaten', true, () => call(t.a, 'GET', 'salaryReviewData/current')],
  ['Führungskraft vergibt sich Gehalts-Zugriff', false, () => call(t.b, 'PATCH', 'salaryReviewAccess/test_fk_bernd_niederwiesergroup_com', fields({ email: USERS.managerB.email, role: 'executive' }))],
  ['HR vergibt Gehalts-Zugriff', true, () => call(t.hr, 'PATCH', 'salaryReviewAccess/neu_test_local', fields({ email: 'neu@test.local', role: 'manager' }))],
  ['Führungskraft ändert den Namen einer anderen', false, () => call(t.b, 'PATCH', `registeredUsers/${ids.uidA}`, fields({ fullName: 'X' }), ['fullName'])],
  ['Führungskraft ändert den eigenen Namen', true, () => call(t.b, 'PATCH', `registeredUsers/${ids.uidB}`, fields({ fullName: 'Bernd T.' }), ['fullName'])],
  ['HR sperrt ein Konto', true, () => call(t.hr, 'PATCH', `registeredUsers/${ids.uidB}`, fields({ disabled: true, disabledAt: 'now', disabledBy: USERS.hr.email }), ['disabled', 'disabledAt', 'disabledBy'])],
  ['Gesperrte Person hebt die eigene Sperre auf', false, () => call(t.b, 'PATCH', `registeredUsers/${ids.uidB}`, fields({ disabled: false }), ['disabled'])],
  ['HR ändert die E-Mail eines Kontos (nicht vorgesehen)', false, () => call(t.hr, 'PATCH', `registeredUsers/${ids.uidA}`, fields({ email: 'x@y.z' }), ['email'])],
  ['Führungskraft schreibt Protokoll im eigenen Namen', true, () => call(t.a, 'POST', 'auditLog', fields({ at: 'now', byUid: ids.uidA, action: 'test' }))],
  ['Führungskraft schreibt Protokoll im fremden Namen', false, () => call(t.a, 'POST', 'auditLog', fields({ at: 'now', byUid: ids.uidB, action: 'test' }))],
  ['Führungskraft liest das Protokoll', false, () => call(t.a, 'GET', 'auditLog')],
  ['HR liest das Protokoll', true, () => call(t.hr, 'GET', 'auditLog')],
  ['Führungskraft legt im Papierkorb ab', true, () => call(t.a, 'PATCH', 'trash/t-test', fields({ kind: 'teamMember', status: 'pending', deletedByUid: ids.uidA }))],
  ['Führungskraft liest den Papierkorb', false, () => call(t.a, 'GET', 'trash')],
  ['HR liest den Papierkorb', true, () => call(t.hr, 'GET', 'trash')],
  ['HR stellt fremden Mitarbeiter wieder her', true, () => call(t.hr, 'PATCH', 'teamMembers/tm-wieder', fields({ name: 'Wieder Da', userId: ids.uidA }))],
  ['Führungskraft legt Mitarbeiter für fremde FK an', false, () => call(t.b, 'PATCH', 'teamMembers/tm-fremd', fields({ name: 'Fremd', userId: ids.uidA }))],
  ['Selbst registriertes Konto mit alter HR-Adresse liest Gehaltsdaten', false, () => call(fremdHr, 'GET', 'salaryReviewData/current')],
  ['Selbst registriertes Konto mit alter HR-Adresse liest den Papierkorb', false, () => call(fremdHr, 'GET', 'trash')],
  ['Selbst registriertes Konto mit alter HR-Adresse gibt sich Gehalts-Zugriff', false, () => call(fremdHr, 'PATCH', 'salaryReviewAccess/hr_niederwiesergroup_com', fields({ email: 'hr@niederwiesergroup.com', role: 'executive' }))],
  // Geteilte Mitarbeiter (tm-frieda gehört Bernd, geteilt mit Anna; tm-clara gehört Anna, nicht geteilt)
  ['Eingeladene FK trägt bei geteiltem Mitarbeiter einen Termin ein', true, () => call(t.a, 'PATCH', 'teamMembers/tm-frieda', fields({ scheduledAt: '2026-12-01T09:00:00.000Z', scheduledSource: 'manual', scheduledByName: 'Anna Testleiterin' }), ['scheduledAt', 'scheduledSource', 'scheduledByName'])],
  ['Eingeladene FK markiert bei geteiltem Mitarbeiter das Gespräch als geführt', true, () => call(t.a, 'PATCH', 'teamMembers/tm-frieda', fields({ meetingDone: true, meetingDoneByName: 'Anna Testleiterin' }), ['meetingDone', 'meetingDoneByName'])],
  ['Eingeladene FK trägt einen Termin unter fremdem Namen ein', false, () => call(t.a, 'PATCH', 'teamMembers/tm-frieda', fields({ scheduledAt: '2026-12-02T09:00:00.000Z', scheduledByName: 'Bernd Testmann' }), ['scheduledAt', 'scheduledByName'])],
  ['Besitzer trägt einen Termin unter fremdem Namen ein', false, () => call(t.b, 'PATCH', 'teamMembers/tm-frieda', fields({ scheduledAt: '2026-12-03T09:00:00.000Z', scheduledByName: 'Anna Testleiterin' }), ['scheduledAt', 'scheduledByName'])],
  ['Besitzer ändert das Datum und lässt den fremden Vermerk stehen', false, () => call(t.b, 'PATCH', 'teamMembers/tm-frieda', fields({ scheduledAt: '2026-12-04T09:00:00.000Z' }), ['scheduledAt'])],
  ['Besitzer trägt einen Termin unter eigenem Namen ein', true, () => call(t.b, 'PATCH', 'teamMembers/tm-frieda', fields({ scheduledAt: '2026-12-05T09:00:00.000Z', scheduledByName: 'Bernd Testmann' }), ['scheduledAt', 'scheduledByName'])],
  ['Eingeladene FK ändert bei geteiltem Mitarbeiter den Namen', false, () => call(t.a, 'PATCH', 'teamMembers/tm-frieda', fields({ name: 'Umbenannt' }), ['name'])],
  ['Eingeladene FK macht sich bei geteiltem Mitarbeiter zum Besitzer', false, () => call(t.a, 'PATCH', 'teamMembers/tm-frieda', fields({ userId: ids.uidA }), ['userId'])],
  ['Fremde FK übernimmt einen nicht geteilten Mitarbeiter (trägt sich als Besitzer ein)', false, () => call(t.b, 'PATCH', 'teamMembers/tm-clara', fields({ userId: ids.uidB }), ['userId'])],
  ['Mitarbeiter-Link (anonym) übernimmt einen Mitarbeiter', false, () => call(t.anon, 'PATCH', 'teamMembers/tm-clara', fields({ userId: 'anon' }), ['userId'])],
  ['Besitzer ändert den eigenen Mitarbeiter', true, () => call(t.a, 'PATCH', 'teamMembers/tm-clara', fields({ position: 'Sachbearbeiterin Einkauf' }), ['position'])],
  ['Fremde FK trägt bei nicht geteiltem Mitarbeiter einen Termin ein', false, () => call(t.b, 'PATCH', 'teamMembers/tm-clara', fields({ scheduledAt: '2026-12-01T09:00:00.000Z', scheduledByName: 'Bernd Testmann' }), ['scheduledAt', 'scheduledByName'])],
  // „Teilen mit mir beenden“ (seit 02.12.2026 live): nur sich selbst, sonst nichts
  ['Eingeladene FK beendet das Teilen für sich', true, leave(t.a, [USERS.managerA.email, DRITTE], [DRITTE])],
  ['Eingeladene FK beendet das Teilen als letzte eingeladene Person', true, leave(t.a, [USERS.managerA.email], [])],
  ['Eingeladene FK trägt eine andere eingeladene Person aus', false, leave(t.a, [USERS.managerA.email, DRITTE], [USERS.managerA.email])],
  ['Eingeladene FK lädt beim Beenden jemand anderen ein', false, leave(t.a, [USERS.managerA.email], [DRITTE])],
  ['Eingeladene FK beendet das Teilen und ändert dabei die Position', false, leave(t.a, [USERS.managerA.email], [], { position: 'Geändert' })],
  ['Nicht eingeladenes Konto leert die Teilen-Liste', false, leave(t.a, [DRITTE], [])],
  ['Mitarbeiter-Link (anonym) leert die Teilen-Liste', false, leave(t.anon, [USERS.managerA.email], [])],
  // Audit 28.11.2026: Umgehungsversuche über den Mitarbeiter-Link
  ['Mitarbeiter-Link (anonym) ändert eine bestehende Beurteilung', false, () => call(t.anon, 'PATCH', 'teamAppraisals/ap-clara-review', fields({ status: 'draft' }), ['status'])],
  ['Mitarbeiter-Link (anonym) macht aus einer Selbstreflexion eine Beurteilung', false, () => call(t.anon, 'PATCH', 'teamAppraisals/self-neu', fields({ type: 'review' }), ['type'])],
  ['Mitarbeiter-Link (anonym) löscht eine Selbstreflexion', false, () => call(t.anon, 'DELETE', 'teamAppraisals/self-neu')],
  ['Mitarbeiter-Link (anonym) schreibt ins Protokoll eines Kontos', false, () => call(t.anon, 'PATCH', 'auditLog/anon-versuch', fields({ actorUid: ids.uidA, action: 'x' }))],
  // Wer hat was eingetragen (tm-frieda gehört Bernd, geteilt mit Anna; tm-clara gehört Anna, nicht geteilt)
  ['Führungskraft schreibt Vermerke „eingetragen von“ zum eigenen Mitarbeiter', true, () => call(t.b, 'PATCH', 'appraisalAuthors/ap-frieda-review', fields({ employeeId: 'tm-frieda', updatedAt: 'now' }))],
  ['Eingeladene Führungskraft liest und ergänzt die Vermerke', true, async () => (await call(t.a, 'GET', 'appraisalAuthors/ap-frieda-review')) && call(t.a, 'PATCH', 'appraisalAuthors/ap-frieda-review', fields({ employeeId: 'tm-frieda', updatedAt: 'später' }))],
  ['Fremde Führungskraft schreibt Vermerke zu einem fremden Mitarbeiter', false, () => call(t.b, 'PATCH', 'appraisalAuthors/ap-clara-review', fields({ employeeId: 'tm-clara', updatedAt: 'now' }))],
  ['Führungskraft hängt vorhandene Vermerke an einen eigenen Mitarbeiter um', false, () => call(t.a, 'PATCH', 'appraisalAuthors/ap-frieda-review', fields({ employeeId: 'tm-clara', updatedAt: 'x' }))],
  ['Mitarbeiter-Link (anonym) liest die Vermerke', false, () => call(t.anon, 'GET', 'appraisalAuthors/ap-frieda-review')],
  // Bleibt bis Stufe 2 offen (bewusst, sonst funktioniert die heutige App nicht). Im Auditbericht als
  // wichtigster offener Sicherheitspunkt geführt: Lesen ist für jede Anmeldung offen, Schreiben für jedes Konto.
  ['(Stufe 2) Mitarbeiter-Link (anonym) liest alle Beurteilungen', true, () => call(t.anon, 'GET', 'teamAppraisals')],
  ['(Stufe 2) Mitarbeiter-Link (anonym) liest alle Mitarbeiter', true, () => call(t.anon, 'GET', 'teamMembers')],
  ['(Stufe 2) Selbst registriertes fremdes Konto liest alle Beurteilungen', true, () => call(fremd, 'GET', 'teamAppraisals')],
  ['(Stufe 2) Selbst registriertes fremdes Konto ändert eine Beurteilung', true, () => call(fremd, 'PATCH', 'teamAppraisals/ap-emil-goals', fields({ auditProbe: 'x' }), ['auditProbe'])],
  ['(Stufe 2) Führungskraft ändert die Beurteilung eines fremden Teams', true, () => call(t.b, 'PATCH', 'teamAppraisals/ap-emil-goals', fields({ auditProbe: 'y' }), ['auditProbe'])],
];

// Stufe 1c (bestätigte Firmen-Adresse oder Ausnahme): abweichende Erwartungen und zusätzliche Prüfungen
const strict = which === '1c' || which === '2' || which === '2b';
const expected1c = {
  '(Stufe 2) Mitarbeiter-Link (anonym) liest alle Beurteilungen': false,
  '(Stufe 2) Selbst registriertes fremdes Konto liest alle Beurteilungen': false,
  '(Stufe 2) Selbst registriertes fremdes Konto ändert eine Beurteilung': false,
};
if (strict) {
  const unbest = await signUp('test.unbestaetigt@niederwiesergroup.com');                       // Firmen-Adresse, nicht bestätigt
  await createUser({ email: 'bestaetigt@example.org', password: 'Irgendwas-1234', name: 'Fremd Bestätigt' });
  const fremdOk = await token({ email: 'bestaetigt@example.org', password: 'Irgendwas-1234' });  // fremde Adresse, bestätigt
  await createUser({ email: 'ausnahme@example.org', password: 'Irgendwas-1234', name: 'Ausnahme Person' });
  const ausnahme = await token({ email: 'ausnahme@example.org', password: 'Irgendwas-1234' });
  await createUser({ email: 'max-muster@example.org', password: 'Irgendwas-1234', name: 'Ähnliche Adresse' });
  const aehnlich = await token({ email: 'max-muster@example.org', password: 'Irgendwas-1234' });
  const probe = (tok, id) => () => call(tok, 'PATCH', 'teamAppraisals/ap-emil-goals', fields({ ['probe1c' + id]: 'x' }), ['probe1c' + id]);
  checks.push(
    ['(1c) Unbestätigtes Konto mit Firmen-Adresse ändert eine Beurteilung', false, probe(unbest, 'a')],
    ['(1c) Unbestätigtes Konto mit Firmen-Adresse liest eine Beurteilung', false, () => call(unbest, 'GET', 'teamAppraisals/ap-clara-review')],
    ['(1c) Bestätigtes Konto mit fremder Adresse ändert eine Beurteilung', false, probe(fremdOk, 'b')],
    ['(1c) Bestätigtes Konto mit fremder Adresse liest Gehaltsdaten', false, () => call(fremdOk, 'GET', 'salaryReviewData/current')],
    ['(1c) Fremde Adresse legt sich selbst eine Ausnahme an', false, () => call(ausnahme, 'PATCH', 'allowedAccounts/ausnahme_example_org', fields({ email: 'ausnahme@example.org' }))],
    ['(1c) Führungskraft legt eine Ausnahme an', false, () => call(t.a, 'PATCH', 'allowedAccounts/ausnahme_example_org', fields({ email: 'ausnahme@example.org' }))],
    ['(1c) Ohne Ausnahme: fremde Adresse ändert eine Beurteilung', false, probe(ausnahme, 'c')],
    ['(1c) HR legt eine Ausnahme an', true, () => call(t.hr, 'PATCH', 'allowedAccounts/ausnahme_example_org', fields({ email: 'ausnahme@example.org' }))],
    ['(1c) Mit Ausnahme: dieselbe Adresse ändert eine Beurteilung', true, probe(ausnahme, 'd')],
    ['(1c) Person mit Ausnahme liest ihren eigenen Ausnahme-Eintrag', true, () => call(ausnahme, 'GET', 'allowedAccounts/ausnahme_example_org')],
    // Schlüssel der Ausnahme ersetzt Punkt und Bindestrich durch _: Eine ähnlich geschriebene Adresse hat denselben Schlüssel
    ['(1c) Ähnlich geschriebene Adresse nutzt die Ausnahme einer anderen Person', false, async () => {
      if (!(await call(t.hr, 'PATCH', 'allowedAccounts/max_muster_example_org', fields({ email: 'max.muster@example.org' })))) throw new Error('Ausnahme nicht vorbereitet');
      return probe(aehnlich, 'e')();
    }],
    ['(1c) Unbestätigtes, eingeladenes Konto beendet das Teilen für sich', false, leave(unbest, ['test.unbestaetigt@niederwiesergroup.com'], [])],
    ['(1c) Andere Person liest einen fremden Ausnahme-Eintrag', false, () => call(fremdOk, 'GET', 'allowedAccounts/ausnahme_example_org')],
    ['(1c) Mitarbeiter-Link (anonym) liest eine einzelne Beurteilung', false, () => call(t.anon, 'GET', 'teamAppraisals/ap-clara-review')],
    ['(1c) Mitarbeiter-Link (anonym) liest eine Zielvereinbarung', false, () => call(t.anon, 'GET', 'teamAppraisals/ap-david-goals')],
    ['(1c) Mitarbeiter-Link (anonym) liest eine Selbstreflexion', true, () => call(t.anon, 'GET', 'teamAppraisals/ap-clara-self')],
    ['(1c) Führungskraft ändert den App-Schalter', false, () => call(t.a, 'PATCH', 'appConfig/access', fields({ requireVerifiedEmail: false }))],
    ['(1c) HR setzt den App-Schalter', true, () => call(t.hr, 'PATCH', 'appConfig/access', fields({ requireVerifiedEmail: true }))],
    ['(1c) Jede Anmeldung liest den App-Schalter', true, () => call(t.anon, 'GET', 'appConfig/access')],
    ['(1c) Bestätigte Führungskraft liest weiter die Beurteilungen', true, () => call(t.a, 'GET', 'teamAppraisals/ap-clara-review')],
    // Die übrigen Sammlungen: ohne bestätigte Firmen-Adresse bleibt alles zu, für bestätigte Konten geht es weiter
    ...[['Unbestätigtes Konto mit Firmen-Adresse', unbest], ['Bestätigtes Konto mit fremder Adresse', fremdOk], ['Mitarbeiter-Link (anonym)', t.anon]].flatMap(([wer, tok]) => [
      ...['registeredUsers', 'salaryReviewAccess', 'salaryReviewHistory', 'cycleLocks', 'appraisals', 'auditLog', 'trash', 'managerNotes', 'mail'].map((c) => [`(1c) ${wer} liest ${c}`, false, () => call(tok, 'GET', c)]),
      [`(1c) ${wer} schreibt eine interne Notiz`, false, async () => call(tok, 'PATCH', 'managerNotes/probe1c', fields({ userId: JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).user_id, text: 'x' }))],
    ]),
    ['(1c) Bestätigte Führungskraft liest weiter die Rundensperre', true, () => call(t.a, 'GET', 'cycleLocks')],
    ['(1c) Bestätigte Führungskraft liest weiter ihren eigenen Konto-Eintrag', true, () => call(t.a, 'GET', `registeredUsers/${ids.uidA}`)],
  );
}

// Stufe 2 (Unterlagen nur für Berechtigte): baut auf 1c auf
if (which === '2' || which === '2b') {
  Object.assign(expected1c, {
    '(Stufe 2) Führungskraft ändert die Beurteilung eines fremden Teams': false,
    '(1c) Mit Ausnahme: dieselbe Adresse ändert eine Beurteilung': false, // Konto zählt, gehört aber zu keiner Unterlage
  });
  // Abfrage wie in den Apps (Liste mit Filter); erlaubt = die Abfrage läuft ohne Fehler durch
  const filt = ([f, op, v]) => ({ fieldFilter: { field: { fieldPath: f }, op, value: Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : val(v) } });
  const queryOk = async (tok, coll, ...where) => {
    const r = await fetch(`${FS}:runQuery`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coll }], where: where.length === 1 ? filt(where[0]) : { compositeFilter: { op: 'AND', filters: where.map(filt) } } } }) });
    const rows = await r.json();
    return r.ok && Array.isArray(rows) && !rows.some((x) => x.error);
  };
  // Clara bekommt ein Konto (ihre Adresse steht am Mitarbeiter-Eintrag); ihre Beurteilung ist noch nicht freigegeben
  const claraUser = { email: 'tm-clara@niederwiesergroup.com', password: 'Test-1234', name: 'Clara Beispiel' };
  await createUser(claraUser);
  await call(t.hr, 'PATCH', 'teamMembers/tm-clara', fields({ email: claraUser.email }), ['email']);
  const clara = await token(claraUser);
  const SELF = ['self_assessment', 'self'];
  checks.push(
    ['(2) Fremde Führungskraft liest eine Beurteilung eines anderen Teams', false, () => call(t.b, 'GET', 'teamAppraisals/ap-clara-review')],
    ['(2) Fremde Führungskraft liest eine Selbstreflexion eines anderen Teams', false, () => call(t.b, 'GET', 'teamAppraisals/ap-clara-self')],
    ['(2) Fremde Führungskraft liest alle Unterlagen', false, () => call(t.b, 'GET', 'teamAppraisals')],
    ['(2) Fremde Führungskraft fragt die Unterlagen eines fremden Mitarbeiters ab', false, () => queryOk(t.b, 'teamAppraisals', ['employeeId', 'EQUAL', 'tm-clara'])],
    ['(2) Fremde Führungskraft löscht eine Unterlage eines anderen Teams', false, () => call(t.b, 'DELETE', 'teamAppraisals/ap-david-goals')],
    ['(2) Fremde Führungskraft schiebt eine eigene Unterlage einem fremden Team unter', false, () => call(t.b, 'PATCH', 'teamAppraisals/ap-frieda-review', fields({ userId: ids.uidA, managerId: ids.uidA, employeeId: 'tm-clara' }), ['userId', 'managerId', 'employeeId'])],
    ['(2) Führungskraft liest die Beurteilung im eigenen Team', true, () => call(t.b, 'GET', 'teamAppraisals/ap-frieda-review')],
    ['(2) Führungskraft fragt die eigenen Unterlagen ab (nach Besitzer)', true, () => queryOk(t.b, 'teamAppraisals', ['userId', 'EQUAL', ids.uidB])],
    ['(2) Führungskraft fragt die Unterlagen des eigenen Mitarbeiters ab', true, () => queryOk(t.b, 'teamAppraisals', ['employeeId', 'EQUAL', 'tm-frieda'])],
    ['(2) Führungskraft ändert die Beurteilung im eigenen Team', true, () => call(t.b, 'PATCH', 'teamAppraisals/ap-frieda-review', fields({ probe2: 'x' }), ['probe2'])],
    ['(2) Führungskraft sieht vor dem Anlegen nach, ob es die Unterlage schon gibt', true, () => fetch(`${FS}/teamAppraisals/neu-frieda`, { headers: { Authorization: 'Bearer ' + t.b } }).then((r) => r.status === 404)],
    ['(2) Führungskraft legt eine Beurteilung für den eigenen Mitarbeiter an', true, () => call(t.b, 'PATCH', 'teamAppraisals/neu-frieda', fields({ type: 'review', status: 'draft', employeeId: 'tm-frieda', userId: ids.uidB, managerId: ids.uidB }))],
    ['(2) Führungskraft legt eine Beurteilung für einen fremden Mitarbeiter unter fremdem Besitzer an', false, () => call(t.b, 'PATCH', 'teamAppraisals/neu-fremd', fields({ type: 'review', status: 'draft', employeeId: 'tm-clara', userId: ids.uidA, managerId: ids.uidA }))],
    ['(2) HR liest alle Unterlagen', true, () => call(t.hr, 'GET', 'teamAppraisals')],
    ['(2) Person mit Einladung zur Gehaltsrunde liest alle Unterlagen (wie bisher in der App)', true, () => call(t.a, 'GET', 'teamAppraisals')],
    ['(2) Betroffene Person liest die eigene Selbstreflexion', true, () => queryOk(clara, 'teamAppraisals', ['employeeId', 'EQUAL', 'tm-clara'], ['type', 'IN', SELF])],
    ['(2) Betroffene Person liest ihre NICHT freigegebene Beurteilung', false, () => call(clara, 'GET', 'teamAppraisals/ap-clara-review')],
    ['(2) Betroffene Person fragt alle eigenen Unterlagen ab (auch nicht freigegebene)', false, () => queryOk(clara, 'teamAppraisals', ['employeeId', 'EQUAL', 'tm-clara'])],
    ['(2) Betroffene Person liest Unterlagen einer anderen Person', false, () => call(clara, 'GET', 'teamAppraisals/ap-david-goals')],
    ['(2) HR gibt die Beurteilung frei', true, () => call(t.hr, 'PATCH', 'teamAppraisals/ap-clara-review', fields({ sharedWithEmployee: true }), ['sharedWithEmployee'])],
    ['(2) Betroffene Person liest ihre freigegebene Beurteilung', true, () => queryOk(clara, 'teamAppraisals', ['employeeId', 'EQUAL', 'tm-clara'], ['type', 'EQUAL', 'review'], ['sharedWithEmployee', 'EQUAL', true])],
    ['(2) Betroffene Person bestätigt die Kenntnisnahme', true, () => call(clara, 'PATCH', 'teamAppraisals/ap-clara-review', fields({ employeeAcknowledgedAt: 'now', employeeAcknowledgedBy: claraUser.email }), ['employeeAcknowledgedAt', 'employeeAcknowledgedBy'])],
    ['(2) Betroffene Person ändert ihre Beurteilung', false, () => call(clara, 'PATCH', 'teamAppraisals/ap-clara-review', fields({ gpsScore: 5 }), ['gpsScore'])],
    ['(2) Betroffene Person ändert die eigene Selbstreflexion', true, () => call(clara, 'PATCH', 'teamAppraisals/ap-clara-self', fields({ probe2: 'x' }), ['probe2'])],
    ['(2) Betroffene Person löscht die eigene Selbstreflexion', false, () => call(clara, 'DELETE', 'teamAppraisals/ap-clara-self')],
  );
}

// Stufe 2b (Mitarbeiterliste geschlossen, Mitarbeiter-Link nur für den eigenen Eintrag): baut auf Stufe 2 auf
if (which === '2' || which === '2b') {
  const b2 = which === '2b';
  if (b2) Object.assign(expected1c, {
    '(Stufe 2) Mitarbeiter-Link (anonym) liest alle Mitarbeiter': false,
    'Mitarbeiter-Link (anonym) legt eine Selbstreflexion an': false, // ohne angemeldeten Link kein Eintrag
    '(1c) Mitarbeiter-Link (anonym) liest eine Selbstreflexion': false,
  });
  // Die Testdaten bringen Zugangs-Links mit; für die Anlege-Prüfungen zwei davon wieder entfernen (HR darf das)
  for (const c of ['CODE-tm-emil', 'CODE-tm-frieda']) await call(t.hr, 'DELETE', 'accessLinks/' + c);
  const anon2 = await anonToken(), anon3 = await anonToken();
  const uidOf = (tok) => JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString()).user_id;
  const q1 = async (tok, coll, f, v) => { const r = await fetch(`${FS}:runQuery`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: f }, op: 'EQUAL', value: val(v) } } } }) }); const rows = await r.json(); return r.ok && Array.isArray(rows) && !rows.some((x) => x.error); };
  checks.push(
    ['(2b) Führungskraft legt den Zugangs-Link für den eigenen Mitarbeiter an', true, () => call(t.a, 'PATCH', 'accessLinks/CODE-tm-emil', fields({ memberId: 'tm-emil', createdByUid: ids.uidA }))],
    ['(2b) Führungskraft legt einen Zugangs-Link für einen fremden Mitarbeiter an', false, () => call(t.b, 'PATCH', 'accessLinks/CODE-tm-david', fields({ memberId: 'tm-david', createdByUid: ids.uidB }))],
    ['(2b) Führungskraft legt einen Zugangs-Link mit falschem Code an', false, () => call(t.a, 'PATCH', 'accessLinks/ERFUNDEN-1', fields({ memberId: 'tm-david', createdByUid: ids.uidA }))],
    ['(2b) HR legt einen Zugangs-Link an', true, () => call(t.hr, 'PATCH', 'accessLinks/CODE-tm-frieda', fields({ memberId: 'tm-frieda', createdByUid: 'hr' }))],
    ['(2b) Mitarbeiter-Link (anonym) listet alle Zugangs-Links', false, () => call(anon2, 'GET', 'accessLinks')],
    ['(2b) Mitarbeiter-Link (anonym) liest den Zugangs-Link zu seinem Code', true, () => call(anon2, 'GET', 'accessLinks/CODE-tm-emil')],
    ['(2b) Mitarbeiter-Link (anonym) liest einen Eintrag, bevor er sich mit dem Code angemeldet hat', !b2, () => call(anon2, 'GET', 'teamMembers/tm-emil')],
    ['(2b) Mitarbeiter-Link meldet sich mit Code für einen ANDEREN Eintrag an', false, () => call(anon2, 'PATCH', 'linkSessions/' + uidOf(anon2), fields({ code: 'CODE-tm-emil', memberId: 'tm-clara' }))],
    ['(2b) Mitarbeiter-Link meldet sich mit erfundenem Code an', false, () => call(anon3, 'PATCH', 'linkSessions/' + uidOf(anon3), fields({ code: 'GIBT-ES-NICHT', memberId: 'tm-clara' }))],
    ['(2b) Mitarbeiter-Link schreibt die Sitzung einer anderen Person', false, () => call(anon3, 'PATCH', 'linkSessions/' + uidOf(anon2), fields({ code: 'CODE-tm-emil', memberId: 'tm-emil' }))],
    ['(2b) Mitarbeiter-Link meldet sich mit seinem Code an', true, () => call(anon2, 'PATCH', 'linkSessions/' + uidOf(anon2), fields({ code: 'CODE-tm-emil', memberId: 'tm-emil' }))],
    ['(2b) Mitarbeiter-Link liest danach seinen Eintrag', true, () => call(anon2, 'GET', 'teamMembers/tm-emil')],
    ['(2b) Mitarbeiter-Link liest einen fremden Eintrag', !b2, () => call(anon2, 'GET', 'teamMembers/tm-clara')],
    ['(2b) Mitarbeiter-Link sucht in der Mitarbeiterliste nach einem Code', !b2, () => q1(anon2, 'teamMembers', 'accessCode', 'CODE-tm-david')],
    ['(2b) Mitarbeiter-Link legt die Selbstreflexion seines Eintrags an', true, () => call(anon2, 'PATCH', 'teamAppraisals/self-emil-link', fields({ type: 'self_assessment', employeeId: 'tm-emil', status: 'draft' }))],
    ['(2b) Mitarbeiter-Link liest die Selbstreflexion seines Eintrags', true, () => call(anon2, 'GET', 'teamAppraisals/self-emil-link')],
    ['(2b) Mitarbeiter-Link liest die vereinbarten Ziele seines Eintrags', b2, () => call(anon2, 'GET', 'teamAppraisals/ap-emil-goals')],
    ['(2b) Mitarbeiter-Link liest die Selbstreflexion einer anderen Person', !b2, () => call(anon2, 'GET', 'teamAppraisals/ap-clara-self')],
    ['(2b) Mitarbeiter-Link ändert die Selbstreflexion einer anderen Person', !b2, () => call(anon2, 'PATCH', 'teamAppraisals/ap-clara-self', fields({ probe2b: 'x' }), ['probe2b'])],
    ['(2b) Mitarbeiter-Link legt eine Selbstreflexion für eine andere Person an', !b2, () => call(anon2, 'PATCH', 'teamAppraisals/self-fremd-link', fields({ type: 'self_assessment', employeeId: 'tm-david', status: 'draft' }))],
    ['(2b) Mitarbeiter-Link liest eine Beurteilung seines Eintrags', false, () => call(anon2, 'GET', 'teamAppraisals/ap-emil-goals-next-gibt-es-nicht-review')],
    ['(2b) Fremde Führungskraft liest alle Mitarbeiter', !b2, () => call(t.b, 'GET', 'teamMembers')],
    ['(2b) Fremde Führungskraft liest einen fremden Mitarbeiter-Eintrag', !b2, () => call(t.b, 'GET', 'teamMembers/tm-clara')],
    ['(2b) Führungskraft fragt die eigenen Mitarbeiter ab', true, () => q1(t.b, 'teamMembers', 'userId', ids.uidB)],
    ['(2b) Führungskraft liest den eigenen Mitarbeiter-Eintrag', true, () => call(t.b, 'GET', 'teamMembers/tm-frieda')],
    ['(2b) HR liest alle Mitarbeiter', true, () => call(t.hr, 'GET', 'teamMembers')],
    ['(2b) Selbst registriertes fremdes Konto liest alle Mitarbeiter', !b2, () => call(fremd, 'GET', 'teamMembers')],
  );
}

let failed = 0;
const enforce = which === 'vorschlag' || strict;
console.log(`\nRegeln: ${which}\n`);
for (const [label, expected0, run] of checks) {
  const expected = strict && label in expected1c ? expected1c[label] : expected0;
  const allowed = await run();
  const ok = allowed === expected;
  if (!ok) failed++;
  console.log(`${allowed ? 'erlaubt ' : 'verboten'}  ${enforce ? (ok ? '✓' : '✗ ERWARTET ' + (expected ? 'erlaubt' : 'verboten')) : (ok ? '  ' : '!!')}  ${label}`);
}
if (enforce) {
  console.log(failed ? `\n${failed} Erwartung(en) verfehlt.` : '\nAlle Erwartungen erfüllt.');
  process.exit(failed ? 1 : 0);
} else {
  console.log(`\n${failed} Abweichung(en) vom Vorschlag (!!). Das sind die Lücken bzw. fehlenden Freigaben der aktuellen Regeln.`);
}
