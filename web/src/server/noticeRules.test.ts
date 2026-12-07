import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shareNoticeTargets } from './noticeRules.ts'

const owner = { uid: 'u-a', email: 'a.owner@niederwiesergroup.com' }
const guest = { uid: 'u-b', email: 'b.guest@niederwiesergroup.com' }
const other = { uid: 'u-c', email: 'c.other@niederwiesergroup.com' }
const hr = { uid: 'u-hr', email: 'd.andrisani@niederwiesergroup.com' }
const member = (sharedWith: string[]) => ({ userId: 'u-a', sharedWith })

test('Teilen beendet: Empfänger beendet für sich, der Besitzer bekommt die Mitteilung', () => {
  const r = shareNoticeTargets(guest, member([]), owner.email, 'share_ended', [guest.email])
  assert.deepEqual(r, { ok: true, targets: [{ to: owner.email, role: 'owner' }] })
})
test('Teilen beendet: Besitzer beendet, die Empfänger bekommen die Mitteilung, er selbst nicht', () => {
  const r = shareNoticeTargets(owner, member([]), owner.email, 'share_ended', [guest.email, other.email.toUpperCase()])
  assert.deepEqual(r, { ok: true, targets: [{ to: guest.email, role: 'removed' }, { to: other.email, role: 'removed' }] })
})
test('Teilen beendet durch HR: Empfänger und Besitzer bekommen die Mitteilung', () => {
  const r = shareNoticeTargets(hr, member([other.email]), owner.email, 'share_ended', [guest.email])
  assert.deepEqual(r, { ok: true, targets: [{ to: guest.email, role: 'removed' }, { to: owner.email, role: 'owner' }] })
})
test('Teilen beendet: Fremde dürfen nicht, und nur was wirklich ausgetragen ist', () => {
  assert.equal(shareNoticeTargets(other, member([]), owner.email, 'share_ended', [guest.email]).ok, false)
  const still = shareNoticeTargets(owner, member([guest.email]), owner.email, 'share_ended', [guest.email])
  assert.deepEqual(still, { ok: false, status: 409, code: 'nw/still-shared' })
  assert.deepEqual(shareNoticeTargets(null, member([]), owner.email, 'share_ended', [guest.email]), { ok: false, status: 401, code: 'nw/not-signed-in' })
  assert.deepEqual(shareNoticeTargets(owner, null, '', 'share_ended', [guest.email]), { ok: false, status: 404, code: 'nw/no-member' })
  assert.equal(shareNoticeTargets(owner, member([]), owner.email, 'share_ended', []).ok, false)
  assert.equal(shareNoticeTargets(owner, member([]), owner.email, 'share_ended', ['kein-mail']).ok, false)
})
test('Teilen begonnen: nur Besitzer oder HR, und nur wenn eingetragen', () => {
  assert.deepEqual(shareNoticeTargets(owner, member([guest.email]), owner.email, 'share_started', [guest.email]), { ok: true, targets: [{ to: guest.email, role: 'added' }] })
  assert.deepEqual(shareNoticeTargets(hr, member([guest.email]), owner.email, 'share_started', [guest.email]), { ok: true, targets: [{ to: guest.email, role: 'added' }, { to: owner.email, role: 'owner' }] })
  assert.equal(shareNoticeTargets(guest, member([guest.email, other.email]), owner.email, 'share_started', [other.email]).ok, false)
  assert.deepEqual(shareNoticeTargets(owner, member([]), owner.email, 'share_started', [guest.email]), { ok: false, status: 409, code: 'nw/not-shared' })
})
