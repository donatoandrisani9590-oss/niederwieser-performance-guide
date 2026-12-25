import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeNotices, newCount, noticeHref, reviewNotices, selfNotices, storedNotice } from './notices.ts'

const members = [{ id: 'm1', name: 'Clara Beispiel' }]
const since = '2026-11-01T00:00:00.000Z'

test('Selbstreflexion: nur abgegeben, nur eigene/geteilte Mitarbeiter, nur seit dem Stichtag, Jahr nach Zyklus', () => {
  const docs = [
    { id: 's1', employeeId: 'm1', type: 'self_assessment', status: 'completed', createdAt: '2026-11-20T08:00:00.000Z', submittedAt: '2026-12-03T08:00:00.000Z' },
    { id: 's2', employeeId: 'm1', type: 'self_assessment', status: 'draft', createdAt: '2026-11-20T08:00:00.000Z' },
    { id: 's3', employeeId: 'mX', type: 'self_assessment', status: 'completed', submittedAt: '2026-12-03T08:00:00.000Z' },
    { id: 's4', employeeId: 'm1', type: 'self_assessment', status: 'submitted_self', submittedAt: '2026-10-01T08:00:00.000Z' },
    { id: 's5', employeeId: 'm1', type: 'self_pdf', status: 'completed', submittedAt: '2026-12-03T08:00:00.000Z' },
    { id: 's6', employeeId: 'm1', type: 'review', status: 'completed', submittedAt: '2026-12-03T08:00:00.000Z' },
  ]
  const r = selfNotices(members, docs, since)
  assert.equal(r.length, 1)
  assert.deepEqual(r[0], { id: 's1:2026-12-03T08:00:00.000Z'.replace(/^/, 'self:'), kind: 'self_submitted', at: '2026-12-03T08:00:00.000Z', memberId: 'm1', memberName: 'Clara Beispiel', year: '2026' })
  assert.equal(noticeHref(r[0]), '/team/selbst?m=m1&jahr=2026')
})

test('Beurteilung freigegeben: nur Art review mit Freigabe seit dem Stichtag', () => {
  const docs = [
    { id: 'r1', employeeId: 'm1', type: 'review', sharedWithEmployee: true, sharedWithEmployeeAt: '2026-12-05T10:00:00.000Z', createdAt: '2026-11-10T10:00:00.000Z' },
    { id: 'r2', employeeId: 'm1', type: 'review', sharedWithEmployee: false, sharedWithEmployeeAt: '2026-12-05T10:00:00.000Z' },
    { id: 'r3', employeeId: 'm1', type: 'goals', sharedWithEmployee: true, sharedWithEmployeeAt: '2026-12-05T10:00:00.000Z' },
  ]
  const r = reviewNotices(members, docs, since)
  assert.equal(r.length, 1)
  assert.equal(r[0].year, '2026')
  assert.equal(noticeHref(r[0]), '/ich?beurteilung=2026') // Rollen-Durchgang M1: öffnet die Beurteilung direkt
  assert.equal(noticeHref({ ...r[0], year: '' }), '/ich')
})

test('Gespeicherte Mitteilung, Reihenfolge, Zähler und Links beim Teilen', () => {
  assert.equal(storedNotice('x', { kind: 'unbekannt', at: '2026-12-01' }), null)
  const ended = storedNotice('n1', { kind: 'share_ended', at: '2026-12-06T09:00:00.000Z', role: 'removed', memberId: 'm1', memberName: 'Clara Beispiel', byName: '', byEmail: 'a@x.com' })!
  assert.equal(ended.byName, '')
  assert.equal(ended.byEmail, 'a@x.com')
  assert.equal(noticeHref(ended), '')
  const owner = storedNotice('n2', { kind: 'share_ended', at: '2026-12-07T09:00:00.000Z', role: 'owner', memberId: 'm1', byName: 'Bernd Testmann' })!
  assert.equal(noticeHref(owner), '/team/akte?m=m1')
  // nicht mehr im eigenen Team: lesbar, aber ohne Link; Namen der Betroffenen kommen mit
  assert.equal(noticeHref({ ...owner, gone: true }), '')
  assert.equal(storedNotice('n3', { kind: 'share_started', at: '2026-12-07T10:00:00.000Z', role: 'owner', others: 'b@x.com', othersNames: 'Bernd Testmann' })!.othersNames, 'Bernd Testmann')
  const list = mergeNotices([[ended], [owner, ended]])
  assert.deepEqual(list.map((n) => n.id), ['n:n2', 'n:n1'])
  assert.equal(newCount(list, '2026-12-06T12:00:00.000Z'), 1)
  assert.equal(newCount(list, ''), 2)
})

test('Nachträgliche Änderung: Mitarbeiter bekommt eigenen Eintrag, HR einen mit Link zur Beurteilung', async () => {
  const { changedReviewNotices } = await import('./notices.ts')
  const doc = { id: 'r1', type: 'review', employeeId: 'm1', sharedWithEmployee: true, sharedWithEmployeeAt: '2026-11-03T00:00:00.000Z', sharedChangedAt: '2026-12-21T10:00:00.000Z', sharedChangedByName: 'Anna Leitung', sharedChangedBy: 'fk@test.local', period: '2026', formData: { date: '2026-11-02' } }
  const mine = reviewNotices(members, [doc], since)
  assert.deepEqual(mine.map((n) => n.kind), ['review_shared', 'review_changed'])
  assert.equal(mine[1].byName, 'Anna Leitung')
  assert.equal(noticeHref(mine[1]), '/ich?beurteilung=2026')
  assert.equal(reviewNotices(members, [{ ...doc, sharedChangedAt: '2026-10-01T00:00:00.000Z' }], since).length, 1)
  const hr = changedReviewNotices([doc, { ...doc, id: 'r2', sharedChangedAt: '' }], new Map([['m1', 'Clara Beispiel']]), since)
  assert.equal(hr.length, 1)
  assert.equal(hr[0].kind, 'review_changed_hr')
  assert.match(noticeHref(hr[0]), /^\/team\/beurteilung\?m=m1&jahr=\d{4}&id=r1$/)
})
