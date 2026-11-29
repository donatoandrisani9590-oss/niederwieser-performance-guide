// Sicherheitsprüfung der Firestore-Regeln gegen den Emulator (nur Testdaten, nie Produktivdaten).
// Aufruf: npm run rules:aktuell   bzw.   npm run rules:vorschlag   bzw.   npm run rules:1c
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
const val = (v) => typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: String(v) };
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
  // Audit 28.11.2026: Umgehungsversuche über den Mitarbeiter-Link
  ['Mitarbeiter-Link (anonym) ändert eine bestehende Beurteilung', false, () => call(t.anon, 'PATCH', 'teamAppraisals/ap-clara-review', fields({ status: 'draft' }), ['status'])],
  ['Mitarbeiter-Link (anonym) macht aus einer Selbstreflexion eine Beurteilung', false, () => call(t.anon, 'PATCH', 'teamAppraisals/self-neu', fields({ type: 'review' }), ['type'])],
  ['Mitarbeiter-Link (anonym) löscht eine Selbstreflexion', false, () => call(t.anon, 'DELETE', 'teamAppraisals/self-neu')],
  ['Mitarbeiter-Link (anonym) schreibt ins Protokoll eines Kontos', false, () => call(t.anon, 'PATCH', 'auditLog/anon-versuch', fields({ actorUid: ids.uidA, action: 'x' }))],
  // Bleibt bis Stufe 2 offen (bewusst, sonst funktioniert die heutige App nicht). Im Auditbericht als
  // wichtigster offener Sicherheitspunkt geführt: Lesen ist für jede Anmeldung offen, Schreiben für jedes Konto.
  ['(Stufe 2) Mitarbeiter-Link (anonym) liest alle Beurteilungen', true, () => call(t.anon, 'GET', 'teamAppraisals')],
  ['(Stufe 2) Mitarbeiter-Link (anonym) liest alle Mitarbeiter', true, () => call(t.anon, 'GET', 'teamMembers')],
  ['(Stufe 2) Selbst registriertes fremdes Konto liest alle Beurteilungen', true, () => call(fremd, 'GET', 'teamAppraisals')],
  ['(Stufe 2) Selbst registriertes fremdes Konto ändert eine Beurteilung', true, () => call(fremd, 'PATCH', 'teamAppraisals/ap-emil-goals', fields({ auditProbe: 'x' }), ['auditProbe'])],
  ['(Stufe 2) Führungskraft ändert die Beurteilung eines fremden Teams', true, () => call(t.b, 'PATCH', 'teamAppraisals/ap-emil-goals', fields({ auditProbe: 'y' }), ['auditProbe'])],
];

// Stufe 1c (bestätigte Firmen-Adresse oder Ausnahme): abweichende Erwartungen und zusätzliche Prüfungen
const strict = which === '1c';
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
    ['(1c) Andere Person liest einen fremden Ausnahme-Eintrag', false, () => call(fremdOk, 'GET', 'allowedAccounts/ausnahme_example_org')],
    ['(1c) Mitarbeiter-Link (anonym) liest eine einzelne Beurteilung', false, () => call(t.anon, 'GET', 'teamAppraisals/ap-clara-review')],
    ['(1c) Mitarbeiter-Link (anonym) liest eine Zielvereinbarung', false, () => call(t.anon, 'GET', 'teamAppraisals/ap-david-goals')],
    ['(1c) Mitarbeiter-Link (anonym) liest eine Selbstreflexion', true, () => call(t.anon, 'GET', 'teamAppraisals/ap-clara-self')],
    ['(1c) Führungskraft ändert den App-Schalter', false, () => call(t.a, 'PATCH', 'appConfig/access', fields({ requireVerifiedEmail: false }))],
    ['(1c) HR setzt den App-Schalter', true, () => call(t.hr, 'PATCH', 'appConfig/access', fields({ requireVerifiedEmail: true }))],
    ['(1c) Jede Anmeldung liest den App-Schalter', true, () => call(t.anon, 'GET', 'appConfig/access')],
    ['(1c) Bestätigte Führungskraft liest weiter die Beurteilungen', true, () => call(t.a, 'GET', 'teamAppraisals/ap-clara-review')],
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
