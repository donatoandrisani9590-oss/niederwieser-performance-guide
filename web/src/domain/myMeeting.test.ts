// Gesprächstermin für den Mitarbeiter (Januar-Paket, 24.12.2026): nur, was jemand mit „Termin planen“ eingetragen hat.
process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { myMeeting } from './myMeeting.ts'
import type { MemberDoc } from './placement.ts'

const NOW = new Date('2027-01-10T09:00:00.000Z')
const m = (x: Record<string, unknown> = {}): MemberDoc => ({ id: 'm1', name: 'David Muster', scheduledAt: '2027-01-14T13:00:00.000Z', scheduledSource: 'manual', scheduledByName: 'Anna Testleiterin', ...x })
const at = (list: MemberDoc[], now = NOW) => myMeeting(list, '2026', now)

test('Eingetragener Termin mit Uhrzeit und wer ihn eingetragen hat', () => {
  assert.deepEqual(at([m()]), { at: '2027-01-14T13:00:00.000Z', by: 'Anna Testleiterin', past: false })
  assert.equal(at([m({ scheduledByName: undefined })])?.by, '')
})

test('Das Datum aus dem Bogen ist kein vereinbarter Termin und erscheint nicht, auch ohne Angabe der Herkunft nicht', () => {
  assert.equal(at([m({ scheduledSource: 'form' })]), null)
  assert.equal(at([m({ scheduledSource: undefined })]), null)
  assert.equal(at([m({ scheduledSource: null })]), null)
})

test('Nichts zu zeigen: kein Eintrag, kein Termin, gelöschter oder kaputter Termin, anderes Beurteilungsjahr', () => {
  assert.equal(at([]), null)
  for (const scheduledAt of [undefined, null, '', 'morgen']) assert.equal(at([m({ scheduledAt })]), null)
  assert.equal(at([m({ scheduledAt: '2026-01-14T13:00:00.000Z' })]), null)
})

test('Gespräch geführt: kein Termin mehr, nach der alten und der neuen Angabe', () => {
  assert.equal(at([m({ meetingDone: true, meetingDoneAt: '2027-01-14T15:00:00.000Z' })]), null)
  assert.equal(at([m({ meetingsByYear: { 2026: { reviewDone: true } } })]), null)
  // geführt im Vorjahr zählt nicht für dieses Jahr
  assert.equal(at([m({ meetingDone: true, meetingDoneAt: '2026-01-14T15:00:00.000Z' })])?.past, false)
})

test('Vergangen erst ab dem Folgetag: Am Tag selbst steht der Termin noch als Termin da', () => {
  assert.equal(at([m()], new Date('2027-01-14T21:00:00.000Z'))?.past, false)
  assert.equal(at([m()], new Date('2027-01-15T07:00:00.000Z'))?.past, true)
})

test('Mehrere Einträge derselben Person: der nächste kommende Termin, sonst der letzte vergangene', () => {
  const soon = m({ id: 'a', scheduledAt: '2027-01-12T08:00:00.000Z' }), later = m({ id: 'b' }), old = m({ id: 'c', scheduledAt: '2026-12-01T08:00:00.000Z' }), older = m({ id: 'd', scheduledAt: '2026-11-20T08:00:00.000Z' })
  assert.equal(at([later, old, soon])?.at, soon.scheduledAt)
  assert.equal(at([older, old])?.at, old.scheduledAt)
  assert.equal(at([{ ...soon, meetingsByYear: { 2026: { reviewDone: true } } }, later])?.at, later.scheduledAt)
})
