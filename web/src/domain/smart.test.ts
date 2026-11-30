// Zwillings-Prüfung der SMART-Hinweise gegen die bisherige App.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { smartTips } from './smart.ts'

const src = readFileSync(fileURLToPath(new URL('../../../index.html', import.meta.url)), 'utf8')
const a = src.indexOf('            const validateSMART = (goal) => {'), b = src.indexOf('const isValid = score >= 4;', a)
const old = vm.runInNewContext(`(function () { const lang = 'de'; ${src.slice(a, b)} return tips; }; return validateSMART; })()`, {}) as (g: unknown) => string[]
const KEY: Record<string, string> = { 'Ziel konkretisieren': 'specific', 'Kennzahl ergänzen': 'measurable', 'Gewichtung setzen': 'relevant', 'Termin angeben': 'timeBound' }

test('SMART-Hinweise: identisch mit der bisherigen App', () => {
  const words = ['', 'Umsatz', 'steigern', 'bis Q3', '10 %', 'Team', 'besser', 'x', 'Kunden', '2027', 'entro', 'reduce cost', 'ok', 'Qualität', 'Dokumentation digitalisieren', 'by', "'26", '15.03', 'mai']
  const weights = [0, '', '30', 50, undefined, 'abc']
  let n = 0
  for (const w1 of words) for (const w2 of words) for (const weight of weights) for (const deadline of [undefined, '', '2026-06-30']) {
    const goal = { name: w1, target: w2, weight, deadline }
    assert.equal(JSON.stringify(smartTips(goal)), JSON.stringify(old(goal).map((t) => KEY[t])), JSON.stringify(goal)); n++
  }
  assert.ok(n > 5000)
  assert.deepEqual(smartTips({ name: 'x', weight: 0 }), ['specific', 'measurable', 'relevant', 'timeBound'])
  assert.deepEqual(smartTips({ name: 'Umsatz um 10 % steigern bis Q3', weight: 50 }), [])
})
