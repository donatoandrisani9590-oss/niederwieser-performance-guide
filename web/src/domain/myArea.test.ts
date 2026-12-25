process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { AppraisalDoc } from './placement.ts'
import { myAreaYears, myPath, nameKey, namedGoals, reviewsToRead } from './myArea.ts'

const d = (id: string, type: string, status: string, period: string, createdAt: string, extra: Record<string, unknown> = {}): AppraisalDoc =>
  ({ id, type, status, period, createdAt, updatedAt: createdAt, ...extra })

test('Mein Bereich: Ziele unter ihrem Jahr, Selbstreflexion und Beurteilung unter dem Beurteilungsjahr', () => {
  const docs = [
    d('g26', 'goals', 'completed', '2026', '2026-01-20T09:00:00.000Z', { goals: [{ name: 'A', weight: '60' }, { name: ' ' }, { name: 'B', weight: 40 }] }),
    d('gp26', 'goals_pdf', 'pdf_uploaded', '2026', '2026-02-01T09:00:00.000Z'),
    d('s-draft', 'self_assessment', 'draft', '2026', '2026-11-12T09:00:00.000Z'),
    d('s-done', 'self_assessment_standalone', 'completed', '2026', '2026-11-05T09:00:00.000Z'),
    d('r25', 'review', 'completed', '2026', '2026-01-20T09:00:00.000Z'), // im Januar geführt: Beurteilungsjahr 2025
    d('sp24', 'self_pdf', 'pdf_uploaded', '2024', '2024-12-01T09:00:00.000Z'),
  ]
  const years = myAreaYears(docs, '2026')
  assert.deepEqual(years.map((y) => y.year), ['2026', '2025', '2024'])
  const [y26, y25, y24] = years
  assert.equal(y26.goals?.id, 'g26') // digitale Vereinbarung vor dem PDF
  assert.equal(y26.self?.id, 's-done') // abgeschickt vor Entwurf, auch wenn der Entwurf neuer ist
  assert.equal(y26.selfOthers, 1)
  assert.equal(y26.review, null)
  assert.equal(y25.review?.id, 'r25')
  assert.equal(y24.self, null)
  assert.equal(y24.selfPdf?.id, 'sp24')
  assert.deepEqual(namedGoals(y26.goals), [{ name: 'A', weight: 60 }, { name: 'B', weight: 40 }])
  assert.deepEqual(myAreaYears([], '2026').map((y) => [y.year, y.goals, y.self, y.review]), [['2026', null, null, null]])
})

test('Namensabgleich: Reihenfolge, Groß/Klein und Akzente spielen keine Rolle', () => {
  assert.equal(nameKey('Müller, José'), nameKey('jose MULLER'))
  assert.notEqual(nameKey('Anna Muster'), nameKey('Anna Master'))
})

test('Selbst begonnener Entwurf ohne Anlagedatum steht beim Geschäftsjahr seines Datums, nicht beim Jahres-Eintrag', () => {
  // So in den Echtdaten: im Januar 2026 für das Jahr 2025 begonnen, period = 2026, kein createdAt
  const draft = { id: 'e', type: 'self_assessment_standalone', status: 'draft', period: '2026', updatedAt: '2026-01-30T10:00:00.000Z', formData: { date: '2026-01-29' } }
  assert.deepEqual(myAreaYears([draft], '2026').map((y) => [y.year, y.self?.id || null]), [['2026', null], ['2025', 'e']])
  // ohne Datum im Bogen zählt die letzte Bearbeitung; ohne jedes Datum der Jahres-Eintrag
  assert.deepEqual(myAreaYears([{ ...draft, formData: {} }], '2026').map((y) => [y.year, y.self?.id || null]), [['2026', null], ['2025', 'e']])
  assert.deepEqual(myAreaYears([{ id: 'e', type: 'self_assessment_standalone', status: 'draft', period: '2026' }], '2026').map((y) => [y.year, y.self?.id || null]), [['2026', 'e']])
  // mit Anlagedatum bleibt alles wie bisher
  assert.deepEqual(myAreaYears([{ ...draft, createdAt: '2026-08-01T10:00:00.000Z' }], '2026').map((y) => [y.year, y.self?.id || null]), [['2026', 'e']])
})

test('So geht es weiter: der eigene Weg nur aus dem, was die Person sehen darf', () => {
  const self = d('s', 'self_assessment', 'completed', '2026', '2026-11-05T09:00:00.000Z')
  const review = d('r', 'review', 'completed', '2026', '2026-12-01T09:00:00.000Z', { sharedWithEmployeeAt: '2026-12-02T09:00:00.000Z' })
  const of = (...docs: AppraisalDoc[]) => myPath(myAreaYears(docs, '2026')[0])
  assert.deepEqual(of(), { self: 'now', review: 'later', share: 'later', read: 'later' })
  assert.deepEqual(of({ ...self, status: 'draft' }), { self: 'now', review: 'later', share: 'later', read: 'later' })
  assert.deepEqual(of(self), { self: 'done', review: 'now', share: 'later', read: 'later' })
  assert.deepEqual(of(d('p', 'self_pdf', 'pdf_uploaded', '2026', '2026-11-05T09:00:00.000Z')), { self: 'done', review: 'now', share: 'later', read: 'later' })
  assert.deepEqual(of(self, review), { self: 'done', review: 'done', share: 'done', read: 'now' })
  assert.deepEqual(of(review), { self: 'done', review: 'done', share: 'done', read: 'now' }) // ohne Selbstreflexion freigegeben
  assert.deepEqual(of(self, { ...review, employeeAcknowledgedAt: '2026-12-03T09:00:00.000Z' }), { self: 'done', review: 'done', share: 'done', read: 'done' })
  // nach einer nachträglichen Änderung gilt die alte Bestätigung nicht mehr
  assert.equal(of(self, { ...review, employeeAcknowledgedAt: '2026-12-03T09:00:00.000Z', sharedChangedAt: '2026-12-10T09:00:00.000Z' }).read, 'now')
  assert.deepEqual(myPath(null), { self: 'now', review: 'later', share: 'later', read: 'later' })
})

test('Beurteilung zu lesen: nur unbestätigte Freigaben des laufenden Jahres und des Jahres davor, mit Hinweis auf eine Änderung', () => {
  const r = (year: string, extra: Record<string, unknown>) => d('r' + year, 'review', 'completed', year, `${year}-12-01T09:00:00.000Z`, { sharedWithEmployeeAt: `${year}-12-02T09:00:00.000Z`, ...extra })
  const of = (...docs: AppraisalDoc[]) => reviewsToRead(myAreaYears(docs, '2026'), '2026')
  assert.deepEqual(of(), [])
  assert.deepEqual(of(r('2026', {}), r('2025', {}), r('2023', {})), [{ year: '2026', changed: false }, { year: '2025', changed: false }])
  assert.deepEqual(of(r('2026', { employeeAcknowledgedAt: '2026-12-05T09:00:00.000Z' })), [])
  assert.deepEqual(of(r('2026', { employeeAcknowledgedAt: '2026-12-05T09:00:00.000Z', sharedChangedAt: '2026-12-10T09:00:00.000Z' })), [{ year: '2026', changed: true }])
})
