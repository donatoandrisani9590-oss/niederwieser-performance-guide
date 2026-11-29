process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nameConfirmed, shareWithManagerUpdate, trashHead, unshareManagerUpdate, emailUpdate, isEmail, meetingUpdate, newAccessCode, newMemberDoc, scheduleClear, scheduleUpdate, shareUpdate } from './memberActions.ts'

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
