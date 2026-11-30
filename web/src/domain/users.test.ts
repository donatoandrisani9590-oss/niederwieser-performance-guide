import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newAccountEntry, canLock, cleanFullName, filterUsers, lockUpdate, registeredEntry, renameUpdate, userCounts, userExport, userRows } from './users.ts'

const users = [
  { id: 'uH', uid: 'uH', email: 'd.andrisani@niederwiesergroup.com', fullName: 'HR Person' },
  { id: 'uA', uid: 'uA', email: 'anna@niederwiesergroup.com', fullName: 'Anna Leiterin' },
  { id: 'uB', email: 'bernd.ohne@niederwiesergroup.com', disabled: true },
]
const members = [{ id: 'm1', userId: 'uA' }, { id: 'm2', userId: 'uA' }, { id: 'm3', userId: 'uX' }]

test('Konten: Name, Rolle, Teamgröße; Filter und Zähler', () => {
  const rows = userRows(users, members)
  assert.deepEqual(rows.map((r) => [r.name, r.uid, r.role, r.team, r.disabled]), [['Anna Leiterin', 'uA', 'manager', 2, false], ['bernd.ohne', 'uB', 'none', 0, true], ['HR Person', 'uH', 'hr', 0, false]])
  assert.deepEqual(userCounts(rows), { all: 3, team: 1, noteam: 2, disabled: 1 })
  assert.deepEqual(filterUsers(rows, 'disabled', '').map((r) => r.uid), ['uB'])
  assert.deepEqual(filterUsers(rows, 'all', 'ANNA@').map((r) => r.uid), ['uA'])
  assert.deepEqual([canLock(rows[0], 'uH'), canLock(rows[0], 'uA'), canLock(rows[2], 'uA')], [true, false, false])
})

test('Geschriebene Felder wie in der bisherigen App', () => {
  const now = new Date('2026-11-29T10:00:00.000Z'), iso = now.toISOString()
  assert.deepEqual(lockUpdate(true, 'hr@x', now), { disabled: true, disabledAt: iso, disabledBy: 'hr@x' })
  assert.deepEqual(lockUpdate(false, 'hr@x', now), { disabled: false, enabledAt: iso, enabledBy: 'hr@x' })
  assert.deepEqual([cleanFullName('  Anna   Neu '), cleanFullName('Anna'), cleanFullName('A B'.slice(0, 2))], ['Anna Neu', null, null])
  assert.deepEqual(renameUpdate('Anna Neu', 'hr@x', now), { fullName: 'Anna Neu', fullNameChangedAt: iso, fullNameChangedBy: 'hr@x' })
  assert.deepEqual(registeredEntry('u1', 'Neu@X.com', now), { email: 'neu@x.com', createdAt: iso, uid: 'u1' })
  assert.deepEqual(newAccountEntry('u1', 'Neu@X.com', ' Nora Neu ', now), { email: 'neu@x.com', fullName: 'Nora Neu', createdAt: iso, uid: 'u1', verifyRequired: true })
  const ex = userExport(userRows(users, members)[0], members, [{ id: 'a1', userId: 'uA' }, { id: 'a2', managerId: 'uA' }, { id: 'a3', userId: 'uX' }], 'hr@x', now)
  assert.deepEqual([ex.teamMembers.length, ex.teamAppraisals.map((a) => a.id), ex.exportedBy, ex.account.email], [2, ['a1', 'a2'], 'hr@x', 'anna@niederwiesergroup.com'])
})
