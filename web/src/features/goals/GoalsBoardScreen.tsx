'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { useAllAppraisals } from '@/data/hr'
import { useSalaryAccess } from '@/data/salary'
import { filterEntries, goalsBoard, type BoardEntry } from '@/domain/goalsBoard'
import { listState } from '@/domain/listView'
import { accessFor } from '@/domain/salary'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { EmptyState, NoMatch, PageHeader, Pane, PaneHeader, ShownCount, Skeleton, StatCard } from '@/ui/components/Layout'
import { Button } from '@/ui/components/Button'
import { Modal } from '@/ui/components/Modal'
import { YearBar } from '@/features/common/YearBar'
import { currentCycleYear } from '@/domain/placement'

// Ziel-Dashboard: Kennzahlen und Liste aller Zielvereinbarungen. NUR LESEN. Zugriff: HR und Eingeladene mit „Ziel-Dashboard“.
export function GoalsBoardScreen() {
  const t = useTexts()
  const b = t.board
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { list } = useSalaryAccess(user?.uid)
  const access = list ? accessFor(user?.email, list, isHr) : isHr ? accessFor(user?.email, [], true) : null
  const allowed = !!access && access.accessGoals
  const { appraisals, loading, error } = useAllAppraisals(user?.uid, allowed)
  const [year, setYear] = useState('all')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'completed' | 'draft'>('all')
  const [open, setOpen] = useState<BoardEntry | null>(null)

  if (user && list && !allowed) return <Pane><div role="alert" data-testid="board-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{b.denied}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>
  if (error) return <><PageHeader title={b.title} meta={b.lead} /><Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane></>
  if (!access || loading) return <><PageHeader title={b.title} meta={b.lead} /><div aria-busy="true" className="space-y-3"><Skeleton className="h-24 w-full" /><Skeleton className="h-64 w-full" /></div></>

  const all = goalsBoard(appraisals, access, 'all', t.hr.process.unassigned)
  const picked = year !== 'all' && all.years.includes(year) ? year : 'all'
  const board = picked === 'all' ? all : goalsBoard(appraisals, access, picked, t.hr.process.unassigned)
  const entries = filterEntries(board.entries, search, status)
  // Liste (U05): Bei Suche oder Stand zeigt der Kopf „n von gesamt“; ohne Treffer setzt „Alle anzeigen“ beides zurück, das Jahr bleibt
  const filtered = search !== '' || status !== 'all'
  const state = listState(entries.length, board.entries.length, filtered)
  const num = (n: number, digits: number) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const day = (raw: string) => { const d = new Date(raw); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const select = 'h-9 rounded-lg border border-line bg-white px-3 text-sm text-ink transition-[border-color,box-shadow] duration-150 focus:border-nw-blue focus:shadow-[0_0_0_3px_#f2f3f8] focus:outline-none'
  const k = board.kpis

  return (
    <>
      <PageHeader title={b.title} meta={b.lead} />
      {all.years.length > 0 && <YearBar years={all.years} value={picked} current={currentCycleYear()} onChange={setYear} allLabel={b.allYears} hint={picked === 'all' ? t.yearBar.allGoals : t.yearBar.goals(picked)} />}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" data-testid="board-kpis">
        <StatCard label={b.kpi.docs} value={k.docs} />
        <StatCard label={b.kpi.completed} value={k.completed} tone="ok" />
        <StatCard label={b.kpi.drafts} value={k.drafts} tone={k.drafts ? 'warn' : 'neutral'} />
        <StatCard label={b.kpi.goals} value={k.goals} />
        <StatCard label={b.kpi.avgWeight} value={num(k.avgWeight, 1)} unit="%" />
        <StatCard label={b.kpi.avgAchievement} value={k.avgAchievement === null ? '–' : num(k.avgAchievement, 0)} unit={k.avgAchievement === null ? undefined : '%'} />
      </div>
      <Pane>
        <PaneHeader title={b.listTitle} hint={<><ShownCount on={filtered} n={entries.length} all={board.entries.length} />{!filtered && b.count(entries.length)}</>} />
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <div className="min-w-[200px] flex-1"><label htmlFor="board-search" className="dlg-label">{b.search}</label><input id="board-search" type="search" className="dlg-input w-full" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <div><label htmlFor="board-status" className="dlg-label">{b.status}</label><select id="board-status" className={select} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}><option value="all">{b.all}</option><option value="completed">{b.completed}</option><option value="draft">{b.draft}</option></select></div>
        </div>
        {state === 'nomatch' ? <NoMatch title={b.empty} onReset={() => { setSearch(''); setStatus('all') }} focusId="board-search" /> : entries.length === 0 ? <EmptyState icon="search" title={b.empty} /> : (
          <ul className="divide-y divide-line" data-testid="board-list">
            {entries.map((e) => (
              <li key={e.id} data-doc={e.id}>
                <button type="button" aria-label={b.open(e.employeeName, e.year)} onClick={() => setOpen(e)} className="block w-full px-4 py-3 text-left transition-colors duration-150 hover:bg-nw-blue-06/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-nw-blue">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">{e.employeeName}<span className="ml-2 text-xs font-normal text-ink-60">{[e.position, e.year, b.goals(e.goals.length)].filter(Boolean).join(' · ')}</span></span>
                    {e.status === 'completed' ? <Chip tone="ok" icon="check">{t.form.status.completed}</Chip> : <Chip tone="warn" icon="pencil">{t.form.status.draft}</Chip>}
                  </span>
                  {e.goals.length > 0 && <span className="mt-1 block text-sm text-ink-60">{e.goals.slice(0, 3).map((g) => g.title + (g.weight > 0 ? ` (${num(g.weight, 0)} %)` : '')).join(' · ')}{e.goals.length > 3 ? ` · ${b.more(e.goals.length - 3)}` : ''}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Pane>
      {open && (
        <Modal title={b.detail(open.employeeName, open.year)} subtitle={[open.position, open.updatedAt ? b.updated(day(open.updatedAt)) : ''].filter(Boolean).join(' · ')} size="lg" onClose={() => setOpen(null)}>
          {open.goals.length === 0 ? <p className="text-sm text-ink-60">{b.noGoals}</p> : (
            <ol className="divide-y divide-line rounded-lg border border-line" data-testid="board-detail">
              {open.goals.map((g, i) => (
                <li key={String(g.id) + i} className="px-3 py-2.5 text-sm">
                  <span className="font-medium text-ink">{i + 1}. {g.title}</span>
                  {g.target && <span className="mt-0.5 block text-ink-60">{b.target}: {g.target}</span>}
                  <span className="mt-0.5 block text-xs tnum text-ink-60">{b.weight}: {num(g.weight, 0)} %{g.achievement > 0 ? ` · ${b.achievement}: ${num(g.achievement, 0)} %` : ''}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 flex justify-end"><Button onClick={() => setOpen(null)}>{b.close}</Button></div>
        </Modal>
      )}
    </>
  )
}
