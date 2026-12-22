'use client'
import { useId, useState, type ReactElement } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import type { TeamMember } from '@/data/team'
import { addMember, clearSchedule, NothingToReshare, removeMember, reshareReview, saveMemberEmail, setMeeting, setSchedule, shareReview, shareWithManager, unshareAll, unshareManager } from '@/data/members'
import { reshareOn } from '@/data/reshareFlag'
import { canReshare, changeReasonOk, reviewChanges } from '@/domain/reviewChanges'
import { pendingReason } from '@/domain/recompletion'
import { ChangeList } from '@/features/reader/ChangeList'
import { deletePdf, pdfViewUrl, uploadPdf } from '@/data/pdf'
import { isEmail, mailName, nameConfirmed } from '@/domain/memberActions'
import { checkPdfFile, pdfPeriod, type PdfKind } from '@/domain/pdf'
import { nameKey } from '@/domain/myArea'
import type { AppraisalDoc, MemberStatus } from '@/domain/placement'
import { useTexts } from '@/i18n'
import type { Texts } from '@/i18n/de'
import { openOutlookDraft } from '@/features/common/outlook'
import { Button } from '@/ui/components/Button'
import { Icon } from '@/ui/components/Icon'
import { Menu, type MenuItem } from '@/ui/components/Menu'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { useUiStore } from '@/state/uiStore'
import { rememberMember } from '@/state/teamNav'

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
  // Gleicher Name schon im Team (Reihenfolge und Schreibweise egal): Hinweis im Fenster, der Knopf heißt dann
  // „Trotzdem hinzufügen“ und legt beim ersten Klick an (Entscheidung Auftraggeber 20.12.2026)
  const twin = form.name.trim() ? existing.find((m) => nameKey(m.name) === nameKey(form.name)) : undefined
  const save = async () => {
    if (!user || !valid) return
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

// Gespräch (U11): die drei Einträge der Gruppe „Gespräch“, eine Quelle für „Aktionen“ und das Gesprächs-Menü der Zeile.
// Gleiche Texte, Symbole und Reihenfolge wie bisher; „Termin planen/ändern“ steht immer oben, damit der zuerst
// fokussierte Eintrag nie den Vermerk zurücknimmt. groupLabel: in der Akte mit dem Jahr, für das vermerkt wird (U21).
function meetingItems(s: MemberStatus, a: Texts['teamActions'], onSchedule: () => void, onMeeting: (kind: 'review' | 'goal', on: boolean) => unknown, groupLabel = a.groups.meeting): MenuItem[] {
  return [
    { label: s.scheduledAt ? a.scheduleChange : a.schedule, icon: 'calendar', groupLabel, onSelect: onSchedule },
    { label: s.meetingDone ? a.meetingUndo : a.meetingDone, icon: s.meetingDone ? 'undo' : 'check', onSelect: () => onMeeting('review', !s.meetingDone) },
    { label: s.goalMeetingDone ? a.goalUndo : a.goalDone, icon: s.goalMeetingDone ? 'undo' : 'check', onSelect: () => onMeeting('goal', !s.goalMeetingDone) },
  ]
}

// Termin planen, ändern oder löschen: dasselbe Fenster für „Aktionen“ und das Gesprächs-Menü (U11), mit denselben
// Schreibwegen (setSchedule, clearSchedule) und Meldungen. Nach dem Speichern oder Löschen schließt es sich.
// onChanged (nur aus der Akte, U21): nach Erfolg, damit die Akte still neu lädt.
function ScheduleDialog({ m, s, onClose, onChanged }: { m: TeamMember; s: MemberStatus; onClose: () => void; onChanged?: () => void }) {
  const t = useTexts()
  const a = t.teamActions
  const { user } = useAuth()
  const [value, setValue] = useState(() => localInput(s.scheduledAt))
  const [busy, setBusy] = useState(false)
  const name = String(m.name || '')
  const parsed = value ? new Date(value) : null
  const dateOk = !!parsed && !isNaN(parsed.getTime())
  const run = async (work: () => Promise<unknown>, done: string) => {
    if (!user) return
    setBusy(true)
    try { await work(); toast(done); onClose(); onChanged?.() } catch { toast(a.failed, 'error') } finally { setBusy(false) }
  }
  return (
    <Modal title={a.scheduleTitle(name)} onClose={onClose} busy={busy}>
      <label htmlFor={`sched-${m.id}`} className="dlg-label">{a.scheduleLabel}</label>
      <input id={`sched-${m.id}`} type="datetime-local" className="dlg-input w-full" value={value} onChange={(e) => setValue(e.target.value)} />
      <DialogButtons okLabel={a.scheduleSave} okDisabled={!dateOk || busy} onOk={() => run(() => setSchedule(m, parsed!, user!), a.scheduled(name))} onCancel={onClose}
        extra={s.scheduledAt ? <Button variant="danger" disabled={busy} onClick={() => run(() => clearSchedule(m), a.scheduleDeleted)}>{a.scheduleDelete}</Button> : undefined} />
    </Modal>
  )
}

/** data-testid der Gesprächs-Plakette in der Team-Liste: Ziel des Fokus, wenn der Knopf „Gespräch führen“ nach dem Vermerk entfällt */
export const MEETING_TRIGGER = 'meeting-menu'

/**
 * Gespräch direkt in der Team-Liste (U11): dasselbe kurze Menü wie die Gruppe „Gespräch“ in „Aktionen“ (meetingItems),
 * mit denselben Schreibwegen (setMeeting, setSchedule, clearSchedule) und Meldungen. Auslöser ist die Plakette in der
 * Spalte „Gespräch“ oder der Hauptschritt „Gespräch führen“. Verschwindet der Auslöser nach dem Vermerk (der nächste
 * Schritt wechselt), springt der Fokus auf die Plakette derselben Zeile, statt verloren zu gehen.
 */
export function MeetingMenu({ m, s, year, trigger }: { m: TeamMember; s: MemberStatus; year: string; trigger: ReactElement<Record<string, unknown>> }) {
  const t = useTexts()
  const a = t.teamActions
  const { user } = useAuth()
  const [dialog, setDialog] = useState<null | 'schedule'>(null)
  // Kennung der Hülle: Darüber findet der Fokus nach dem Vermerk die Zeile (kein Ref, das Menü bekommt die Einträge beim Zeichnen)
  const boxId = useId()
  const name = String(m.name || '')
  const meeting = async (kind: 'review' | 'goal', on: boolean) => {
    if (!user) return
    const row = document.getElementById(boxId)?.closest('[data-member]')
    try {
      await setMeeting(m, kind, on, year, user)
      toast(on ? a.meetingSaved(name, year) : a.meetingRemoved(name, year))
      window.setTimeout(() => {
        const active = document.activeElement
        if (row?.isConnected && (!active || active === document.body)) row.querySelector<HTMLElement>(`[data-testid="${MEETING_TRIGGER}"]`)?.focus()
      }, 0)
    } catch { toast(a.failed, 'error') }
  }
  return (
    <span id={boxId} className="contents">
      <Menu items={meetingItems(s, a, () => setDialog('schedule'), meeting)} trigger={trigger} />
      {dialog === 'schedule' && <ScheduleDialog m={m} s={s} onClose={() => setDialog(null)} />}
    </span>
  )
}

/**
 * „Aktionen“ einer Person: in der Team-Liste je Zeile, in der Akte im Seitenkopf (U21). Die Akte übergibt inFile (ohne
 * den Eintrag „Akte“, die Gruppe „Gespräch“ nennt das Jahr) und onChanged: Er läuft nach jeder erfolgreichen Änderung,
 * damit die Akte still neu lädt ('removed' und 'left': die Person ist nicht mehr in der eigenen Ansicht). Die Team-Liste
 * übergibt beides nicht; sie läuft über onSnapshot ohnehin mit.
 */
export function RowActions({ m, s, year, docs, inFile = false, onChanged }: { m: TeamMember; s: MemberStatus; year: string; docs: AppraisalDoc[]; inFile?: boolean; onChanged?: (kind?: 'removed' | 'left') => void }) {
  const t = useTexts()
  const router = useRouter()
  const a = t.teamActions
  const { user } = useAuth()
  const [dialog, setDialog] = useState<null | 'schedule' | 'email' | 'share' | 'unshare' | 'reshare' | 'shareMgr' | 'remove' | 'leave' | 'pdf' | 'invite'>(null)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const name = String(m.name || '')
  const review = s.reviewDigital
  const shared = !!review?.sharedWithEmployee

  const run = async (work: () => Promise<unknown>, done: string, kind?: 'left') => {
    if (!user) return
    // Geschlossen wird nur das Fenster, aus dem die Aktion kam. Öffnet jemand inzwischen ein anderes
    // (z. B. gleich nach „Gespräch geführt“), bleibt es offen, statt von selbst zu verschwinden.
    const from = dialog
    setBusy(true)
    try { await work(); toast(done); setDialog((d) => (d === from ? null : d)); onChanged?.(kind) } catch { toast(a.failed, 'error') } finally { setBusy(false) }
  }
  const meeting = (kind: 'review' | 'goal', on: boolean) => run(() => setMeeting(m, kind, on, year, user!), on ? a.meetingSaved(name, year) : a.meetingRemoved(name, year))

  // Gruppe „Gespräch“: dieselben drei Einträge wie am Gesprächs-Menü der Zeile (U11, meetingItems)
  // In der Akte steht das Jahr dabei (U21): vermerkt wird immer für das laufende Jahr, das die Akte übergibt
  const items: MenuItem[] = meetingItems(s, a, () => setDialog('schedule'), meeting, inFile ? `${a.groups.meeting} ${year}` : a.groups.meeting)
  // Einladung: der persönliche Link zur Selbstreflexion (ohne Konto)
  if (m.accessCode && m.accessCode !== 'pending') {
    items.push({ label: a.invite, icon: 'send', groupLabel: a.groups.self, onSelect: () => setDialog('invite') })
    items.push({ label: a.copyLink, icon: 'copy', onSelect: () => {
      const link = `${window.location.origin}/s?accessCode=${encodeURIComponent(String(m.accessCode))}`
      navigator.clipboard.writeText(link).then(() => toast(a.linkCopied(name)), () => toast(a.linkFailed(link), 'info'))
    } })
  }
  if (!String(m.email || '').trim()) items.push({ label: a.emailAdd, icon: 'send', groupLabel: items.some((it) => it.groupLabel === a.groups.self) ? undefined : a.groups.self, onSelect: () => { setValue(''); setDialog('email') } })
  if (!m.shared && review) {
    const ready = review.status === 'completed'
    items.push(shared
      ? { label: a.unshare, icon: 'lock', groupLabel: a.groups.review, onSelect: () => setDialog('unshare') }
      : { label: a.share, icon: 'eye', groupLabel: a.groups.review, disabled: !ready || !String(m.email || '').trim(), title: !ready ? a.shareNeedsDone : !String(m.email || '').trim() ? a.shareNeedsEmail(name) : undefined, onSelect: () => setDialog('share') })
    // Nachträgliche Änderung (Schalter NEXT_PUBLIC_NW_NACHAENDERN): nur wenn seit der Freigabe etwas geändert wurde
    if (shared && reshareOn() && canReshare(review)) items.push({ label: t.reshare.menu, icon: 'send', onSelect: () => { setValue(pendingReason(review)); setDialog('reshare') } })
  }

  // Akte und Zwischenstand verlassen die Liste: Die Person wird gemerkt, damit sie beim Zurückkommen wieder im Blick steht.
  // In der Akte selbst entfällt der Eintrag „Akte“; die Gruppe „Unterlagen“ beginnt dann mit dem Zwischenstand.
  if (!inFile) items.push({ label: t.file.title, icon: 'file-text', groupLabel: a.groups.docs, onSelect: () => { rememberMember(m.id); router.push(`/team/akte?m=${encodeURIComponent(m.id)}`) } })
  items.push({ label: t.progress.open, icon: 'sliders', groupLabel: inFile ? a.groups.docs : undefined, onSelect: () => { rememberMember(m.id); router.push(`/team/zwischenstand?m=${encodeURIComponent(m.id)}`) } })
  items.push({ label: a.pdf, icon: 'upload', onSelect: () => setDialog('pdf') })

  // Mit einer zweiten Führungskraft teilen (nur die eigene Führungskraft), geteilte Person aus der Ansicht nehmen, entfernen
  const sharedList = (Array.isArray(m.sharedWith) ? m.sharedWith : []) as string[]
  if (!m.shared) {
    items.push({ label: a.shareMgr, icon: 'user-plus', groupLabel: a.groups.team, onSelect: () => { setValue(''); setDialog('shareMgr') } })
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
      toast(a.removeDone(name)); setDialog(null); onChanged?.('removed')
    } catch { toast(a.removeFailed, 'error') } finally { setBusy(false) }
  }

  const mail = value.trim().toLowerCase()

  return (
    <>
      {/* Team-Liste: klein (sm). Im Kopf der Akte (N2b) so hoch wie der Hauptknopf daneben (md) */}
      <Menu items={items} trigger={<Button size={inFile ? 'md' : 'sm'} iconRight="chevron-down" aria-label={a.menu(name)} title={a.menu(name)}>{t.team.cols.actions}</Button>} />
      {/* Geschlossen wird nur das Termin-Fenster selbst (wie run): Ist inzwischen ein anderes offen, bleibt es offen */}
      {dialog === 'schedule' && <ScheduleDialog m={m} s={s} onClose={() => setDialog((d) => (d === 'schedule' ? null : d))} onChanged={onChanged} />}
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
      {dialog === 'reshare' && review && (
        <Modal title={t.reshare.title(name)} onClose={() => setDialog(null)} busy={busy}>
          <p className="text-sm text-ink">{t.reshare.text(name)}</p>
          <h3 className="mb-2 mt-4 text-sm font-semibold text-nw-blue">{t.reshare.changesTitle}</h3>
          <div className="max-h-64 overflow-y-auto rounded-lg border border-line bg-white px-3 py-2"><ChangeList changes={reviewChanges(review.sharedSnapshot as AppraisalDoc, review)} testid="reshare-changes" /></div>
          <label htmlFor={`reshare-${m.id}`} className="dlg-label mt-4">{t.reshare.reason}</label>
          <textarea id={`reshare-${m.id}`} rows={3} className="dlg-input w-full" value={value} onChange={(e) => setValue(e.target.value)} />
          <p className="mt-1 text-xs text-ink-60">{t.reshare.reasonHint}</p>
          <DialogButtons okLabel={t.reshare.ok} okDisabled={!changeReasonOk(value) || busy} okLoading={busy}
            onOk={async () => {
              if (!user) return
              setBusy(true)
              try { await reshareReview(m, review, value, user); toast(t.reshare.done(name)); setDialog(null); onChanged?.() }
              catch (err) { toast(err instanceof NothingToReshare ? t.reshare.nothing : a.failed, err instanceof NothingToReshare ? 'info' : 'error') }
              finally { setBusy(false) }
            }} onCancel={() => setDialog(null)} />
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
                    <Button variant="ghost" size="sm" icon="x" iconOnly aria-label={a.shareMgrStop(mail)} title={a.shareMgrStop(mail)} disabled={busy} onClick={async () => {
                        // Klick-Prüfung 19.12.2026: nur dieses Teilen beenden, das Fenster bleibt offen (die Liste folgt den Daten)
                        if (!user) return
                        setBusy(true)
                        try { await unshareManager(m, mail); toast(a.shareMgrStopped(mail)); onChanged?.() } catch { toast(a.failed, 'error') } finally { setBusy(false) }
                      }} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <DialogButtons okLabel={a.shareMgrOk} okDisabled={!isEmail(mail) || busy}
            onOk={async () => { if (!user) return; setBusy(true); try { const ok = await shareWithManager(m, mail, user); toast(ok ? a.shareMgrDone(name, mail) : a.shareMgrAlready, ok ? 'success' : 'info'); if (ok) { setDialog(null); onChanged?.() } } catch { toast(a.failed, 'error') } finally { setBusy(false) } }}
            onCancel={() => setDialog(null)} />
        </Modal>
      )}
      {dialog === 'invite' && (() => {
        const link = `${window.location.origin}/s?accessCode=${encodeURIComponent(String(m.accessCode))}`
        const subject = a.inviteSubject, body = a.inviteBody(name, link), mailTo = String(m.email || '')
        const q = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
        return (
          <Modal title={a.inviteTitle(name)} onClose={() => setDialog(null)} size="lg">
            <p className="text-sm text-ink">{a.inviteLead}</p>
            <p className="mt-2 text-sm text-ink-60" data-testid="invite-to">{mailTo ? a.inviteTo(mailTo) : a.inviteNoMail}</p>
            <label htmlFor={`inv-${m.id}`} className="dlg-label mt-3">{a.inviteTextLabel}</label>
            <textarea id={`inv-${m.id}`} readOnly rows={9} className="dlg-input w-full font-sans text-sm" value={`${subject}\n\n${body}`} />
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button icon="copy" onClick={() => navigator.clipboard.writeText(`${subject}\n\n${body}`).then(() => toast(a.inviteCopied), () => toast(a.linkFailed(link), 'info'))}>{a.inviteCopy}</Button>
              <a data-testid="invite-mailto" href={`mailto:${encodeURIComponent(mailTo).replace(/%40/g, '@')}?${q}`} className="inline-flex h-9 items-center rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink hover:border-nw-blue-25 hover:text-nw-blue">{a.inviteMailApp}</a>
              <Button variant="primary" icon="send" onClick={() => { if (!openOutlookDraft(mailTo, subject, body)) toast(a.invitePopup, 'info') }}>{a.inviteOutlook}</Button>
            </div>
          </Modal>
        )
      })()}
      {dialog === 'pdf' && <PdfDialog m={m} s={s} year={year} onClose={() => setDialog(null)} onChanged={onChanged} />}
      {dialog === 'leave' && user?.email && (
        <Modal title={a.leaveTitle(name)} onClose={() => setDialog(null)} busy={busy}>
          <p className="text-sm text-ink">{a.leaveText}</p>
          <DialogButtons okLabel={a.leaveOk} okDisabled={busy} onOk={() => run(() => unshareManager(m, user.email!), a.leaveDone(name), 'left')} onCancel={() => setDialog(null)} />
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

// PDF-Unterlagen je Art: hochladen, ersetzen (mit Rückfrage), ansehen, löschen (mit Rückfrage).
// onChanged (nur aus der Akte, U21): nach erfolgreichem Hochladen oder Löschen; das Fenster bleibt dabei offen.
function PdfDialog({ m, s, year, onClose, onChanged }: { m: TeamMember; s: MemberStatus; year: string; onClose: () => void; onChanged?: () => void }) {
  const t = useTexts()
  const a = t.teamActions
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState<{ kind: PdfKind; file?: File } | null>(null)
  const name = String(m.name || '')
  const kinds: { kind: PdfKind; label: string; doc: AppraisalDoc | undefined }[] = [
    { kind: 'self', label: t.hr.docs.kinds.self, doc: s.selfPdf }, { kind: 'review', label: t.hr.docs.kinds.review, doc: s.reviewPdf }, { kind: 'goals', label: t.hr.docs.kinds.goals, doc: s.goalsPdf },
  ]
  const label = (k: PdfKind) => kinds.find((x) => x.kind === k)!.label
  const upload = async (kind: PdfKind, file: File) => {
    if (!user) return
    setBusy(true)
    try { const r = await uploadPdf(kind, m, pdfPeriod(s, kind, year), file, user); toast(r === 'ok' ? a.pdfUploaded(label(kind)) : a.pdfNoStore, r === 'ok' ? 'success' : 'error'); if (r === 'ok') onChanged?.() } catch { toast(a.pdfFailed, 'error') } finally { setBusy(false) }
  }
  const pick = (kind: PdfKind, has: boolean, file: File | undefined) => {
    if (!file || busy) return
    const c = checkPdfFile(file)
    if (c !== 'ok') { toast(c === 'type' ? a.pdfOnly : a.pdfTooBig((file.size / 1024 / 1024).toFixed(1)), 'error'); return }
    if (has) setAsk({ kind, file }); else void upload(kind, file)
  }
  const view = async (d: AppraisalDoc) => { try { const url = await pdfViewUrl(d); if (!url) throw new Error('leer'); window.open(url, '_blank', 'noopener') } catch { toast(a.pdfOpenFailed, 'error') } }
  const remove = async (kind: PdfKind) => {
    setBusy(true)
    try { await deletePdf(kind, m, pdfPeriod(s, kind, year)); toast(a.pdfDeleted); onChanged?.() } catch { toast(a.pdfFailed, 'error') } finally { setBusy(false); setAsk(null) }
  }
  return (
    <>
      <Modal title={a.pdfTitle(name)} onClose={onClose} busy={busy} size="lg">
        <p className="mb-3 text-sm text-ink-60">{a.pdfLead}</p>
        <ul className="divide-y divide-line rounded-lg border border-line" data-testid="pdf-list">
          {kinds.map(({ kind, label: l, doc: d }) => (
            <li key={kind} data-kind={kind} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
              <span className="min-w-0"><span className="font-medium text-ink">{l} {pdfPeriod(s, kind, year)}</span><span className="block truncate text-xs text-ink-60">{d ? String(d.pdfFileName || 'PDF') : a.pdfNone}</span></span>
              <span className="flex flex-wrap items-center gap-2">
                {d && <Button size="sm" icon="eye" aria-label={a.pdfViewFor(l)} disabled={busy} onClick={() => view(d)}>{a.pdfView}</Button>}
                <label className={`inline-flex h-8 cursor-pointer items-center rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink hover:border-nw-blue-25 hover:text-nw-blue focus-within:outline-2 focus-within:outline-nw-blue ${busy ? 'pointer-events-none opacity-45' : ''}`}>
                  {d ? a.pdfReplace(l) : a.pdfUpload(l)}
                  <input type="file" accept="application/pdf,.pdf" className="sr-only" disabled={busy} onChange={(e) => { pick(kind, !!d, e.target.files?.[0]); e.target.value = '' }} />
                </label>
                {d && <Button size="sm" variant="danger" icon="trash" aria-label={a.pdfDeleteFor(l)} disabled={busy} onClick={() => setAsk({ kind })}>{a.pdfDelete}</Button>}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-end"><Button onClick={onClose} disabled={busy}>{a.pdfClose}</Button></div>
      </Modal>
      {ask && (ask.file
        ? <Modal title={a.pdfReplaceTitle(label(ask.kind), pdfPeriod(s, ask.kind, year))} onClose={() => setAsk(null)} busy={busy}><p className="text-sm text-ink">{a.pdfReplaceText}</p><DialogButtons danger okLabel={a.pdfReplaceOk} okDisabled={busy} onOk={() => { const { kind, file } = ask; setAsk(null); void upload(kind, file!) }} onCancel={() => setAsk(null)} /></Modal>
        : <Modal title={a.pdfDeleteTitle(label(ask.kind), name)} onClose={() => setAsk(null)} busy={busy}><p className="text-sm text-ink">{a.pdfDeleteText}</p><DialogButtons danger okLabel={a.pdfDeleteOk} okDisabled={busy} onOk={() => remove(ask.kind)} onCancel={() => setAsk(null)} /></Modal>)}
    </>
  )
}

/**
 * Sammel-Einladung zur Selbstreflexion: je Person ein fertiger Entwurf in Outlook (jede hat ihren eigenen Link,
 * deshalb eine Nachricht je Person). Die App verschickt nichts und schreibt nichts; „geöffnet“ merkt sich nur dieses Fenster.
 */
export function BulkInvite({ people }: { people: TeamMember[] }) {
  const t = useTexts()
  const a = t.teamActions
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState<string[]>([])
  if (people.length === 0) return null
  const draft = (m: TeamMember) => {
    const link = `${window.location.origin}/s?accessCode=${encodeURIComponent(String(m.accessCode))}`
    return { subject: a.inviteSubject, body: a.inviteBody(String(m.name || ''), link), to: String(m.email || '') }
  }
  const mark = (id: string) => setDone((d) => (d.includes(id) ? d : [...d, id]))
  return (
    <>
      <Button icon="send" onClick={() => { setDone([]); setOpen(true) }} data-testid="bulk-invite-open">{a.bulk.open(people.length)}</Button>
      {open && (
        <Modal title={a.bulk.title} onClose={() => setOpen(false)} size="lg">
          <p className="text-sm text-ink">{a.bulk.lead}</p>
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line" data-testid="bulk-invite-list">
            {people.map((m) => {
              const d = draft(m)
              return (
                <li key={m.id} data-member={m.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                  <span className="min-w-0"><span className="block text-sm font-semibold text-ink">{String(m.name || '–')}</span><span className="block truncate text-xs text-ink-60">{d.to || a.inviteNoMail}</span></span>
                  <span className="flex shrink-0 items-center gap-2">
                    {done.includes(m.id) && <span className="text-xs font-medium text-ok" data-testid="bulk-opened">{a.bulk.opened}</span>}
                    <Button size="sm" icon="copy" aria-label={a.bulk.copyFor(String(m.name || ''))} onClick={() => navigator.clipboard.writeText(`${d.subject}\n\n${d.body}`).then(() => { mark(m.id); toast(a.inviteCopied) }, () => toast(a.bulk.copyFailed, 'info'))}>{a.inviteCopy}</Button>
                    <Button size="sm" variant="primary" icon="send" disabled={!d.to} aria-label={a.bulk.outlookFor(String(m.name || ''))} onClick={() => { if (openOutlookDraft(d.to, d.subject, d.body)) mark(m.id); else toast(a.invitePopup, 'info') }}>{a.inviteOutlook}</Button>
                  </span>
                </li>
              )
            })}
          </ul>
          <div className="mt-4 flex items-center justify-between gap-3"><span className="text-sm text-ink-60" role="status">{a.bulk.progress(done.length, people.length)}</span><Button onClick={() => setOpen(false)}>{t.form.close}</Button></div>
        </Modal>
      )}
    </>
  )
}

/** In der Team-Übersicht: mit wem ein eigener Mitarbeiter geteilt ist. Ein Klick zeigt die Liste; dort lässt sich jede Person wieder entfernen.
 *  className ergänzt nur an der Aufrufstelle (U29: in den Team-Karten eine Tippfläche von 44 px Höhe). */
export function SharedWith({ m, className }: { m: TeamMember; className?: string }) {
  const t = useTexts()
  const a = t.teamActions
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const list = (Array.isArray(m.sharedWith) ? (m.sharedWith as unknown[]) : []).map(String).filter(Boolean)
  if (list.length === 0) return null
  const names = list.slice(0, 3).map(mailName).join(', ')
  const stop = async (mail: string) => {
    setBusy(true)
    try { await unshareManager(m, mail); toast(a.shareMgrStopped(mail)); if (list.length <= 1) setOpen(false) } catch { toast(a.failed, 'error') } finally { setBusy(false) }
  }
  const stopAll = async () => {
    setBusy(true)
    try { await unshareAll(m); toast(a.sharedAllDone(String(m.name || ''))); setOpen(false) } catch { toast(a.failed, 'error') } finally { setBusy(false) }
  }
  return (
    <>
      <button type="button" data-testid="shared-with" title={t.team.sharedWithList(list.join(', '))} aria-label={a.sharedOpen(String(m.name || ''), list.length)} onClick={() => setOpen(true)}
        className={`mt-0.5 flex max-w-full items-start gap-1 text-left text-xs font-normal text-ink-60 underline-offset-2 transition-colors duration-150 hover:text-nw-blue hover:underline ${className ?? ''}`}>
        <Icon name="users" size={12} className="mt-0.5 shrink-0" /><span>{t.team.sharedWithNames(names, list.length - Math.min(list.length, 3))}</span>
      </button>
      {open && (
        <Modal title={a.sharedTitle(String(m.name || ''))} onClose={() => setOpen(false)} busy={busy}>
          <p className="mb-3 text-sm text-ink">{a.sharedLead}</p>
          <ul className="divide-y divide-line rounded-lg border border-line" data-testid="shared-list">
            {list.map((mail) => (
              <li key={mail} className="flex items-center justify-between gap-2 px-3 py-2 text-sm text-ink">
                <span className="min-w-0"><span className="font-medium">{mailName(mail)}</span><span className="block truncate text-xs text-ink-60">{mail}</span></span>
                <Button size="sm" icon="x" disabled={busy} aria-label={a.shareMgrStop(mail)} onClick={() => stop(mail)}>{a.sharedRemove}</Button>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            {list.length > 1 && <Button icon="user-minus" disabled={busy} data-testid="shared-stop-all" onClick={stopAll}>{a.sharedRemoveAll}</Button>}
            <Button variant="primary" onClick={() => setOpen(false)}>{a.pdfClose}</Button>
          </div>
        </Modal>
      )}
    </>
  )
}
