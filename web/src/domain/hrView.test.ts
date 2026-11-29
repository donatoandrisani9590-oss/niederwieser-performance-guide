process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { AppraisalDoc } from './placement.ts'
import { docRows, managerRows } from './hrView.ts'

const d = (id: string, employeeId: string, userId: string, type: string, status: string, period: string, extra: Record<string, unknown> = {}): AppraisalDoc =>
  ({ id, employeeId, userId, type, status, period, createdAt: '2026-11-10T09:00:00.000Z', ...extra })

test('Stand je Führungskraft: Zählung je Team, offene Namen, Reihenfolge nach Offenem', () => {
  const members = [{ id: 'a1', name: 'Clara', userId: 'A' }, { id: 'a2', name: 'David', userId: 'A' }, { id: 'b1', name: 'Frieda', userId: 'B', ownerEmail: 'bernd@x' }, { id: 'x', name: 'Ohne', userId: '' }]
  const docs = [
    d('r1', 'a1', 'A', 'review', 'completed', '2026', { gpsScore: 3.9, managerName: 'Anna aus Unterlage' }), d('r2', 'a2', 'A', 'review', 'draft', '2026'),
    d('s1', 'a1', 'A', 'self_assessment', 'completed', '2026'), d('g1', 'a1', 'A', 'goals', 'completed', '2027'),
    d('r3', 'b1', 'B', 'review_pdf', 'pdf_uploaded', '2026', { isPdfUpload: true }),
  ]
  const rows = managerRows(members, docs, [{ uid: 'A', fullName: 'Anna Testleiterin' }], '2026', 'Ohne Zuordnung')
  assert.deepEqual(rows.map((r) => [r.name, r.n, r.self, r.review, r.goals, r.open]), [
    ['Ohne Zuordnung', 1, 0, 0, 0, ['Ohne']],
    ['Anna Testleiterin', 2, 1, 1, 1, ['David']],
    ['bernd@x', 1, 0, 1, 0, []],
  ])
  const list = docRows(members, docs, rows, '2026')
  assert.deepEqual(list.map((r) => [r.employee, r.kind, r.year, r.manager, r.gps]), [
    ['Clara', 'goals', '2027', 'Anna Testleiterin', null], ['Clara', 'review', '2026', 'Anna Testleiterin', 3.9], ['Clara', 'self', '2026', 'Anna Testleiterin', null],
    ['David', 'review', '2026', 'Anna Testleiterin', null], ['Frieda', 'pdf', '2026', 'bernd@x', null],
  ])
  assert.deepEqual(docRows(members, docs, rows, '2025'), [])
})
