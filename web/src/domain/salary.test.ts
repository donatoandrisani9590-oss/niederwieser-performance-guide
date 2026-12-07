// Gehaltsrunde: Zwillings-Prüfung der Rechnung gegen die bisherige App und die gespeicherte Form.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { accessEntry, accessFor, accessKey, buildSalaryDoc, canEditSalary, importFromReviews, increase, recommendation, sanitizeRow, totals, updateRow, visibleRows, type SalaryRow } from './salary.ts'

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
type Old = { getRecommendation: (g: number) => { label: string }; calculateIncrease: (e: unknown) => Record<string, number> }
const old = vm.runInNewContext(`(function () { ${cut('getRecommendation')}\n${cut('calculateIncrease')}\nreturn { getRecommendation, calculateIncrease }; })()`, {}) as Old
const same = (a: unknown, b: unknown) => assert.equal(JSON.stringify(a), JSON.stringify(b))

test('Empfehlung nach GPS: identisch mit der bisherigen App von 0 bis 5 in Hundertstelschritten', () => {
  for (let i = 0; i <= 500; i++) assert.equal(recommendation(i / 100).label, old.getRecommendation(i / 100).label, `bei ${i / 100}`)
})

test('Erhöhung je Zeile: identisch mit der bisherigen App', () => {
  const rows: SalaryRow[] = [
    { id: 1, baseSalary: 42000, currentBonus: 1000, newBonus: 1200, increasePercent: 3 },
    { id: 2, baseSalary: 50000, currentBonus: 2000, increasePercent: 2.5 },
    { id: 3, baseSalary: 50000, currentBonus: 2000, newBonus: null, increasePercent: 0 },
    { id: 4, baseSalary: 38000, currentBonus: 500, newBonus: 0, increasePercent: 7 },
    { id: 5 }, { id: 6, baseSalary: 0, currentBonus: 0, newBonus: 3000 },
  ]
  for (const r of rows) same(increase(r), old.calculateIncrease(r))
  assert.deepEqual(increase(rows[0]), { baseSalary: 42000, currentBonus: 1000, totalCurrent: 43000, salaryIncrease: 1260, newBaseSalary: 43260, newBonusAmount: 1200, totalIncrease: 1460, totalNew: 44460 })
})

test('Kennzahlen und Budget-Ampel', () => {
  const rows: SalaryRow[] = [{ id: 1, baseSalary: 42000, currentBonus: 1000, newBonus: 1200, increasePercent: 3, gpsScore: 3.9 }, { id: 2, baseSalary: 50000, increasePercent: 0, gpsScore: 3.4 }]
  const t = totals(rows, 10000)
  assert.deepEqual([t.count, t.totalCosts, t.totalNewSalaries, t.withIncrease, t.highPerformers, t.remaining, t.status], [2, 1460, 94460, 1, 1, 8540, 'ok'])
  assert.equal(Math.round(t.usedPct * 10) / 10, 14.6)
  assert.equal(t.avgIncrease, 1.5)
  assert.equal(totals(rows, 1500).status, 'warning')
  assert.equal(totals(rows, 1000).status, 'over')
  assert.deepEqual([totals([], 0).usedPct, totals([], 0).remainingPct, totals([], 0).avgGps], [0, 100, 0])
})

test('Zugriff: HR immer, Eingeladene nach Eintrag; fehlende Schalter gelten als ja', () => {
  const list = [{ email: 'Chef@x.com', role: 'executive' }, { email: 'fk@x.com', role: 'manager', teamMemberIds: [1, 3], accessSalary: false }, { email: 'alt@x.com', role: 'sonstwas' }]
  assert.equal(accessFor(null, list, false), null)
  assert.equal(accessFor('niemand@x.com', list, false), null)
  assert.equal(accessFor('alt@x.com', list, false), null)
  assert.deepEqual(accessFor('hr@x.com', [], true), { role: 'hr_admin', canViewAll: true, canEditAll: true, canInvite: true, accessSalary: true, accessGoals: true })
  assert.deepEqual(accessFor('chef@x.com', list, false), { role: 'executive', canViewAll: true, canEditAll: true, canInvite: false, accessSalary: true, accessGoals: true })
  const fk = accessFor('FK@x.com', list, false)!
  assert.deepEqual(fk, { role: 'manager', canViewAll: false, canEditAll: false, canInvite: false, allowedEmployeeIds: [1, 3], accessSalary: false, accessGoals: true })
  assert.equal(canEditSalary(fk), true)
  const rows: SalaryRow[] = [{ id: 1, name: 'Zoe', position: 'Einkauf' }, { id: 2, name: 'Anton' }, { id: 3, name: 'Mia', position: 'Planung' }]
  assert.deepEqual(visibleRows(rows, fk, '', { field: 'name', direction: 'asc' }).map((r) => r.id), [3, 1])
  const hr = accessFor('hr@x.com', [], true)!
  assert.deepEqual(visibleRows(rows, hr, '', { field: 'name', direction: 'desc' }).map((r) => r.id), [1, 3, 2])
  assert.deepEqual(visibleRows(rows, hr, 'PLAN', { field: 'name', direction: 'asc' }).map((r) => r.id), [3])
  assert.deepEqual(rows.map((r) => r.id), [1, 2, 3]) // die Liste selbst bleibt unsortiert
})

test('Zeile ändern: der neue Bonus zieht nur mit, solange keiner gesetzt ist', () => {
  const rows: SalaryRow[] = [{ id: 1, currentBonus: 1000 }, { id: 2, currentBonus: 1000, newBonus: 1500 }]
  assert.deepEqual(updateRow(rows, 1, 'currentBonus', 2000)[0], { id: 1, currentBonus: 2000, newBonus: 2000 })
  assert.deepEqual(updateRow(rows, 2, 'currentBonus', 2000)[1], { id: 2, currentBonus: 2000, newBonus: 1500 })
  assert.equal(updateRow(rows, 9, 'baseSalary', 1), rows)
})

test('Aus Beurteilungen übernehmen: führt zusammen, erfasste Gehälter bleiben; abgeschlossen schlägt Entwurf, sonst die jüngste', () => {
  const rows: SalaryRow[] = [{ id: 1, name: 'Clara  Beispiel', baseSalary: 42000, currentBonus: 1000, newBonus: 1200, increasePercent: 3, gpsScore: 3.9 }]
  const docs = [
    { id: 'a', type: 'review', status: 'completed', employeeName: 'clara beispiel', gpsScore: 4.1, updatedAt: '2026-01-01' },
    { id: 'b', type: 'review', status: 'draft', employeeName: 'Clara Beispiel', gpsScore: 2, updatedAt: '2026-06-01' },
    { id: 'c', status: 'completed', formData: { employee: 'Frieda Geteilt', position: 'Buchhaltung' }, gpsScore: 3.8, updatedAt: '2025-11-18' },
    { id: 'd', type: 'review', status: 'completed', employeeName: 'Frieda Geteilt', gpsScore: 3.2, updatedAt: '2024-11-18' },
    { id: 'e', type: 'goal_agreement', employeeName: 'Emil Probe', gpsScore: 3 }, { id: 'f', type: 'review', employeeName: 'David Muster', gpsScore: 0 }, { id: 'g', type: 'review', gpsScore: 3 },
  ]
  const r = importFromReviews(rows, docs, 1000)
  assert.deepEqual([r.added, r.updated], [1, 1])
  assert.deepEqual(r.rows[0], { ...rows[0], gpsScore: 4.1 })
  assert.deepEqual(r.rows[1], { id: 1000, name: 'Frieda Geteilt', position: 'Buchhaltung', baseSalary: 0, currentBonus: 0, gpsScore: 3.8, increasePercent: 0, newBonus: 0 })
  const again = importFromReviews(r.rows, docs, 2000)
  assert.deepEqual([again.added, again.updated], [0, 0])
  assert.deepEqual(again.rows, r.rows)
})

test('Gespeicherte Form: Unterlage als Ganzes, unbekannte Felder einer Zeile bleiben; Zugriff mit Schlüssel wie bisher', () => {
  const now = new Date('2026-11-29T10:00:00.000Z')
  assert.deepEqual(sanitizeRow({ id: 1, name: undefined, baseSalary: undefined, jobGrade: 'G7', note: undefined } as SalaryRow), { id: 1, name: '', baseSalary: 0, jobGrade: 'G7', note: '' })
  assert.deepEqual(buildSalaryDoc(0, [{ id: 1, name: 'A', extra: [1] }], 'hr@x.com', now), { budget: 0, employees: [{ id: 1, name: 'A', extra: [1] }], lastModifiedBy: 'hr@x.com', lastModifiedAt: now.toISOString() })
  assert.equal(accessKey('Test.FK-Anna@niederwiesergroup.com'), 'test_fk_anna_niederwiesergroup_com')
  assert.deepEqual(accessEntry('Chef@X.com', 'executive', [], { accessGoals: false }, 'hr@x.com', now), { email: 'chef@x.com', role: 'executive', teamMemberIds: [], accessSalary: true, accessGoals: false, grantedBy: 'hr@x.com', grantedAt: now.toISOString() })
})
