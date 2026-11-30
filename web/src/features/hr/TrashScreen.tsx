'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { purgeTrash, restoreTrash, useTrash, type TrashEntry } from '@/data/trash'
import { nameConfirmed } from '@/domain/memberActions'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { EmptyState, PageHeader, Pane, Skeleton } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { useUiStore } from '@/state/uiStore'

// Papierkorb (nur HR): wiederherstellen oder endgültig löschen. Endgültig löschen verlangt den eingetippten Namen.
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)

export function TrashScreen() {
  const t = useTexts()
  const h = t.hr.trash
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { entries, loading, error } = useTrash(user?.uid, isHr)
  const [ask, setAsk] = useState<{ kind: 'restore' | 'purge'; entry: TrashEntry } | null>(null)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '–' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>

  const name = (e: TrashEntry) => String(e.memberName || '')
  const restore = async () => {
    if (!user || !ask) return
    setBusy(true)
    try {
      const r = await restoreTrash(ask.entry, user)
      toast(r.exists ? h.exists : h.restored(name(ask.entry), r.restored, r.skipped), r.exists ? 'info' : 'success')
      setAsk(null)
    } catch { toast(h.restoreFailed, 'error') } finally { setBusy(false) }
  }
  const purge = async () => {
    if (!user || !ask) return
    setBusy(true)
    try { await purgeTrash(ask.entry, user); toast(h.purged); setAsk(null) } catch { toast(h.purgeFailed, 'error') } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-40 w-full" /></div>
        : entries.length === 0 ? <Pane><div data-testid="trash-empty"><EmptyState icon="trash" title={h.empty} /></div></Pane>
        : (
          <Pane>
            <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
              <table className="w-full text-sm" data-testid="trash-table">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-60">
                    <th scope="col" className="px-4 py-2.5 font-medium">{h.cols.name}</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">{h.cols.docs}</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">{h.cols.deleted}</th>
                    <th scope="col" className="px-3 py-2.5 font-medium">{h.cols.state}</th>
                    <th scope="col" className="px-4 py-2.5"><span className="sr-only">{t.team.cols.actions}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.docId} data-trash={e.memberId || e.docId} className="border-b border-line align-top last:border-0">
                      <th scope="row" className="px-4 py-3 text-left font-medium text-ink">{name(e) || '–'}<span className="block text-xs font-normal text-ink-60">{e.kind === 'appraisal' ? h.document : h.member}</span></th>
                      <td className="px-3 py-3 text-right tnum text-ink">{e.appraisalCount ?? 0}</td>
                      <td className="px-3 py-3 text-ink-60">{h.by(day(e.deletedAt), String(e.deletedBy || ''))}</td>
                      <td className="px-3 py-3">{e.restoredAt ? <Chip tone="ok" icon="check">{h.restoredOn(day(e.restoredAt))}</Chip> : e.status !== 'complete' ? <Chip tone="warn">{h.pending}</Chip> : <Chip tone="neutral">{h.inTrash}</Chip>}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap justify-end gap-2">
                          {!e.restoredAt && e.status === 'complete' && <Button size="sm" icon="undo" aria-label={h.restoreFor(name(e))} onClick={() => setAsk({ kind: 'restore', entry: e })}>{h.restore}</Button>}
                          <Button size="sm" variant="danger" icon="trash" aria-label={h.purgeFor(name(e))} onClick={() => { setTyped(''); setAsk({ kind: 'purge', entry: e }) }}>{h.purge}</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Pane>
        )}
      {ask?.kind === 'restore' && (
        <Modal title={h.restoreTitle(name(ask.entry))} onClose={() => setAsk(null)} busy={busy}>
          <p className="text-sm text-ink">{h.restoreText(ask.entry.appraisalCount ?? 0)}</p>
          <DialogButtons okLabel={h.restore} okDisabled={busy} onOk={restore} onCancel={() => setAsk(null)} />
        </Modal>
      )}
      {ask?.kind === 'purge' && (
        <Modal title={h.purgeTitle(name(ask.entry))} onClose={() => setAsk(null)} busy={busy}>
          <p className="text-sm text-ink">{h.purgeText(name(ask.entry), ask.entry.appraisalCount ?? 0)}</p>
          <label htmlFor="purge-name" className="dlg-label mt-3">{t.teamActions.removeLabel(name(ask.entry))}</label>
          <input id="purge-name" className="dlg-input w-full" value={typed} onChange={(ev) => setTyped(ev.target.value)} autoComplete="off" />
          <DialogButtons danger okLabel={h.purge} okDisabled={!nameConfirmed(typed, ask.entry.memberName) || busy} onOk={purge} onCancel={() => setAsk(null)} />
        </Modal>
      )}
    </>
  )
}
