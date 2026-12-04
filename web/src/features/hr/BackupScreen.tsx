'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { restoreAppraisal } from '@/data/backup'
import { useHrData } from '@/data/hr'
import { backupName, compareBackup, parseBackup, type LoadedBackup } from '@/domain/backupRestore'
import { docKind } from '@/domain/hrView'
import { listState } from '@/domain/listView'
import { docYear, type AppraisalDoc } from '@/domain/placement'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { EmptyState, NoMatch, PageHeader, Pane, PaneHeader, ShownCount, Skeleton, StatCard } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { useUiStore } from '@/state/uiStore'

// Sicherung laden (nur HR): Datei prüfen, mit dem aktuellen Stand vergleichen, Unterlagen einzeln oder gesammelt
// wiederherstellen. Geschrieben wird erst nach Rückfrage; was aktuell neuer ist, wird nie stillschweigend überschrieben.
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)

export function BackupScreen() {
  const t = useTexts()
  const h = t.hr.backupPage
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { appraisals, loading, error } = useHrData(user?.uid, isHr)
  const [backup, setBackup] = useState<LoadedBackup | null>(null)
  const [search, setSearch] = useState('')
  const [one, setOne] = useState<AppraisalDoc | null>(null)
  const [all, setAll] = useState(false)
  const [withNewer, setWithNewer] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>

  const load = async (file: File | undefined) => {
    if (!file) return
    let text = ''
    try { text = await file.text() } catch { toast(h.badJson, 'error'); return }
    const r = parseBackup(text)
    if (!r.ok) { toast(r.reason === 'json' ? h.badJson : h.badShape, 'error'); return }
    setSearch(''); setBackup(r.backup)
  }
  const list = backup ? backup.data.teamAppraisals : []
  const cmp = compareBackup(list, appraisals)
  const q = search.trim().toLowerCase()
  const shown = list.filter((a) => !q || backupName(a).toLowerCase().includes(q))
  // Leere Sicherung und Suche ohne Treffer sind zwei verschiedene Fälle (U05)
  const state = listState(shown.length, list.length, !!q)
  const when = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '–' : d.toLocaleString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  const len = (v: unknown) => (Array.isArray(v) ? v.length : 0)
  const restoreOne = async () => {
    if (!user || !one) return
    setBusy(true)
    try { await restoreAppraisal(one, user); toast(h.restored(backupName(one) || one.id)); setOne(null) } catch { toast(h.failed, 'error') } finally { setBusy(false) }
  }
  const todo = list.filter((a) => withNewer || cmp.kindOf(a) !== 'newer')
  const restoreAll = async () => {
    if (!user) return
    setBusy(true)
    let ok = 0, bad = 0
    for (const a of todo) { try { await restoreAppraisal(a, user); ok++ } catch { bad++ } }
    toast(h.allDone(ok, bad, list.length - todo.length), bad ? 'info' : 'success')
    setBusy(false); setAll(false); setWithNewer(false)
  }
  const kindTone = { new: 'brand', replace: 'neutral', newer: 'danger' } as const

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-40 w-full" /></div>
        : (
          <>
            <Pane className="mb-5 p-4" dataTour="backup-file">
              <label htmlFor="backup-file" className="dlg-label">{h.choose}</label>
              <input id="backup-file" type="file" accept="application/json,.json" className="block w-full text-sm text-ink file:mr-3 file:h-9 file:cursor-pointer file:rounded-lg file:border file:border-line file:bg-white file:px-3 file:text-sm file:font-medium file:text-ink hover:file:border-nw-blue-25"
                onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} />
            </Pane>
            {backup && (
              <>
                <Pane className="mb-5 p-4" >
                  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-md font-semibold text-nw-blue">{h.preview(when(backup.exportedAt))}</h2><Button variant="ghost" size="sm" icon="x" onClick={() => setBackup(null)}>{h.close}</Button></div>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="backup-counts">
                    <StatCard label={h.counts.appraisals} value={list.length} /><StatCard label={h.counts.members} value={len(backup.data.teamMembers)} /><StatCard label={h.counts.salary} value={len(backup.data.salaryReviewData)} /><StatCard label={h.counts.access} value={len(backup.data.salaryReviewAccess)} />
                  </div>
                  <div className="mt-4 rounded-lg border border-line p-4 text-sm" data-testid="backup-compare">
                    <div className="mb-2 font-semibold text-nw-blue">{h.compare}</div>
                    <ul className="space-y-1 text-ink"><li>{h.neu(cmp.neu)}</li><li>{h.replaced(cmp.replaced)}</li><li className={cmp.newer > 0 ? 'font-medium text-danger' : ''}>{h.newer(cmp.newer)}</li></ul>
                    {cmp.newer > 0 && <p className="mt-2 text-ink-60">{h.tip}</p>}
                  </div>
                </Pane>
                <Pane>
                  <PaneHeader title={h.counts.appraisals} hint={<><ShownCount on={!!q} n={shown.length} all={list.length} />{!q && String(shown.length)}</>} />
                  <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line p-4">
                    <div className="min-w-[200px] flex-1"><label htmlFor="backup-search" className="dlg-label">{h.search}</label><input id="backup-search" type="search" className="dlg-input w-full max-w-sm" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                    <Button variant="danger" disabled={list.length === 0} onClick={() => { setWithNewer(false); setAll(true) }}>{h.all(list.length)}</Button>
                  </div>
                  {state === 'nomatch' ? <NoMatch title={h.none} onReset={() => setSearch('')} focusId="backup-search" /> : shown.length === 0 ? <EmptyState icon="file-text" title={h.noDocs} /> : (
                    <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
                      <table className="w-full text-sm" data-testid="backup-table">
                        <tbody>
                          {shown.slice(0, 50).map((a) => {
                            const kind = cmp.kindOf(a), name = backupName(a)
                            return (
                              <tr key={a.id} data-doc={a.id} className="border-b border-line last:border-0">
                                <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">{name || a.id}<span className="block text-xs font-normal text-ink-60">{t.hr.docs.kindYear(t.hr.docs.kinds[docKind(a)], docYear(a))} · {when(a.updatedAt || a.createdAt)}</span></th>
                                <td className="px-3 py-2.5"><Chip tone={kindTone[kind]}>{h.kinds[kind]}</Chip></td>
                                <td className="px-4 py-2 text-right"><Button size="sm" icon="undo" aria-label={h.restoreFor(name, a.id)} onClick={() => setOne(a)}>{h.restore}</Button></td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                      {shown.length > 50 && <p className="px-4 py-3 text-sm text-ink-60">{h.more(shown.length - 50)}</p>}
                    </div>
                  )}
                </Pane>
              </>
            )}
          </>
        )}
      {one && (
        <Modal title={h.oneTitle(backupName(one) || one.id)} onClose={() => setOne(null)} busy={busy}>
          <p className="text-sm text-ink">{h.oneText}</p>
          {cmp.kindOf(one) === 'newer' && <p role="alert" className="mt-2 text-sm font-medium text-danger">{h.oneNewer}</p>}
          <DialogButtons danger okLabel={h.restore} okDisabled={busy} onOk={restoreOne} onCancel={() => setOne(null)} />
        </Modal>
      )}
      {all && (
        <Modal title={h.allTitle(todo.length)} onClose={() => setAll(false)} busy={busy}>
          <p className="text-sm text-ink">{h.allText}</p>
          {cmp.newer > 0 && <label className="mt-3 flex items-start gap-2 text-sm text-danger"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-nw-blue" checked={withNewer} onChange={(e) => setWithNewer(e.target.checked)} /><span>{h.includeNewer(cmp.newer)}</span></label>}
          <DialogButtons danger okLabel={h.all(todo.length)} okDisabled={busy || todo.length === 0} onOk={restoreAll} onCancel={() => setAll(false)} />
        </Modal>
      )}
    </>
  )
}
