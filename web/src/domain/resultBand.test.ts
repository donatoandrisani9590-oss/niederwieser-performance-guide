import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gpsToGrade } from './analytics.ts'
import { RESULT_BANDS } from './gps.ts'
import { gpsText } from './gpsText.ts'
import { resultBand } from './resultBand.ts'

const level = (gps: number) => resultBand(gps)?.level ?? null

test('Einordnung an den Grenzen der fünf Bänder', () => {
  const cases: [number, number][] = [
    [1.0, 1], [1.5, 1], [1.51, 2], [2.5, 2], [2.51, 3], [2.7, 3], [3.5, 3], [3.5099, 3], [3.51, 4], [4.5, 4], [4.51, 5], [5.0, 5],
  ]
  for (const [gps, want] of cases) assert.equal(level(gps), want, `bei ${gps}`)
})

test('Ohne Bewertung keine Einordnung: 0, negativ, keine Zahl, unendlich', () => {
  for (const odd of [0, -0, -1, -0.001, NaN, Infinity, -Infinity]) assert.equal(resultBand(odd), null, `bei ${odd}`)
  assert.equal(resultBand(undefined as unknown as number), null)
  assert.equal(resultBand(null as unknown as number), null)
  assert.equal(resultBand('3' as unknown as number), null)
})

test('U32: Grundlage ist die verbindliche Note, nicht die gerundete Anzeige: 1,505 wird als 1,51 angezeigt und liegt in Stufe 1', () => {
  assert.equal(gpsText(1.505, 'de-DE'), '1,51')
  assert.equal(level(1.505), 1)
  assert.equal(level(1.5099), 1)
  assert.equal(level(1.51), 2)
  // dieselben Fälle an den übrigen Grenzen: x,505 bis x,5099 bleibt in der unteren Stufe, ab x,51 die nächste
  for (const [gps, want] of [[2.505, 2], [2.5099, 2], [2.51, 3], [3.505, 3], [3.51, 4], [4.505, 4], [4.5099, 4], [4.51, 5]] as const) {
    assert.equal(level(gps), want, `bei ${gps}`)
  }
})

test('Einordnung ist immer gpsToGrade (wie HR-Einzelauswahl und Druck der bisherigen App), 0,0005 bis 5,0000 in halben Tausendstel-Schritten', () => {
  for (let k = 1; k <= 10000; k++) {
    const gps = k / 2000
    assert.equal(level(gps), gpsToGrade(gps), `bei ${gps}`)
  }
  for (const gps of [0.01, 1, 1.4999, 1.505, 1.5099, 1.51, 2.675, 3.5099, 3.995, 4.5099, 4.51, 4.99, 5]) {
    assert.equal(level(gps), gpsToGrade(gps), `bei ${gps}`)
  }
})

test('Gegenprobe je Band mit den Grenzen aus RESULT_BANDS: untere und obere Grenze gehören dazu, 0,01 darunter nicht', () => {
  for (const b of RESULT_BANDS) {
    if (b.min > 0) assert.equal(level(b.min), b.level, `untere Grenze ${b.min}`)
    assert.equal(level(b.max), b.level, `obere Grenze ${b.max}`)
    if (b.min > 0) assert.equal(level(Number((b.min - 0.01).toFixed(2))), b.level - 1, `unter ${b.min}`)
  }
  // lückenlos: jeder Wert von 0,01 bis 5,00 hat genau ein Band
  for (let k = 1; k <= 500; k++) assert.notEqual(level(k / 100), null, `bei ${k / 100}`)
})
