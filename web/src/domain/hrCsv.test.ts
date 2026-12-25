import { test } from 'node:test'
import assert from 'node:assert/strict'
import { csvCell, csvRow, hrCsv, hrKpis, type CsvLabels } from './hrCsv.ts'

const L: CsvLabels = { headers: ['Mitarbeiter', 'GPS'], self: 'Selbstreflexion', selfPdf: 'PDF-Selbstreflexion', goals: 'Zielvereinbarung', done: 'Fertig', pdf: 'PDF hochgeladen', draft: 'Entwurf' }

test('Zellen: Dezimalkomma, zwei Stellen, Schutz vor Formeln, Anführungszeichen', () => {
  assert.deepEqual([csvCell(3.456, false), csvCell(3.456, true), csvCell(NaN, false), csvCell(null, false), csvCell('=SUMME(A1)', false), csvCell('a;b', false), csvCell('sagt "ja"', false), csvCell('-5', false)],
    ['3,46', '3.46', '', '', "'=SUMME(A1)", '"a;b"', '"sagt ""ja"""', "'-5"])
})

test('Zeile: 26 Spalten wie bisher; Selbstreflexion nimmt ihre eigenen Felder', () => {
  const review = csvRow({ id: 'r', type: 'review', status: 'completed', employeeName: 'Clara', gpsScore: 3.9, wasScore: 102, wieCoreScore: 3.8, coreScores: { fach: 4, komm: 3 }, formData: { position: 'Einkauf', manager: 'Anna', strengths1: 'A\nB' }, createdAt: '2026-01-05T10:00:00Z' }, L)
  assert.equal(review.length, 26)
  assert.deepEqual(review.slice(0, 11), ['Clara', 'Einkauf', 'Anna', 'Review', 'Fertig', 3.9, 102, 3.8, '', 4, 3])
  assert.equal(review[19], 'A B')
  const self = csvRow({ id: 's', type: 'self_assessment', status: 'draft', formData: { employee: 'David' }, finalGPS: 3.2, selfCoreScores: { fach: 5 } }, L)
  assert.deepEqual(self.slice(0, 10), ['David', '', '', 'Selbstreflexion', 'Entwurf', 3.2, '', '', '', 5])
  assert.equal(csvRow({ id: 'p', type: 'self_pdf', status: 'pdf_uploaded' }, L)[3], 'PDF-Selbstreflexion')
  assert.ok(hrCsv([{ id: 'x', employeeName: 'A' }], L, false).startsWith('﻿Mitarbeiter;GPS\nA;;;Review;Entwurf'))
})

test('Kennzahlen', () => {
  const k = hrKpis([{ id: 'a', type: 'review', status: 'completed', gpsScore: 4 }, { id: 'b', type: 'review', status: 'completed', gpsScore: 3 }, { id: 'c', type: 'review', status: 'draft' }, { id: 'd', type: 'goals', status: 'completed' }])
  assert.deepEqual(k, { docs: 4, reviewsDone: 2, drafts: 1, avgGps: 3.5 })
  assert.equal(hrKpis([]).avgGps, null)
})
