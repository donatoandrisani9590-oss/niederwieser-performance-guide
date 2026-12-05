import { test } from 'node:test'
import assert from 'node:assert/strict'
import { leaveOutcome, saveWhenIdle, selfLeaveSave, showLeaveSave, teamLeaveSave, whenIdle } from './leaveSave.ts'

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

test('Speichern und schließen (N2a): Zeitablauf speichert nicht und liefert „timeout“; sonst entscheidet das Speichern allein', async () => {
  let saves = 0
  const save = (ok: boolean) => async () => { saves++; return ok }
  // frei: gespeichert
  assert.equal(await saveWhenIdle(() => false, save(true)), true)
  assert.equal(saves, 1)
  // Speichern schlägt fehl (Fehler, Konflikt, Sperre): Der Bogen meldet das selbst
  assert.equal(await saveWhenIdle(() => false, save(false)), false)
  assert.equal(saves, 2)
  // ein laufendes Speichern wird fertig: danach wird gespeichert
  let busy = true
  setTimeout(() => { busy = false }, 20)
  assert.equal(await saveWhenIdle(() => busy, save(true), 1000, 5), true)
  assert.equal(saves, 3)
  // Zeit abgelaufen: nicht gespeichert, Ergebnis „timeout“ (die Meldung entscheidet die Hülle)
  assert.equal(await saveWhenIdle(() => true, save(true), 30, 5), 'timeout')
  assert.equal(saves, 3)
})

test('Hülle nach „Speichern und schließen“ (N3): Zeitablauf-Meldung nur, solange die Rückfrage auf genau diesen Lauf wartet', () => {
  const open = { current: true, formOpen: true }
  // Rückfrage wartet noch, Bogen offen: Meldung zeigen
  assert.equal(leaveOutcome('timeout', open), 'timeout')
  // „Weiter bearbeiten“ oder Escape während der Wartezeit, oder schon woanders hin gewechselt: keine Meldung, nichts tun
  assert.equal(leaveOutcome('timeout', { current: false, formOpen: true }), 'ignore')
  assert.equal(leaveOutcome('timeout', { current: false, formOpen: false }), 'ignore')
  // Bogen schon verlassen: Rückfrage schließen, aber nicht behaupten, die Eingaben stünden noch im Bogen
  assert.equal(leaveOutcome('timeout', { current: true, formOpen: false }), 'stay')
  // gespeichert: wechseln; ein danach abgebrochener Lauf wechselt nicht mehr
  assert.equal(leaveOutcome(true, open), 'go')
  assert.equal(leaveOutcome(true, { current: true, formOpen: false }), 'go')
  assert.equal(leaveOutcome(true, { current: false, formOpen: true }), 'ignore')
  // nicht gespeichert (Fehler, Konflikt, Sperre): Rückfrage schließen, die Seite bleibt; die Meldung zeigt der Bogen
  assert.equal(leaveOutcome(false, open), 'stay')
  assert.equal(leaveOutcome(false, { current: false, formOpen: true }), 'ignore')
})
