import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildNote, canWriteYear, closedYears, lockUpdate, noteId, NOTE_MAX } from './notes.ts'

const NOW = new Date('2026-12-01T09:00:00.000Z')
test('Interne Notiz: eigene Kennung je Beurteilung und Person, Anlagedatum bleibt, Länge begrenzt', () => {
  assert.equal(noteId('ap-1', 'u1'), 'ap-1_u1')
  const first = buildNote(null, { appraisalId: 'ap-1', employeeId: 'm1', note: 'Erste Notiz  \n' }, { uid: 'u1', email: 'fk@x' }, NOW)
  assert.deepEqual(first, { appraisalId: 'ap-1', employeeId: 'm1', userId: 'u1', by: 'fk@x', note: 'Erste Notiz', createdAt: NOW.toISOString(), updatedAt: NOW.toISOString() })
  const later = buildNote(first, { appraisalId: 'ap-1', employeeId: 'm1', note: 'x'.repeat(NOTE_MAX + 50) }, { uid: 'u1', email: 'fk@x' }, new Date('2026-12-02T09:00:00.000Z'))
  assert.deepEqual([later.createdAt, later.updatedAt, later.note.length], [NOW.toISOString(), '2026-12-02T09:00:00.000Z', NOTE_MAX])
})
test('Jahr abschließen: nur ausdrücklich geschlossene Jahre zählen; wieder öffnen hebt die Sperre auf; HR darf immer', () => {
  assert.deepEqual(lockUpdate('2025', true, 'hr@x', NOW), { year: '2025', closed: true, closedAt: NOW.toISOString(), closedBy: 'hr@x' })
  assert.deepEqual(lockUpdate('2025', false, 'hr@x', NOW), { year: '2025', closed: false, reopenedAt: NOW.toISOString(), reopenedBy: 'hr@x' })
  const closed = closedYears([{ year: '2025', closed: true }, { year: '2024', closed: false }, { year: 'x', closed: true }, { closed: true }, { year: '2023', closed: true }])
  assert.deepEqual(closed, ['2023', '2025'])
  assert.deepEqual([canWriteYear('2025', closed, false), canWriteYear('2026', closed, false), canWriteYear('2025', closed, true), canWriteYear('2025', [], false)], [false, true, true, true])
})
