// Sonderaufstockung P1: Aufstockung je Person für die Gehaltsrunde. Dieselbe Auswahl wie „Aus Beurteilungen
// übernehmen“ (importFromReviews in salary.ts), geprüft an festen Fällen und an vielen zufälligen Listen.
// Aufruf: npm run test:domain
process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { importFromReviews } from './salary.ts'
import { topUpByName, topUpNameKey } from './topUpView.ts'
import type { AppraisalDoc } from './placement.ts'

test('Je Person die Unterlage, die auch die Gehaltsrunde nimmt: abgeschlossen vor Entwurf, sonst die jüngste', () => {
  const docs: AppraisalDoc[] = [
    { id: 'a', type: 'review', status: 'completed', employeeName: 'clara beispiel', gpsScore: 4.1, createdAt: '2026-11-20T10:00:00.000Z', updatedAt: '2027-01-01T10:00:00.000Z', formData: { bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' } },
    { id: 'b', type: 'review', status: 'draft', employeeName: 'Clara  Beispiel', gpsScore: 2, updatedAt: '2027-06-01T10:00:00.000Z', formData: { bonusTopUp: '900', bonusTopUpReason: 'Entwurf schlägt nicht' } },
    { id: 'c', status: 'completed', formData: { employee: 'Frieda Geteilt', position: 'Buchhaltung' }, gpsScore: 3.8, createdAt: '2025-11-18T10:00:00.000Z', updatedAt: '2025-11-18T10:00:00.000Z' },
    { id: 'd', type: 'review', status: 'completed', employeeName: 'Frieda Geteilt', gpsScore: 3.2, updatedAt: '2024-11-18T10:00:00.000Z', formData: { bonusTopUp: '300', bonusTopUpReason: 'Ältere Beurteilung' } },
    { id: 'e', type: 'goal_agreement', employeeName: 'Emil Probe', gpsScore: 3, formData: { bonusTopUp: '100' } },
    { id: 'f', type: 'review', employeeName: 'David Muster', gpsScore: 0, formData: { bonusTopUp: '100' } },
    { id: 'g', type: 'review', gpsScore: 3, formData: { bonusTopUp: '100' } },
    { id: 'h', type: 'review', status: 'draft', employeeName: 'Hanna Entwurf', gpsScore: 3.5, createdAt: '2027-02-10T10:00:00.000Z', formData: { bonusTopUp: '1.500', bonusTopUpReason: 'Einspringen im Lager' } },
  ]
  const map = topUpByName(docs)
  assert.deepEqual([...map.keys()].sort(), ['clara beispiel', 'frieda geteilt', 'hanna entwurf'])
  assert.deepEqual(map.get('clara beispiel'), { id: 'a', name: 'clara beispiel', amount: 400, reason: 'Messe allein betreut', year: '2026', status: 'completed', done: true })
  // Die jüngste abgeschlossene Beurteilung trägt keine Aufstockung: Betrag 0, keine ältere springt ein
  assert.deepEqual(map.get('frieda geteilt'), { id: 'c', name: 'Frieda Geteilt', amount: 0, reason: '', year: '2025', status: 'completed', done: true })
  // Entwurf: Status bleibt erkennbar; Betrag wie im Bogen gelesen (Punkt als Tausenderzeichen)
  assert.deepEqual(map.get('hanna entwurf'), { id: 'h', name: 'Hanna Entwurf', amount: 1500, reason: 'Einspringen im Lager', year: '2026', status: 'draft', done: false })
  // Nachschlagen mit dem Namen aus der Gehaltsrunde (Groß- und Kleinschreibung, Leerzeichen egal)
  assert.equal(map.get(topUpNameKey('  CLARA   Beispiel '))?.id, 'a')
  assert.equal(topUpNameKey(undefined), '')
  // Liste und Unterlagen bleiben unverändert
  assert.equal(docs.length, 8)
  assert.deepEqual(docs[0].formData, { bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' })
})

test('Ohne passende Unterlagen: leere Liste', () => {
  assert.equal(topUpByName([]).size, 0)
  assert.equal(topUpByName([{ id: 'x', type: 'self_assessment', employeeName: 'A', gpsScore: 4 }]).size, 0)
})

// Zufallsgenerator mit festem Startwert, damit jeder Lauf dieselben Listen prüft
function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

test('Gegenprobe: topUpByName wählt je Person genau die Unterlage, die importFromReviews übernimmt', () => {
  const rand = rng(20261207)
  const pick = <T,>(list: T[]): T => list[Math.floor(rand() * list.length)]
  const names = ['Clara Beispiel', 'clara  beispiel', ' CLARA BEISPIEL ', 'David Muster', 'david muster', 'Frieda Geteilt', 'Émile Probe', '', '   ']
  const types = ['review', 'review', 'review', undefined, undefined, '', 'goals', 'goal_agreement', 'self_assessment', 'review_pdf']
  const statuses = ['completed', 'completed', 'draft', 'pdf_uploaded', undefined]
  const stamps = [undefined, '', '2026-01-05T10:00:00.000Z', '2026-06-01T10:00:00.000Z', '2026-06-01T10:00:00.000Z', '2026-11-20T09:00:00.000Z', '2027-01-15T08:00:00.000Z']
  let compared = 0, contested = 0
  for (let round = 0; round < 2500; round++) {
    const n = 1 + Math.floor(rand() * 12)
    const docs: AppraisalDoc[] = []
    const byGps = new Map<string, string>()
    for (let i = 0; i < n; i++) {
      const id = `r${round}_${i}`
      // eindeutiger GPS je Unterlage: daran ist erkennbar, welche Unterlage importFromReviews übernommen hat
      const unique = 1 + (i + 1) / 1000
      const gps = pick<unknown>([unique, unique, unique, String(unique), 0, undefined, 'abc', -1])
      if (Number(gps) > 0) byGps.set(String(gps), id)
      const name = pick(names)
      const where = pick(['employeeName', 'formData', 'both', 'none'])
      const fd: Record<string, unknown> = {}
      if (where === 'formData' || where === 'both') fd.employee = where === 'both' ? pick(names) : name
      if (rand() < 0.5) fd.bonusTopUp = pick(['', '0', '250', '1.500', 400])
      if (rand() < 0.5) fd.bonusTopUpReason = pick(['', 'Messe allein betreut', 'Einspringen im Lager'])
      const doc: AppraisalDoc = { id, gpsScore: gps, ...(rand() < 0.8 ? { formData: fd } : {}) }
      const type = pick(types); if (type !== undefined) doc.type = type
      const status = pick(statuses); if (status !== undefined) doc.status = status
      const upd = pick(stamps); if (upd !== undefined) doc.updatedAt = upd
      const cre = pick(stamps); if (cre !== undefined) doc.createdAt = cre
      if (where === 'employeeName' || where === 'both') doc.employeeName = name
      docs.push(doc)
    }
    const fromImport = new Map(importFromReviews([], docs, 0).rows.map((row) => [topUpNameKey(row.name), byGps.get(String(row.gpsScore))]))
    const fromView = topUpByName(docs)
    // wie oft mehrere Unterlagen derselben Person zur Wahl standen (dort entscheidet die Regel)
    const eligible = docs.filter((a) => (a.type === 'review' || !a.type) && Number(a.gpsScore) > 0)
      .map((a) => topUpNameKey(a.employeeName || (a.formData as Record<string, unknown> | undefined)?.employee)).filter(Boolean)
    contested += [...new Set(eligible)].filter((k) => eligible.filter((x) => x === k).length > 1).length
    assert.deepEqual([...fromView.keys()].sort(), [...fromImport.keys()].sort(), `Runde ${round}: Personen`)
    for (const [key, id] of fromImport) {
      assert.ok(id, `Runde ${round}: übernommene Unterlage erkennbar`)
      assert.equal(fromView.get(key)?.id, id, `Runde ${round}, ${key}`)
      compared++
    }
  }
  assert.ok(compared > 1000 && contested > 300, `genug Vergleiche (${compared}, davon mit Auswahl ${contested})`)
})
