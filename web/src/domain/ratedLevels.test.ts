// „Noch nicht bewertet“ (Januar-Paket, 24.12.2026): Eine neue Beurteilung merkt sich, welche Stufen gewählt wurden
// (ratedLevels). Stufen, Kennzahlen und alte Unterlagen bleiben, wie sie sind.
process.env.TZ = 'Europe/Rome'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildReviewDoc, completionCheck, reviewContentChanged, reviewScores, reviewStateFrom, reviewStateFromVersion, type FormContext, type ReviewState } from './documents.ts'
import { reviewOpenSteps } from './flowOpen.ts'
import { chooseLevel, isUnrated, newlyChosen, unratedCount } from './ratedLevels.ts'
import { recompletion } from './recompletion.ts'
import { readCopy, reviewChanges } from './reviewChanges.ts'
import { shareUpdate } from './memberActions.ts'
import type { AppraisalDoc } from './placement.ts'

const NOW = new Date('2026-12-24T10:00:00.000Z')
const ctx = (existing: AppraisalDoc | null): FormContext => ({ employee: { id: 'm1', name: 'Clara Beispiel' }, period: '2026', appraisalId: 'appr_1', existing, managerId: 'uidA', managerName: 'Anna Testleiterin' })
const pick = (s: ReviewState, id: string, rating: number): ReviewState => ({ ...s, chosen: chooseLevel(s.chosen, 'core', id), core: s.core.map((c) => (c.id === id ? { ...c, rating } : c)) })
const names = (s: ReviewState) => s.core.filter((c) => isUnrated(s.chosen, 'core', c)).map((c) => c.id)

test('Neue Beurteilung mit Schalter: alles noch nicht bewertet, auch eine bewusst gewählte 3 zählt danach als bewertet', () => {
  let s = reviewStateFrom(ctx(null), NOW, true)
  assert.deepEqual(names(s), ['fach', 'komm', 'prob', 'adapt', 'orga'])
  assert.equal(unratedCount(s), 5)
  s = pick(pick(s, 'fach', 3), 'komm', 4)
  assert.deepEqual(names(s), ['prob', 'adapt', 'orga'])
  // ein Kommentar allein wählt keine Stufe
  s = { ...s, core: s.core.map((c) => (c.id === 'prob' ? { ...c, comment: 'gut' } : c)) }
  assert.equal(unratedCount(s), 3)
  // Führungskompetenzen zählen nur mit Führungsverantwortung
  assert.equal(unratedCount({ ...s, isLeader: true }), 3 + s.lead.length)
})

test('Gespeichert wird die Liste der gewählten Stufen; Stufen und Kennzahlen sind genau wie ohne Schalter', () => {
  const plain = reviewStateFrom(ctx(null), NOW), tracked = pick(reviewStateFrom(ctx(null), NOW, true), 'fach', 3)
  const a = buildReviewDoc(ctx(null), plain, 'completed', NOW), b = buildReviewDoc(ctx(null), tracked, 'completed', NOW)
  assert.equal('ratedLevels' in a, false)
  assert.deepEqual(b.ratedLevels, ['core:fach'])
  const { ratedLevels, ...rest } = b
  assert.ok(ratedLevels)
  assert.deepEqual(rest, a)
  assert.deepEqual(reviewScores(tracked), reviewScores(plain))
  // erneut geöffnet: derselbe Stand
  assert.deepEqual(names(reviewStateFrom(ctx(b), NOW, true)), ['komm', 'prob', 'adapt', 'orga'])
})

test('Alte Unterlage ohne das Feld verhält sich wie vorher und bekommt es auch beim Speichern nicht', () => {
  const old = buildReviewDoc(ctx(null), reviewStateFrom(ctx(null), NOW), 'draft', NOW)
  const s = pick(reviewStateFrom(ctx(old), NOW, true), 'fach', 3)
  assert.equal(s.chosen, undefined)
  assert.equal(unratedCount(s), 0)
  assert.equal('ratedLevels' in buildReviewDoc(ctx(old), s, 'completed', NOW), false)
})

test('Schalter wieder aus: Das Feld wird weder gelesen noch geschrieben (merge lässt es in der Unterlage stehen)', () => {
  const stored = buildReviewDoc(ctx(null), reviewStateFrom(ctx(null), NOW, true), 'draft', NOW)
  assert.deepEqual(stored.ratedLevels, [])
  const s = reviewStateFrom(ctx(stored), NOW)
  assert.equal(unratedCount(s), 0)
  assert.equal('ratedLevels' in buildReviewDoc(ctx(stored), s, 'draft', NOW), false)
})

test('Eine andere Stufe als 3 ist immer eine Bewertung, auch wenn sie in der bisherigen App eingetragen wurde', () => {
  const stored = { ...buildReviewDoc(ctx(null), reviewStateFrom(ctx(null), NOW, true), 'draft', NOW), coreScores: { fach: 5, komm: 3, prob: 3, adapt: 3, orga: 2 } }
  assert.deepEqual(names(reviewStateFrom(ctx(stored), NOW, true)), ['komm', 'prob', 'adapt'])
})

test('Kaputte Angaben im Feld stören nicht', () => {
  const stored = { ...buildReviewDoc(ctx(null), reviewStateFrom(ctx(null), NOW), 'draft', NOW), ratedLevels: ['core:fach', 7, null, 'core:fach'] }
  assert.deepEqual(reviewStateFrom(ctx(stored), NOW, true).chosen, ['core:fach'])
  assert.equal(reviewStateFrom(ctx({ ...stored, ratedLevels: 'core:fach' }), NOW, true).chosen, undefined)
})

test('Frühere Fassung zurückholen: die Wahl bleibt erhalten', () => {
  const s = pick(reviewStateFrom(ctx(null), NOW, true), 'fach', 3)
  const back = reviewStateFromVersion(ctx(null), s, { coreScores: { fach: 3, komm: 4, prob: 3, adapt: 3, orga: 3 } })
  assert.deepEqual(names(back), ['prob', 'adapt', 'orga'])
})

test('Offene Punkte: Kompetenzen ohne Stufe zählen nur, wenn es welche gibt; Abschließen bleibt möglich', () => {
  const s = reviewStateFrom(ctx(null), NOW, true)
  const check = completionCheck('review', s.goals, s.devPlan)
  assert.equal(check.unrated, undefined)
  assert.equal(reviewOpenSteps(check)[2], false)
  const withUnrated = { ...check, unrated: unratedCount(s) }
  assert.equal(reviewOpenSteps(withUnrated)[2], true)
  assert.equal(withUnrated.blockedTotal, null)
})

test('Eine nachträglich bestätigte 3 ist keine Änderung der Beurteilung: kein Grund nötig, nichts für den Mitarbeiter', () => {
  const stored = buildReviewDoc(ctx(null), reviewStateFrom(ctx(null), NOW, true), 'completed', NOW)
  const next = buildReviewDoc(ctx(stored), pick(reviewStateFrom(ctx(stored), NOW, true), 'fach', 3), 'completed', NOW)
  assert.deepEqual(next.ratedLevels, ['core:fach'])
  assert.deepEqual(reviewChanges(stored, next), [])
  assert.equal(reviewContentChanged(stored, next), false)
  assert.equal(recompletion(stored, next, { supervisor: true, email: true }), null)
})

test('Der Mitarbeiter bekommt die Angabe nicht: Sie fehlt in beiden Lese-Fassungen', () => {
  const stored = buildReviewDoc(ctx(null), reviewStateFrom(ctx(null), NOW, true), 'completed', NOW)
  assert.equal('ratedLevels' in stored, true)
  assert.equal('ratedLevels' in readCopy(stored), false)
  assert.equal('ratedLevels' in (shareUpdate({ id: 'm1', email: 'c@x.de' }, stored, true, 'a@x.de', NOW).sharedSnapshot as object), false)
})

test('Vermerk „eingetragen von“: neu gewählte Stufen, ohne Doppelte', () => {
  assert.deepEqual(newlyChosen(['core:fach'], ['core:fach', 'core:komm']), ['core:komm'])
  assert.deepEqual(newlyChosen(undefined, undefined), [])
  assert.deepEqual(chooseLevel(['core:fach'], 'core', 'fach'), ['core:fach'])
  assert.equal(chooseLevel(undefined, 'core', 'fach'), undefined)
})
