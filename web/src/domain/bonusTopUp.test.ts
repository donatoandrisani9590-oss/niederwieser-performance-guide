// Sonderaufstockung zum Bonus: Eingabe wie in der bisherigen App, Summe nur zur Anzeige, Score unberührt,
// alte Unterlagen unverändert. Aufruf: npm run test:domain
process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { bonusPayout } from './gps.ts'
import { TOPUP_MAX_DIGITS, keepTopUp, sharedTopUpStale, topUpChange, topUpDigits, topUpHigh, topUpKeyGuard, topUpMissingReason, topUpOf, topUpPair, topUpTooLong, withTopUp, withTopUpOf } from './bonusTopUp.ts'
import { buildReviewDoc, reviewContentChanged, reviewStateFrom, reviewStateFromVersion, topUpSource, withSaveMeta, withStoredTopUp, type FormContext } from './documents.ts'
import type { AppraisalDoc } from './placement.ts'
import { shareUpdate } from './memberActions.ts'

const NOW = new Date('2026-12-07T10:00:00.000Z')
const member = { id: 'm1', name: 'Clara Beispiel', position: 'Einkauf' }
const ctx = (existing: AppraisalDoc | null): FormContext =>
  ({ employee: member, period: '2026', appraisalId: existing?.id || 'rev_1', existing, managerId: 'uidA', managerName: 'Anna Testleiterin' })

// Bereinigung der bisherigen App (index.html, nwBonusDigits) als Vergleich
const src = readFileSync(fileURLToPath(new URL('../../../index.html', import.meta.url)), 'utf8')
const m = /\n\s*const nwBonusDigits = (.+);\n/.exec(src)
if (!m) throw new Error('nwBonusDigits nicht gefunden')
const oldDigits = vm.runInNewContext(`(${m[1]})`, { String }) as (v: unknown) => string

test('Eingabe: ganze Euro wie beim geplanten Bonus der bisherigen App (Cent fällt weg, Punkt ist Tausenderzeichen)', () => {
  assert.equal(topUpDigits('500'), '500')
  assert.equal(topUpDigits('1.500'), '1500')
  assert.equal(topUpDigits('1500,50'), '1500')
  assert.equal(topUpDigits('2.500,00'), '2500')
  assert.equal(topUpDigits('-5'), '5') // keine Kürzung: nur Beträge ab 0
  assert.equal(topUpDigits('500 €'), '500')
  assert.equal(topUpDigits('0500'), '500')
  assert.equal(topUpDigits('0'), '0')
  assert.equal(topUpDigits('12345678'), '123456')
  assert.equal(topUpDigits(''), '')
  assert.equal(topUpDigits(undefined), '')
  assert.equal(topUpDigits(700), '700')
  // gleiche Bereinigung wie die bisherige App; zusätzlich nur führende Nullen weg und höchstens sechs Stellen
  for (const v of ['500', '1.500', '1500,50', '2.500,00', '-5', '500 €', '1,5', 'abc', '', '12.345.678', '007']) {
    assert.equal(topUpDigits(v), oldDigits(v).replace(/^0+(?=\d)/, '').slice(0, 6), `bei ${v}`)
  }
})

// Sonderaufstockung P4 (R5): Mehr als sechs Stellen werden nicht still gekürzt. Die Eingabe sagt „zu lang“, der Bogen
// übernimmt sie dann nicht. Gezählt wird wie in topUpDigits (Cent, Punkte und führende Nullen zählen nicht mit).
test('Zu lange Eingabe: mehr als sechs Stellen erkennt topUpTooLong, topUpDigits bleibt unverändert', () => {
  assert.equal(TOPUP_MAX_DIGITS, 6)
  for (const v of ['1.200.000', '1234567', '12345678', '0001234567', '1.000.000,00', '9999999 €']) assert.equal(topUpTooLong(v), true, `bei ${v}`)
  for (const v of ['999.999', '999999', '000123456', '1.500,50', '500 €', '0', '', undefined, null, 700]) assert.equal(topUpTooLong(v), false, `bei ${v}`)
  // was nicht zu lang ist, ergibt genau dieselben Ziffern wie vorher; gekürzt wird nur noch beim Lesen gespeicherter Werte
  for (const v of ['999.999', '000123456', '1.500,50']) assert.equal(topUpDigits(v).length <= TOPUP_MAX_DIGITS, true)
  assert.equal(topUpDigits('1.200.000'), '120000')
})

test('Getipptes Komma: es und die zwei Cent-Ziffern danach werden verworfen, jede andere Taste beendet den Cent-Teil', () => {
  const skip = { n: 0 }
  const typed = (keys: string[]) => keys.filter((k) => !topUpKeyGuard(k, skip)).join('')
  assert.equal(typed(['1', '5', '0', '0', ',', '5', '0']), '1500')
  assert.equal(typed(['1', ',', '5', 'Backspace', '2']), '1Backspace2')
  skip.n = 0
  assert.equal(typed(['3', ',', '9', '9', '9']), '39') // nach zwei Cent-Ziffern zählt die dritte wieder
})

test('Summe: Auszahlung laut Zielen bleibt, die Aufstockung kommt hinzu; ohne Schlüssel ist sie 0', () => {
  const goals = [{ name: 'A', weight: 60, achievement: 100 }, { name: 'B', weight: 40, achievement: 90 }]
  const base = bonusPayout(goals, '5000')
  assert.equal(Math.round(base.total), 4800)
  assert.deepEqual(withTopUp(base, { bonusTopUp: '500' }), { goalBased: base.total, topUp: 500, total: base.total + 500 })
  assert.deepEqual(withTopUp(base, {}), { goalBased: base.total, topUp: 0, total: base.total })
  assert.equal(topUpOf({ bonusTopUp: '' }), 0)
  assert.equal(topUpOf(null), 0)
  assert.equal(topUpOf({ bonusTopUp: 250 }), 250) // falls jemand eine Zahl gespeichert hat
  // bonusPayout selbst ändert sich nicht (gleiche Werte wie vorher)
  assert.deepEqual(bonusPayout(goals, '5000'), base)
})

test('Begründung: Pflicht ab einem Betrag über 0, mindestens 10 Zeichen ohne überzählige Leerzeichen', () => {
  assert.equal(topUpMissingReason({}), false)
  assert.equal(topUpMissingReason({ bonusTopUp: '0' }), false)
  assert.equal(topUpMissingReason({ bonusTopUp: '500' }), true)
  assert.equal(topUpMissingReason({ bonusTopUp: '500', bonusTopUpReason: '   kurz     ' }), true)
  assert.equal(topUpMissingReason({ bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }), false)
  assert.equal(topUpMissingReason({ bonusTopUp: '', bonusTopUpReason: '' }), false)
})

test('Hinweis bei hoher Aufstockung: nur über dem geplanten Bonus, ohne geplanten Bonus nie', () => {
  assert.equal(topUpHigh({ bonusTopUp: '5000' }, 5000), false)
  assert.equal(topUpHigh({ bonusTopUp: '5001' }, 5000), true)
  assert.equal(topUpHigh({ bonusTopUp: '500' }, 0), false)
})

test('Score und Kennzahlen: mit und ohne Aufstockung genau gleich', () => {
  const s = reviewStateFrom(ctx(null), NOW)
  s.goals = [{ id: 1, name: 'A', weight: 60, achievement: 115 }, { id: 2, name: 'B', weight: 40, achievement: 95 }]
  s.formData.plannedBonus = '5000'
  const without = buildReviewDoc(ctx(null), s, 'draft', NOW)
  const withIt = buildReviewDoc(ctx(null), { ...s, formData: { ...s.formData, bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' } }, 'draft', NOW)
  for (const k of ['gpsScore', 'wasScore', 'wieCoreScore', 'wieLeaderScore']) assert.equal(withIt[k], without[k], k)
  assert.deepEqual((withIt.formData as Record<string, unknown>).bonusTopUp, '500')
})

test('Alte Unterlage ohne Aufstockung: Bogen ohne die neuen Schlüssel, gespeicherte Formulardaten unverändert', () => {
  // so gespeichert, wie beide Apps es vor der Aufstockung taten
  const first = reviewStateFrom(ctx(null), NOW)
  first.formData = { ...first.formData, strengths1: 'Ruhe', plannedBonus: '3000', feedbackQ7: 4 }
  const old: AppraisalDoc = { ...buildReviewDoc(ctx(null), first, 'completed', NOW), userId: 'uidA' }
  assert.equal('bonusTopUp' in (old.formData as Record<string, unknown>), false)
  const s = reviewStateFrom(ctx(old), NOW)
  assert.equal('bonusTopUp' in s.formData, false)
  assert.equal('bonusTopUpReason' in s.formData, false)
  const rebuilt = buildReviewDoc(ctx(old), s, 'completed', NOW)
  assert.equal('bonusTopUp' in (rebuilt.formData as Record<string, unknown>), false)
  assert.equal(reviewContentChanged(old, rebuilt), false)
})

test('Gespeicherte Aufstockung wird geladen und gilt als Inhalt (HR-Änderung an Abgeschlossenem verlangt eine Begründung)', () => {
  const first = reviewStateFrom(ctx(null), NOW)
  first.formData = { ...first.formData, plannedBonus: '3000', bonusTopUp: '400', bonusTopUpReason: 'Einspringen im Lager' }
  const doc: AppraisalDoc = { ...buildReviewDoc(ctx(null), first, 'completed', NOW), userId: 'uidA' }
  const s = reviewStateFrom(ctx(doc), NOW)
  assert.equal(s.formData.bonusTopUp, '400')
  assert.equal(s.formData.bonusTopUpReason, 'Einspringen im Lager')
  assert.equal(reviewContentChanged(doc, buildReviewDoc(ctx(doc), s, 'completed', NOW)), false)
  const changed = buildReviewDoc(ctx(doc), { ...s, formData: { ...s.formData, bonusTopUp: '600' } }, 'completed', NOW)
  assert.equal(reviewContentChanged(doc, changed), true)
  // Leeren schreibt '' (mit merge bliebe ein fehlender Schlüssel sonst stehen)
  const cleared = buildReviewDoc(ctx(doc), { ...s, formData: { ...s.formData, bonusTopUp: '' } }, 'completed', NOW)
  assert.equal((cleared.formData as Record<string, unknown>).bonusTopUp, '')
})

test('Frühere Fassung zurückholen: trägt sie keine Aufstockung, bleibt die aktuelle; trägt sie eine, kommt diese zurück', () => {
  assert.deepEqual(keepTopUp({ strengths1: 'x' }, { bonusTopUp: '500', bonusTopUpReason: 'Grund genug hier' }), { bonusTopUp: '500', bonusTopUpReason: 'Grund genug hier' })
  assert.deepEqual(keepTopUp({ bonusTopUp: '', bonusTopUpReason: '' }, { bonusTopUp: '500' }), {})
  assert.deepEqual(keepTopUp(undefined, {}), {})
  const doc: AppraisalDoc = { id: 'rev_3', type: 'review', status: 'draft', goals: [{ id: 1, name: 'A', weight: 100, achievement: 90 }], formData: { strengths1: 'neu', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' } }
  const current = reviewStateFrom(ctx(doc), NOW)
  const olderVersion = { savedAt: '2026-11-01T10:00:00.000Z', goals: [{ id: 1, name: 'A', weight: 100, achievement: 70 }], formData: { strengths1: 'alt' } }
  const back = reviewStateFromVersion(ctx(doc), current, olderVersion)
  assert.deepEqual([back.formData.strengths1, back.formData.bonusTopUp, back.formData.bonusTopUpReason, back.goals[0].achievement], ['alt', '500', 'Messe allein betreut', 70])
  const versionWithTopUp = { ...olderVersion, formData: { strengths1: 'alt', bonusTopUp: '200', bonusTopUpReason: 'Früherer Grund hier' } }
  const back2 = reviewStateFromVersion(ctx(doc), current, versionWithTopUp)
  assert.deepEqual([back2.formData.bonusTopUp, back2.formData.bonusTopUpReason], ['200', 'Früherer Grund hier'])
  // Fassung mit Betrag, aber noch ohne Begründung (Entwurf): kein Paar aus altem Betrag und neuerer Begründung
  assert.deepEqual(keepTopUp({ bonusTopUp: '500' }, { bonusTopUp: '800', bonusTopUpReason: 'Messe allein betreut' }), { bonusTopUpReason: '' })
  const doc800: AppraisalDoc = { ...doc, formData: { strengths1: 'neu', bonusTopUp: '800', bonusTopUpReason: 'Messe allein betreut' } }
  const back3 = reviewStateFromVersion(ctx(doc800), reviewStateFrom(ctx(doc800), NOW), { ...olderVersion, formData: { strengths1: 'alt', bonusTopUp: '500' } })
  assert.deepEqual([back3.formData.bonusTopUp, back3.formData.bonusTopUpReason, topUpMissingReason(back3.formData as Record<string, unknown>)], ['500', '', true])
})

test('Protokoll: nur bei geändertem Betrag oder geänderter Begründung, nicht beim bloßen Speichern', () => {
  assert.equal(topUpChange({}, {}), null)
  assert.equal(topUpChange({ bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }, { bonusTopUp: '500', bonusTopUpReason: ' Messe  allein betreut ' }), null)
  assert.deepEqual(topUpChange({}, { bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }), { from: 0, to: 500, reason: 'Messe allein betreut' })
  assert.deepEqual(topUpChange({ bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }, { bonusTopUp: '', bonusTopUpReason: 'Messe allein betreut' }), { from: 500, to: 0, reason: '' })
  assert.deepEqual(topUpChange({ bonusTopUp: '500', bonusTopUpReason: 'alt alt alt' }, { bonusTopUp: '500', bonusTopUpReason: 'neu und besser' }), { from: 500, to: 500, reason: 'neu und besser' })
  // ohne Betrag zählt eine geänderte Begründung nicht (sie wird nirgends gezeigt)
  assert.equal(topUpChange({ bonusTopUpReason: 'a' }, { bonusTopUpReason: 'b' }), null)
})

test('Sonderaufstockung P1: topUpPair nimmt genau die vorhandenen Schlüssel, fehlende bleiben weg, leere bleiben leer', () => {
  assert.deepEqual(topUpPair({ strengths1: 'x', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }), { bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' })
  assert.deepEqual(topUpPair({ strengths1: 'x' }), {})
  assert.deepEqual(topUpPair({ bonusTopUp: '' }), { bonusTopUp: '' })
  assert.deepEqual(topUpPair({ bonusTopUp: '', bonusTopUpReason: '' }), { bonusTopUp: '', bonusTopUpReason: '' })
  assert.deepEqual(topUpPair({ bonusTopUpReason: 'nur Begründung' }), { bonusTopUpReason: 'nur Begründung' })
  assert.deepEqual(topUpPair({ bonusTopUp: undefined }), {}) // undefined gilt als fehlend (die Datenbank nimmt es nicht)
  assert.deepEqual(topUpPair({ bonusTopUp: 250 }), { bonusTopUp: 250 }) // so übernommen, wie gespeichert
  assert.deepEqual(topUpPair(null), {})
  assert.deepEqual(topUpPair(undefined), {})
})

test('Sonderaufstockung P1: withTopUpOf ersetzt im Ziel genau das Paar durch das der Quelle', () => {
  const target = { strengths1: 'neu', plannedBonus: '3000', bonusTopUp: '900', bonusTopUpReason: 'Neuer Grund im Ziel' }
  const before = JSON.stringify(target)
  // Quelle mit Paar: das Paar der Quelle, alles andere aus dem Ziel
  assert.deepEqual(withTopUpOf(target, { strengths1: 'alt', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }),
    { strengths1: 'neu', plannedBonus: '3000', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' })
  // Quelle ohne Schlüssel: auch das Ergebnis hat keine (alte Unterlage bekommt keine neuen Schlüssel)
  const none = withTopUpOf(target, { strengths1: 'alt' })
  assert.deepEqual(none, { strengths1: 'neu', plannedBonus: '3000' })
  assert.equal('bonusTopUp' in none, false)
  assert.equal('bonusTopUpReason' in none, false)
  assert.deepEqual(withTopUpOf(target, null), { strengths1: 'neu', plannedBonus: '3000' })
  assert.deepEqual(withTopUpOf(target, undefined), { strengths1: 'neu', plannedBonus: '3000' })
  // Quelle mit nur einem Schlüssel: der andere fehlt im Ergebnis, statt aus dem Ziel übernommen zu werden
  assert.deepEqual(withTopUpOf(target, { bonusTopUp: '500' }), { strengths1: 'neu', plannedBonus: '3000', bonusTopUp: '500' })
  // leere Werte der Quelle bleiben leer (so lässt sich ein Leeren mit merge speichern)
  assert.deepEqual(withTopUpOf(target, { bonusTopUp: '', bonusTopUpReason: '' }), { strengths1: 'neu', plannedBonus: '3000', bonusTopUp: '', bonusTopUpReason: '' })
  // Ziel ohne Schlüssel, Quelle mit Paar
  assert.deepEqual(withTopUpOf({ strengths1: 'neu' }, { bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }), { strengths1: 'neu', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' })
  // weder Ziel noch Quelle werden verändert
  assert.equal(JSON.stringify(target), before)
  const source = { bonusTopUp: '500' }
  withTopUpOf(target, source)
  assert.deepEqual(source, { bonusTopUp: '500' })
  // Score bleibt: gebaute Unterlage mit fremdem Paar hat dieselben Kennzahlen
  const s = reviewStateFrom(ctx(null), NOW)
  s.goals = [{ id: 1, name: 'A', weight: 100, achievement: 90 }]
  const built = buildReviewDoc(ctx(null), { ...s, formData: withTopUpOf(s.formData, { bonusTopUp: '400', bonusTopUpReason: 'Einspringen im Lager' }) }, 'draft', NOW)
  const plain = buildReviewDoc(ctx(null), s, 'draft', NOW)
  for (const k of ['gpsScore', 'wasScore', 'wieCoreScore', 'wieLeaderScore']) assert.equal(built[k], plain[k], k)
  assert.equal((built.formData as Record<string, unknown>).bonusTopUp, '400')
})

test('Sonderaufstockung P2: Speicherpfad ohne Führungsrolle nimmt das Paar aus dem gespeicherten Stand', () => {
  // gespeichert: die Führungskraft hat inzwischen 800 € eingetragen; im Bogen von HR stehen noch 500 € (oder eine zurückgeholte Fassung)
  const storedFd = { employee: 'Clara Beispiel', strengths1: 'alt', plannedBonus: '5000', bonusTopUp: '800', bonusTopUpReason: 'Messe und Kundentag allein betreut' }
  const stored: AppraisalDoc = { id: 'rev_1', type: 'review', status: 'draft', userId: 'uidA', formData: storedFd, lastEditedAt: '2026-12-07T09:00:00.000Z' }
  const s = reviewStateFrom(ctx(stored), NOW)
  s.formData = { ...s.formData, strengths1: 'neu von HR', bonusTopUp: '500', bonusTopUpReason: 'Messe allein betreut' }
  const built = buildReviewDoc(ctx(stored), s, 'draft', NOW)
  const before = JSON.stringify(built)
  const kept = withStoredTopUp(built, stored)
  const fd = kept.formData as Record<string, unknown>
  assert.deepEqual([fd.bonusTopUp, fd.bonusTopUpReason, fd.strengths1, fd.plannedBonus], ['800', 'Messe und Kundentag allein betreut', 'neu von HR', '5000'])
  assert.equal(JSON.stringify(built), before) // die gebaute Unterlage selbst bleibt unverändert
  // alles außer formData bleibt; GPS und Kennzahlen hängen nicht an der Aufstockung
  for (const k of Object.keys(built)) if (k !== 'formData') assert.deepEqual(kept[k], built[k], k)
  // das Protokoll vergleicht wie saveDocument (Stand davor gegen Stand nach dem merge): keine Änderung
  const saved = withSaveMeta(kept, stored, { uid: 'uidHR', email: 'hr@test' }, NOW)
  assert.equal(topUpChange(storedFd, { ...storedFd, ...(saved.formData as Record<string, unknown>) }), null)
  // nach dem merge steht in der Unterlage das gespeicherte Paar, die übrigen Änderungen kommen an
  const merged = { ...storedFd, ...(saved.formData as Record<string, unknown>) }
  assert.deepEqual([merged.bonusTopUp, merged.bonusTopUpReason, merged.strengths1], ['800', 'Messe und Kundentag allein betreut', 'neu von HR'])

  // gespeicherte Unterlage ohne Aufstockung (alt): auch die geschriebene hat keine Schlüssel, eine Fassung bringt keine mit
  const old: AppraisalDoc = { id: 'rev_1', type: 'review', formData: { employee: 'Clara Beispiel' } }
  const fromVersion = buildReviewDoc(ctx(old), { ...reviewStateFrom(ctx(old), NOW), formData: { ...reviewStateFrom(ctx(old), NOW).formData, bonusTopUp: '900', bonusTopUpReason: 'Alter Grund aus der Fassung' } }, 'draft', NOW)
  const oldFd = withStoredTopUp(fromVersion, old).formData as Record<string, unknown>
  assert.equal('bonusTopUp' in oldFd, false)
  assert.equal('bonusTopUpReason' in oldFd, false)
  // neue Unterlage (nichts gespeichert): keine Aufstockung
  const fresh = withStoredTopUp(fromVersion, null).formData as Record<string, unknown>
  assert.equal('bonusTopUp' in fresh, false)
  // nur eine Hälfte gespeichert: genau diese, die andere fehlt
  const half = withStoredTopUp(built, { id: 'rev_1', type: 'review', formData: { bonusTopUp: '' } }).formData as Record<string, unknown>
  assert.deepEqual([half.bonusTopUp, 'bonusTopUpReason' in half], ['', false])

  // Zielvereinbarung und Beurteilung ohne formData: unverändert (dasselbe Objekt)
  const goals: AppraisalDoc = { id: 'goal_1', type: 'goals', formData: { bonusTopUp: '1' } }
  assert.equal(withStoredTopUp(goals, stored), goals)
  const bare: AppraisalDoc = { id: 'rev_2', type: 'review' }
  assert.equal(withStoredTopUp(bare, stored), bare)
  // ohne Typ gilt wie in withSaveMeta: Beurteilung
  assert.equal((withStoredTopUp({ id: 'rev_3', formData: { bonusTopUp: '1' } }, stored).formData as Record<string, unknown>).bonusTopUp, '800')
})

test('Sonderaufstockung: Inzwischen gelöschte Unterlage, Konto ohne Eingaberecht speichert, das Paar kommt aus dem Stand beim Öffnen', () => {
  // geöffnet mit 400 €; inzwischen hat HR die Unterlage in den Papierkorb gelegt (stored null), gespeichert wird neu angelegt
  const openedFd = { employee: 'Clara Beispiel', strengths1: 'alt', plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' }
  const opened: AppraisalDoc = { id: 'rev_1', type: 'review', status: 'draft', userId: 'uidA', formData: openedFd, lastEditedAt: '2026-12-07T09:00:00.000Z' }
  const s = reviewStateFrom(ctx(opened), NOW)
  s.formData = { ...s.formData, strengths1: 'neu von HR' }
  const built = buildReviewDoc(ctx(opened), s, 'draft', NOW)
  const source = topUpSource(null, opened, true)
  assert.equal(source, opened)
  const saved = withSaveMeta(withStoredTopUp(built, source), null, { uid: 'uidHR', email: 'hr@test' }, NOW)
  const fd = saved.formData as Record<string, unknown>
  assert.deepEqual([fd.bonusTopUp, fd.bonusTopUpReason, fd.strengths1], ['400', 'Messe allein betreut', 'neu von HR'])
  // das Protokoll vergleicht mit derselben Quelle: keine Änderung durch dieses Konto
  assert.equal(topUpChange(source!.formData as Record<string, unknown>, { ...(source!.formData as Record<string, unknown>), ...fd }), null)
  // gespeichert ist die Unterlage noch: der gespeicherte Stand gewinnt (wie bisher)
  const stored: AppraisalDoc = { ...opened, formData: { ...openedFd, bonusTopUp: '800' } }
  assert.equal(topUpSource(stored, opened, true), stored)
  // neue Unterlage (nichts geöffnet, nichts gespeichert): kein Paar, also auch keine neuen Schlüssel
  assert.equal(topUpSource(null, undefined, true), null)
  assert.equal(topUpSource(null, null, true), null)
  const fresh = withStoredTopUp(built, topUpSource(null, undefined, true)).formData as Record<string, unknown>
  assert.deepEqual(['bonusTopUp' in fresh, 'bonusTopUpReason' in fresh], [false, false])
  // geöffnete alte Unterlage ohne Aufstockung: auch neu angelegt ohne Schlüssel
  const oldOpened: AppraisalDoc = { id: 'rev_1', type: 'review', formData: { employee: 'Clara Beispiel' } }
  const oldFd = withStoredTopUp(built, topUpSource(null, oldOpened, true)).formData as Record<string, unknown>
  assert.deepEqual(['bonusTopUp' in oldFd, 'bonusTopUpReason' in oldFd], [false, false])
  // mit Eingaberecht (Führungskraft mit Schalter) bleibt die Quelle der gespeicherte Stand, auch wenn er fehlt
  assert.equal(topUpSource(stored, opened, false), stored)
  assert.equal(topUpSource(null, opened, false), null)
})

test('Sonderaufstockung P5: Hinweis, wenn die freigegebene Fassung eine andere Aufstockung zeigt', () => {
  const fd = { employee: 'Clara Beispiel', plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' }
  const live: AppraisalDoc = { id: 'rev_1', type: 'review', status: 'completed', formData: fd }
  // Schnappschuss genau wie beim Teilen (shareUpdate): gleicher Stand, kein Hinweis
  const shared = { ...live, ...shareUpdate({ id: 'm1', email: 'c@x.de' }, live, true, 'a@x.de', NOW) }
  assert.equal(sharedTopUpStale(shared, fd), null)
  assert.deepEqual(sharedTopUpStale(shared, { ...fd, bonusTopUp: '600' }), { kind: 'amount', shown: 400 })
  assert.deepEqual(sharedTopUpStale(shared, { ...fd, bonusTopUp: '', bonusTopUpReason: '' }), { kind: 'amount', shown: 400 }) // entfernt
  assert.deepEqual(sharedTopUpStale(shared, { ...fd, bonusTopUpReason: 'Messe allein betreut, zwei Kunden' }), { kind: 'reason', shown: 400 })
  assert.equal(sharedTopUpStale(shared, { ...fd, bonusTopUpReason: '  Messe  allein betreut ' }), null) // nur Leerzeichen anders
  // freigegeben ohne Aufstockung, später eingetragen
  const plain = { employee: 'Clara Beispiel' }
  const sharedOld = { ...live, formData: plain, sharedWithEmployee: true, sharedSnapshot: { status: 'completed', formData: plain } }
  assert.deepEqual(sharedTopUpStale(sharedOld, fd), { kind: 'none', shown: 0 })
  assert.equal(sharedTopUpStale(sharedOld, plain), null) // alte Unterlage ohne Schlüssel
  assert.equal(sharedTopUpStale(sharedOld, { ...plain, bonusTopUpReason: 'nur Text, kein Betrag' }), null) // ohne Betrag zählt die Begründung nicht
  assert.equal(sharedTopUpStale({ ...sharedOld, sharedSnapshot: { status: 'completed' } }, plain), null) // Fassung ohne formData
  assert.deepEqual(sharedTopUpStale({ ...sharedOld, sharedSnapshot: { status: 'completed' } }, fd), { kind: 'none', shown: 0 })
  // nicht (mehr) freigegeben oder keine abgeschlossene Fassung: die Person sieht nichts, also kein Hinweis
  assert.equal(sharedTopUpStale({ ...shared, sharedWithEmployee: false }, { ...fd, bonusTopUp: '600' }), null)
  assert.equal(sharedTopUpStale({ ...shared, sharedSnapshot: { ...(shared.sharedSnapshot as object), status: 'draft' } }, { ...fd, bonusTopUp: '600' }), null)
  assert.equal(sharedTopUpStale({ ...shared, sharedSnapshot: null }, { ...fd, bonusTopUp: '600' }), null)
  assert.equal(sharedTopUpStale(null, fd), null)
  assert.equal(sharedTopUpStale(undefined, fd), null)
  // liest nur: weder der Bogen noch die Fassung ändern sich
  assert.deepEqual(fd, { employee: 'Clara Beispiel', plannedBonus: '5000', bonusTopUp: '400', bonusTopUpReason: 'Messe allein betreut' })
})
