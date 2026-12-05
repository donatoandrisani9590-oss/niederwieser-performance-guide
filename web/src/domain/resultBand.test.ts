import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RESULT_BANDS } from './gps.ts'
import { gpsText } from './gpsText.ts'
import { resultBand } from './resultBand.ts'

const level = (gps: number) => resultBand(gps)?.level ?? null

test('Einordnung an den Grenzen der fünf Bänder', () => {
  const cases: [number, number][] = [
    [1.0, 1], [1.5, 1], [1.51, 2], [2.5, 2], [2.51, 3], [2.7, 3], [3.5, 3], [3.51, 4], [4.5, 4], [4.51, 5], [5.0, 5],
  ]
  for (const [gps, want] of cases) assert.equal(level(gps), want, `bei ${gps}`)
})

test('Ohne Bewertung keine Einordnung: 0, negativ, keine Zahl, unendlich', () => {
  for (const odd of [0, -1, -0.001, NaN, Infinity, -Infinity, 0.004]) assert.equal(resultBand(odd), null, `bei ${odd}`)
  assert.equal(resultBand(undefined as unknown as number), null)
  assert.equal(resultBand('3' as unknown as number), null)
})

test('Grundlage ist die angezeigte Zahl: 1,505 wird als 1,51 angezeigt und liegt in Stufe 2, 1,5049 als 1,50 in Stufe 1', () => {
  assert.equal(gpsText(1.505, 'de-DE'), '1,51')
  assert.equal(level(1.505), 2)
  assert.equal(gpsText(1.5049, 'de-DE'), '1,50')
  assert.equal(level(1.5049), 1)
  // dieselben Fälle an den übrigen Grenzen
  for (const [gps, want] of [[2.505, 3], [2.5049, 2], [3.505, 4], [3.5049, 3], [4.505, 5], [4.5049, 4]] as const) assert.equal(level(gps), want, `bei ${gps}`)
})

test('Anzeige und Einordnung laufen nie auseinander (0,0005 bis 5,0000 in halben Tausendstel-Schritten, also auch jedes x,xx5)', () => {
  // angezeigt 0,00 heißt: keine Bewertung, also keine Einordnung
  const band = (shown: number) => (shown > 0 ? RESULT_BANDS.find((b) => shown >= b.min && shown <= b.max)?.level ?? null : null)
  for (let k = 1; k <= 10000; k++) {
    const gps = k / 2000
    assert.equal(level(gps), band(Number(gpsText(gps, 'de-DE').replace(',', '.'))), `bei ${gps}`)
  }
  // Die Sprache ändert nur das Trennzeichen, nicht die Rundung
  for (const gps of [1.505, 2.505, 3.505, 4.505, 1.5049, 2.675, 3.995]) {
    for (const loc of ['it-IT', 'en-GB']) assert.equal(level(gps), band(Number(gpsText(gps, loc).replace(',', '.'))), `bei ${gps} (${loc})`)
  }
})

test('Gegenprobe je Band mit den Grenzen aus RESULT_BANDS: untere und obere Grenze gehören dazu, 0,01 darunter nicht', () => {
  for (const b of RESULT_BANDS) {
    if (b.min > 0) assert.equal(level(b.min), b.level, `untere Grenze ${b.min}`)
    assert.equal(level(b.max), b.level, `obere Grenze ${b.max}`)
    if (b.min > 0) assert.equal(level(Number((b.min - 0.01).toFixed(2))), b.level - 1, `unter ${b.min}`)
  }
  // lückenlos: jeder angezeigte Wert von 0,01 bis 5,00 hat genau ein Band
  for (let k = 1; k <= 500; k++) assert.notEqual(level(k / 100), null, `bei ${k / 100}`)
  assert.equal(level(5.01), null)
})
