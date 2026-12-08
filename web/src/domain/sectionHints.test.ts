import { test } from 'node:test'
import assert from 'node:assert/strict'
import { itemOpen, sectionState, toggleItem } from './sectionHints.ts'

// Kompetenz-Karte K1: Anzeige-Zustand je Kompetenz (nur Darstellung, nie gespeichert)
const ids = ['core:fach', 'core:komm']

test('ohne Einzelwahl gilt der Abschnitt', () => {
  assert.equal(itemOpen(false, undefined, 'core:fach'), false)
  assert.equal(itemOpen(true, undefined, 'core:fach'), true)
  assert.equal(sectionState(false, undefined, ids), false)
  assert.equal(sectionState(true, undefined, ids), true)
  // leere Kennungen: es gibt nichts einzeln zu wählen, der Abschnitt entscheidet
  assert.equal(sectionState(true, { 'core:fach': false }, []), true)
})

test('Abschnitt zu, eine Kompetenz auf: gemischt, Einzelwahl gesetzt', () => {
  const r = toggleItem(false, undefined, 'core:fach', ids)
  assert.equal(r.section, false)
  assert.deepEqual(r.items, { 'core:fach': true, 'core:komm': false })
  assert.equal(sectionState(r.section, r.items, ids), 'mixed')
  assert.equal(itemOpen(r.section, r.items, 'core:fach'), true)
  assert.equal(itemOpen(r.section, r.items, 'core:komm'), false)
})

test('gemischt, die zweite auch auf: Angleichung, der Abschnitt ist offen und die Einzelwahl entfällt', () => {
  const first = toggleItem(false, undefined, 'core:fach', ids)
  const r = toggleItem(first.section, first.items, 'core:komm', ids)
  assert.deepEqual(r, { section: true })
  assert.equal('items' in r, false)
  assert.equal(sectionState(r.section, r.items, ids), true)
  // und wieder eine zu: gemischt mit Grundwert offen
  const back = toggleItem(r.section, r.items, 'core:komm', ids)
  assert.equal(sectionState(back.section, back.items, ids), 'mixed')
})

test('nur eine Kompetenz: Umschalten setzt direkt den Abschnitt', () => {
  assert.deepEqual(toggleItem(false, undefined, 'core:fach', ['core:fach']), { section: true })
  assert.deepEqual(toggleItem(true, undefined, 'core:fach', ['core:fach']), { section: false })
})

test('Abschnitt offen, eine Kompetenz zu: gemischt, Grundwert offen bleibt', () => {
  const r = toggleItem(true, undefined, 'core:fach', ids)
  assert.equal(r.section, true)
  assert.equal(sectionState(r.section, r.items, ids), 'mixed')
  assert.equal(itemOpen(r.section, r.items, 'core:fach'), false)
  assert.equal(itemOpen(r.section, r.items, 'core:komm'), true)
  // eine Kompetenz ohne eigenen Eintrag folgt dem Grundwert
  assert.equal(itemOpen(r.section, r.items, 'core:prob'), true)
})

test('sectionState wertet nur die übergebenen Kennungen aus (veraltete zählen nicht, etwa nach Abschalten der Führung)', () => {
  const items = { 'core:fach': true, 'core:komm': true, 'lead:strat': false }
  assert.equal(sectionState(false, items, ids), true)
  assert.equal(sectionState(false, items, [...ids, 'lead:strat']), 'mixed')
  assert.equal(sectionState(true, { 'core:fach': false, 'core:komm': false, 'lead:strat': true }, ids), false)
  // Umschalten berücksichtigt nur die aktuellen Kennungen: die veraltete bleibt nicht in der Einzelwahl stehen
  const r = toggleItem(false, { 'core:fach': true, 'lead:strat': true }, 'core:fach', ids)
  assert.deepEqual(r, { section: false })
})

test('die Eingaben bleiben unverändert', () => {
  const items = { 'core:fach': true, 'core:komm': false }
  const copy = JSON.stringify(items)
  toggleItem(false, items, 'core:komm', ids)
  toggleItem(false, items, 'core:fach', ids)
  assert.equal(JSON.stringify(items), copy)
})
