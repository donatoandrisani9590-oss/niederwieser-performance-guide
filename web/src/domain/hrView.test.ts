process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { AppraisalDoc } from './placement.ts'
import { docRows, dueDates, dueInfo, managerRows, reminderText, versionOverview, versionsOf, shareCandidates } from './hrView.ts'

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

test('Versionen: nur Beurteilungen in der Liste, zuletzt geänderte zuerst; gezählt wird über alle Unterlagen', () => {
  const docs = [
    { id: 'a', type: 'review', updatedAt: '2026-01-01', versionHistory: [{ gpsScore: 3 }, { gpsScore: 2 }] },
    { id: 'b', updatedAt: '2026-03-01' }, { id: 'c', type: 'goals', updatedAt: '2026-05-01', versionHistory: [{}] }, { id: 'd', type: 'review', createdAt: '2026-02-01', versionHistory: 'kaputt' },
  ]
  const v = versionOverview(docs)
  assert.deepEqual([v.reviews.map((d) => d.id), v.withVersions, v.total], [['b', 'd', 'a'], 2, 3])
  assert.deepEqual(versionsOf(docs[3]), [])
})

test('Sammel-Freigabe: nur abgeschlossene Beurteilungen des Jahres mit E-Mail; Geteiltes und Zurückgenommenes bleibt', () => {
  const members = [{ id: 'm1', email: 'a@x' }, { id: 'm2', email: ' ' }, { id: 'm3', email: 'c@x' }, { id: 'm4', email: 'd@x' }]
  const docs = [
    { id: 'r1', type: 'review', status: 'completed', period: '2026', employeeId: 'm1' }, { id: 'r2', type: 'review', status: 'completed', period: '2026', employeeId: 'm2' },
    { id: 'r3', type: 'review', status: 'completed', period: '2026', employeeId: 'm3', sharedWithEmployee: true }, { id: 'r4', type: 'review', status: 'completed', period: '2026', employeeId: 'm4', sharedWithEmployee: false, sharedRevokedAt: '2026-12-01' },
    { id: 'r5', type: 'review', status: 'draft', period: '2026', employeeId: 'm1' }, { id: 'r6', type: 'review', status: 'completed', period: '2025', employeeId: 'm1' }, { id: 'r7', status: 'completed', period: '2026', employeeId: 'm1' },
  ]
  const c = shareCandidates(docs, members, '2026')
  assert.deepEqual([c.ready.map((x) => x.a.id), c.noEmail, c.revoked, c.shared], [['r1'], 1, 1, 1])
})

test('Fristen und Überfälliges: erst nach der Frist, nur was nicht abgeschlossen vorliegt', () => {
  assert.deepEqual(dueDates('2026'), { self: '2026-11-30', review: '2027-01-31', goals: '2027-02-28' })
  assert.equal(dueDates('2027').goals, '2028-02-29') // Schaltjahr
  const members = [{ id: 'a1', name: 'Clara', userId: 'A', ownerEmail: 'Anna@X' }, { id: 'a2', name: 'David', userId: 'A' }]
  const docs = [d('s1', 'a1', 'A', 'self_assessment', 'completed', '2026'), d('r2', 'a2', 'A', 'review', 'draft', '2026'), d('g1', 'a1', 'A', 'goals', 'completed', '2027')]
  const at = (day: string) => managerRows(members, docs, [], '2026', '–', new Date(day + 'T12:00:00'))[0]
  assert.deepEqual(at('2026-11-30').overdue, []) // am letzten Tag der Frist noch nicht überfällig
  assert.deepEqual(at('2026-12-01').overdue, [{ step: 'self', due: '2026-11-30', names: ['David'] }])
  assert.deepEqual(at('2027-03-01').overdue, [
    { step: 'self', due: '2026-11-30', names: ['David'] }, { step: 'review', due: '2027-01-31', names: ['Clara', 'David'] }, { step: 'goals', due: '2027-02-28', names: ['David'] },
  ])
  assert.equal(at('2027-03-01').email, 'anna@x')
})
test('Frist zum nächsten Schritt (U07): Abbildung aller Schritte, Tage bis und seit der Frist, Schaltjahr', () => {
  const at = (day: string) => new Date(day + 'T12:00:00')
  const now = at('2026-10-01')
  // Gespräch zählt zur Beurteilung; erledigt hat keine Frist
  assert.deepEqual((['self', 'reviewStart', 'reviewFinish', 'meeting', 'goalsStart', 'goalsFinish', 'done'] as const).map((s) => dueInfo(s, '2026', now)?.due ?? null),
    ['2026-11-30', '2027-01-31', '2027-01-31', '2027-01-31', '2027-02-28', '2027-02-28', null])
  assert.equal(dueInfo('done', '2026', now), null)
  // über die Umstellung auf Winterzeit (25.10.2026) hinweg: ganze Tage, keine Bruchteile
  assert.deepEqual(dueInfo('self', '2026', now), { due: '2026-11-30', days: 60, overdue: false })
  assert.deepEqual(dueInfo('self', '2026', at('2026-11-25')), { due: '2026-11-30', days: 5, overdue: false })
  // letzter Tag der Frist: heute fällig, noch nicht überfällig (wie in managerRows)
  assert.deepEqual(dueInfo('self', '2026', at('2026-11-30')), { due: '2026-11-30', days: 0, overdue: false })
  assert.deepEqual(dueInfo('self', '2026', new Date('2026-11-30T23:59:00')), { due: '2026-11-30', days: 0, overdue: false })
  // Tag danach: seit 1 Tag überfällig
  assert.deepEqual(dueInfo('self', '2026', new Date('2026-12-01T00:01:00')), { due: '2026-11-30', days: 1, overdue: true })
  assert.deepEqual(dueInfo('meeting', '2026', at('2027-02-04')), { due: '2027-01-31', days: 4, overdue: true })
  // über die Umstellung auf Sommerzeit (28.03.2027) hinweg
  assert.deepEqual(dueInfo('reviewStart', '2026', at('2027-04-01')), { due: '2027-01-31', days: 60, overdue: true })
  // Schaltjahr: Zielvereinbarung für 2028 bis 29.02.2028
  assert.deepEqual(dueInfo('goalsFinish', '2027', at('2028-02-28')), { due: '2028-02-29', days: 1, overdue: false })
  assert.deepEqual(dueInfo('goalsStart', '2027', at('2028-02-29')), { due: '2028-02-29', days: 0, overdue: false })
  assert.deepEqual(dueInfo('goalsStart', '2027', at('2028-03-01')), { due: '2028-02-29', days: 1, overdue: true })
  // Überfällig wie in managerRows: dieselbe Grenze
  const members = [{ id: 'a1', name: 'Clara', userId: 'A' }]
  for (const day of ['2026-11-30', '2026-12-01']) {
    const hr = managerRows(members, [], [], '2026', '–', at(day))[0].overdue.some((o) => o.step === 'self')
    assert.equal(dueInfo('self', '2026', at(day))?.overdue, hr)
  }
})
test('Erinnerungstext: Anrede, je Schritt die Namen und die Frist', () => {
  const text = reminderText('Anna Testleiterin', [{ step: 'self', due: '2026-11-30', names: ['David'] }, { step: 'review', due: '2027-01-31', names: ['Clara', 'David'] }],
    { hello: (n: string) => `Hallo ${n},`, intro: 'offen:', line: (s: string, due: string, names: string) => `- ${s} (bis ${due}): ${names}`, steps: { self: 'Selbstreflexion', review: 'Beurteilung', goals: 'Ziele' }, bye: 'Danke' }, (x: string) => x.split('-').reverse().join('.'))
  assert.equal(text, 'Hallo Anna,\n\noffen:\n- Selbstreflexion (bis 30.11.2026): David\n- Beurteilung (bis 31.01.2027): Clara, David\n\nDanke')
})
