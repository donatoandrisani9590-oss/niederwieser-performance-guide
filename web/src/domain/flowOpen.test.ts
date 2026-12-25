import { test } from 'node:test'
import assert from 'node:assert/strict'
import { de } from '../i18n/de.ts'
import { it } from '../i18n/it.ts'
import { en } from '../i18n/en.ts'
import { completionCheck } from './documents.ts'
import { goalsOpenSteps, reviewOpenSteps, selfOpenSteps } from './flowOpen.ts'
import { selfOpenPoints, selfStateFrom, type CompetencyNames } from './selfDoc.ts'

// U16: Die Markierung „noch offen“ folgt nur den vorhandenen Prüfungen; keine eigene Regel für „ausgefüllt“.
const NOW = new Date('2026-11-29T10:00:00.000Z')
const names: CompetencyNames = {
  core: de.gps.coreNames.map((name, i) => ({ name, nameIt: it.gps.coreNames[i], nameEn: en.gps.coreNames[i] })),
  lead: de.gps.leadNames.map((name, i) => ({ name, nameIt: it.gps.leadNames[i], nameEn: en.gps.leadNames[i] })),
}
const g = (name: string, weight: number, achievement?: number) => ({ id: 1, name, weight, achievement })

test('Selbstreflexion: frischer Bogen hat alle Abschnitte mit Prüfung offen, vorbelegte Stufen zählen nicht als ausgefüllt', () => {
  const s = selfStateFrom(null, { id: 'm1', name: 'David Muster' }, names, NOW)
  assert.deepEqual(selfOpenSteps(selfOpenPoints(s), { aboutMissing: false, goalsUnrated: false }), [false, true, true, true, true, true])
  assert.deepEqual(selfOpenSteps(selfOpenPoints(s), { aboutMissing: true, goalsUnrated: false })[0], true)
})

test('Selbstreflexion: ein Abschnitt ist erst erledigt, wenn alle seine Prüfungen erfüllt sind', () => {
  const s = selfStateFrom(null, { id: 'm1', name: 'David Muster' }, names, NOW)
  s.formData.strengths1 = 'Planung'
  assert.equal(selfOpenSteps(selfOpenPoints(s), { aboutMissing: false, goalsUnrated: false })[3], true) // Entwicklungsfelder und Maßnahmen fehlen
  s.formData.development2 = 'Präsentieren'
  s.devPlan = [{ id: 1, measure: 'Rhetorik-Kurs', responsible: '', deadline: '' }]
  s.formData.wishesNextYear = 'Mehr Verantwortung'
  s.formData.feedbackManager = 'Danke'
  s.goals = [g('OEE auf 85 %', 100, 90)]
  s.core = s.core.map((c) => ({ ...c, comment: 'passt' }))
  assert.deepEqual(selfOpenSteps(selfOpenPoints(s), { aboutMissing: false, goalsUnrated: false }), [false, false, false, false, false, false])
  // vorbelegte Ziele ohne Erreichung bleiben offen, wie im Abschluss-Dialog
  assert.equal(selfOpenSteps(selfOpenPoints(s), { aboutMissing: false, goalsUnrated: true })[1], true)
})

test('Selbstreflexion: „Keine Ziele“ gewählt heißt Ziele nicht offen', () => {
  const s = selfStateFrom(null, null, names, NOW)
  s.noGoals = true
  s.goals = []
  assert.equal(selfOpenSteps(selfOpenPoints(s), { aboutMissing: false, goalsUnrated: false })[1], false)
})

test('Beurteilung: nur Ziele und Stärken/Entwicklung tragen eine Prüfung, die übrigen Abschnitte bleiben neutral', () => {
  assert.deepEqual(reviewOpenSteps(completionCheck('review', [g('', 60), g('', 40)], [{ measure: '' }])), [false, true, false, true, false, false])
  assert.deepEqual(reviewOpenSteps(completionCheck('review', [g('A', 60, 100), g('B', 40, 90)], [{ measure: 'Kurs' }])), [false, false, false, false, false, false])
  assert.equal(reviewOpenSteps(completionCheck('review', [g('A', 60, 100), g('B', 40)], [{ measure: 'Kurs' }]))[1], true) // Erreichung fehlt
  assert.equal(reviewOpenSteps(completionCheck('review', [g('A', 60, 100), g('B', 30, 90)], [{ measure: 'Kurs' }]))[1], true) // Gewichte nicht 100 %
  assert.equal(reviewOpenSteps(completionCheck('review', [g('A', 60, 100), g('', 40)], [{ measure: 'Kurs' }]))[1], true) // Gewicht ohne Namen
  assert.equal(reviewOpenSteps(completionCheck('review', [g('A', 100, 100)], [{ measure: 'Kurs' }])).length, 6)
})

test('Zielvereinbarung: Ziele und Entwicklungsziele aus der Abschluss-Prüfung, Gesprächsdaten neutral', () => {
  assert.deepEqual(goalsOpenSteps(completionCheck('goals', [g('', 60), g('', 40)], [{ name: '' }])), [false, true, true])
  assert.deepEqual(goalsOpenSteps(completionCheck('goals', [g('A', 60), g('B', 40)], [{ name: 'Englisch B2' }])), [false, false, false])
  assert.deepEqual(goalsOpenSteps(completionCheck('goals', [g('A', 60), g('B', 30)], [{ name: 'Englisch B2' }])), [false, true, false]) // gesperrt bei 90 %
})
