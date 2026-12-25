import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chosenPasswordProblem } from './passwords.ts'

const mail = 'm.muster@niederwiesergroup.com'
test('HR-Passwort: Länge, Buchstabe und Ziffer, keine Leerzeichen am Rand, nicht die Adresse', () => {
  assert.equal(chosenPasswordProblem('Abc12', mail), 'short')
  assert.equal(chosenPasswordProblem('A1'.repeat(65), mail), 'long')
  assert.equal(chosenPasswordProblem(' Sommer2026', mail), 'space')
  assert.equal(chosenPasswordProblem('Sommer2026 ', mail), 'space')
  assert.equal(chosenPasswordProblem('nurbuchstaben', mail), 'mix')
  assert.equal(chosenPasswordProblem('1234567890', mail), 'mix')
  assert.equal(chosenPasswordProblem('M.Muster1@niederwiesergroup.com'.replace('1', ''), mail), 'mix')
  assert.equal(chosenPasswordProblem('m.muster1', 'm.muster1@niederwiesergroup.com'), 'email')
  assert.equal(chosenPasswordProblem('Sommer2026', mail), null)
  assert.equal(chosenPasswordProblem('Città 2026', mail), null)
  assert.equal(chosenPasswordProblem('Übung-2026', ''), null)
})
