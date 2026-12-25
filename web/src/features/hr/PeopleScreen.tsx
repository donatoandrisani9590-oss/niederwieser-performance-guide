'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useHrData } from '@/data/hr'
import { peopleOn } from '@/data/januaryFlags'
import { nextSort, type ListSort } from '@/domain/listSort'
import { filterPeople, NO_MANAGER, PEOPLE_SORT, PEOPLE_SORT_START, PEOPLE_STEPS, peopleRows, peopleViewQuery, readPeopleView, sortPeople, stepCounts, type PeopleSortKey, type PeopleView, type PersonRow } from '@/domain/peopleOverview'
import { currentCycleYear, reviewYears } from '@/domain/placement'
import { acknowledgedCurrent } from '@/domain/reviewChanges'
import type { NextStep } from '@/domain/teamView'
import { useAuth } from '@/features/auth/auth'
import { PersonLink } from '@/features/common/PersonLink'
import { DocChip, MeetingChip } from '@/features/common/StatusChips'
import { YearBar } from '@/features/common/YearBar'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { SearchField, Toggle } from '@/ui/components/Field'
import { EmptyState, NoMatch, PageHeader, Pane, PaneHeader, ShownCount, Skeleton } from '@/ui/components/Layout'
import { SortHeader } from '@/ui/components/SortHeader'
import { TableScroll } from '@/ui/components/TableScroll'

// HR: alle Personen eines Beurteilungsjahres mit Stand und nächstem Schritt (Januar-Paket, 24.12.2026, Schalter
// data/januaryFlags; docs/konzept/JANUAR-PAKET.md). NUR LESEN. Kein Verweis öffnet einen neuen Bogen: Eine hier begonnene
// Unterlage gehörte sonst HR statt der Führungskraft. Jahr und Auswahl stehen in der Adresse, damit man aus einer Akte
// an dieselbe Stelle zurückkommt; die Suche nicht (Namen).
const linkClass = 'font-medium text-nw-blue underline-offset-2 hover:underline'
// Fristen sind reine Kalendertage (JJJJ-MM-TT), unabhängig von der Zeitzone
const dueDay = (isoDay: string) => { const [y, m, d] = isoDay.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }

export function PeopleScreen() {
  const t = useTexts()
  const h = t.hr.people
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr'), on = peopleOn()
  const { members, appraisals, users, loading, error } = useHrData(user?.uid, isHr && on)
  const params = useSearchParams()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<ListSort<PeopleSortKey>>(PEOPLE_SORT_START)
  const current = currentCycleYear()
  const years = useMemo(() => reviewYears(appraisals), [appraisals])
  const view = readPeopleView(params, years, [...new Set(members.map((m) => String(m.userId || '')))], current)
  const rows = useMemo(() => peopleRows(members, appraisals, users, view.jahr, t.hr.process.unassigned), [members, appraisals, users, view.jahr, t])

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className={'text-sm ' + linkClass}>{t.hr.toStart}</Link>} /></div></Pane>
  if (!on) return <><PageHeader title={h.title} /><Pane><div data-testid="people-off"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{h.off}</span>} action={<Link href="/hr" className={'text-sm ' + linkClass}>{t.nav.hr}</Link>} /></div></Pane></>

  const show = (next: Partial<PeopleView>) => {
    const q = peopleViewQuery({ ...view, ...next }, current)
    window.history.replaceState(null, '', q ? `/hr/personen?${q}` : '/hr/personen')
  }
  const reset = () => { setSearch(''); show({ fk: '', schritt: '', spaet: false }) }
  const nextYear = String(Number(view.jahr) + 1)
  const shown = sortPeople(filterPeople(rows, view, search), sort)
  const filtered = !!search.trim() || !!view.fk || !!view.schritt || view.spaet
  const counts = stepCounts(rows), late = rows.filter((r) => r.late.length > 0).length
  // Der Name führt zum Team der Führungskraft, wenn es das Konto gibt und es nicht gesperrt ist (wie auf /hr)
  const active = new Set(users.filter((u) => u.disabled !== true).map((u) => String(u.uid || u.id || '')).filter(Boolean))
  const managers = [...new Map(rows.filter((r) => r.managerUid).map((r) => [r.managerUid, r.manager])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'de'))
  const stepText = (s: NextStep) => (s === 'self' ? h.selfStep : s === 'goalsStart' ? t.team.next.goalsStart(nextYear) : t.team.next[s])
  // Freigabe steht nicht im nächsten Schritt (er endet mit den Zielen), HR sieht sie deshalb bei der Beurteilung
  const shareText = (r: PersonRow) => {
    const d = r.status.reviewDigital
    return !d || d.status !== 'completed' ? '' : d.sharedWithEmployee !== true ? h.shared.no : d.employeeAcknowledgedAt && acknowledgedCurrent(d) ? h.shared.read : h.shared.yes
  }
  const head = (key: PeopleSortKey, label: string, className = 'px-3 py-2.5') => <SortHeader label={label} hint={t.team.sortBy(label)} active={sort.by === key} dir={sort.dir} onSort={() => setSort((s) => nextSort(s, key, PEOPLE_SORT))} className={className} />

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true" className="space-y-3"><Skeleton className="h-12 w-full" /><Skeleton className="h-64 w-full" /></div>
        : (
          <div data-testid="people-screen">
            <YearBar years={years} value={view.jahr} current={current} onChange={(jahr) => show({ jahr })} hint={t.yearBar.team(view.jahr, nextYear)} />
            <Pane>
              <PaneHeader title={h.list} hint={t.team.yearOf(view.jahr)}><ShownCount n={shown.length} all={rows.length} on={filtered} /></PaneHeader>
              {rows.length === 0 ? <EmptyState icon="users" title={h.empty} /> : (
                <>
                  <p className="px-4 pt-3 text-sm text-ink-60" data-testid="people-summary">{h.summary(counts.done, rows.length, late)}</p>
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-3 border-b border-line px-4 py-3">
                    <SearchField id="people-search" value={search} onChange={setSearch} placeholder={h.search} ariaLabel={h.search} className="w-full sm:w-72" />
                    <div className="max-sm:w-full"><label htmlFor="people-manager" className="dlg-label">{t.hr.process.cols.manager}</label><select id="people-manager" className="dlg-input w-auto max-w-full max-sm:w-full" value={view.fk} onChange={(e) => show({ fk: e.target.value })}><option value="">{h.allManagers}</option>{managers.map(([uid, name]) => <option key={uid} value={uid}>{name}</option>)}{rows.some((r) => !r.managerUid) && <option value={NO_MANAGER}>{t.hr.process.unassigned}</option>}</select></div>
                    <div className="max-sm:w-full"><label htmlFor="people-step" className="dlg-label">{t.team.cols.next}</label><select id="people-step" className="dlg-input w-auto max-w-full max-sm:w-full" value={view.schritt} onChange={(e) => show({ schritt: e.target.value as PeopleView['schritt'] })}><option value="">{h.allSteps}</option>{PEOPLE_STEPS.map((s) => <option key={s} value={s}>{stepText(s)} ({counts[s]})</option>)}</select></div>
                    <div className="flex min-h-8 items-center max-sm:min-h-11"><Toggle label={h.onlyLate(late)} checked={view.spaet} onChange={(spaet) => show({ spaet })} /></div>
                  </div>
                  {shown.length === 0 ? <NoMatch title={h.noMatch} focusId="people-search" onReset={reset} /> : (
                    <TableScroll pinFirst>
                      <table className="w-full text-sm" data-testid="people-list">
                        <thead>
                          <tr className="border-b border-line text-left text-xs text-ink-60">
                            {head('person', h.person, 'px-4 py-2.5')}{head('manager', t.hr.process.cols.manager)}
                            <th scope="col" className="px-3 py-2.5 font-medium">{t.team.cols.self}</th><th scope="col" className="px-3 py-2.5 font-medium">{t.team.cols.review}</th><th scope="col" className="px-3 py-2.5 font-medium">{t.team.cols.meeting}</th><th scope="col" className="px-3 py-2.5 font-medium">{t.team.cols.goals(nextYear)}</th>
                            {head('step', t.team.cols.next, 'px-4 py-2.5')}
                          </tr>
                        </thead>
                        <tbody>
                          {shown.map((r) => (
                            <tr key={r.id} data-member={r.id} data-step={r.step} data-late={r.late.join(' ') || undefined} className="border-b border-line align-top last:border-0">
                              <th scope="row" className="px-4 py-3 text-left font-normal">{r.name ? <PersonLink id={r.id}>{r.name}</PersonLink> : <span className="font-semibold text-ink">–</span>}{r.position && <span className="block text-xs text-ink-60">{r.position}</span>}</th>
                              <td className="px-3 py-3 text-ink">{active.has(r.managerUid) ? <Link href={`/hr/teams?fk=${encodeURIComponent(r.managerUid)}`} className="inline-flex min-h-6 items-center underline-offset-2 hover:text-nw-blue hover:underline">{r.manager}</Link> : r.manager}</td>
                              <td className="px-3 py-3"><DocChip doc={r.status.self} done={t.team.state.selfDone} t={t.team} isSelf /></td>
                              <td className="px-3 py-3"><DocChip doc={r.status.review} done={t.team.state.reviewDone} t={t.team} />{shareText(r) && <span className="mt-1 block text-xs text-ink-60" data-testid="people-shared">{shareText(r)}</span>}</td>
                              <td className="px-3 py-3"><MeetingChip s={r.status} t={t.team} /></td>
                              <td className="px-3 py-3"><DocChip doc={r.status.goals} done={t.team.state.goalsDone} t={t.team} /></td>
                              <td className="min-w-56 px-4 py-3" data-testid="people-next">
                                <span className={r.step === 'done' ? 'text-ink-60' : 'font-medium text-ink'}>{stepText(r.step)}</span>
                                {r.due && <span className="block text-xs text-ink-60">{t.due.since(dueDay(r.due))}</span>}
                                {r.late.length > 0 && <span className="mt-1 block"><Chip tone="warn" icon="alert-triangle">{h.late(r.late.map((k) => h.lateKinds[k]).join(', '))}</Chip></span>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableScroll>
                  )}
                </>
              )}
            </Pane>
          </div>
        )}
    </>
  )
}
