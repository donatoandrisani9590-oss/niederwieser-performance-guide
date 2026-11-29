'use client'
import { useState } from 'react'
import { useAuth } from '@/features/auth/auth'
import type { TeamMember } from '@/data/team'
import { addMember, clearSchedule, removeMember, saveMemberEmail, setMeeting, setSchedule, shareReview, shareWithManager, unshareManager } from '@/data/members'
import { isEmail, nameConfirmed } from '@/domain/memberActions'
import { nameKey } from '@/domain/myArea'
import type { AppraisalDoc, MemberStatus } from '@/domain/placement'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { Menu, type MenuItem } from '@/ui/components/Menu'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { useUiStore } from '@/state/uiStore'

// Aktionen der Team-Übersicht: Mitarbeiter anlegen, Termin, „Gespräch geführt“, E-Mail ergänzen, Beurteilung freigeben.
// Geschrieben werden dieselben Felder wie in der bisherigen App (src/domain/memberActions.ts).
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)
// Wert für <input type="datetime-local"> in Ortszeit
const localInput = (iso: string | null) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d.getTime())) return ''; const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }

export function AddMember({ existing = [] }: { existing?: { id: string; name?: unknown }[] }) {
  const t = useTexts()
  const a = t.teamActions
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ name: '', position: '', email: '' })
  const valid = form.name.trim() && form.position.trim() && (!form.email.trim() || isEmail(form.email.trim()))
  // Gleicher Name schon im Team (Reihenfolge und Schreibweise egal): erst nachfragen, dann anlegen
  const twin = form.name.trim() ? existing.find((m) => nameKey(m.name) === nameKey(form.name)) : undefined
  const [confirmed, setConfirmed] = useState('')
  const needsConfirm = !!twin && confirmed !== nameKey(form.name)
  const save = async () => {
    if (!user || !valid) return
    if (needsConfirm) { setConfirmed(nameKey(form.name)); return }
    setBusy(true)
    try {
      await addMember({ name: form.name.trim(), position: form.position.trim(), email: form.email.trim().toLowerCase() }, user)
      toast(a.added(form.name.trim()))
      setOpen(false); setForm({ name: '', position: '', email: '' })
    } catch { toast(a.failed, 'error') } finally { setBusy(false) }
  }
  return (
    <>
      <Button icon="user-plus" onClick={() => setOpen(true)}>{a.add}</Button>
      {open && (
        <Modal title={a.add} onClose={() => setOpen(false)} busy={busy}>
          <div className="grid gap-3">
            <div><label htmlFor="add-name" className="dlg-label">{a.name}</label><input id="add-name" className="dlg-input w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label htmlFor="add-pos" className="dlg-label">{a.position}</label><input id="add-pos" className="dlg-input w-full" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></div>
            <div><label htmlFor="add-email" className="dlg-label">{a.email}<span className="ml-1 font-normal text-ink-60">{t.form.fields.optional}</span></label><input id="add-email" type="email" className="dlg-input w-full" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            {form.email.trim() && !isEmail(form.email.trim()) && <p role="status" className="text-xs text-warn">{a.emailInvalid}</p>}
          </div>
          {twin && <p role="alert" data-testid="add-twin" className="mt-3 rounded-lg border border-line bg-white px-3 py-2 text-sm text-warn">{a.twin(String(twin.name || ''))}</p>}
          <DialogButtons okLabel={twin ? a.addAnyway : a.addOk} okDisabled={!valid || busy} onOk={save} onCancel={() => setOpen(false)} />
        </Modal>
      )}
    </>
  )
}

export function RowActions({ m, s, year, docs }: { m: TeamMember; s: MemberStatus; year: string; docs: AppraisalDoc[] }) {
  const t = useTexts()
  const a = t.teamActions
  const { user } = useAuth()
  const [dialog, setDialog] = useState<null | 'schedule' | 'email' | 'share' | 'unshare' | 'shareMgr' | 'remove' | 'leave'>(null)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const name = String(m.name || '')
  const review = s.reviewDigital
  const shared = !!review?.sharedWithEmployee

  const run = async (work: () => Promise<unknown>, done: string) => {
    if (!user) return
    setBusy(true)
    try { await work(); toast(done); setDialog(null) } catch { toast(a.failed, 'error') } finally { setBusy(false) }
  }
  const meeting = (kind: 'review' | 'goal', on: boolean) => run(() => setMeeting(m, kind, on, year, user!), on ? a.meetingSaved(name, year) : a.meetingRemoved(name, year))

  const items: MenuItem[] = [
    { label: s.scheduledAt ? a.scheduleChange : a.schedule, icon: 'calendar', onSelect: () => { setValue(localInput(s.scheduledAt)); setDialog('schedule') } },
    { label: s.meetingDone ? a.meetingUndo : a.meetingDone, icon: s.meetingDone ? 'undo' : 'check', onSelect: () => meeting('review', !s.meetingDone) },
    { label: s.goalMeetingDone ? a.goalUndo : a.goalDone, icon: s.goalMeetingDone ? 'undo' : 'check', onSelect: () => meeting('goal', !s.goalMeetingDone) },
  ]
  // Einladung: der persönliche Link zur Selbstreflexion (ohne Konto)
  if (m.accessCode && m.accessCode !== 'pending') {
    items.push({ label: a.copyLink, icon: 'copy', separatorBefore: true, onSelect: () => {
      const link = `${window.location.origin}/s?accessCode=${encodeURIComponent(String(m.accessCode))}`
      navigator.clipboard.writeText(link).then(() => toast(a.linkCopied(name)), () => toast(a.linkFailed(link), 'info'))
    } })
  }
  if (!String(m.email || '').trim()) items.push({ label: a.emailAdd, icon: 'send', onSelect: () => { setValue(''); setDialog('email') } })
  if (!m.shared && review) {
    const ready = review.status === 'completed'
    items.push(shared
      ? { label: a.unshare, icon: 'lock', separatorBefore: true, onSelect: () => setDialog('unshare') }
      : { label: a.share, icon: 'eye', separatorBefore: true, disabled: !ready || !String(m.email || '').trim(), title: !ready ? a.shareNeedsDone : !String(m.email || '').trim() ? a.shareNeedsEmail(name) : undefined, onSelect: () => setDialog('share') })
  }

  // Mit einer zweiten Führungskraft teilen (nur die eigene Führungskraft), geteilte Person aus der Ansicht nehmen, entfernen
  const sharedList = (Array.isArray(m.sharedWith) ? m.sharedWith : []) as string[]
  if (!m.shared) {
    items.push({ label: a.shareMgr, icon: 'user-plus', separatorBefore: true, onSelect: () => { setValue(''); setDialog('shareMgr') } })
    items.push({ label: a.remove, icon: 'trash', danger: true, separatorBefore: true, onSelect: () => { setValue(''); setDialog('remove') } })
  }
  // Geteilte Person: sich selbst austragen. Es wird nichts gelöscht, nur die eigene Adresse verlässt die Teilen-Liste.
  if (m.shared && user?.email) items.push({ label: a.leave, icon: 'x', separatorBefore: true, onSelect: () => setDialog('leave') })
  const remove = async () => {
    if (!user) return
    setBusy(true)
    try {
      // Sicherungsdatei (nur Download, ändert nichts)
      try {
        const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), member: m, appraisals: docs }, null, 2)], { type: 'application/json' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `Sicherung_${String(m.name || m.id).replace(/[^\wäöüÄÖÜß-]+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`
        document.body.appendChild(link); link.click(); link.remove()
      } catch (err) { console.warn('Sicherung konnte nicht erstellt werden', err) }
      await removeMember(m, user)
      toast(a.removeDone(name)); setDialog(null)
    } catch { toast(a.removeFailed, 'error') } finally { setBusy(false) }
  }

  const parsed = value ? new Date(value) : null
  const dateOk = !!parsed && !isNaN(parsed.getTime())
  const mail = value.trim().toLowerCase()

  return (
    <>
      <Menu items={items} trigger={<Button variant="ghost" size="sm" icon="more" iconOnly aria-label={a.menu(name)} title={a.menu(name)} />} />
      {dialog === 'schedule' && (
        <Modal title={a.scheduleTitle(name)} onClose={() => setDialog(null)} busy={busy}>
          <label htmlFor={`sched-${m.id}`} className="dlg-label">{a.scheduleLabel}</label>
          <input id={`sched-${m.id}`} type="datetime-local" className="dlg-input w-full" value={value} onChange={(e) => setValue(e.target.value)} />
          <DialogButtons okLabel={a.scheduleSave} okDisabled={!dateOk || busy} onOk={() => run(() => setSchedule(m, parsed!, user!), a.scheduled(name))} onCancel={() => setDialog(null)}
            extra={s.scheduledAt ? <Button variant="danger" disabled={busy} onClick={() => run(() => clearSchedule(m), a.scheduleDeleted)}>{a.scheduleDelete}</Button> : undefined} />
        </Modal>
      )}
      {dialog === 'email' && (
        <Modal title={a.emailTitle(name)} onClose={() => setDialog(null)} busy={busy}>
          <label htmlFor={`mail-${m.id}`} className="dlg-label">{a.email}</label>
          <input id={`mail-${m.id}`} type="email" className="dlg-input w-full" value={value} onChange={(e) => setValue(e.target.value)} />
          {mail && !isEmail(mail) && <p role="status" className="mt-1 text-xs text-warn">{a.emailInvalid}</p>}
          <DialogButtons okLabel={a.emailSave} okDisabled={!isEmail(mail) || busy} onOk={() => run(() => saveMemberEmail(m, mail, user!), a.emailSaved(name))} onCancel={() => setDialog(null)} />
        </Modal>
      )}
      {dialog === 'share' && review && (
        <Modal title={a.shareTitle(name)} onClose={() => setDialog(null)} busy={busy}>
          <p className="text-sm text-ink">{a.shareText(name)}</p>
          <DialogButtons okLabel={a.shareOk} okDisabled={busy} onOk={() => run(() => shareReview(m, review, true, user!), a.shared(name))} onCancel={() => setDialog(null)} />
        </Modal>
      )}
      {dialog === 'unshare' && review && (
        <Modal title={a.unshareTitle} onClose={() => setDialog(null)} busy={busy}>
          <p className="text-sm text-ink">{a.unshareText(name)}</p>
          <DialogButtons danger okLabel={a.unshare} okDisabled={busy} onOk={() => run(() => shareReview(m, review, false, user!), a.unshared)} onCancel={() => setDialog(null)} />
        </Modal>
      )}
      {dialog === 'shareMgr' && (
        <Modal title={a.shareMgrTitle(name)} onClose={() => setDialog(null)} busy={busy}>
          <p className="mb-3 text-sm text-ink">{a.shareMgrText}</p>
          <label htmlFor={`mgr-${m.id}`} className="dlg-label">{a.shareMgrLabel}</label>
          <input id={`mgr-${m.id}`} type="email" className="dlg-input w-full" value={value} onChange={(e) => setValue(e.target.value)} />
          {sharedList.length > 0 && (
            <div className="mt-3">
              <div className="dlg-label">{a.sharedWith}</div>
              <ul className="divide-y divide-line rounded-lg border border-line">
                {sharedList.map((mail) => (
                  <li key={mail} className="flex items-center justify-between gap-2 px-3 py-1.5 text-sm text-ink">
                    <span className="min-w-0 truncate">{mail}</span>
                    <Button variant="ghost" size="sm" icon="x" iconOnly aria-label={a.shareMgrStop(mail)} title={a.shareMgrStop(mail)} disabled={busy} onClick={() => run(() => unshareManager(m, mail), a.shareMgrStopped(mail))} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <DialogButtons okLabel={a.shareMgrOk} okDisabled={!isEmail(mail) || busy}
            onOk={async () => { if (!user) return; setBusy(true); try { const ok = await shareWithManager(m, mail, user); toast(ok ? a.shareMgrDone(name, mail) : a.shareMgrAlready, ok ? 'success' : 'info'); if (ok) setDialog(null) } catch { toast(a.failed, 'error') } finally { setBusy(false) } }}
            onCancel={() => setDialog(null)} />
        </Modal>
      )}
      {dialog === 'leave' && user?.email && (
        <Modal title={a.leaveTitle(name)} onClose={() => setDialog(null)} busy={busy}>
          <p className="text-sm text-ink">{a.leaveText}</p>
          <DialogButtons okLabel={a.leaveOk} okDisabled={busy} onOk={() => run(() => unshareManager(m, user.email!), a.leaveDone(name))} onCancel={() => setDialog(null)} />
        </Modal>
      )}
      {dialog === 'remove' && (
        <Modal title={a.removeTitle(name)} onClose={() => setDialog(null)} busy={busy}>
          <p className="text-sm text-ink">{a.removeText(name, docs.length)}</p>
          <p className="mt-2 text-sm text-ink-60">{a.removeNote}</p>
          <label htmlFor={`rm-${m.id}`} className="dlg-label mt-3">{a.removeLabel(name)}</label>
          <input id={`rm-${m.id}`} className="dlg-input w-full" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" />
          <DialogButtons danger okLabel={a.removeOk} okDisabled={!nameConfirmed(value, m.name) || busy} onOk={remove} onCancel={() => setDialog(null)} />
        </Modal>
      )}
    </>
  )
}
