process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { docNameUpdate, initials, mailName, masterUpdate, mergeDocUpdate, mergePlan, hrShareUpdate, parseEmails, nameConfirmed, shareWithManagerUpdate, trashHead, unshareManagerUpdate, emailUpdate, isEmail, meetingUpdate, newAccessCode, newMemberDoc, scheduleClear, scheduleUpdate, shareUpdate, managerHistory, reassignUpdate } from './memberActions.ts'

const NOW = new Date('2026-11-29T10:00:00.000Z')

test('Mitarbeiter anlegen und Termin: dieselben Felder wie in der bisherigen App', () => {
  const code = newAccessCode()
  assert.match(code, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
  assert.deepEqual(newMemberDoc({ name: 'Greta Neu', position: 'Planerin' }, { uid: 'uidA', email: 'a@x' }, 'CODE', NOW),
    { userId: 'uidA', ownerEmail: 'a@x', name: 'Greta Neu', position: 'Planerin', email: '', department: '', accessCode: 'CODE', createdAt: NOW.toISOString(), invitedAt: null, lastReminderAt: null })
  assert.deepEqual(scheduleUpdate(new Date('2026-12-05T09:00:00.000Z'), 'Anna'), { scheduledAt: '2026-12-05T09:00:00.000Z', scheduledSource: 'manual', scheduledByName: 'Anna' })
  assert.deepEqual(scheduleClear(), { scheduledAt: null, scheduledSource: null, scheduledByName: null })
  assert.deepEqual(emailUpdate('g@x.de', 'a@x', NOW), { email: 'g@x.de', emailAddedAt: NOW.toISOString(), emailAddedBy: 'a@x' })
  assert.deepEqual([isEmail('g@x.de'), isEmail('g@x'), isEmail('g x@x.de')], [true, false, false])
})

test('Gespräch geführt: je Jahr, und der Haken eines früheren Jahres geht nicht verloren', () => {
  const u = meetingUpdate({ id: 'm' }, 'review', true, '2026', 'Anna', NOW)
  assert.deepEqual(u, { meetingDone: true, meetingDoneAt: NOW.toISOString(), meetingDoneByName: 'Anna', 'meetingsByYear.2026.reviewDone': true, 'meetingsByYear.2026.reviewDoneAt': NOW.toISOString() })
  // Haken aus dem Vorjahr (Januar 2026 gehört zu 2025) steht nur in den alten Feldern: wird unter 2025 gesichert
  const old = { id: 'm', meetingDone: true, meetingDoneAt: '2026-01-20T10:00:00.000Z' }
  const u2 = meetingUpdate(old, 'review', true, '2026', 'Anna', NOW)
  assert.deepEqual([u2['meetingsByYear.2025.reviewDone'], u2['meetingsByYear.2025.reviewDoneAt']], [true, '2026-01-20T10:00:00.000Z'])
  // schon je Jahr vermerkt: nichts doppelt sichern
  assert.equal('meetingsByYear.2025.reviewDone' in meetingUpdate({ ...old, meetingsByYear: { '2025': { reviewDone: true } } }, 'review', true, '2026', 'Anna', NOW), false)
  const off = meetingUpdate({ id: 'm', goalMeetingDone: true, goalMeetingDoneAt: NOW.toISOString() }, 'goal', false, '2026', 'Anna', NOW)
  assert.deepEqual(off, { goalMeetingDone: false, goalMeetingDoneAt: null, goalMeetingDoneByName: null, 'meetingsByYear.2026.goalDone': false, 'meetingsByYear.2026.goalDoneAt': null })
})

test('Freigeben: Lese-Fassung ohne Verlauf; Zurücknehmen löscht nichts', () => {
  const doc = { id: 'r1', type: 'review', status: 'completed', gpsScore: 3.4, versionHistory: [{ a: 1 }], sharedSnapshot: { alt: true }, formData: { strengths1: 'x' } }
  const s = shareUpdate({ id: 'm', email: 'D.Muster@X.de' }, doc, true, 'a@x', NOW)
  assert.deepEqual(s, { sharedWithEmployee: true, sharedWithEmployeeAt: NOW.toISOString(), sharedWithEmployeeBy: 'a@x', sharedEmployeeEmail: 'd.muster@x.de', sharedSnapshot: { type: 'review', status: 'completed', gpsScore: 3.4, formData: { strengths1: 'x' } } })
  assert.deepEqual(shareUpdate({ id: 'm' }, doc, false, 'a@x', NOW), { sharedWithEmployee: false, sharedRevokedAt: NOW.toISOString(), sharedRevokedBy: 'a@x' })
})

test('Teilen mit einer zweiten Führungskraft, Papierkorb-Kopf, Namensbestätigung', () => {
  assert.deepEqual(shareWithManagerUpdate({ id: 'm' }, 'Bernd@X.de', 'anna@x.de'), { sharedWith: ['bernd@x.de'], ownerEmail: 'anna@x.de' })
  assert.deepEqual(shareWithManagerUpdate({ id: 'm', sharedWith: ['c@x.de'], ownerEmail: 'alt@x.de' }, 'bernd@x.de', 'anna@x.de'), { sharedWith: ['c@x.de', 'bernd@x.de'] })
  assert.equal(shareWithManagerUpdate({ id: 'm', sharedWith: ['Bernd@x.de'] }, 'bernd@X.de', 'a'), null)
  assert.deepEqual(unshareManagerUpdate({ id: 'm', sharedWith: ['Bernd@x.de', 'c@x.de'] }, 'bernd@x.de'), { sharedWith: ['c@x.de'] })
  assert.deepEqual(trashHead('m1', { name: 'Clara', userId: 'A' }, 3, { uid: 'A', email: 'anna@x.de' }, NOW),
    { kind: 'teamMember', status: 'pending', memberId: 'm1', memberName: 'Clara', member: { name: 'Clara', userId: 'A' }, appraisalCount: 3, deletedAt: NOW.toISOString(), deletedBy: 'anna@x.de', deletedByUid: 'A', restoredAt: null })
  assert.deepEqual([nameConfirmed(' clara beispiel ', 'Clara Beispiel'), nameConfirmed('Clara', 'Clara Beispiel'), nameConfirmed('', '')], [true, false, false])
})

test('Neu zuordnen: Besitzer wechselt, Verlauf wird angehängt, sonst ändert sich nichts', () => {
  const now = new Date('2026-11-29T10:00:00.000Z')
  const anna = { uid: 'uA', email: 'Anna@x.com', name: 'Anna' }, bernd = { uid: 'uB', email: 'Bernd@x.com', name: 'Bernd' }, carl = { uid: 'uC', email: 'carl@x.com', name: 'Carl' }
  const m = { id: 'm1', userId: 'uA', ownerEmail: 'anna@x.com', name: 'Emil' }
  assert.equal(reassignUpdate(m, anna, anna, { by: 'hr@x.com' }, now), null)
  const u = reassignUpdate(m, anna, bernd, { by: 'hr@x.com', reason: ' Wechsel in die Fertigung ' }, now)!
  assert.deepEqual(Object.keys(u).sort(), ['managerHistory', 'ownerEmail', 'userId'])
  assert.deepEqual([u.userId, u.ownerEmail], ['uB', 'bernd@x.com'])
  assert.deepEqual(u.managerHistory, [{ at: now.toISOString(), fromUserId: 'uA', fromEmail: 'anna@x.com', fromName: 'Anna', toUserId: 'uB', toEmail: 'bernd@x.com', toName: 'Bernd', by: 'hr@x.com', reason: 'Wechsel in die Fertigung', keptAccess: false }])
  // zweiter Wechsel: der erste Eintrag bleibt unverändert stehen; die neue Führungskraft verlässt die Teilen-Liste,
  // die bisherige behält auf Wunsch Einblick
  const m2 = { ...m, ...u, sharedWith: ['carl@x.com', 'dora@x.com'] }
  const u2 = reassignUpdate(m2, bernd, carl, { by: 'hr@x.com', keepAccess: true }, now)!
  assert.equal((u2.managerHistory as unknown[]).length, 2)
  assert.deepEqual((u2.managerHistory as unknown[])[0], (u.managerHistory as unknown[])[0])
  assert.deepEqual(u2.sharedWith, ['dora@x.com', 'bernd@x.com'])
  assert.deepEqual(managerHistory({ id: 'x' }), [])
  assert.deepEqual(managerHistory({ id: 'x', managerHistory: 'kaputt' }), [])
})

test('HR teilt ein Profil: nur neue Adressen kommen dazu, Besitzer und alles andere bleibt', () => {
  const m = { id: 'm1', userId: 'u-sabine', ownerEmail: 's@firma.com', sharedWith: ['h@firma.com'] } as never
  assert.deepEqual(hrShareUpdate(m, ['S@firma.com', 'h@firma.com', 'M@Firma.com', 'm@firma.com']), { sharedWith: ['h@firma.com', 'm@firma.com'] })
  assert.equal(hrShareUpdate(m, ['h@firma.com', 's@firma.com']), null)
  // Eintrag ohne ownerEmail: die Adresse der Führungskraft kommt von außen und wird ebenfalls übersprungen
  assert.deepEqual(hrShareUpdate({ id: 'm2', userId: 'u-sabine' } as never, ['s@firma.com', 'x@firma.com'], 's@firma.com'), { sharedWith: ['x@firma.com'] })
  assert.deepEqual(parseEmails(' A@firma.com, b@firma.com;\n a@firma.com  '), ['a@firma.com', 'b@firma.com'])
})

test('Teilen durch jemand anderen als den Besitzer trägt dessen Adresse nicht als Besitzer ein', () => {
  const m = { id: 'm1', userId: 'u-sabine' } as never
  assert.deepEqual(shareWithManagerUpdate(m, 'h@firma.com', 'hr@firma.com', 'u-hr'), { sharedWith: ['h@firma.com'] })
  assert.deepEqual(shareWithManagerUpdate(m, 'h@firma.com', 's@firma.com', 'u-sabine'), { sharedWith: ['h@firma.com'], ownerEmail: 's@firma.com' })
})

test('Stammdaten korrigieren: nur geänderte Felder, der bisherige Wert steht im Verlauf', () => {
  const now = new Date('2026-12-03T10:00:00.000Z')
  const m = { id: 'm1', userId: 'u1', name: 'Martina', position: 'Rauch', email: 'falsch@firma.com' } as never
  assert.equal(masterUpdate(m, { name: 'Martina', position: 'Rauch', email: 'falsch@firma.com' }, 'hr@firma.com', now), null)
  assert.equal(masterUpdate(m, { name: '  ', position: 'x', email: '' }, 'hr@firma.com', now), null)
  assert.equal(masterUpdate(m, { name: 'Martina', position: 'Rauch', email: 'kaputt' }, 'hr@firma.com', now), null)
  const u = masterUpdate(m, { name: ' Martina Rauch ', position: 'Rauch', email: 'M.Rauch@Firma.com' }, 'hr@firma.com', now)!
  assert.deepEqual(Object.keys(u).sort(), ['email', 'masterChanges', 'name'])
  assert.deepEqual([u.name, u.email], ['Martina Rauch', 'm.rauch@firma.com'])
  assert.deepEqual(u.masterChanges, [{ at: now.toISOString(), by: 'hr@firma.com', changes: { name: { from: 'Martina', to: 'Martina Rauch' }, email: { from: 'falsch@firma.com', to: 'm.rauch@firma.com' } } }])
  // zweite Korrektur: der erste Eintrag im Verlauf bleibt stehen
  const u2 = masterUpdate({ ...(m as object), ...u } as never, { name: 'Martina Rauch', position: 'Leitung', email: 'm.rauch@firma.com' }, 'hr@firma.com', now)!
  assert.equal((u2.masterChanges as unknown[]).length, 2)
  assert.deepEqual((u2.masterChanges as unknown[])[0], (u.masterChanges as unknown[])[0])
})

test('Name in Unterlagen nachziehen: nur wo genau der alte Wert steht, sonst bleibt alles', () => {
  const ch = { name: { from: 'Martina', to: 'Martina Rauch' } }
  assert.deepEqual(docNameUpdate({ id: 'a', employeeName: 'Martina', formData: { employee: 'Martina', position: 'Rauch' } }, ch), { employeeName: 'Martina Rauch', 'formData.employee': 'Martina Rauch' })
  assert.deepEqual(docNameUpdate({ id: 'b', employeeName: 'Martina', formData: { employee: 'M. Rauch (Team Süd)' } }, ch), { employeeName: 'Martina Rauch' })
  assert.equal(docNameUpdate({ id: 'c', employeeName: 'Jemand anders' }, ch), null)
  assert.deepEqual(docNameUpdate({ id: 'd', formData: { position: 'Rauch' } }, { position: { from: 'Rauch', to: 'Leitung' } }), { 'formData.position': 'Leitung' })
  assert.equal(docNameUpdate({ id: 'e', formData: {} }, { email: { from: 'a', to: 'b' } }), null)
})

test('Einträge zusammenführen: Unterlagen wandern, nichts wird überschrieben, Teilen-Listen werden vereint', () => {
  const a = { id: 'A', userId: 'u1', ownerEmail: 'chef@firma.com', sharedWith: ['s@firma.com'] } as never
  const b = { id: 'B', userId: 'u2', sharedWith: ['S@firma.com', 'chef@firma.com', 'h@firma.com'] } as never
  const review = { id: 'r1', employeeId: 'B', type: 'review', period: '2026' }
  const ok = mergePlan(b, a, [review], [{ id: 'g1', employeeId: 'A', type: 'goals', period: '2026' }, { id: 'p1', employeeId: 'A', type: 'goals_pdf', period: '2026' }])
  assert.deepEqual(ok, { ok: true, docIds: ['r1'], sharedWith: ['s@firma.com', 'h@firma.com'] })
  assert.deepEqual(mergePlan(b, { id: 'A', sharedWith: ['s@firma.com', 'h@firma.com'], ownerEmail: 'chef@firma.com' } as never, [], []), { ok: true, docIds: [], sharedWith: null })
  // gleiche Art im selben Jahr am bleibenden Eintrag: nichts passiert
  const clash = mergePlan(b, a, [review], [{ id: 'r0', employeeId: 'A', type: 'review', period: '2026' }])
  assert.deepEqual([clash.ok, !clash.ok && clash.reason, !clash.ok && clash.docs.map((d) => d.id)], [false, 'conflict', ['r1']])
  // dasselbe Jahr, andere Art, oder dieselbe Art in einem anderen Jahr ist kein Konflikt
  assert.equal(mergePlan(b, a, [review], [{ id: 'r0', employeeId: 'A', type: 'review', period: '2025' }]).ok, true)
  // hochgeladenes PDF am doppelten Eintrag und derselbe Eintrag: gesperrt
  const pdf = mergePlan(b, a, [{ id: 'goals_pdf_B_2026', employeeId: 'B', type: 'goals_pdf', period: '2026' }], [])
  assert.deepEqual([pdf.ok, !pdf.ok && pdf.reason], [false, 'pdf'])
  assert.deepEqual([mergePlan(a, a, [], []).ok], [false])
  const now = new Date('2026-12-03T10:00:00.000Z')
  assert.deepEqual(mergeDocUpdate(b, a, 'hr@firma.com', now), { employeeId: 'A', mergedFromEmployeeId: 'B', mergedAt: now.toISOString(), mergedBy: 'hr@firma.com' })
})

test('Name aus einer Adresse für die Anzeige', () => {
  assert.equal(mailName('s.niederwieser@niederwiesergroup.com'), 'S. Niederwieser')
  assert.equal(mailName('anna-maria.muster@firma.com'), 'Anna Maria Muster')
  assert.equal(mailName(''), '')
})

test('Initialen für den Kreis (U06): dieselbe Regel wie bisher in der Kontokarte', () => {
  assert.equal(initials('Clara Beispiel'), 'CB')
  assert.equal(initials('anna maria muster'), 'AM') // nur die ersten beiden Namensteile
  assert.equal(initials('S. Niederwieser'), 'SN') // getrennt auch am Punkt
  assert.equal(initials('Emil'), 'E')
  assert.equal(initials('  Emil   Probe '), 'EP')
  assert.equal(initials(''), '?')
  assert.equal(initials(' . '), '?')
})
