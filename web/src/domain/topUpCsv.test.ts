// Sonderaufstockung P1: eigene CSV-Datei „Sonderaufstockungen“ für HR. Der bestehende HR-Export (hrCsv.ts) bleibt
// unverändert; diese Datei nutzt nur dessen Zell-Absicherung (csvCell). Aufruf: npm run test:domain
process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bonusPayout } from './gps.ts'
import { TOPUP_CSV_COLUMNS, topUpCsv, topUpCsvRow, topUpCsvRows, topUpStored, type TopUpCsvLabels } from './topUpCsv.ts'
import type { AppraisalDoc } from './placement.ts'

const L: TopUpCsvLabels = {
  headers: ['Mitarbeiter', 'Position', 'Führungskraft', 'Geschäftsjahr', 'Status', 'Geplanter Bonus €', 'Auszahlung laut Zielen €', 'Sonderaufstockung €', 'Auszahlung inkl. Sonderaufstockung €', 'Begründung', 'Zuletzt geändert'],
  done: 'Fertig', draft: 'Entwurf',
}
const review = (extra: Partial<AppraisalDoc> = {}, fd: Record<string, unknown> = {}): AppraisalDoc => ({
  id: 'r1', type: 'review', status: 'completed', employeeName: 'Clara Beispiel', createdAt: '2026-11-20T10:00:00.000Z', updatedAt: '2026-12-07T10:00:00.000Z',
  goals: [{ id: 1, name: 'A', weight: 60, achievement: 100 }, { id: 2, name: 'B', weight: 40, achievement: 90 }],
  ...extra, formData: { position: 'Einkauf', manager: 'Anna Testleiterin', plannedBonus: '5000', ...fd },
})

test('Spalten: elf, in der festen Reihenfolge; Kopfzeile wie übergeben', () => {
  assert.equal(TOPUP_CSV_COLUMNS, 11)
  assert.equal(L.headers.length, TOPUP_CSV_COLUMNS)
  const row = topUpCsvRow({ doc: review({}, { bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }) }, L)
  assert.equal(row.length, TOPUP_CSV_COLUMNS)
  assert.deepEqual(row, ['Clara Beispiel', 'Einkauf', 'Anna Testleiterin', '2026', 'Fertig', 5000, 4800, 500, 5300, 'Messe allein betreut', '7.12.2026'])
  // Auszahlung laut Zielen ist genau der Wert aus bonusPayout (unverändert, auch sein parseFloat)
  assert.equal(row[6], bonusPayout(review().goals as never[], '5000').total)
})

test('Werte aus der Zeile der HR-Liste haben Vorrang (Name, Führungskraft, Geschäftsjahr)', () => {
  const row = topUpCsvRow({ doc: review({ status: 'draft' }, { bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }), employee: 'Clara B.', manager: 'Bert Leiter', year: '2025' }, L)
  assert.deepEqual(row.slice(0, 5), ['Clara B.', 'Einkauf', 'Bert Leiter', '2025', 'Entwurf'])
  // ohne Zeile: Namen aus der Unterlage, Jahr wie in der Team-Übersicht (Juli bis Juni)
  const bare = topUpCsvRow({ doc: { id: 'x', type: 'review', status: 'draft', createdAt: '2027-02-10T10:00:00.000Z', position: 'Lager', managerName: 'Carla Chefin', formData: { employee: 'David Muster' } } }, L)
  assert.deepEqual(bare.slice(0, 5), ['David Muster', 'Lager', 'Carla Chefin', '2026', 'Entwurf'])
})

test('Ohne Bonus-Berechnung keine „Auszahlung laut Zielen“; ohne Aufstockung keine Begründung', () => {
  // Sonderbonus ohne geplanten Bonus: nur Aufstockung, sie ist zugleich die Auszahlung
  const only = topUpCsvRow({ doc: review({ goals: [] }, { plannedBonus: '', bonusTopUp: '700', bonusTopUpReason: 'Einspringen im Lager' }) }, L)
  assert.deepEqual(only.slice(5, 10), ['', '', 700, 700, 'Einspringen im Lager'])
  // geplanter Bonus, aber keine Ziele: keine Rechnung und keine Summe (wie im Bogen); sonst sähe die Aufstockung wie die
  // ganze Auszahlung aus
  const noGoals = topUpCsvRow({ doc: review({ goals: [] }, { bonusTopUp: '300', bonusTopUpReason: 'Einspringen im Lager' }) }, L)
  assert.deepEqual(noGoals.slice(5, 10), [5000, '', 300, '', 'Einspringen im Lager'])
  // dasselbe ohne Aufstockung: nur der geplante Bonus
  assert.deepEqual(topUpCsvRow({ doc: review({ goals: [] }) }, L).slice(5, 10), [5000, '', '', '', ''])
  // Bonus-Berechnung ohne Aufstockung: Begründung bleibt leer, auch wenn eine gespeichert ist
  const plain = topUpCsvRow({ doc: review({}, { bonusTopUp: '', bonusTopUpReason: 'Übrig vom Entwurf' }) }, L)
  assert.deepEqual(plain.slice(5, 10), [5000, 4800, '', 4800, ''])
  // alte Unterlage ohne die Schlüssel
  const old = topUpCsvRow({ doc: review() }, L)
  assert.deepEqual(old.slice(5, 10), [5000, 4800, '', 4800, ''])
})

test('Datei: BOM, Semikolon, Dezimalkomma (Englisch: Punkt), Schutz vor Formeln, Zeilenumbrüche', () => {
  const doc = review({ employeeName: '=HYPERLINK("x")', goals: [{ id: 1, name: 'A', weight: 100, achievement: 33.3 }] },
    { plannedBonus: '3333', bonusTopUp: '250', bonusTopUpReason: '-5 Tage; Lager\nund Messe' })
  const de = topUpCsv([{ doc }], L, false)
  assert.ok(de.startsWith('﻿Mitarbeiter;Position;Führungskraft;Geschäftsjahr;Status;Geplanter Bonus €;'))
  const lines = de.slice(1).split('\n')
  assert.equal(lines.length, 2)
  assert.equal(lines[1], `"'=HYPERLINK(""x"")";Einkauf;Anna Testleiterin;2026;Fertig;3333;1109,89;250;1359,89;"'-5 Tage; Lager und Messe";7.12.2026`)
  const en = topUpCsv([{ doc }], L, true)
  assert.equal(en.slice(1).split('\n')[1], `"'=HYPERLINK(""x"")";Einkauf;Anna Testleiterin;2026;Fertig;3333;1109.89;250;1359.89;"'-5 Tage; Lager und Messe";7.12.2026`)
  for (const s of ['+49 123', '@Team']) assert.equal(topUpCsv([{ doc: review({}, { bonusTopUp: '1', bonusTopUpReason: s }) }], L, false).split('\n')[1].split(';')[9], `'${s}`)
  // nur Kopfzeile, wenn es nichts zu exportieren gibt
  assert.equal(topUpCsv([], L, false), '﻿' + L.headers.join(';') + '\n')
  // die Unterlage selbst bleibt unverändert
  assert.equal((doc.formData as Record<string, unknown>).bonusTopUpReason, '-5 Tage; Lager\nund Messe')
})

// Sonderaufstockung P8: Welche Zeilen der HR-Liste in die Datei kommen und wann der Knopf ohne Schalter steht
test('Zeilen der Datei: digitale Beurteilungen mit geplantem Bonus oder Aufstockung, in der Reihenfolge der Liste', () => {
  const rows = [
    { doc: review({ id: 'plan' }), kind: 'review', employee: 'Anna' }, // geplanter Bonus, keine Aufstockung
    { doc: review({ id: 'top', goals: [] }, { plannedBonus: '', bonusTopUp: '300', bonusTopUpReason: 'Einspringen im Lager' }), kind: 'review' }, // nur Aufstockung
    { doc: review({ id: 'none' }, { plannedBonus: '' }), kind: 'review' }, // weder noch
    { doc: review({ id: 'zero' }, { plannedBonus: '0', bonusTopUp: '0' }), kind: 'review' },
    { doc: review({ id: 'old', type: undefined }), kind: 'review' }, // ältere Beurteilung ohne Typ zählt wie überall als Beurteilung
    { doc: review({ id: 'pdf', isPdfUpload: true }, { bonusTopUp: '100' }), kind: 'pdf' }, // hochgeladenes PDF
    { doc: review({ id: 'goals', type: 'goals' }), kind: 'goals' },
    { doc: review({ id: 'self', type: 'self_assessment' }, { bonusTopUp: '100' }), kind: 'self' },
    { doc: review({ id: 'other', type: 'review_pdf' }, { bonusTopUp: '100' }), kind: 'pdf' },
  ]
  const out = topUpCsvRows(rows)
  assert.deepEqual(out.map((r) => r.doc.id), ['plan', 'top', 'old'])
  // dieselben Objekte, die Zeile der HR-Liste bleibt erhalten (Name, Führungskraft, Jahr)
  assert.equal(out[0], rows[0])
  // „1.500“ zählt wie in der Zeile über bonusPayout (sein parseFloat bleibt unverändert): 1,5 € geplant, also dabei
  assert.deepEqual(topUpCsvRows([{ doc: review({ id: 'dot' }, { plannedBonus: '1.500' }) }]).map((r) => r.doc.id), ['dot'])
  assert.deepEqual(topUpCsvRows([]), [])
})

test('Gespeicherte Aufstockung im Jahr: nur ein Betrag über 0 in einer digitalen Beurteilung zählt', () => {
  assert.equal(topUpStored([{ doc: review({}, { bonusTopUp: '300' }) }]), true)
  assert.equal(topUpStored([{ doc: review({ type: undefined }, { bonusTopUp: '300' }) }]), true)
  // nur geplanter Bonus, leere oder fehlende Schlüssel, Begründung ohne Betrag: keine Aufstockung
  assert.equal(topUpStored([{ doc: review() }, { doc: review({}, { bonusTopUp: '', bonusTopUpReason: 'Übrig vom Entwurf' }) }, { doc: review({}, { bonusTopUp: '0' }) }]), false)
  // in einem PDF oder einer anderen Art zählt sie nicht
  assert.equal(topUpStored([{ doc: review({ isPdfUpload: true }, { bonusTopUp: '300' }) }, { doc: review({ type: 'self_assessment' }, { bonusTopUp: '300' }) }]), false)
  assert.equal(topUpStored([]), false)
})
