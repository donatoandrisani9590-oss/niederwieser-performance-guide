import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { AppraisalDoc } from './placement.ts'
import { docRows, managerRows } from './hrView.ts'
import { userRows } from './users.ts'
import { DOC_SORT, DOC_SORT_START, USER_SORT, USER_SORT_START, compareValues, nextSort, sortDocRows, sortList, sortUserRows, type ListSort, type SortCol } from './listSort.ts'

type R = { name: string; n: number | null; t: string }
const cols: Record<'name' | 'n' | 't', SortCol<R>> = { name: { first: 'asc' }, n: { first: 'desc', value: (r) => r.n }, t: { first: 'asc', value: (r) => r.t } }
const rows: R[] = [
  { name: 'Ömer', n: 2, t: 'b' }, { name: 'Anna', n: null, t: '' }, { name: 'Zoe', n: 2, t: 'a' }, { name: 'Bernd', n: 10, t: 'b' }, { name: 'Emil', n: Number.NaN, t: 'c' },
]
const names = (list: R[]) => list.map((r) => r.name)

test('sortList: Kopie, Zahlen als Zahl, Text mit de, leere Werte in beiden Richtungen am Ende, Gleichstand nach Name', () => {
  const copy = JSON.stringify(rows)
  const asc = sortList(rows, { by: 'n', dir: 'asc' }, cols, (r) => r.name)
  assert.notEqual(asc, rows)
  assert.equal(JSON.stringify(rows), copy)
  // 2 < 10 als Zahl; bei 2 entscheidet der Name (Ömer vor Zoe); null und NaN zählen als leer und stehen am Ende, nach Name
  assert.deepEqual(names(asc), ['Ömer', 'Zoe', 'Bernd', 'Anna', 'Emil'])
  assert.deepEqual(names(sortList(rows, { by: 'n', dir: 'desc' }, cols, (r) => r.name)), ['Bernd', 'Ömer', 'Zoe', 'Anna', 'Emil'])
  // Text: der leere Text steht auch absteigend am Ende; bei gleichem Text (b) aufsteigend nach Name
  assert.deepEqual(names(sortList(rows, { by: 't', dir: 'asc' }, cols, (r) => r.name)), ['Zoe', 'Bernd', 'Ömer', 'Emil', 'Anna'])
  assert.deepEqual(names(sortList(rows, { by: 't', dir: 'desc' }, cols, (r) => r.name)), ['Emil', 'Bernd', 'Ömer', 'Zoe', 'Anna'])
  // Name: localeCompare 'de' (Ö bei O, nicht hinter Z)
  assert.deepEqual(names(sortList(rows, { by: 'name', dir: 'asc' }, cols, (r) => r.name)), ['Anna', 'Bernd', 'Emil', 'Ömer', 'Zoe'])
  assert.deepEqual(names(sortList(rows, { by: 'name', dir: 'desc' }, cols, (r) => r.name)), ['Zoe', 'Ömer', 'Emil', 'Bernd', 'Anna'])
  assert.deepEqual([compareValues(2, 10) < 0, compareValues('2', '10') > 0, compareValues('ä', 'b') < 0], [true, true, true])
})

test('nextSort: aktive Spalte dreht um, andere Spalte beginnt mit ihrer ersten Richtung', () => {
  const s: ListSort<'name' | 'n' | 't'> = { by: 'name', dir: 'asc' }
  assert.deepEqual(nextSort(s, 'name', cols), { by: 'name', dir: 'desc' })
  assert.deepEqual(nextSort({ by: 'name', dir: 'desc' }, 'name', cols), { by: 'name', dir: 'asc' })
  assert.deepEqual(nextSort(s, 'n', cols), { by: 'n', dir: 'desc' })
  assert.deepEqual(nextSort(s, 't', cols), { by: 't', dir: 'asc' })
  assert.deepEqual(nextSort({ by: 'n', dir: 'desc' }, 'n', cols), { by: 'n', dir: 'asc' })
})

const d = (id: string, employeeId: string, type: string, status: string, extra: Record<string, unknown> = {}): AppraisalDoc =>
  ({ id, employeeId, userId: 'A', type, status, period: '2026', createdAt: '2026-11-10T09:00:00.000Z', ...extra })

test('HR-Unterlagen: Start gleich der heutigen Reihenfolge; Art, Stand, GPS, Führungskraft, Zuletzt geändert', () => {
  const members = [{ id: 'c', name: 'Clara', userId: 'A' }, { id: 'e', name: 'Ömer', userId: 'A' }, { id: 'f', name: 'Frieda', userId: 'B' }, { id: 'x', name: '', userId: 'B' }]
  const docs = [
    d('c-rev', 'c', 'review', 'completed', { gpsScore: 3.9, updatedAt: '2026-11-20T09:00:00.000Z' }),
    d('c-self', 'c', 'self_assessment', 'draft', { updatedAt: '2026-10-01T09:00:00.000Z' }),
    d('c-goals', 'c', 'goals', 'completed', { period: '2027' }),
    d('e-rev', 'e', 'review', 'draft', { createdAt: undefined }),
    d('f-pdf', 'f', 'review_pdf', 'pdf_uploaded', { isPdfUpload: true, userId: 'B', updatedAt: '2026-12-01T09:00:00.000Z' }),
    d('f-rev', 'f', 'review', 'completed', { gpsScore: 3.8, userId: 'B' }),
    d('x-rev', 'x', 'review', 'completed', { gpsScore: 2.5, userId: 'B', employeeName: '' }),
  ]
  const list = docRows(members, docs, managerRows(members, docs, [{ uid: 'A', fullName: 'Anna' }], '2026', '–'), '2026')
  const ids = (sort: ListSort<keyof typeof DOC_SORT>) => sortDocRows(list, sort).map((r) => r.doc.id)
  // Start: genau die Reihenfolge aus docRows (auch die Zeile ohne Namen bleibt, wo sie heute steht)
  assert.deepEqual(ids(DOC_SORT_START), list.map((r) => r.doc.id))
  assert.equal(ids(DOC_SORT_START)[0], 'x-rev')
  assert.deepEqual(ids({ by: 'employee', dir: 'desc' }).slice(0, 2), ['e-rev', 'f-pdf'])
  // Art: Beurteilung, Ziele, Selbstreflexion, PDF; bei gleicher Art nach Name
  assert.deepEqual(ids({ by: 'kind', dir: 'asc' }), ['x-rev', 'c-rev', 'f-rev', 'e-rev', 'c-goals', 'c-self', 'f-pdf'])
  // Stand wie in der Zelle: Entwurf, Abgeschlossen, Als PDF
  assert.deepEqual(ids({ by: 'status', dir: 'asc' }), ['c-self', 'e-rev', 'x-rev', 'c-goals', 'c-rev', 'f-rev', 'f-pdf'])
  assert.deepEqual(ids({ by: 'status', dir: 'desc' }).slice(0, 2), ['f-pdf', 'x-rev'])
  // GPS: nur abgeschlossene Beurteilungen haben einen Wert; ohne Wert am Ende, in beiden Richtungen
  assert.deepEqual(ids({ by: 'gps', dir: 'desc' }).slice(0, 3), ['c-rev', 'f-rev', 'x-rev'])
  assert.deepEqual(ids({ by: 'gps', dir: 'asc' }).slice(0, 3), ['x-rev', 'f-rev', 'c-rev'])
  assert.deepEqual(DOC_SORT.gps.first, 'desc')
  // Führungskraft: Name aus managerRows, ohne Konto die Adresse oder der Platzhalter
  assert.deepEqual(sortDocRows(list, { by: 'manager', dir: 'asc' }).map((r) => r.manager).filter((m, i, a) => a.indexOf(m) === i), ['–', 'Anna'])
  // Zuletzt geändert: updatedAt, sonst createdAt; ohne beides am Ende
  assert.deepEqual(ids({ by: 'updated', dir: 'asc' }), ['c-self', 'x-rev', 'c-goals', 'f-rev', 'c-rev', 'f-pdf', 'e-rev'])
  assert.deepEqual(ids({ by: 'updated', dir: 'desc' }), ['f-pdf', 'c-rev', 'x-rev', 'c-goals', 'f-rev', 'c-self', 'e-rev'])
})

test('Benutzer: Start gleich der heutigen Reihenfolge; Rolle, Team, Registriert (ohne Eintrag am Ende)', () => {
  const users = [
    { id: 'uH', uid: 'uH', email: 'd.andrisani@niederwiesergroup.com', fullName: 'HR Person', createdAt: '2024-05-01T08:00:00.000Z' },
    { id: 'uA', uid: 'uA', email: 'anna@niederwiesergroup.com', fullName: 'Anna Leiterin', createdAt: '2025-06-01T08:00:00.000Z' },
    { id: 'uB', uid: 'uB', email: 'bernd@niederwiesergroup.com', fullName: 'Bernd Leiter', createdAt: '2025-01-10T08:00:00.000Z' },
    { id: 'uN', uid: 'uN', email: 'nora@niederwiesergroup.com', noEntry: true },
  ]
  const list = userRows(users, [{ id: 'm1', userId: 'uA' }, { id: 'm2', userId: 'uA' }, { id: 'm3', userId: 'uB' }])
  const ids = (sort: ListSort<keyof typeof USER_SORT>) => sortUserRows(list, sort).map((r) => r.uid)
  assert.deepEqual(ids(USER_SORT_START), list.map((r) => r.uid))
  assert.deepEqual(ids(USER_SORT_START), ['uA', 'uB', 'uH', 'uN'])
  assert.deepEqual(ids({ by: 'role', dir: 'asc' }), ['uH', 'uA', 'uB', 'uN'])
  assert.deepEqual(ids({ by: 'team', dir: 'desc' }), ['uA', 'uB', 'uH', 'uN'])
  assert.deepEqual(ids({ by: 'team', dir: 'asc' }), ['uH', 'uN', 'uB', 'uA'])
  assert.deepEqual(ids({ by: 'registered', dir: 'asc' }), ['uH', 'uB', 'uA', 'uN'])
  assert.deepEqual(ids({ by: 'registered', dir: 'desc' }), ['uA', 'uB', 'uH', 'uN'])
  assert.deepEqual([USER_SORT.team.first, USER_SORT.registered.first], ['desc', 'asc'])
})
