process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { AppraisalDoc } from './placement.ts'
import { docRows, dueDates, dueInfo, managerRows, mostUrgentSelfDue, overdueLeaders, reminderText, shownDue, versionOverview, versionsOf, shareCandidates } from './hrView.ts'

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
test('Startseite für HR (U12): nur Führungskräfte mit Überfälligem, die meisten überfälligen Namen zuerst, dann nach Name', () => {
  const m = (id: string, name: string, userId: string) => ({ id, name, userId })
  const members = [
    m('a1', 'Clara', 'A'), m('a2', 'David', 'A'), m('b1', 'Frieda', 'B'), m('b2', 'Gustav', 'B'), m('b3', 'Hans', 'B'),
    m('c1', 'Ida', 'C'), m('d1', 'Jan', 'D'), m('e1', 'Kai', 'E'), m('e2', 'Lea', 'E'), m('e3', 'Max', 'E'),
  ]
  const docs = [
    d('s-a1', 'a1', 'A', 'self_assessment', 'completed', '2026'), d('s-c1', 'c1', 'C', 'self_assessment', 'completed', '2026'), d('r-c1', 'c1', 'C', 'review', 'completed', '2026'),
    ...['e1', 'e2', 'e3'].map((e) => d('s-' + e, e, 'E', 'self_assessment', 'completed', '2026')),
  ]
  const users = [{ uid: 'A', fullName: 'Anna' }, { uid: 'B', fullName: 'Bernd' }, { uid: 'C', fullName: 'Carla' }, { uid: 'D', fullName: 'Dora' }, { uid: 'E', fullName: 'Erik' }]
  const at = (day: string) => managerRows(members, docs, users, '2026', '–', new Date(day + 'T12:00:00'))
  const view = (rows: ReturnType<typeof at>) => overdueLeaders(rows).map((r) => [r.name, r.overdue.reduce((n, o) => n + o.names.length, 0)])
  // am letzten Tag der Frist ist nichts überfällig: Die Startseite zeigt dann gar nichts
  assert.deepEqual(overdueLeaders(at('2026-11-30')), [])
  // ab 01.12. die fehlenden Selbstreflexionen: Bernd (3) vor Anna und Dora (je 1, nach Name); Carla und Erik sind fertig
  assert.deepEqual(view(at('2026-12-01')), [['Bernd', 3], ['Anna', 1], ['Dora', 1]])
  // ab 01.02. zählen die Beurteilungen mit: gezählt werden Namen über alle Schritte, nicht die Zahl der Schritte
  const feb = at('2027-02-01')
  const order = feb.map((r) => r.name)
  assert.deepEqual(order, ['Anna', 'Bernd', 'Dora', 'Erik', 'Carla']) // managerRows ordnet nach Beurteilungsquote
  assert.deepEqual(view(feb), [['Bernd', 6], ['Anna', 3], ['Erik', 3], ['Dora', 2]])
  // dieselben Zeilen wie in managerRows (Überfälliges je Schritt unverändert), die Eingabe bleibt in ihrer Reihenfolge
  assert.deepEqual(overdueLeaders(feb)[1].overdue, [{ step: 'self', due: '2026-11-30', names: ['David'] }, { step: 'review', due: '2027-01-31', names: ['Clara', 'David'] }])
  assert.equal(overdueLeaders(feb)[0], feb.find((r) => r.name === 'Bernd'))
  assert.deepEqual(feb.map((r) => r.name), order)
  assert.deepEqual(overdueLeaders([]), [])
})
test('Frist zum nächsten Schritt (U07): Abbildung aller Schritte, Tage bis und seit der Frist, Schaltjahr', () => {
  const at = (day: string) => new Date(day + 'T12:00:00')
  const now = at('2026-10-01')
  // Gespräch zählt zur Beurteilung; erledigt hat keine Frist. Selbstreflexion ohne eingetragenen Termin: keine Frist
  // (Anweisung des Auftraggebers vom 04.12.2026, U07b; die Regel prüft der Test unten)
  assert.deepEqual((['self', 'reviewStart', 'reviewFinish', 'meeting', 'goalsStart', 'goalsFinish', 'done'] as const).map((s) => dueInfo(s, '2026', now)?.due ?? null),
    [null, '2027-01-31', '2027-01-31', '2027-01-31', '2027-02-28', '2027-02-28', null])
  assert.equal(dueInfo('done', '2026', now), null)
  // über die Umstellung auf Winterzeit (25.10.2026) hinweg: ganze Tage, keine Bruchteile
  assert.deepEqual(dueInfo('reviewStart', '2026', now), { due: '2027-01-31', days: 122, overdue: false })
  assert.deepEqual(dueInfo('reviewFinish', '2026', at('2027-01-26')), { due: '2027-01-31', days: 5, overdue: false })
  // letzter Tag der Frist: heute fällig, noch nicht überfällig (wie in managerRows)
  assert.deepEqual(dueInfo('reviewStart', '2026', at('2027-01-31')), { due: '2027-01-31', days: 0, overdue: false })
  assert.deepEqual(dueInfo('reviewStart', '2026', new Date('2027-01-31T23:59:00')), { due: '2027-01-31', days: 0, overdue: false })
  // Tag danach: seit 1 Tag überfällig
  assert.deepEqual(dueInfo('reviewStart', '2026', new Date('2027-02-01T00:01:00')), { due: '2027-01-31', days: 1, overdue: true })
  assert.deepEqual(dueInfo('meeting', '2026', at('2027-02-04')), { due: '2027-01-31', days: 4, overdue: true })
  // über die Umstellung auf Sommerzeit (28.03.2027) hinweg
  assert.deepEqual(dueInfo('reviewStart', '2026', at('2027-04-01')), { due: '2027-01-31', days: 60, overdue: true })
  // Schaltjahr: Zielvereinbarung für 2028 bis 29.02.2028
  assert.deepEqual(dueInfo('goalsFinish', '2027', at('2028-02-28')), { due: '2028-02-29', days: 1, overdue: false })
  assert.deepEqual(dueInfo('goalsStart', '2027', at('2028-02-29')), { due: '2028-02-29', days: 0, overdue: false })
  assert.deepEqual(dueInfo('goalsStart', '2027', at('2028-03-01')), { due: '2028-02-29', days: 1, overdue: true })
  // Überfällig wie in managerRows: dieselbe Grenze (Beurteilung; die HR-Liste behält auch für die Selbstreflexion den 30.11.)
  const members = [{ id: 'a1', name: 'Clara', userId: 'A' }]
  for (const day of ['2027-01-31', '2027-02-01']) {
    const hr = managerRows(members, [], [], '2026', '–', at(day))[0].overdue.some((o) => o.step === 'review')
    assert.equal(dueInfo('reviewStart', '2026', at(day))?.overdue, hr)
  }
  // Ein Termin ändert an den anderen Schritten nichts
  for (const s of ['reviewStart', 'reviewFinish', 'meeting', 'goalsStart', 'goalsFinish', 'done'] as const) {
    assert.deepEqual(dueInfo(s, '2026', at('2026-12-04'), '2026-12-06T09:00:00'), dueInfo(s, '2026', at('2026-12-04')))
  }
})
test('Frist der Selbstreflexion (U07b): 2 Tage vor dem eingetragenen Gesprächstermin, erst ab diesem Tag sichtbar', () => {
  const at = (day: string) => new Date(day + 'T12:00:00')
  const today = at('2026-12-04')
  // ohne (gültigen) Termin: keine Frist
  for (const none of [undefined, null, '', 'kein Datum']) assert.equal(dueInfo('self', '2026', today, none), null)
  // Termin in 5 und in 3 Tagen: Frist liegt noch vor uns, nichts anzeigen
  assert.equal(dueInfo('self', '2026', today, '2026-12-09T09:00:00'), null)
  assert.equal(dueInfo('self', '2026', today, '2026-12-07T09:00:00'), null)
  // Termin in 2 Tagen: heute fällig, noch nicht überfällig (auch spät abends)
  assert.deepEqual(dueInfo('self', '2026', today, '2026-12-06T09:00:00'), { due: '2026-12-04', days: 0, overdue: false })
  assert.deepEqual(dueInfo('self', '2026', new Date('2026-12-04T23:59:00'), '2026-12-06T09:00:00'), { due: '2026-12-04', days: 0, overdue: false })
  // Termin morgen: seit 1 Tag überfällig; Termin gestern (Selbstreflexion fehlt weiter): seit 3 Tagen
  assert.deepEqual(dueInfo('self', '2026', today, '2026-12-05T09:00:00'), { due: '2026-12-03', days: 1, overdue: true })
  assert.deepEqual(dueInfo('self', '2026', today, '2026-12-03T09:00:00'), { due: '2026-12-01', days: 3, overdue: true })
  // Monatswechsel (Termin am 1.12.), Jahreswechsel (Termin am 1.1.), Ende Februar im Gemein- und im Schaltjahr
  assert.deepEqual(dueInfo('self', '2026', at('2026-11-29'), '2026-12-01T09:00:00'), { due: '2026-11-29', days: 0, overdue: false })
  assert.equal(dueInfo('self', '2026', at('2026-12-29'), '2027-01-01T09:00:00'), null)
  assert.deepEqual(dueInfo('self', '2026', at('2026-12-30'), '2027-01-01T09:00:00'), { due: '2026-12-30', days: 0, overdue: false })
  assert.deepEqual(dueInfo('self', '2026', at('2027-01-02'), '2027-01-01T09:00:00'), { due: '2026-12-30', days: 3, overdue: true })
  assert.equal(dueInfo('self', '2026', at('2027-03-01'), '2027-03-01T09:00:00')?.due, '2027-02-27')
  assert.equal(dueInfo('self', '2027', at('2028-03-01'), '2028-03-01T09:00:00')?.due, '2028-02-28')
  // Kalendertag in lokaler Zeit: 23:30 UTC am 5.12. ist in Italien schon der 6.12. um 0:30, die Frist also der 4.12.
  assert.deepEqual(dueInfo('self', '2026', today, '2026-12-05T23:30:00.000Z'), { due: '2026-12-04', days: 0, overdue: false })
  assert.deepEqual(dueInfo('self', '2026', today, '2026-12-06T00:10:00'), { due: '2026-12-04', days: 0, overdue: false })
  // Zeitumstellung Ende Oktober (25.10.2026): 23:30 UTC am 26.10. ist 0:30 am 27.10. (Winterzeit), Frist 25.10.
  const dst = '2026-10-26T23:30:00.000Z'
  assert.equal(dueInfo('self', '2026', new Date('2026-10-24T23:59:00'), dst), null)
  assert.deepEqual(dueInfo('self', '2026', new Date('2026-10-25T00:30:00'), dst), { due: '2026-10-25', days: 0, overdue: false })
  assert.deepEqual(dueInfo('self', '2026', new Date('2026-10-26T00:01:00'), dst), { due: '2026-10-25', days: 1, overdue: true })
  assert.deepEqual(dueInfo('self', '2026', at('2026-11-04'), dst), { due: '2026-10-25', days: 10, overdue: true })
  // Die HR-Liste und ihre Fristen bleiben beim 30.11.
  assert.equal(dueDates('2026').self, '2026-11-30')
  assert.deepEqual(managerRows([{ id: 'a1', name: 'Clara', userId: 'A', scheduledAt: '2027-01-20T09:00:00.000Z' }], [], [], '2026', '–', at('2026-12-01'))[0].overdue,
    [{ step: 'self', due: '2026-11-30', names: ['Clara'] }])
})
test('„Jetzt dran“, Gruppe Selbstreflexion (U07b): die dringendste Frist der Gruppe, nur wer eine Fristzeile bekäme', () => {
  const today = new Date('2026-12-04T12:00:00')
  const rows = [
    { who: 'Anna', scheduledAt: null }, { who: 'Berta', scheduledAt: '2026-12-09T09:00:00' },
    { who: 'Carl', scheduledAt: '2026-12-06T09:00:00' }, { who: 'Dora', scheduledAt: '2026-12-03T09:00:00' },
  ]
  assert.deepEqual(mostUrgentSelfDue(rows, '2026', today), { who: 'Dora', scheduledAt: '2026-12-03T09:00:00', info: { due: '2026-12-01', days: 3, overdue: true } })
  assert.deepEqual(mostUrgentSelfDue(rows.slice(0, 3), '2026', today)?.who, 'Carl')
  // ohne Termin oder mit Frist erst später: keine Fristzeile
  assert.equal(mostUrgentSelfDue(rows.slice(0, 2), '2026', today), null)
  assert.equal(mostUrgentSelfDue([], '2026', today), null)
  // gleiche Frist: die erste in der Liste
  assert.equal(mostUrgentSelfDue([{ who: 'Emil', scheduledAt: '2026-12-05T08:00:00' }, { who: 'Frieda', scheduledAt: '2026-12-05T16:00:00' }], '2026', today)?.who, 'Emil')
})
test('Fristzeile ab 01.02. (U07c): offene Selbstreflexion ohne greifende Termin-Frist zeigt die abgelaufene Beurteilungsfrist', () => {
  // Entscheidung des Auftraggebers vom 04.12.2026: ab dem Tag nach der Beurteilungsfrist (31.01.) diese als überfällig,
  // wenn die Selbstreflexion fehlt und der Gesprächstermin keine Fristzeile ergibt. Nur Anzeige.
  const at = (day: string) => new Date(day + 'T12:00:00')
  const review = (days: number) => ({ due: '2027-01-31', days, overdue: true, of: 'review' })
  // ohne (gültigen) Termin: bis einschließlich 31.01. nichts (keine „heute fällig“-Zeile aus der Beurteilungsfrist)
  for (const day of ['2026-07-01', '2026-11-30', '2026-12-04', '2027-01-15', '2027-01-31']) assert.equal(shownDue('self', '2026', at(day)), null, day)
  assert.equal(shownDue('self', '2026', new Date('2027-01-31T23:59:00')), null)
  // am 01.02.: seit 1 Tag überfällig, auch gleich nach Mitternacht; danach weiter gezählt
  assert.deepEqual(shownDue('self', '2026', new Date('2027-02-01T00:01:00')), review(1))
  for (const none of [undefined, null, '', 'kein Datum']) assert.deepEqual(shownDue('self', '2026', at('2027-02-05'), none), review(5))
  // über die Umstellung auf Sommerzeit (28.03.2027) hinweg: ganze Tage
  assert.deepEqual(shownDue('self', '2026', at('2027-04-01')), review(60))
  // Termin in 10 und in 3 Tagen: Die Frist aus dem Termin liegt noch vor uns, also die Beurteilungsfrist
  assert.deepEqual(shownDue('self', '2026', at('2027-02-05'), '2027-02-15T09:00:00'), review(5))
  assert.deepEqual(shownDue('self', '2026', at('2027-02-05'), '2027-02-08T09:00:00'), review(5))
  // Termin in 2 Tagen oder gestern: Die Frist aus dem Termin (U07b) hat Vorrang
  assert.deepEqual(shownDue('self', '2026', at('2027-02-05'), '2027-02-07T09:00:00'), { due: '2027-02-05', days: 0, overdue: false, of: 'self' })
  assert.deepEqual(shownDue('self', '2026', at('2027-02-05'), '2027-02-04T09:00:00'), { due: '2027-02-02', days: 3, overdue: true, of: 'self' })
  // vor dem 01.02. mit Termin wie in U07b: Fristzeile nur aus dem Termin, sonst nichts
  assert.equal(shownDue('self', '2026', at('2026-12-04'), '2026-12-09T09:00:00'), null)
  assert.deepEqual(shownDue('self', '2026', at('2026-12-04'), '2026-12-03T09:00:00'), { due: '2026-12-01', days: 3, overdue: true, of: 'self' })
  // Termin weit weg am 31.01.: noch nichts
  assert.equal(shownDue('self', '2026', at('2027-01-31'), '2027-02-20T09:00:00'), null)
  // Das neue Jahr hat seine eigene Beurteilungsfrist (31.01. des Folgejahres): im Februar dort nichts. Vorjahre
  // blendet DueNote aus (nur laufendes Geschäftsjahr), wie bei allen Fristen
  assert.equal(shownDue('self', '2027', at('2027-02-05')), null)
  // Andere Schritte: genau dueInfo, mit der Frist des Schritts als Kennung; erledigt hat keine Frist
  const of = { reviewStart: 'review', reviewFinish: 'review', meeting: 'review', goalsStart: 'goals', goalsFinish: 'goals' } as const
  for (const day of ['2026-10-01', '2027-01-31', '2027-02-01', '2027-02-05', '2027-03-01']) {
    for (const s of ['reviewStart', 'reviewFinish', 'meeting', 'goalsStart', 'goalsFinish'] as const) {
      for (const termin of [undefined, '2027-02-07T09:00:00']) assert.deepEqual(shownDue(s, '2026', at(day), termin), { ...dueInfo(s, '2026', at(day), termin), of: of[s] }, `${s} ${day}`)
    }
    assert.equal(shownDue('done', '2026', at(day)), null)
  }
  // dueInfo selbst, dueDates und managerRows bleiben, wie sie sind
  assert.equal(dueInfo('self', '2026', at('2027-02-05')), null)
  assert.equal(dueDates('2026').self, '2026-11-30')
  assert.deepEqual(managerRows([{ id: 'a1', name: 'Clara', userId: 'A' }], [], [], '2026', '–', at('2027-02-05'))[0].overdue.map((o) => [o.step, o.due]),
    [['self', '2026-11-30'], ['review', '2027-01-31']])
  // „Jetzt dran“: Die dringendste Selbstreflexions-Frist zählt nur Fristen aus dem Termin; die Beurteilungsfrist gilt für
  // alle gleich und steht dort ohne Namen
  const rows = [{ who: 'Anna', scheduledAt: null }, { who: 'Berta', scheduledAt: '2027-02-15T09:00:00' }]
  assert.equal(mostUrgentSelfDue(rows, '2026', at('2027-02-05')), null)
  assert.equal(mostUrgentSelfDue([...rows, { who: 'Carl', scheduledAt: '2027-02-07T09:00:00' }], '2026', at('2027-02-05'))?.who, 'Carl')
})
test('Erinnerungstext: Anrede, je Schritt die Namen und die Frist', () => {
  const text = reminderText('Anna Testleiterin', [{ step: 'self', due: '2026-11-30', names: ['David'] }, { step: 'review', due: '2027-01-31', names: ['Clara', 'David'] }],
    { hello: (n: string) => `Hallo ${n},`, intro: 'offen:', line: (s: string, due: string, names: string) => `- ${s} (bis ${due}): ${names}`, steps: { self: 'Selbstreflexion', review: 'Beurteilung', goals: 'Ziele' }, bye: 'Danke' }, (x: string) => x.split('-').reverse().join('.'))
  assert.equal(text, 'Hallo Anna,\n\noffen:\n- Selbstreflexion (bis 30.11.2026): David\n- Beurteilung (bis 31.01.2027): Clara, David\n\nDanke')
})
