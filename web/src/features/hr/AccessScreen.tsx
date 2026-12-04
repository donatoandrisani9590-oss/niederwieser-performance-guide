'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { createAccount, inviteAccount, isProviderStop } from '@/data/access'
import { useHrData } from '@/data/hr'
import { saveMemberEmail } from '@/data/members'
import { accessMatches, accessRows, emailTakenBy, toCreate, toInvite, type AccessFilter, type AccessRow } from '@/domain/access'
import { isEmail } from '@/domain/memberActions'
import { listState } from '@/domain/listView'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { EmptyState, NoMatch, PageHeader, Pane, ShownCount, Skeleton } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { Segmented } from '@/ui/components/Tabs'
import { useUiStore } from '@/state/uiStore'

// Zugänge vorbereiten (nur HR): Adressen prüfen, Konten anlegen, einladen. Einzeln oder gesammelt, immer mit Rückfrage.
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)
const FILTERS: AccessFilter[] = ['all', 'ready', 'missing', 'conflict', 'account']

export function AccessScreen() {
  const t = useTexts()
  const h = t.hr.access
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { members, users, loading, error } = useHrData(user?.uid, isHr)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<AccessFilter>('all')
  const [mail, setMail] = useState<{ row: AccessRow; value: string } | null>(null)
  const [run, setRun] = useState<{ kind: 'create' | 'invite'; rows: AccessRow[] } | null>(null)
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null)

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>

  const rows = accessRows(members, users)
  const q = search.trim().toLowerCase()
  const shown = rows.filter((r) => accessMatches(r, filter)).filter((r) => !q || String(r.m.name || '').toLowerCase().includes(q) || r.email.includes(q)).sort((a, b) => String(a.m.name || '').localeCompare(String(b.m.name || ''), 'de'))
  // Leerzustand und Trefferzahl (U05): Die Zahl steht nur bei aktiver Suche (das Segment nennt seine Zahl selbst)
  const state = listState(shown.length, rows.length, !!q || filter !== 'all')
  const ready = toCreate(rows), invitable = toInvite(rows)
  const day = (raw: string) => { const d = new Date(raw); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const tone = { missing: 'warn', conflict: 'danger', foreign: 'danger', ready: 'brand', account: 'ok' } as const

  const saveMail = async () => {
    if (!user || !mail) return
    const email = mail.value.trim().toLowerCase()
    const taken = emailTakenBy(members, mail.row.m, email)
    if (taken) { toast(h.mailTaken(String(taken.name || '')), 'error'); return }
    try { await saveMemberEmail(mail.row.m, email, user); toast(h.mailSaved(String(mail.row.m.name || ''))); setMail(null) } catch { toast(t.hr.users.failed, 'error') }
  }
  const execute = async () => {
    if (!user || !run) return
    const { kind, rows: list } = run
    let done = 0, existed = 0, failed = 0, stopped = false
    setBusy({ done: 0, total: list.length })
    for (const r of list) {
      try { if (kind === 'create') { if ((await createAccount(r, user)) === 'exists') existed++; else done++ } else { await inviteAccount(r, user); done++ } }
      catch (err) { failed++; if (isProviderStop(err)) { stopped = true; break } }
      setBusy({ done: done + existed + failed, total: list.length })
    }
    const parts = [kind === 'create' ? h.created(done) : h.sent(done)]
    if (existed) parts.push(h.existed(existed))
    if (failed) parts.push(h.failed(failed))
    if (stopped) parts.push(h.stopped(list.length - done - existed - failed))
    toast(parts.join(', ') + '.', failed || stopped ? 'info' : 'success')
    setBusy(null); setRun(null)
  }

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
        : (
          <Pane>
            <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
              <div className="min-w-[200px] flex-1"><label htmlFor="access-search" className="dlg-label">{h.search}</label><input id="access-search" type="search" className="dlg-input w-full" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
              <ShownCount on={!!q} n={shown.length} all={rows.length} className="pb-2" />
              <div className="max-w-full overflow-x-auto"><Segmented ariaLabel={h.filter} value={filter} onChange={setFilter} options={FILTERS.map((k) => ({ value: k, label: h.filters[k](rows.filter((r) => accessMatches(r, k)).length) }))} /></div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-b border-line px-4 py-3" data-testid="access-bulk">
              <Button disabled={ready.length === 0} onClick={() => setRun({ kind: 'create', rows: ready })}>{h.createAll(ready.length)}</Button>
              <Button variant="primary" disabled={invitable.length === 0} onClick={() => setRun({ kind: 'invite', rows: invitable })}>{h.inviteAll(invitable.length)}</Button>
            </div>
            {state === 'nomatch' ? <NoMatch title={h.empty} onReset={() => { setFilter('all'); setSearch('') }} focusId="access-search" /> : shown.length === 0 ? <EmptyState icon="search" title={h.empty} /> : (
              <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
                <table className="w-full text-sm" data-testid="access-table">
                  <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="px-4 py-2.5 font-medium">{h.cols.employee}</th><th scope="col" className="px-3 py-2.5 font-medium">{h.cols.email}</th><th scope="col" className="px-3 py-2.5 font-medium">{h.cols.state}</th><th scope="col" className="px-4 py-2.5"><span className="sr-only">{t.team.cols.actions}</span></th></tr></thead>
                  <tbody>
                    {shown.map((r) => {
                      const name = String(r.m.name || '')
                      return (
                        <tr key={r.m.id} data-member={r.m.id} className="border-b border-line align-top last:border-0">
                          <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">{name || '–'}<span className="block text-xs font-normal text-ink-60">{String(r.m.position || '')}</span></th>
                          <td className="px-3 py-2.5 text-ink-60">{r.email || (r.suggestion ? h.suggestion(r.suggestion) : '')}</td>
                          <td className="px-3 py-2.5" data-col="state"><Chip tone={tone[r.status]}>{r.status === 'account' && r.invitedAt ? h.invitedOn(day(r.invitedAt)) : h.status[r.status]}</Chip></td>
                          <td className="px-4 py-2 text-right">
                            {r.status === 'missing' && <Button size="sm" aria-label={h.confirmFor(name)} onClick={() => setMail({ row: r, value: r.suggestion })}>{h.confirmMail}</Button>}
                            {r.status === 'ready' && <Button size="sm" aria-label={h.createFor(name)} onClick={() => setRun({ kind: 'create', rows: [r] })}>{h.create}</Button>}
                            {r.status === 'account' && <Button size="sm" variant={r.invitedAt ? 'ghost' : 'secondary'} aria-label={h.inviteFor(name)} onClick={() => setRun({ kind: 'invite', rows: [r] })}>{r.invitedAt ? h.inviteAgain : h.invite}</Button>}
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
      {mail && (
        <Modal title={h.mailTitle(String(mail.row.m.name || ''))} onClose={() => setMail(null)}>
          <p className="text-sm text-ink-60">{mail.row.suggestion ? h.mailHint : h.mailNoHint}</p>
          <label htmlFor="access-mail" className="dlg-label mt-3">{t.teamActions.email}</label>
          <input id="access-mail" type="email" className="dlg-input w-full" value={mail.value} onChange={(e) => setMail({ ...mail, value: e.target.value })} />
          <DialogButtons okLabel={h.mailSave} okDisabled={!isEmail(mail.value.trim())} onOk={saveMail} onCancel={() => setMail(null)} />
        </Modal>
      )}
      {run && (
        <Modal title={run.kind === 'create' ? h.createTitle(run.rows.length) : h.inviteTitle(run.rows.length)} subtitle={run.rows.length === 1 ? `${String(run.rows[0].m.name || '')} · ${run.rows[0].email}` : undefined} onClose={() => setRun(null)} busy={!!busy}>
          <p className="text-sm text-ink">{run.kind === 'create' ? h.createText : h.inviteText}</p>
          {busy && <p role="status" className="mt-2 text-sm tnum text-ink-60">{h.progress(busy.done, busy.total)}</p>}
          <DialogButtons okLabel={run.kind === 'create' ? h.createAll(run.rows.length) : h.inviteAll(run.rows.length)} okDisabled={!!busy} onOk={execute} onCancel={() => setRun(null)} />
        </Modal>
      )}
    </>
  )
}
