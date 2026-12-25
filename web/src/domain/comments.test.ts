import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildPost, buildThread, isUnread, openThreads, resolveUpdate, sortThreads, threadsAt, toThread, COMMENT_MAX } from './comments.ts'

const anna = { uid: 'uidAnna123', email: 'Anna@Firma.de', name: 'Anna' }
const bernd = { uid: 'uidBernd456', email: 'bernd@firma.de', name: 'Bernd' }
const base = { appraisalId: 'a1', employeeId: 'm1', anchor: { key: 'core:komm', label: 'Kommunikation' }, valueAtCreate: 'Stufe 4', kind: 'differ' as const, proposal: 3, text: 'Ich sehe das anders, weil …' }
const t0 = new Date('2026-12-03T10:00:00.000Z'), t1 = new Date('2026-12-03T11:00:00.000Z')

test('Neuer Faden: Begründung ist Pflicht, Vorschlag nur als Stufe 1 bis 5 und nur bei „Sehe ich anders“', () => {
  assert.equal(buildThread({ ...base, text: '   ' }, anna, t0), null)
  const t = buildThread(base, anna, t0)!
  assert.equal(t.status, 'open'); assert.equal(t.proposal, 3); assert.equal(t.createdBy, 'anna@firma.de'); assert.equal(t.posts.length, 1)
  assert.deepEqual(t.readBy, { uidAnna123: t0.toISOString() })
  assert.equal('proposal' in buildThread({ ...base, proposal: 7 }, anna, t0)!, false)
  assert.equal('proposal' in buildThread({ ...base, kind: 'note' }, anna, t0)!, false)
  assert.equal(buildThread({ ...base, text: 'x'.repeat(COMMENT_MAX + 50) }, anna, t0)!.posts[0].text.length, COMMENT_MAX)
})

test('Ungelesen: nur wenn jemand anderes nach dem eigenen Blick geschrieben hat', () => {
  const t = { ...buildThread(base, anna, t0)!, id: 'x' }
  assert.equal(isUnread(t, anna.uid), false)
  assert.equal(isUnread(t, bernd.uid), true)
  const answered = { ...t, posts: [...t.posts, buildPost('Einverstanden', bernd, t1)], updatedAt: t1.toISOString(), readBy: { ...t.readBy, [bernd.uid]: t1.toISOString() } }
  assert.equal(isUnread(answered, anna.uid), true)
  assert.equal(isUnread(answered, bernd.uid), false)
})

test('Erledigen und wieder öffnen; Zählung und Reihenfolge', () => {
  const done = resolveUpdate(true, bernd, t1)
  assert.equal(done.status, 'resolved'); assert.equal(done.resolvedBy, 'bernd@firma.de'); assert.equal(done['readBy.uidBernd456'], t1.toISOString())
  assert.equal(resolveUpdate(false, anna, t1).status, 'open')
  const a = toThread('a', { ...buildThread(base, anna, t0)!, status: 'resolved' }), b = toThread('b', { ...buildThread({ ...base, anchor: { key: 'goal:1', label: 'Ziel' } }, bernd, t1)! })
  assert.deepEqual(openThreads([a, b]).map((x) => x.id), ['b'])
  assert.deepEqual(sortThreads([a, b]).map((x) => x.id), ['b', 'a'])
  assert.deepEqual(threadsAt([a, b], 'core:komm').map((x) => x.id), ['a'])
})

test('Unvollständiger Eintrag bricht die Ansicht nicht', () => {
  const t = toThread('z', { posts: [null, { text: 'hallo' }], proposal: 9 })
  assert.equal(t.status, 'open'); assert.equal(t.posts.length, 1); assert.equal(t.proposal, undefined); assert.deepEqual(t.readBy, {})
})
