'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { useHrData } from '@/data/hr'
import { syncOn } from '@/data/syncFlag'
import { hrEditMember, reassignMember } from '@/data/members'
import type { Person } from '@/domain/memberActions'
import type { MemberDoc } from '@/domain/placement'
import { columnsReady, compareList, decodeList, guessColumns, LIST_FIELDS, listRows, parseList, type Change, type Check, type Columns } from '@/domain/personnelList'
import { PersonLink } from '@/features/common/PersonLink'
import { locale, useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { Icon } from '@/ui/components/Icon'
import { EmptyState, PageHeader, Pane, PaneHeader, Skeleton, StatCard } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { TableScroll } from '@/ui/components/TableScroll'
import { useUiStore } from '@/state/uiStore'

// Abgleich mit dem Personalsystem (nur HR, Schalter data/syncFlag; Rollen-Durchgang H3, 21.12.2026). HR liest eine Liste
// ein, die Datei bleibt im Browser. Übernommen wird nur, was HR auswählt und bestätigt, über dieselben Wege wie unter
// „Berichtslinien“: reassignMember („Neu zuordnen“) und hrEditMember („Korrigieren“). Keine Unterlage ändert sich, jeder
// Wechsel steht im Verlauf und im Protokoll. Es gibt keine neuen Felder.
const toast = (msg: string, kind: 'success' | 'error' = 'success') => useUiStore.getState().showToast(msg, kind)
const MAX_BYTES = 5 * 1024 * 1024
const linkClass = 'font-medium text-nw-blue underline-offset-2 hover:underline'

export function SyncScreen() {
  const t = useTexts()
  const s = t.hr.sync
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr'), on = syncOn()
  const { members, users, loading, error } = useHrData(user?.uid, isHr && on)
  // Nach „Liste schließen“ ist auch das Dateifeld wieder leer
  const [round, setRound] = useState(0)
  const [file, setFile] = useState<{ name: string; table: { cells: string[]; line: number }[] } | null>(null)
  const [cols, setCols] = useState<Columns | null>(null)
  const [problem, setProblem] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [ask, setAsk] = useState(false)
  const [keep, setKeep] = useState(false)
  const [adopt, setAdopt] = useState<Check | null>(null)
  const [busy, setBusy] = useState(false)
  const accounts = useMemo<Person[]>(() => users.filter((u) => u.disabled !== true).map((u) => ({ uid: String(u.uid || u.id || ''), email: String(u.email || ''), name: String(u.name || u.fullName || u.email || '') })).filter((p) => p.uid), [users])
  const rows = useMemo(() => (file && cols && columnsReady(cols) ? listRows(file.table, cols) : []), [file, cols])
  // Verglichen wird immer mit dem aktuellen Stand der App: Was übernommen ist, verschwindet von selbst aus der Liste
  const result = useMemo(() => (rows.length ? compareList(rows, members, accounts) : null), [rows, members, accounts])

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className={'text-sm ' + linkClass}>{t.hr.toStart}</Link>} /></div></Pane>
  if (!on) return <><PageHeader title={s.title} /><Pane><div data-testid="sync-off"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{s.off}</span>} action={<Link href="/hr/zuordnung" className={'text-sm ' + linkClass}>{s.toLines}</Link>} /></div></Pane></>

  const ownerOf = (m: MemberDoc): Person => {
    const uid = String(m.userId || ''), mail = String(m.ownerEmail || '')
    return accounts.find((p) => p.uid === uid) || { uid, email: mail, name: mail || t.hr.process.unassigned }
  }
  const reset = () => { setFile(null); setCols(null); setPicked([]); setKeep(false) }
  const load = async (f: File | undefined) => {
    if (!f) return
    reset(); setProblem('')
    if (f.size > MAX_BYTES) { setProblem(s.tooBig); return }
    const table = parseList(decodeList(new Uint8Array(await f.arrayBuffer())))
    if (table.length < 2 || table[0].cells.length < 2) { setProblem(s.unreadable); return }
    setFile({ name: f.name, table }); setCols(guessColumns(table[0].cells))
  }
  const template = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob(['\ufeff' + (['company', 'personnelNo', 'name', 'email', 'managerEmail', 'managerNo'] as const).map((f) => (f === 'name' ? t.teamActions.name : s.fields[f])).join(';') + '\r\n'], { type: 'text/csv;charset=utf-8;' }))
    link.download = s.templateName
    document.body.appendChild(link); link.click(); link.remove()
  }
  const chosen = result ? result.changes.filter((c) => picked.includes(c.member.id)) : []
  const apply = async (list: Change[]) => {
    if (!user) return
    setBusy(true)
    const reason = s.reason(new Date().toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }))
    let done = 0, failed = 0
    for (const c of list) try { await reassignMember(c.member, ownerOf(c.member), c.to, { reason, keepAccess: keep }, user); done++ } catch { failed++ }
    if (failed) toast(s.failed(failed), 'error'); else toast(s.done(done))
    setBusy(false); setAsk(false); setPicked([])
  }
  const addAddress = async (c: Check) => {
    const m = c.member
    if (!user || !m || !c.address) return
    setBusy(true)
    try { await hrEditMember(m, { name: String(m.name || ''), position: String(m.position || ''), email: c.address }, false, user); toast(s.addressDone(String(m.name || ''))); setAdopt(null) }
    catch { toast(s.addressFailed, 'error') } finally { setBusy(false) }
  }
  const names = (list: { name?: unknown }[]) => list.map((x) => String(x.name || '–')).join(', ')

  return (
    <>
      <PageHeader title={s.title} meta={s.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-40 w-full" /></div>
        : (
          <div data-testid="sync-screen">
            <Pane className="mb-5">
              <PaneHeader title={s.fileTitle}>{file && <Button variant="ghost" size="sm" icon="x" onClick={() => { reset(); setRound((n) => n + 1) }}>{s.close}</Button>}</PaneHeader>
              <div className="p-4">
                <label htmlFor="sync-file" className="dlg-label">{s.file}</label>
                <input id="sync-file" type="file" accept=".csv,.txt,text/csv,text/plain" aria-describedby="sync-file-hint" className="block w-full text-sm text-ink file:mr-3 file:h-9 file:cursor-pointer file:rounded-lg file:border file:border-line file:bg-white file:px-3 file:text-sm file:font-medium file:text-nw-blue hover:file:bg-nw-blue-06"
                  key={round} onClick={(e) => { e.currentTarget.value = '' }} onChange={(e) => { void load(e.target.files?.[0]) }} />
                <p id="sync-file-hint" className="mt-2 text-sm text-ink-60">{s.fileHint} {s.privacy}</p>
                <div className="mt-2"><Button variant="ghost" size="sm" icon="download" onClick={template}>{s.template}</Button></div>
                <p role="status" className="text-sm font-medium text-ink" data-testid="sync-loaded">{file ? s.loaded(file.name, cols && columnsReady(cols) ? rows.length : file.table.length - 1) : ''}</p>
                {problem && <p role="alert" className="mt-2 text-sm text-danger">{problem}</p>}
              </div>
              {file && cols && (
                <details key={file.name + String(columnsReady(guessColumns(file.table[0].cells)))} open={!columnsReady(guessColumns(file.table[0].cells))} className="border-t border-line" data-testid="sync-columns">
                  <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-nw-blue">{s.columns}</summary>
                  <div className="px-4 pb-4">
                    <p className="mb-3 text-sm text-ink-60">{s.columnsLead}</p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {LIST_FIELDS.map((f) => (
                        <div key={f}>
                          <label htmlFor={'sync-col-' + f} className="dlg-label">{s.fields[f]}</label>
                          <select id={'sync-col-' + f} className="dlg-input w-full" value={cols[f]} onChange={(e) => { setPicked([]); setCols({ ...cols, [f]: Number(e.target.value) }) }}>
                            <option value={-1}>{s.noColumn}</option>
                            {file.table[0].cells.map((h, i) => <option key={i} value={i}>{h || `${i + 1}`}</option>)}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                </details>
              )}
              {file && cols && !columnsReady(cols) && <p role="status" className="flex items-start gap-2 border-t border-line px-4 py-3 text-sm text-warn" data-testid="sync-missing"><Icon name="alert-triangle" size={16} className="mt-0.5 shrink-0" />{s.columnsMissing}</p>}
            </Pane>

            {result && (
              <>
                <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" data-testid="sync-counts">
                  <StatCard label={s.counts.changes} value={result.changes.length} tone={result.changes.length ? 'warn' : 'neutral'} /><StatCard label={s.counts.checks} value={result.checks.length} tone={result.checks.length ? 'warn' : 'neutral'} /><StatCard label={s.counts.same} value={result.same.length} /><StatCard label={s.counts.notInApp} value={result.notInApp.length} /><StatCard label={s.counts.notInList} value={result.notInList.length} />
                </div>
                <Pane className="mb-5">
                  <PaneHeader title={s.counts.changes} hint={result.changes.length ? s.changesHint : undefined}>
                    {result.changes.length > 0 && <Button size="sm" variant="primary" disabled={chosen.length === 0 || busy} onClick={() => { setKeep(false); setAsk(true) }} data-testid="sync-apply">{chosen.length ? s.apply(chosen.length) : s.applyNone}</Button>}
                  </PaneHeader>
                  {result.changes.length === 0 ? <EmptyState icon="check-circle" title={s.none} /> : (
                    <TableScroll>
                      <table className="w-full text-sm" data-testid="sync-changes">
                        <thead>
                          <tr className="border-b border-line text-left text-xs text-ink-60">
                            <th scope="col" className="w-10 px-4 py-2.5"><input type="checkbox" className="h-4 w-4 accent-nw-blue" aria-label={s.all} checked={chosen.length === result.changes.length} onChange={(e) => setPicked(e.target.checked ? result.changes.map((c) => c.member.id) : [])} /></th>
                            <th scope="col" className="px-3 py-2.5 font-medium">{s.cols.person}</th><th scope="col" className="px-3 py-2.5 font-medium">{s.cols.now}</th><th scope="col" className="px-4 py-2.5 font-medium">{s.cols.list}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.changes.map(({ member: m, to }) => (
                            <tr key={m.id} data-member={m.id} className="border-b border-line align-top last:border-0">
                              <td className="px-4 py-3"><input type="checkbox" className="h-4 w-4 accent-nw-blue" aria-label={s.pick(String(m.name || ''))} checked={picked.includes(m.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, m.id] : picked.filter((x) => x !== m.id))} /></td>
                              <th scope="row" className="px-3 py-3 text-left font-medium text-ink"><PersonLink id={m.id}>{String(m.name || '–')}</PersonLink><span className="block text-xs font-normal text-ink-60">{String(m.email || '')}</span></th>
                              <td className="px-3 py-3 text-ink-60">{ownerOf(m).name}</td>
                              <td className="px-4 py-3 font-medium text-ink">{to.name}<span className="block text-xs font-normal text-ink-60">{to.email}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableScroll>
                  )}
                </Pane>
                {result.checks.length > 0 && (
                  <Pane className="mb-5">
                    <PaneHeader title={s.counts.checks} hint={s.checksHint} />
                    <ul data-testid="sync-checks">
                      {result.checks.map((c) => (
                        <li key={c.row.line} data-problem={c.problem} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3 text-sm last:border-0">
                          <div className="min-w-0 flex-1 basis-64">
                            <div className="font-medium text-ink">{c.row.name || c.row.email}{c.row.email && c.row.name && <span className="ml-2 break-all text-xs font-normal text-ink-60">{c.row.email}</span>}</div>
                            <p className="mt-0.5 text-ink-60">{s.problems[c.problem]}</p>
                            {(c.manager || c.member) && <p className="mt-0.5 text-xs text-ink-60">{[c.member && `${s.cols.now}: ${ownerOf(c.member).name}`, c.manager && s.managerInList(c.manager)].filter(Boolean).join(' · ')}</p>}
                          </div>
                          {c.address && c.member ? <Button size="sm" icon="user-plus" disabled={busy} aria-label={s.addressFor(String(c.member.name || ''), c.address)} onClick={() => setAdopt(c)}>{s.address}</Button>
                            : <Link href={c.problem === 'managerNoAccount' ? '/hr/zugaenge' : '/hr/zuordnung'} className={'inline-flex min-h-8 items-center ' + linkClass}>{c.problem === 'managerNoAccount' ? s.toAccess : s.toLines}</Link>}
                        </li>
                      ))}
                    </ul>
                  </Pane>
                )}
                {([['same', result.same, ''], ['notInApp', result.notInApp, s.notInAppHint], ['notInList', result.notInList, s.notInListHint]] as const).filter(([, list]) => list.length > 0).map(([key, list, hint]) => (
                  <details key={key} className="mb-3 rounded-card border border-line bg-white" data-testid={'sync-' + key}>
                    <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-nw-blue">{s.counts[key]} ({list.length})</summary>
                    <div className="px-4 pb-4 text-sm">{hint && <p className="mb-2 text-ink-60">{hint}</p>}<p className="text-ink">{names(list)}</p></div>
                  </details>
                ))}
              </>
            )}
          </div>
        )}
      {ask && chosen.length > 0 && (
        <Modal title={s.askTitle(chosen.length)} onClose={() => setAsk(false)} busy={busy}>
          <div data-testid="sync-dialog">
            <p className="text-sm text-ink">{s.askText}{keep ? '' : ' ' + s.askOld}</p>
            <ul className="mt-3 max-h-56 divide-y divide-line overflow-y-auto rounded-lg border border-line">
              {chosen.map((c) => <li key={c.member.id} className="px-3 py-2 text-sm text-ink"><span className="font-medium">{String(c.member.name || '–')}</span><span className="block text-xs text-ink-60">{t.hr.lines.change(ownerOf(c.member).name, c.to.name)}</span></li>)}
            </ul>
            <label className="mt-3 flex items-start gap-2 text-sm text-ink"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-nw-blue" checked={keep} onChange={(e) => setKeep(e.target.checked)} /><span>{t.hr.lines.keep}</span></label>
            <p className="mt-3 text-sm text-ink-60">{t.hr.lines.note}</p>
          </div>
          <DialogButtons okLabel={s.ok} okDisabled={busy} okLoading={busy} onOk={() => { void apply(chosen) }} onCancel={() => setAsk(false)} />
        </Modal>
      )}
      {adopt && adopt.address && (
        <Modal title={s.addressTitle(String(adopt.member?.name || ''))} onClose={() => setAdopt(null)} busy={busy}>
          <p className="text-sm text-ink" data-testid="sync-address-dialog">{s.addressText(adopt.address)}</p>
          <DialogButtons okLabel={s.addressOk} okDisabled={busy} okLoading={busy} onOk={() => { void addAddress(adopt) }} onCancel={() => setAdopt(null)} />
        </Modal>
      )}
    </>
  )
}
