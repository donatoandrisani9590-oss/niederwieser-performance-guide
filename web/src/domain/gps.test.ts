// Zwillings-Prüfung des Rechenkerns: gleiche Eingaben, gleiche Ergebnisse wie die bisherige App.
// Die Originalfunktion wird direkt aus index.html gelesen. Aufruf: npm run test:domain
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { bonusPayout, achievementToLevel, wasScore, wieScore, gpsScore, RESULT_BANDS } from './gps.ts'

const src = readFileSync(fileURLToPath(new URL('../../../index.html', import.meta.url)), 'utf8')
function cut(name: string): string {
  const m = new RegExp('\\n[ \\t]*const ' + name + ' = ').exec(src)
  if (!m) throw new Error('nicht gefunden: ' + name)
  let i = m.index + 1, depth = 0
  const start = i
  while (i < src.length) {
    const c = src[i]
    if (c === '"' || c === "'" || c === '`') { i++; while (i < src.length && src[i] !== c) { if (src[i] === '\\') i++; i++ } i++; continue }
    if (c === '(' || c === '{' || c === '[') depth++
    else if (c === ')' || c === '}' || c === ']') depth--
    else if (c === ';' && depth === 0) return src.slice(start, i + 1)
    i++
  }
  throw new Error('kein Ende: ' + name)
}
const old = vm.runInNewContext(`(function () { ${cut('BARS_RANGES')}\n${cut('getBarsScore')}\nreturn { getBarsScore }; })()`, { Number }) as { getBarsScore: (p: unknown) => number }

test('Zielerreichung → Stufe: identisch mit der bisherigen App für 0 bis 300 % in Zehntelschritten', () => {
  for (let i = 0; i <= 3000; i++) { const p = i / 10; assert.equal(achievementToLevel(p), old.getBarsScore(p), `bei ${p} %`) }
  for (const odd of ['', null, undefined, 'abc', NaN, -5, '110', '110,5', 130.5, 1e9]) assert.equal(achievementToLevel(odd), old.getBarsScore(odd), `bei ${String(odd)}`)
})

test('Grenzen der Stufen', () => {
  assert.deepEqual([69.9, 70, 89.9, 90, 110.9, 111, 130.9, 131].map(achievementToLevel), [1, 2, 2, 3, 3, 4, 4, 5])
})

test('WAS, WIE und GPS: Rechenweg der bisherigen App', () => {
  const goals = [{ weight: 60, achievement: 110 }, { weight: 40, achievement: 90 }, { weight: 0, achievement: 300 }]
  assert.equal(wasScore(goals), 3)
  assert.equal(Math.round(wasScore([{ weight: '70', achievement: '115' }, { weight: '30', achievement: '100' }]) * 100) / 100, 3.7)
  const core = [4, 3, 4, 3, 5].map((rating) => ({ weight: 20, rating }))
  assert.equal(Math.round(wieScore(core) * 100) / 100, 3.8)
  const lead = [4, 3, 4, 3, 4].map((rating) => ({ weight: 20, rating }))
  assert.equal(Math.round(gpsScore({ goals, core, isLeader: false }).gps * 100) / 100, 3.4)
  assert.equal(Math.round(gpsScore({ goals, core, lead, isLeader: true }).gps * 100) / 100, 3.35)
  // ohne Ziele zählen nur die Kompetenzen
  assert.equal(Math.round(gpsScore({ goals: [], core, isLeader: false }).gps * 100) / 100, 3.8)
  assert.equal(Math.round(gpsScore({ goals: [{ weight: 0, achievement: 100 }], core, lead, isLeader: true }).gps * 100) / 100, 3.7)
})

test('Ergebnis-Bänder: dieselben Grenzen wie in der bisherigen App', () => {
  const ratings = vm.runInNewContext(`(function () { ${cut('RATINGS')}\nreturn RATINGS; })()`) as { min: number; max: number }[]
  assert.equal(JSON.stringify(RESULT_BANDS.map((b) => [b.min, b.max])), JSON.stringify(ratings.map((r) => [r.min, r.max])))
})

test('Bonus je Ziel: Anteil nach Gewicht, Auszahlung nach Zielerreichung, höchstens 100 % je Ziel', () => {
  const b = bonusPayout([{ name: 'A', weight: 60, achievement: 120 }, { name: 'B', weight: '40', achievement: '50' }, { name: 'C', weight: 0, achievement: 100 }], '5000')
  assert.deepEqual(b.rows.map((r) => [r.share, r.factor, r.payout]), [[3000, 1, 3000], [2000, 0.5, 1000], [0, 1, 0]])
  assert.deepEqual([b.planned, b.total, b.percent], [5000, 4000, 80])
  assert.deepEqual([bonusPayout([], '').planned, bonusPayout([], '').percent], [0, 0])
})
