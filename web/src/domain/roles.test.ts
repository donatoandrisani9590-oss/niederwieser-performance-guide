// Rollen: wer führt einen Mitarbeiter, wer ist seine Führungskraft (Sonderaufstockung P1). Aufruf: npm run test:domain
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isSupervisorOf, managesMember } from './roles.ts'

const own = { userId: 'uidA', sharedWith: ['fk.b@niederwiesergroup.com'] }

test('Führungskraft ist nur, wem der Team-Eintrag gehört (teamMembers.userId)', () => {
  assert.equal(isSupervisorOf(own, 'uidA'), true)
  assert.equal(isSupervisorOf(own, 'uidB'), false) // fremde uid
  assert.equal(isSupervisorOf(own, ''), false) // uid leer
  assert.equal(isSupervisorOf(own, null), false)
  assert.equal(isSupervisorOf(own, undefined), false)
  assert.equal(isSupervisorOf({}, ''), false) // Eintrag ohne userId und leere uid gelten nicht als gleich
  assert.equal(isSupervisorOf({ userId: '' }, ''), false)
  assert.equal(isSupervisorOf({ userId: null }, 'uidA'), false)
  assert.equal(isSupervisorOf(null, 'uidA'), false)
  assert.equal(isSupervisorOf(undefined, 'uidA'), false)
})

test('HR und geteilte Führungskraft führen den Mitarbeiter, sind aber nicht seine Führungskraft', () => {
  // HR ohne Besitz: darf die Unterlagen führen, aufstocken darf nur die Führungskraft
  assert.equal(managesMember(own, { uid: 'uidHR', email: 'hr@niederwiesergroup.com' }, true), true)
  assert.equal(isSupervisorOf(own, 'uidHR'), false)
  // geteilte Führungskraft (sharedWith)
  assert.equal(managesMember(own, { uid: 'uidB', email: 'FK.B@niederwiesergroup.com' }, false), true)
  assert.equal(isSupervisorOf(own, 'uidB'), false)
  // Führungskraft, die zugleich HR ist: bleibt Führungskraft
  assert.equal(managesMember(own, { uid: 'uidA', email: 'hr@niederwiesergroup.com' }, true), true)
  assert.equal(isSupervisorOf(own, 'uidA'), true)
})
