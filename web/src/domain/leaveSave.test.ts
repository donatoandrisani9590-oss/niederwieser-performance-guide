import { test } from 'node:test'
import assert from 'node:assert/strict'
import { selfLeaveSave, showLeaveSave, teamLeaveSave, whenIdle } from './leaveSave.ts'

test('Beurteilung und Zielvereinbarung: Knopf nur im einfachen Entwurfsfall', () => {
  const ok = { locked: false, status: 'draft', readOnly: false }
  assert.equal(teamLeaveSave(ok), true)
  assert.equal(teamLeaveSave({ ...ok, status: undefined }), true) // neuer Bogen, noch nie gespeichert
  assert.equal(teamLeaveSave({ ...ok, status: 'completed' }), false) // abgeschlossen: „wieder öffnen?“ bzw. HR-Änderung mit Grund
  assert.equal(teamLeaveSave({ ...ok, locked: true }), false) // Jahr gesperrt
  assert.equal(teamLeaveSave({ ...ok, readOnly: true }), false) // Leseprobe
})

test('Selbstreflexion: kein Knopf über den Link, nach dem Abschicken, im gesperrten Jahr oder in der Leseprobe', () => {
  const ok = { guest: false, submitted: false, locked: false, readOnly: false }
  assert.equal(selfLeaveSave(ok), true)
  assert.equal(selfLeaveSave({ ...ok, guest: true }), false)
  assert.equal(selfLeaveSave({ ...ok, submitted: true }), false)
  assert.equal(selfLeaveSave({ ...ok, locked: true }), false)
  assert.equal(selfLeaveSave({ ...ok, readOnly: true }), false)
})

test('Hülle: Knopf nur mit angemeldeter Speicherfunktion, mit Netz und mit Schreibrecht', () => {
  const ok = { registered: true, offline: false, readOnly: false }
  assert.equal(showLeaveSave(ok), true)
  assert.equal(showLeaveSave({ ...ok, registered: false }), false)
  assert.equal(showLeaveSave({ ...ok, offline: true }), false)
  assert.equal(showLeaveSave({ ...ok, readOnly: true }), false)
})

test('Warten auf ein laufendes Speichern: frei sofort, frei nach kurzer Zeit, oder abgebrochen nach der Höchstzeit', async () => {
  assert.equal(await whenIdle(() => false), true)
  let busy = true
  setTimeout(() => { busy = false }, 30)
  assert.equal(await whenIdle(() => busy, 1000, 5), true)
  const started = Date.now()
  assert.equal(await whenIdle(() => true, 40, 5), false)
  assert.ok(Date.now() - started >= 40)
})
