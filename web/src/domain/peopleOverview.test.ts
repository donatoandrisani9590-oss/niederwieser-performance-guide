// HR-Liste aller Personen (Januar-Paket, 24.12.2026): Stand und nächster Schritt je Person, dieselben Regeln wie
// „Stand je Führungskraft“ (managerRows) und Team-Übersicht (nextStep).
process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { managerRows } from './hrView.ts'
import { filterPeople, peopleRows, peopleViewQuery, readPeopleView, sortPeople, stepCounts } from './peopleOverview.ts'
import type { AppraisalDoc, MemberDoc } from './placement.ts'

const at = (d: string) => `${d}T10:00:00.000Z`
const doc = (id: string, employeeId: string, type: string, status: string, x: Record<string, unknown> = {}): AppraisalDoc => ({ id, employeeId, type, status, userId: 'A', period: type === 'goals' ? '2027' : '2026', createdAt: at('2026-12-10'), updatedAt: at('2026-12-10'), ...x })
const members: MemberDoc[] = [
  { id: 'fertig', name: 'Zoe Fertig', position: 'Einkauf', userId: 'A', meetingsByYear: { 2026: { reviewDone: true } } },
  { id: 'gespraech', name: 'Emil Probe', userId: 'A' },
  { id: 'nichts', name: 'David Muster', userId: 'B' },
  { id: 'begonnen', name: 'Clara Beispiel', userId: 'B' },
  { id: 'ohne', name: '', userId: '' },
]
const docs: AppraisalDoc[] = [
  doc('s1', 'fertig', 'self', 'completed'), doc('r1', 'fertig', 'review', 'completed'), doc('g1', 'fertig', 'goals', 'completed'),
  doc('r2', 'gespraech', 'review', 'completed'),
  doc('s4', 'begonnen', 'self', 'draft'),
]
const users = [{ uid: 'A', name: 'Anna Testleiterin' }, { uid: 'B', name: 'Bernd Testmann' }]
const rows = (now: string) => peopleRows(members, docs, users, '2026', 'Ohne Zuordnung', new Date(at(now)))
const by = (list: ReturnType<typeof rows>, id: string) => list.find((r) => r.id === id)!

test('Je Person nächster Schritt mit Frist und Führungskraft, nach Name sortiert, niemand fehlt', () => {
  const list = rows('2026-11-20')
  assert.deepEqual(list.map((r) => r.id), ['ohne', 'begonnen', 'nichts', 'gespraech', 'fertig'])
  assert.deepEqual(list.map((r) => [r.step, r.due]), [['self', '2026-11-30'], ['reviewStart', '2027-01-31'], ['self', '2026-11-30'], ['meeting', '2027-01-31'], ['done', null]])
  assert.deepEqual([by(list, 'fertig').manager, by(list, 'nichts').manager, by(list, 'ohne').manager], ['Anna Testleiterin', 'Bernd Testmann', 'Ohne Zuordnung'])
  assert.equal(list.every((r) => r.late.length === 0), true)
})

test('Überfällig je Person: Summen stimmen mit „Stand je Führungskraft“ überein; das offene Gespräch kommt dazu', () => {
  for (const day of ['2026-11-30', '2026-12-24', '2027-02-01', '2027-03-01']) {
    const list = rows(day), leaders = managerRows(members, docs, users, '2026', 'Ohne Zuordnung', new Date(at(day)))
    for (const l of leaders) for (const k of ['self', 'review', 'goals'] as const) {
      // managerRows nennt Personen beim Namen; Einträge ohne Namen stehen dort nicht
      const mine = list.filter((r) => r.managerUid === l.uid && r.late.includes(k) && r.name).length
      assert.equal(mine, l.overdue.find((o) => o.step === k)?.names.length || 0, `${day} ${l.name} ${k}`)
    }
  }
  assert.deepEqual(by(rows('2026-12-24'), 'begonnen').late, ['self']) // begonnen, aber nicht abgeschickt
  assert.deepEqual(by(rows('2027-01-31'), 'gespraech').late, ['self'])
  assert.deepEqual(by(rows('2027-02-01'), 'gespraech').late, ['self', 'meeting'])
  assert.deepEqual(by(rows('2027-02-01'), 'nichts').late, ['self', 'review']) // ohne Beurteilung nicht doppelt auch das Gespräch
  assert.deepEqual(by(rows('2027-03-01'), 'fertig').late, [])
})

test('Filter: Führungskraft, Schritt, nur Überfällige und Suche in Name, Position und Führungskraft', () => {
  const list = rows('2026-12-24'), v = { jahr: '2026', fk: '', schritt: '' as const, spaet: false }
  const ids = (x: Partial<{ fk: string; schritt: 'self' | 'done' | 'meeting' | ''; spaet: boolean }>, q = '') => filterPeople(list, { ...v, ...x }, q).map((r) => r.id)
  assert.equal(ids({}).length, 5)
  assert.deepEqual(ids({ fk: 'B' }), ['begonnen', 'nichts'])
  assert.deepEqual(ids({ fk: '-' }), ['ohne'])
  assert.deepEqual(ids({ schritt: 'meeting' }), ['gespraech'])
  assert.deepEqual(ids({ spaet: true }), ['ohne', 'begonnen', 'nichts', 'gespraech'])
  assert.deepEqual([ids({}, ' EINKAUF '), ids({}, 'bernd'), ids({}, 'muster')], [['fertig'], ['begonnen', 'nichts'], ['nichts']])
  assert.deepEqual(stepCounts(list), { self: 2, reviewStart: 1, reviewFinish: 0, meeting: 1, goalsStart: 0, goalsFinish: 0, done: 1 })
})

test('Sortieren nach Person, Führungskraft und nächstem Schritt (Reihenfolge des Jahres, fertig zuletzt)', () => {
  const list = rows('2026-12-24')
  assert.deepEqual(sortPeople(list, { by: 'step', dir: 'asc' }).map((r) => r.step), ['self', 'self', 'reviewStart', 'meeting', 'done'])
  assert.deepEqual(sortPeople(list, { by: 'manager', dir: 'asc' }).map((r) => r.id), ['gespraech', 'fertig', 'begonnen', 'nichts', 'ohne'])
  assert.equal(sortPeople(list, { by: 'person', dir: 'desc' })[0].id, 'fertig')
})

test('Adresse: nur Jahr, Kennung der Führungskraft, Schritt und Überfällig; Unbekanntes zählt nicht', () => {
  const read = (q: string) => readPeopleView(new URLSearchParams(q), ['2026', '2025'], ['A', 'B', ''], '2026')
  assert.deepEqual(read(''), { jahr: '2026', fk: '', schritt: '', spaet: false })
  assert.deepEqual(read('jahr=2025&fk=B&schritt=meeting&nur=ueberfaellig'), { jahr: '2025', fk: 'B', schritt: 'meeting', spaet: true })
  assert.deepEqual(read('jahr=1999&fk=X&schritt=quatsch&nur=ja'), { jahr: '2026', fk: '', schritt: '', spaet: false })
  assert.equal(read('fk=-').fk, '-')
  assert.equal(peopleViewQuery({ jahr: '2026', fk: '', schritt: '', spaet: false }, '2026'), '')
  for (const q of ['jahr=2025&fk=B&schritt=meeting&nur=ueberfaellig', 'fk=-', 'schritt=done']) assert.equal(peopleViewQuery(read(q), '2026'), q)
})
