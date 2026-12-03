'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { useHrData } from '@/data/hr'
import { useMasterData } from '@/data/flags'
import { reassignMember } from '@/data/members'
import { managerHistory, type Person } from '@/domain/memberActions'
import { parseLinesCsv, planReassign, undoTarget, type PlanRow } from '@/domain/masterData'
import type { MemberDoc } from '@/domain/placement'
import { BulkDialog, CsvDialog, MasterDialog, docsOf } from './MasterTools'
import { locale, useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { EmptyState, PageHeader, Pane, Skeleton } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { useUiStore } from '@/state/uiStore'

// Berichtslinien (nur HR): Mitarbeiter einer anderen Führungskraft zuordnen. Geändert wird nur der Mitarbeiter-Eintrag;
// jeder Wechsel steht im Verlauf. Unterlagen bleiben, wo sie sind.
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)

export function ReportingScreen() {
  const t = useTexts()
  const h = t.hr.lines
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { members, appraisals, users, loading, error } = useHrData(user?.uid, isHr)
  // Stammdaten-Werkzeuge: nur mit eingeschaltetem Schalter sichtbar, sonst bleibt die Seite wie bisher
  const master = useMasterData()
  const x = t.hr.master
  const [sel, setSel] = useState<string[]>([])
  const [bulk, setBulk] = useState(false)
  const [plan, setPlan] = useState<PlanRow[] | null>(null)
  const [edit, setEdit] = useState<MemberDoc | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [search, setSearch] = useState('')
  const [pick, setPick] = useState<MemberDoc | null>(null)
  const [to, setTo] = useState('')
  const [reason, setReason] = useState('')
  const [keep, setKeep] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>

  const accounts: Person[] = users.filter((u) => u.disabled !== true).map((u) => ({ uid: String(u.uid || u.id || ''), email: String(u.email || ''), name: String(u.name || u.fullName || u.email || '') })).filter((p) => p.uid).sort((a, b) => a.name.localeCompare(b.name, 'de'))
  // die bisherige Führungskraft: aus dem Konto, sonst aus der Adresse am Eintrag
  const ownerOf = (m: MemberDoc): Person => accounts.find((p) => p.uid === String(m.userId || '')) || { uid: String(m.userId || ''), email: String(m.ownerEmail || ''), name: String(m.ownerEmail || '') || t.hr.process.unassigned }
  const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '–' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const q = search.trim().toLowerCase()
  const rows = members.map((m) => ({ m, owner: ownerOf(m), history: managerHistory(m) }))
    .filter((r) => !q || String(r.m.name || '').toLowerCase().includes(q) || r.owner.name.toLowerCase().includes(q))
    .sort((a, b) => String(a.m.name || '').localeCompare(String(b.m.name || ''), 'de'))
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
  const undoTo = master && pick ? undoTarget(pick, accounts) : null
  const undo = async () => {
    if (!user || !pick || !undoTo) return
    setBusy(true)
    try {
      await reassignMember(pick, ownerOf(pick), undoTo, { reason: x.undoReason, keepAccess: false }, user)
      toast(x.undone(String(pick.name || ''), undoTo.name)); setPick(null)
    } catch { toast(h.failed, 'error') } finally { setBusy(false) }
  }
  const picked = members.filter((m) => sel.includes(m.id))
  const toggle = (id: string) => setSel((cur) => (cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id]))
  const shown = rows.map((r) => r.m.id)
  const allShown = shown.length > 0 && shown.every((id) => sel.includes(id))
  const readFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 1_000_000) { toast(x.csvTooBig, 'error'); return }
    try { setPlan(planReassign(parseLinesCsv(await file.text()), members, accounts, ownerOf)) } catch { toast(h.failed, 'error') }
  }
  const pickTarget = pick ? accounts.find((p) => p.uid === to) : undefined
  const pickInfo = master && pick && pickTarget ? docsOf([pick], appraisals) : null
  const select = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink transition-[border-color,box-shadow] duration-150 focus:border-nw-blue focus:shadow-[0_0_0_3px_#f2f3f8] focus:outline-none'
  const pickedHistory = pick ? managerHistory(pick) : []

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
        : (
          <Pane>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line p-4">
              <div className="min-w-0 grow"><label htmlFor="lines-search" className="dlg-label">{h.search}</label><input id="lines-search" type="search" className="dlg-input w-full max-w-sm" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
              {master && (
                <div className="flex flex-wrap items-center gap-2" data-testid="master-tools">
                  {sel.length > 0 && <><span role="status" className="text-sm text-ink">{x.selected(sel.length)}</span><Button size="sm" variant="primary" icon="users" onClick={() => setBulk(true)}>{x.bulk}</Button><Button size="sm" variant="ghost" onClick={() => setSel([])}>{x.clear}</Button></>}
                  <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="sr-only" tabIndex={-1} aria-hidden="true" data-testid="lines-file" onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = '' }} />
                  <Button size="sm" icon="upload" title={x.csvHelp} onClick={() => fileRef.current?.click()}>{x.csv}</Button>
                </div>
              )}
            </div>
            {master && <p className="border-b border-line px-4 py-2.5 text-xs text-ink-60">{x.csvHelp}</p>}
            {rows.length === 0 ? <EmptyState icon="search" title={h.empty} /> : (
              <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
                <table className="w-full text-sm" data-testid="lines-table">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-60">
                      {master && <th scope="col" className="w-10 py-2.5 pl-4"><input type="checkbox" className="h-4 w-4 accent-nw-blue" aria-label={x.selectAll} checked={allShown} onChange={() => setSel(allShown ? sel.filter((id) => !shown.includes(id)) : [...new Set([...sel, ...shown])])} /></th>}
                      <th scope="col" className="px-4 py-2.5 font-medium">{h.cols.employee}</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">{h.cols.manager}</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">{h.cols.shared}</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">{h.cols.last}</th>
                      <th scope="col" className="px-4 py-2.5"><span className="sr-only">{t.team.cols.actions}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ m, owner, history }) => {
                      const last = history[history.length - 1]
                      const shared = (Array.isArray(m.sharedWith) ? m.sharedWith : []) as string[]
                      return (
                        <tr key={m.id} data-member={m.id} className="border-b border-line align-top last:border-0">
                          {master && <td className="py-3 pl-4"><input type="checkbox" className="h-4 w-4 accent-nw-blue" aria-label={x.select(String(m.name || ''))} checked={sel.includes(m.id)} onChange={() => toggle(m.id)} /></td>}
                          <th scope="row" className="px-4 py-3 text-left font-medium text-ink">{String(m.name || '–')}<span className="block text-xs font-normal text-ink-60">{[m.position, master ? m.department : ''].map((v) => String(v || '')).filter(Boolean).join(' · ')}</span></th>
                          <td className="px-3 py-3 text-ink" data-col="manager">{owner.name}</td>
                          <td className="px-3 py-3 text-ink-60" data-col="shared">{shared.join(', ')}</td>
                          <td className="px-3 py-3 text-ink-60" data-col="last">{last ? h.lastChange(day(last.at), last.fromName) : ''}</td>
                          <td className="px-4 py-2.5 text-right"><span className="inline-flex flex-wrap justify-end gap-2">{master && <Button size="sm" variant="ghost" icon="pencil" aria-label={x.editFor(String(m.name || ''))} onClick={() => setEdit(m)}>{x.edit}</Button>}<Button size="sm" icon="users" aria-label={h.reassignFor(String(m.name || ''))} onClick={() => open(m)}>{h.reassign}</Button></span></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Pane>
        )}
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
          {pickInfo && pickTarget && <p className="mt-3 text-sm text-ink" data-testid="move-preview">{x.preview(pickInfo.docs, pickInfo.years, pickTarget.name)}</p>}
          <p className="mt-3 text-sm text-ink-60">{h.note}</p>
          {undoTo && (
            <div className="mt-4 rounded-lg border border-line p-3" data-testid="lines-undo">
              <p className="text-sm text-ink">{x.undoText(undoTo.name)}</p>
              <Button size="sm" icon="undo" className="mt-2" disabled={busy} onClick={undo}>{x.undo}</Button>
            </div>
          )}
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
      {master && bulk && picked.length > 0 && <BulkDialog picked={picked} accounts={accounts} ownerOf={ownerOf} appraisals={appraisals} user={user} onClose={() => { setBulk(false); setSel([]) }} />}
      {master && plan && <CsvDialog plan={plan} appraisals={appraisals} user={user} onClose={() => setPlan(null)} />}
      {master && edit && <MasterDialog m={edit} members={members} user={user} onClose={() => setEdit(null)} />}
    </>
  )
}
