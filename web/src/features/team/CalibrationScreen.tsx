'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { useTeam } from '@/data/team'
import { calibration } from '@/domain/calibration'
import { CORE_IDS, LEAD_IDS } from '@/domain/gps'
import { currentCycleYear, reviewYears } from '@/domain/placement'
import { locale, useTexts } from '@/i18n'
import { Tag } from '@/ui/components/Badge'
import { Icon } from '@/ui/components/Icon'
import { EmptyState, PageHeader, Pane, PaneHeader, Skeleton, StatCard } from '@/ui/components/Layout'
import { Segmented } from '@/ui/components/Tabs'

// Kalibrierung des eigenen Teams: Kennzahlen, Verteilung, Stufen je Kompetenz und Hinweise (nur lesen).
// Farbe trägt hier Bedeutung nur zusätzlich: Jede Zelle zeigt die Stufe als Zahl.
const tone = (n: number) => (n >= 4 ? 'bg-ok-bg text-ok' : n === 3 ? 'bg-nw-blue-06 text-nw-blue' : n === 2 ? 'border border-warn/30 bg-white text-warn' : 'bg-danger-bg text-danger')

export function CalibrationScreen() {
  const t = useTexts()
  const c = t.cal
  const { user } = useAuth()
  const { appraisals, loading, error } = useTeam(user?.uid, user?.email)
  const [picked, setPicked] = useState<string | null>(null)
  const years = reviewYears(appraisals)
  const year = picked && years.includes(picked) ? picked : currentCycleYear()
  const cal = calibration(appraisals, year)
  const f = (n: number, digits = 1) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const withLead = cal.rows.some((r) => r.leader)
  const cols = [...CORE_IDS.map((id, i) => ({ id, name: t.gps.coreNames[i] })), ...(withLead ? LEAD_IDS.map((id, i) => ({ id, name: t.gps.leadNames[i] })) : [])]
  const max = Math.max(1, ...cal.distribution.map((d) => d.count))
  const warnText = (w: (typeof cal.warnings)[number]) => w.kind === 'killer' ? c.killer(w.name, f(w.gps), w.competency === 'komm' ? t.gps.coreNames[1] : t.gps.leadNames[0])
    : w.kind === 'distribution' ? c.distribution(f(w.percent, 0), w.top, w.total) : c.level1(w.name, f(w.gps))

  return (
    <>
      <PageHeader title={c.title} meta={c.lead} actions={!loading && years.length > 1 ? <Segmented ariaLabel={t.team.year} value={year} onChange={setPicked} options={years.slice(0, 5).map((y) => ({ value: y, label: y }))} /> : undefined} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.team.errorTitle}</span>} hint={t.team.errorHint} /></Pane>
        : loading ? <div aria-busy="true" className="space-y-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-56 w-full" /></div>
        : cal.rows.length === 0 ? <Pane><EmptyState icon="sliders" title={<span className="font-semibold text-ink">{c.emptyTitle}</span>} hint={c.emptyHint} action={<Link href="/team" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{c.toTeam}</Link>} /></Pane>
        : (
          <>
            <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="cal-stats">
              <StatCard label={c.stats.completed} value={cal.stats.completed} unit={cal.stats.drafts > 0 ? `· ${cal.stats.drafts} ${c.stats.drafts}` : undefined} />
              <StatCard label={c.stats.avg} value={f(cal.stats.avgGps, 2)} sub={`${c.stats.spread}: ${f(cal.stats.stdDev, 2)} (${c.stats.spreadHint})`} />
              <StatCard label={c.stats.was} value={cal.stats.avgWas > 0 ? f(cal.stats.avgWas, 2) : '–'} />
              <StatCard label={c.stats.wie} value={cal.stats.avgWie > 0 ? f(cal.stats.avgWie, 2) : '–'} />
            </div>

            <div className="mb-5 grid gap-5 lg:grid-cols-2">
              <Pane>
                <PaneHeader title={c.warnTitle} />
                {cal.warnings.length === 0
                  ? <p className="flex items-center gap-2 p-4 text-sm text-ok" data-testid="cal-ok"><Icon name="check-circle" size={16} />{c.none}</p>
                  : <ul className="divide-y divide-line" data-testid="cal-warnings">{cal.warnings.map((w, i) => (
                      <li key={i} className="flex gap-2.5 px-4 py-3 text-sm text-ink"><Icon name={w.kind === 'killer' ? 'alert-triangle' : 'info'} size={16} className={`mt-0.5 shrink-0 ${w.kind === 'killer' ? 'text-danger' : 'text-warn'}`} />{warnText(w)}</li>
                    ))}</ul>}
              </Pane>
              <Pane>
                <PaneHeader title={c.dist} />
                <ul className="space-y-2 p-4" data-testid="cal-dist">
                  {cal.distribution.slice().reverse().map((d) => (
                    <li key={d.level} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_2rem] items-center gap-3 text-sm">
                      <span className="truncate text-ink">{c.distRow(d.level, t.levels.resultNames[d.level - 1])}</span>
                      <span aria-hidden className="h-2 overflow-hidden rounded-full bg-nw-grey-40"><span className="block h-full rounded-full bg-nw-blue" style={{ width: `${(d.count / max) * 100}%` }} /></span>
                      <span className="text-right font-semibold tnum text-ink">{d.count}</span>
                    </li>
                  ))}
                </ul>
              </Pane>
            </div>

            <Pane>
              <PaneHeader title={c.heat} hint={t.team.yearOf(year)} />
              <div className="overflow-x-auto">
                <table className="w-full text-sm" data-testid="cal-heat">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-60">
                      <th scope="col" className="px-4 py-2.5 font-medium">{c.name}</th>
                      <th scope="col" className="px-2 py-2.5 text-right font-medium">GPS</th>
                      {cols.map((col) => <th key={col.id} scope="col" title={col.name} className="max-w-[7rem] px-2 py-2.5 text-center font-medium"><span className="block truncate">{col.name.split(/[ &]/)[0]}</span></th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {cal.rows.map((r) => (
                      <tr key={r.id} data-review={r.id} className="border-b border-line last:border-0">
                        <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">{r.name}{r.status === 'draft' && <Tag tone="warn" className="ml-2">{c.draft}</Tag>}</th>
                        <td className="px-2 py-2.5 text-right font-semibold tnum text-nw-blue">{f(r.gps)}</td>
                        {cols.map((col) => <td key={col.id} className="px-2 py-2 text-center">{r.scores[col.id] ? <span className={`inline-grid h-7 w-7 place-items-center rounded-md text-sm font-semibold tnum ${tone(r.scores[col.id])}`}>{r.scores[col.id]}</span> : <span className="text-ink-60">–</span>}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Pane>
          </>
        )}
    </>
  )
}
