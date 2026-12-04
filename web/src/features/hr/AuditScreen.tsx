'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore'
import { firebase } from '@/data/firebase'
import { useAuth } from '@/features/auth/auth'
import { auditRows, filterAudit, type AuditAction, type AuditGroup, type AuditRow } from '@/domain/auditView'
import { listState } from '@/domain/listView'
import { locale, useTexts } from '@/i18n'
import { EmptyState, NoMatch, PageHeader, Pane, ShownCount, Skeleton } from '@/ui/components/Layout'
import { Segmented } from '@/ui/components/Tabs'

// Zentrales Protokoll (nur HR): wer hat wann was geändert. Nur lesen; gezeigt werden die letzten 500 Einträge.
const MAX = 500

export function AuditScreen() {
  const t = useTexts()
  const h = t.hr.audit
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const [state, setState] = useState<{ rows: AuditRow[] } | 'error' | null>(null)
  const [group, setGroup] = useState<'all' | AuditGroup>('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!user || !isHr) return
    let alive = true
    getDocs(query(collection(firebase().db, 'auditLog'), orderBy('at', 'desc'), limit(MAX)))
      .then((s) => { if (alive) setState({ rows: auditRows(s.docs.map((d) => ({ ...d.data(), id: d.id }))) }) }, () => { if (alive) setState('error') })
    return () => { alive = false }
  }, [user, isHr])

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>
  const all = state && state !== 'error' ? state.rows : []
  const rows = filterAudit(all, group, search)
  // Leerzustand und Trefferzahl (U05): Ausweg nur, wenn es überhaupt Einträge gibt; die Zahl nur bei aktiver Suche
  const searching = search.trim() !== ''
  const listed = listState(rows.length, all.length, searching || group !== 'all')
  const when = (raw: string) => { const d = new Date(raw); return isNaN(d.getTime()) ? raw : d.toLocaleString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  const count = (g: 'all' | AuditGroup) => (g === 'all' ? all.length : all.filter((r) => r.group === g).length)

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {state === 'error' ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : !state ? <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
        : (
          <Pane>
            <div className="flex flex-wrap items-end gap-3 border-b border-line p-4" data-tour="audit-filter">
              <div className="min-w-[200px] flex-1"><label htmlFor="audit-search" className="dlg-label">{h.search}</label><input id="audit-search" type="search" className="dlg-input w-full" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
              <ShownCount on={searching} n={rows.length} all={all.length} className="pb-2" />
              <div className="max-w-full overflow-x-auto"><Segmented ariaLabel={h.filter} value={group} onChange={setGroup} options={(['all', 'docs', 'people', 'accounts', 'other'] as const).map((g) => ({ value: g, label: `${h.groups[g]} (${count(g)})` }))} /></div>
            </div>
            {all.length >= MAX && <p className="px-4 pt-3 text-xs text-ink-60">{h.capped(MAX)}</p>}
            {listed === 'nomatch' ? <NoMatch title={h.empty} onReset={() => { setGroup('all'); setSearch('') }} focusId="audit-search" /> : rows.length === 0 ? <EmptyState icon="search" title={all.length === 0 ? h.none : h.empty} /> : (
              <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
                <table className="w-full text-sm" data-testid="audit-table">
                  <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="px-4 py-2.5 font-medium">{h.cols.at}</th><th scope="col" className="px-3 py-2.5 font-medium">{h.cols.by}</th><th scope="col" className="px-3 py-2.5 font-medium">{h.cols.action}</th><th scope="col" className="px-3 py-2.5 font-medium">{h.cols.target}</th><th scope="col" className="px-4 py-2.5 font-medium">{h.cols.detail}</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} data-action={r.action} className="border-b border-line align-top last:border-0">
                        <td className="whitespace-nowrap px-4 py-2.5 tnum text-ink-60">{when(r.at)}</td>
                        <td className="px-3 py-2.5 text-ink-60">{r.by}</td>
                        <th scope="row" className="px-3 py-2.5 text-left font-medium text-ink">{r.known ? h.actions[r.action as AuditAction] : r.action}</th>
                        <td className="px-3 py-2.5 text-ink">{r.target}</td>
                        <td className="px-4 py-2.5 text-ink-60">{r.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Pane>
        )}
    </>
  )
}
