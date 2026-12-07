import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compareBackup, parseBackup, restoreData } from './backupRestore.ts'

test('Datei prüfen: nur vollständige Sicherungen dieser App', () => {
  assert.deepEqual(parseBackup('{kaputt'), { ok: false, reason: 'json' })
  assert.deepEqual(parseBackup('null'), { ok: false, reason: 'shape' })
  assert.deepEqual(parseBackup(JSON.stringify({ member: {}, appraisals: [] })), { ok: false, reason: 'shape' }) // Sicherung beim Entfernen eines Mitarbeiters
  const r = parseBackup(JSON.stringify({ exportedAt: '2026-01-01', data: { teamAppraisals: [{ id: 'a' }] } }))
  assert.equal(r.ok && r.backup.data.teamAppraisals.length, 1)
})

test('Vergleich mit dem aktuellen Stand: neu, wird ersetzt, aktuell neuer', () => {
  const current = [{ id: 'a', updatedAt: '2026-05-01T00:00:00Z' }, { id: 'b', updatedAt: '2026-01-01T00:00:00Z' }, { id: 'c', createdAt: '2026-03-01T00:00:00Z' }]
  const backup = [{ id: 'a', updatedAt: '2026-02-01T00:00:00Z' }, { id: 'b', updatedAt: '2026-01-01T00:00:00Z' }, { id: 'c', updatedAt: '2026-04-01T00:00:00Z' }, { id: 'd' }]
  const c = compareBackup(backup, current)
  assert.deepEqual([c.total, c.neu, c.replaced, c.newer], [4, 1, 2, 1])
  assert.deepEqual(backup.map((a) => c.kindOf(a)), ['newer', 'replace', 'replace', 'new'])
})

test('Geschrieben wird die Unterlage vollständig, ohne Kennung, mit Vermerk', () => {
  const now = new Date('2026-11-29T10:00:00.000Z')
  assert.deepEqual(restoreData({ id: 'a', type: 'review', goals: [{ name: 'x' }], versionHistory: [] }, 'hr@x', now), { type: 'review', goals: [{ name: 'x' }], versionHistory: [], restoredAt: now.toISOString(), restoredBy: 'hr@x' })
})
