import { test } from 'node:test'
import assert from 'node:assert/strict'
import { auditRows, filterAudit } from './auditView.ts'

test('Protokoll: neueste zuerst, Ziel und Detail lesbar, Unbekanntes bleibt sichtbar', () => {
  const rows = auditRows([
    { id: '1', at: '2026-01-01T08:00:00Z', by: 'hr@x', action: 'user_renamed', targetEmail: 'a@x', from: 'A', to: 'Anna B' },
    { id: '2', at: '2026-03-01T08:00:00Z', by: 'hr@x', action: 'review_changed_by_hr', target: 'ap-1', employeeId: 'm1', reason: 'Tippfehler', gpsBefore: 3.2, gpsAfter: 3.4 },
    { id: '3', at: '2026-02-01T08:00:00Z', by: 'fk@x', action: 'etwas_neues', target: 'x/1' },
    { id: '4', at: '2026-02-15T08:00:00Z', by: 'fk@x', action: 'member_trashed', memberName: 'Clara' },
  ])
  assert.deepEqual(rows.map((r) => [r.id, r.group, r.known, r.target, r.detail]), [
    ['2', 'docs', true, 'ap-1', 'Tippfehler · GPS 3.2 → 3.4'], ['4', 'people', true, 'Clara', ''], ['3', 'other', false, 'x/1', ''], ['1', 'accounts', true, 'a@x', 'A → Anna B'],
  ])
  assert.deepEqual(filterAudit(rows, 'accounts', '').map((r) => r.id), ['1'])
  assert.deepEqual(filterAudit(rows, 'all', 'CLARA').map((r) => r.id), ['4'])
  assert.deepEqual(filterAudit(rows, 'all', 'tippfehler').map((r) => r.id), ['2'])
  assert.deepEqual(filterAudit(rows, 'other', '').map((r) => r.id), ['3'])
})
