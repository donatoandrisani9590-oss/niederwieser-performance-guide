import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deletedCheckOn, saveMode } from './deletedMeanwhile.ts'

// Inzwischen gelöscht G1: Schalter NEXT_PUBLIC_NW_GELOESCHT. Mit echten Daten nur mit „on“, im Teststand immer an.
test('Schalter: mit echten Daten nur mit „on“, im Teststand immer an', () => {
  assert.equal(deletedCheckOn({ env: 'on', live: true }), true)
  assert.equal(deletedCheckOn({ live: true }), false) // Standard: aus
  assert.equal(deletedCheckOn({ env: 'off', live: true }), false)
  assert.equal(deletedCheckOn({ env: '', live: true }), false)
  assert.equal(deletedCheckOn({ live: false }), true) // Teststand (Emulator)
  assert.equal(deletedCheckOn({ env: 'off', live: false }), true)
})

test('Speichern: vorhandene Unterlage wird wie bisher mit merge geschrieben', () => {
  for (const check of [true, false]) {
    assert.equal(saveMode({ stored: true, openedId: 'ap-1', builtId: 'ap-1', check }), 'merge')
    assert.equal(saveMode({ stored: true, builtId: 'ap-1', check }), 'merge')
    assert.equal(saveMode({ stored: true, openedId: null, builtId: 'ap-1', check }), 'merge')
  }
})

test('Speichern: geöffnete Unterlage fehlt, mit Schalter wird nachgefragt statt neu angelegt', () => {
  assert.equal(saveMode({ stored: false, openedId: 'ap-1', builtId: 'ap-1', check: true }), 'check')
  // Schalter aus: heutiger Weg, die Unterlage wird mit derselben ID neu angelegt
  assert.equal(saveMode({ stored: false, openedId: 'ap-1', builtId: 'ap-1', check: false }), 'create')
})

test('Speichern ohne Netz: Stand nur aus dem Zwischenspeicher, mit Schalter erst beim Server nachfragen', () => {
  // Sonst läge ein Schreiben in der Warteschlange, das eine inzwischen gelöschte Unterlage beim Wiederverbinden neu anlegt
  assert.equal(saveMode({ stored: true, cached: true, openedId: 'ap-1', builtId: 'ap-1', check: true }), 'check')
  assert.equal(saveMode({ stored: true, cached: false, openedId: 'ap-1', builtId: 'ap-1', check: true }), 'merge') // vom Server bestätigt
  assert.equal(saveMode({ stored: true, cached: true, openedId: 'ap-1', builtId: 'ap-1', check: false }), 'merge') // Schalter aus: wie bisher
  assert.equal(saveMode({ stored: true, cached: true, builtId: 'ap-1', check: true }), 'merge') // nicht geöffnet
  assert.equal(saveMode({ stored: true, cached: true, openedId: 'ap-2', builtId: 'ap-1', check: true }), 'merge')
  assert.equal(saveMode({ stored: false, cached: true, openedId: 'ap-1', builtId: 'ap-1', check: true }), 'check')
  assert.equal(saveMode({ stored: false, cached: true, builtId: 'ap-1', check: true }), 'create')
})

test('Speichern: neue Unterlage oder andere ID wird wie bisher angelegt', () => {
  for (const openedId of [null, undefined, '']) assert.equal(saveMode({ stored: false, openedId, builtId: 'ap-1', check: true }), 'create')
  assert.equal(saveMode({ stored: false, builtId: 'ap-1', check: true }), 'create')
  assert.equal(saveMode({ stored: false, openedId: 'ap-2', builtId: 'ap-1', check: true }), 'create')
})
