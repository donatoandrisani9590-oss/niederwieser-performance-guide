'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { useHrData } from '@/data/hr'
import { PersonLink } from '@/features/common/PersonLink'
import { hrEditMember, hrMergeMembers, hrShareMember, hrUnshareMember, MergeBlocked, reassignMember } from '@/data/members'
import { hrShareUpdate, isEmail, mailName, managerHistory, masterUpdate, parseEmails, type Person } from '@/domain/memberActions'
import { isCompanyEmail } from '@/domain/roles'
import { listState } from '@/domain/listView'
import type { MemberDoc } from '@/domain/placement'
import { locale, useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { Menu } from '@/ui/components/Menu'
import { EmptyState, NoMatch, PageHeader, Pane, ShownCount, Skeleton } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { useUiStore } from '@/state/uiStore'

// Berichtslinien (nur HR): Mitarbeiter einer anderen Führungskraft zuordnen. Geändert wird nur der Mitarbeiter-Eintrag;
// jeder Wechsel steht im Verlauf. Unterlagen bleiben, wo sie sind. Teilen: weitere Führungskräfte sehen die Person mit.
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)

export function ReportingScreen() {
  const t = useTexts()
  const h = t.hr.lines
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { members, users, loading, error } = useHrData(user?.uid, isHr)
  const [search, setSearch] = useState('')
  const [pick, setPick] = useState<MemberDoc | null>(null)
  const [to, setTo] = useState('')
  const [reason, setReason] = useState('')
  const [keep, setKeep] = useState(false)
  const [busy, setBusy] = useState(false)
  const [share, setShare] = useState<string | null>(null)
  const [mails, setMails] = useState('')
  const [edit, setEdit] = useState<{ id: string; name: string; position: string; email: string; docs: boolean } | null>(null)
  const [merge, setMerge] = useState<string | null>(null)

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>

  const accounts: Person[] = users.filter((u) => u.disabled !== true).map((u) => ({ uid: String(u.uid || u.id || ''), email: String(u.email || ''), name: String(u.name || u.fullName || u.email || '') })).filter((p) => p.uid).sort((a, b) => a.name.localeCompare(b.name, 'de'))
  // Adresse je Führungskraft-Kennung, wie sie an anderen Einträgen derselben Führungskraft steht (ältere Einträge tragen sie nicht)
  const mailByUid = new Map<string, string>()
  for (const m of members) if (m.userId && m.ownerEmail && !mailByUid.has(String(m.userId))) mailByUid.set(String(m.userId), String(m.ownerEmail).toLowerCase())
  // die bisherige Führungskraft: aus dem Konto, sonst aus der Adresse am Eintrag, sonst aus einem anderen Eintrag derselben Führungskraft
  const ownerOf = (m: MemberDoc): Person => {
    const uid = String(m.userId || ''), mail = String(m.ownerEmail || '') || mailByUid.get(uid) || ''
    return accounts.find((p) => p.uid === uid) || { uid, email: mail, name: mail || t.hr.process.unassigned }
  }
  const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '–' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const q = search.trim().toLowerCase()
  const rows = members.map((m) => ({ m, owner: ownerOf(m), history: managerHistory(m) }))
    .filter((r) => !q || String(r.m.name || '').toLowerCase().includes(q) || r.owner.name.toLowerCase().includes(q))
    .sort((a, b) => String(a.m.name || '').localeCompare(String(b.m.name || ''), 'de'))
  const state = listState(rows.length, members.length, !!q)
  // Die Spalte „Letzter Wechsel“ erscheint nur, wenn es überhaupt einen Wechsel gibt (sonst wäre sie leer)
  const anyHistory = members.some((m) => managerHistory(m).length > 0)
  const open = (m: MemberDoc) => { setTo(''); setReason(''); setKeep(false); setPick(m) }
  const save = async () => {
    const target = accounts.find((p) => p.uid === to)
    if (!user || !pick || !target) return
    setBusy(true)
    try {
      await reassignMember(pick, ownerOf(pick), target, { reason, keepAccess: keep }, user)
      toast(h.done(String(pick.name || ''), target.name)); setPick(null)
    } catch { toast(h.failed, 'error') } finally { setBusy(false) }
  }
  const shareRow = share ? members.find((m) => m.id === share) || null : null
  const typed = parseEmails(mails)
  const badMails = typed.filter((e) => !isCompanyEmail(e) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))
  const doShare = async () => {
    if (!user || !shareRow) return
    setBusy(true)
    try {
      const added = await hrShareMember(shareRow, typed, ownerOf(shareRow).email, user)
      toast(added.length ? h.shareDone(String(shareRow.name || ''), added.length) : h.shareNone, added.length ? 'success' : 'info'); setMails('')
    } catch { toast(h.failed, 'error') } finally { setBusy(false) }
  }
  const stopShare = async (mail: string, row: MemberDoc | null = shareRow) => {
    if (!user || !row) return
    setBusy(true)
    try { await hrUnshareMember(row, mail, user); toast(h.shareStopped(mail)) } catch { toast(h.failed, 'error') } finally { setBusy(false) }
  }
  // Stammdaten korrigieren und doppelte Einträge derselben Person (gleicher Name) zusammenführen
  const editRow = edit ? members.find((m) => m.id === edit.id) || null : null
  const same = (a: unknown, b: unknown) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
  const twins = editRow ? members.filter((m) => m.id !== editRow.id && same(m.name, editRow.name)) : []
  const editChange = editRow && edit ? masterUpdate(editRow, edit, user?.email || '') : null
  const doEdit = async () => {
    if (!user || !editRow || !edit) return
    setBusy(true)
    try {
      const n = await hrEditMember(editRow, edit, edit.docs, user)
      toast(n === null ? h.editNone : h.editDone(edit.name.trim(), n), n === null ? 'info' : 'success'); setEdit(null)
    } catch { toast(h.failed, 'error') } finally { setBusy(false) }
  }
  const doMerge = async () => {
    const source = members.find((m) => m.id === merge)
    if (!user || !editRow || !source) return
    setBusy(true)
    try {
      const n = await hrMergeMembers(source, editRow, user)
      toast(h.mergeDone(String(editRow.name || ''), n)); setMerge(null)
    } catch (err) { toast(err instanceof MergeBlocked ? (err.reason === 'pdf' ? h.mergePdf : h.mergeConflict) : h.failed, 'error'); setMerge(null) } finally { setBusy(false) }
  }
  const select = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink transition-[border-color,box-shadow] duration-150 focus:border-nw-blue focus:shadow-[0_0_0_3px_#f2f3f8] focus:outline-none'
  const pickedHistory = pick ? managerHistory(pick) : []

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
        : (
          <Pane>
            <div className="flex flex-wrap items-end gap-3 border-b border-line p-4"><div className="min-w-[200px] max-w-sm flex-1"><label htmlFor="lines-search" className="dlg-label">{h.search}</label><input id="lines-search" type="search" className="dlg-input w-full" value={search} onChange={(e) => setSearch(e.target.value)} /></div><ShownCount on={!!q} n={rows.length} all={members.length} className="pb-2" /></div>
            {state === 'nomatch' ? <NoMatch title={h.empty} onReset={() => setSearch('')} focusId="lines-search" /> : rows.length === 0 ? <EmptyState icon="search" title={h.empty} /> : (
              <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
                <table className="w-full text-sm" data-testid="lines-table">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-60">
                      <th scope="col" className="px-4 py-2.5 font-medium">{h.cols.employee}</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">{h.cols.manager}</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">{h.cols.shared}</th>
                      {anyHistory && <th scope="col" className="px-3 py-2.5 font-medium">{h.cols.last}</th>}
                      <th scope="col" className="px-4 py-2.5"><span className="sr-only">{t.team.cols.actions}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ m, owner, history }) => {
                      const last = history[history.length - 1]
                      const shared = (Array.isArray(m.sharedWith) ? m.sharedWith : []) as string[]
                      return (
                        <tr key={m.id} data-member={m.id} className="border-b border-line align-top last:border-0">
                          <th scope="row" className="px-4 py-3 text-left font-medium text-ink">{m.name ? <PersonLink id={m.id}>{String(m.name)}</PersonLink> : '–'}<span className="block text-xs font-normal text-ink-60">{String(m.position || '')}</span></th>
                          <td className="px-3 py-3 text-ink" data-col="manager">{owner.name}</td>
                          <td className="px-3 py-2 text-ink" data-col="shared">
                            {shared.length > 0 && (
                              <ul className="flex flex-col gap-0.5">
                                {shared.map((mail) => (
                                  <li key={mail} className="flex items-center gap-1" data-shared={mail}>
                                    <span className="min-w-0" title={mail}><span className="font-medium">{mailName(mail)}</span><span className="block truncate text-xs text-ink-60">{mail}</span></span>
                                    <Button variant="ghost" size="sm" icon="x" iconOnly aria-label={h.shareStopFor(String(m.name || ''), mail)} title={h.shareStop(mail)} disabled={busy} onClick={() => stopShare(mail, m)} />
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                          {anyHistory && <td className="px-3 py-3 text-ink-60" data-col="last">{last ? h.lastChange(day(last.at), last.fromName) : '–'}</td>}
                          <td className="px-4 py-2.5 text-right">
                            {/* Ein Hauptschritt je Zeile; Teilen und Korrigieren stehen im Menü daneben */}
                            <span className="inline-flex items-center justify-end gap-1">
                              <Button size="sm" icon="users" aria-label={h.reassignFor(String(m.name || ''))} onClick={() => open(m)}>{h.reassign}</Button>
                              <Menu trigger={<Button size="sm" variant="ghost" icon="more" iconOnly data-testid="lines-more" aria-label={h.moreFor(String(m.name || ''))} title={h.more} />} items={[
                                { label: h.share, icon: 'user-plus', title: h.shareFor(String(m.name || '')), onSelect: () => { setMails(''); setShare(m.id) } },
                                { label: h.edit, icon: 'pencil', title: h.editFor(String(m.name || '')), onSelect: () => setEdit({ id: m.id, name: String(m.name || ''), position: String(m.position || ''), email: String(m.email || ''), docs: true }) },
                              ]} />
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Pane>
        )}
      {shareRow && (() => {
        const list = (Array.isArray(shareRow.sharedWith) ? shareRow.sharedWith : []) as string[]
        const fresh = typed.length > 0 && badMails.length === 0 && !!hrShareUpdate(shareRow, typed, ownerOf(shareRow).email)
        return (
          <Modal title={h.shareTitle(String(shareRow.name || ''))} onClose={() => setShare(null)} busy={busy}>
            <div data-testid="lines-share-dialog">
              <p className="text-sm text-ink">{h.shareText(ownerOf(shareRow).name)}</p>
              <label htmlFor="lines-share-mails" className="dlg-label mt-3">{h.shareLabel}</label>
              <textarea id="lines-share-mails" rows={2} className="dlg-input w-full" value={mails} onChange={(e) => setMails(e.target.value)} aria-describedby="lines-share-hint" />
              <p id="lines-share-hint" className="mt-1 text-xs text-ink-60">{h.shareHint}</p>
              {badMails.length > 0 && <p role="status" className="mt-1 text-xs text-warn">{h.shareInvalid(badMails.join(', '))}</p>}
              {list.length > 0 && (
                <div className="mt-3">
                  <div className="dlg-label">{h.shareNow}</div>
                  <ul className="divide-y divide-line rounded-lg border border-line" data-testid="lines-share-list">
                    {list.map((mail) => (
                      <li key={mail} className="flex items-center justify-between gap-2 px-3 py-1.5 text-sm text-ink">
                        <span className="min-w-0 truncate">{mail}</span>
                        <Button variant="ghost" size="sm" icon="x" iconOnly aria-label={h.shareStop(mail)} title={h.shareStop(mail)} disabled={busy} onClick={() => stopShare(mail)} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="mt-3 text-sm text-ink-60">{h.note}</p>
            </div>
            <DialogButtons okLabel={h.shareOk} okDisabled={!fresh || busy} onOk={doShare} onCancel={() => setShare(null)} />
          </Modal>
        )
      })()}
      {editRow && edit && !merge && (
        <Modal title={h.editTitle(String(editRow.name || ''))} onClose={() => setEdit(null)} busy={busy}>
          <div data-testid="lines-edit-dialog">
            <p className="text-sm text-ink">{h.editText}</p>
            <label htmlFor="lines-edit-name" className="dlg-label mt-3">{t.teamActions.name}</label>
            <input id="lines-edit-name" className="dlg-input w-full" value={edit.name} maxLength={120} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            <label htmlFor="lines-edit-pos" className="dlg-label mt-3">{t.teamActions.position}</label>
            <input id="lines-edit-pos" className="dlg-input w-full" value={edit.position} maxLength={120} onChange={(e) => setEdit({ ...edit, position: e.target.value })} />
            <label htmlFor="lines-edit-mail" className="dlg-label mt-3">{t.teamActions.email}</label>
            <input id="lines-edit-mail" type="email" className="dlg-input w-full" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
            {edit.email.trim() !== '' && !isEmail(edit.email.trim()) && <p role="status" className="mt-1 text-xs text-warn">{h.editMailBad}</p>}
            <label className="mt-3 flex items-start gap-2 text-sm text-ink"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-nw-blue" checked={edit.docs} onChange={(e) => setEdit({ ...edit, docs: e.target.checked })} /><span>{h.editDocs}</span></label>
            {twins.length > 0 && (
              <div className="mt-4" data-testid="lines-twins">
                <div className="dlg-label">{h.mergeTitle}</div>
                <p className="mb-2 text-sm text-ink-60">{h.mergeLead}</p>
                <ul className="divide-y divide-line rounded-lg border border-line">
                  {twins.map((tw) => (
                    <li key={tw.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm text-ink">
                      <span className="min-w-0"><span className="font-medium">{String(tw.name || '')}</span><span className="block truncate text-xs text-ink-60">{h.mergeOf(ownerOf(tw).name)}</span></span>
                      <Button size="sm" disabled={busy} aria-label={h.mergeFor(ownerOf(tw).name)} onClick={() => setMerge(tw.id)}>{h.merge}</Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <DialogButtons okLabel={h.editOk} okDisabled={!editChange || busy} onOk={doEdit} onCancel={() => setEdit(null)} />
        </Modal>
      )}
      {editRow && merge && (() => {
        const source = members.find((m) => m.id === merge)
        if (!source) return null
        return (
          <Modal title={h.mergeAskTitle(String(editRow.name || ''))} onClose={() => setMerge(null)} busy={busy}>
            <div data-testid="lines-merge-dialog">
              <p className="text-sm text-ink">{h.mergeAskText(ownerOf(source).name, ownerOf(editRow).name)}</p>
              <p className="mt-2 text-sm text-ink-60">{h.mergeAskNote}</p>
            </div>
            <DialogButtons okLabel={h.mergeOk} okDisabled={busy} onOk={doMerge} onCancel={() => setMerge(null)} />
          </Modal>
        )
      })()}
      {pick && (
        <Modal title={h.dialogTitle(String(pick.name || ''))} onClose={() => setPick(null)} busy={busy}>
          <p className="text-sm text-ink">{h.dialogText(ownerOf(pick).name)}</p>
          <label htmlFor="lines-to" className="dlg-label mt-3">{h.to}</label>
          <select id="lines-to" className={select} value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">{h.choose}</option>
            {accounts.filter((p) => p.uid !== String(pick.userId || '')).map((p) => <option key={p.uid} value={p.uid}>{p.name}{p.email && p.email !== p.name ? ` (${p.email})` : ''}</option>)}
          </select>
          <label htmlFor="lines-reason" className="dlg-label mt-3">{h.reason}<span className="ml-1 font-normal text-ink-60">{t.form.fields.optional}</span></label>
          <input id="lines-reason" className="dlg-input w-full" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
          <label className="mt-3 flex items-start gap-2 text-sm text-ink"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-nw-blue" checked={keep} onChange={(e) => setKeep(e.target.checked)} /><span>{h.keep}</span></label>
          <p className="mt-3 text-sm text-ink-60">{h.note}</p>
          {pickedHistory.length > 0 && (
            <div className="mt-4" data-testid="lines-history">
              <div className="dlg-label">{h.history}</div>
              <ol className="divide-y divide-line rounded-lg border border-line">
                {pickedHistory.slice().reverse().map((c, i) => (
                  <li key={i} className="px-3 py-2 text-sm text-ink">
                    <span className="tnum text-ink-60">{day(c.at)}</span> · {h.change(c.fromName || c.fromEmail || t.hr.process.unassigned, c.toName || c.toEmail)}
                    <span className="block text-xs text-ink-60">{h.changedBy(c.by)}{c.reason ? ` · ${c.reason}` : ''}{c.keptAccess ? ` · ${h.kept}` : ''}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <DialogButtons okLabel={h.ok} okDisabled={!to || busy} onOk={save} onCancel={() => setPick(null)} />
        </Modal>
      )}
    </>
  )
}
