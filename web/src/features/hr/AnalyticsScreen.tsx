'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { useHrData } from '@/data/hr'
import { distribution, quartileEmployees, radar, raterBias, toggleRadarSelection, RADAR_MAX, UNKNOWN_MANAGER, type BiasType, type DistributionType, type QualityIssue } from '@/domain/analytics'
import { CORE_IDS, LEAD_IDS } from '@/domain/gps'
import { reviewYears, type AppraisalDoc } from '@/domain/placement'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { SearchField } from '@/ui/components/Field'
import { EmptyState, PageHeader, Pane, PaneHeader, Skeleton, StatCard } from '@/ui/components/Layout'
import { Segmented } from '@/ui/components/Tabs'
import { YearBar } from '@/features/common/YearBar'
import { currentCycleYear } from '@/domain/placement'

// Auswertungen (nur HR): Verteilung, Rater-Bias, Kompetenz-Radar. NUR LESEN. Gerechnet wird in
// src/domain/analytics.ts, mit denselben Regeln wie in der bisherigen App.
const LINES = ['var(--color-nw-blue)', 'var(--color-nw-green)', 'var(--color-traffic-amber)', 'var(--color-traffic-red)', 'var(--color-ink-60)']
type Tab = 'dist' | 'bias' | 'radar'

export function AnalyticsScreen() {
  const t = useTexts()
  const h = t.hr.stats
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { appraisals, loading, error } = useHrData(user?.uid, isHr)
  const [tab, setTab] = useState<Tab>('dist')
  const [picked, setPicked] = useState('all')

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>
  const years = reviewYears(appraisals)
  const year = picked !== 'all' && years.includes(picked) ? picked : 'all'

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {!loading && !error && years.length > 0 && <YearBar years={years} value={year} current={currentCycleYear()} onChange={setPicked} allLabel={h.allYears} hint={year === 'all' ? t.yearBar.allReviews : t.yearBar.reviews(year)} />}
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
        : (
          <>
            <div className="mb-4" data-tour="stats-tabs"><Segmented ariaLabel={h.tabLabel} value={tab} onChange={setTab} options={(['dist', 'bias', 'radar'] as const).map((k) => ({ value: k, label: h.tabs[k] }))} /></div>
            {tab === 'dist' ? <Distribution docs={appraisals} year={year} /> : tab === 'bias' ? <Bias docs={appraisals} year={year} /> : <Radar docs={appraisals} year={year} />}
          </>
        )}
    </>
  )
}

const useNum = () => (n: number, digits: number) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })

function Distribution({ docs, year }: { docs: AppraisalDoc[]; year: string }) {
  const t = useTexts()
  const d = t.hr.stats.dist
  const num = useNum()
  const [type, setType] = useState<DistributionType>('review')
  // Einzelauswahl: null = alle einbeziehen
  const [sel, setSel] = useState<string[] | null>(null)
  const r = distribution(docs, { type, year, selectedIds: sel })
  const nameOf = (a: AppraisalDoc) => String(a.employeeName || (a.formData as Record<string, unknown> | undefined)?.employee || '–')
  const tone = { warning: 'warn', success: 'ok', info: 'neutral' } as const
  return (
    <div className="space-y-5" data-testid="stats-dist">
      <div className="flex flex-wrap items-center gap-4"><Segmented ariaLabel={d.type} value={type} onChange={(v) => { setType(v); setSel(null) }} options={(['review', 'self', 'all'] as const).map((k) => ({ value: k, label: d.types[k] }))} />
        <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={sel === null} onChange={(e) => setSel(e.target.checked ? null : r.candidates.map((a) => a.id))} />{d.includeAll(r.selected.length, r.candidates.length)}</label>
      </div>
      {sel !== null && (
        <Pane><ul className="grid max-h-56 gap-1 overflow-y-auto p-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="dist-pick">
          {r.candidates.map((a) => <li key={a.id}><label className="flex items-center gap-2 rounded px-2 py-1 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={sel.includes(a.id)} onChange={(e) => setSel(e.target.checked ? [...sel, a.id] : sel.filter((x) => x !== a.id))} /><span className="min-w-0 flex-1 truncate">{nameOf(a)}</span><span className="tnum text-ink-60">{num(Number(a.gpsScore) || 0, 2)}</span></label></li>)}
        </ul></Pane>
      )}
      {r.selected.length === 0 ? <Pane><EmptyState icon="table" title={t.hr.stats.noData} /></Pane> : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5" data-testid="dist-summary">
            <StatCard label={d.summary.count} value={r.selected.length} /><StatCard label={d.summary.top} value={num(r.summary.topPercent, 0)} unit="%" /><StatCard label={d.summary.middle} value={num(r.summary.middlePercent, 0)} unit="%" />
            <StatCard label={d.summary.bottom} value={num(r.summary.bottomPercent, 0)} unit="%" /><StatCard label={d.summary.avg} value={r.avgGps === null ? '–' : num(r.avgGps, 2)} />
          </div>
          <Pane>
            <PaneHeader title={d.chart} />
            <ul className="space-y-3 p-4" data-testid="dist-chart">
              {r.buckets.map((b) => (
                <li key={b.grade} data-grade={b.grade}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm"><span className="font-medium text-ink">{t.comp.level(b.grade)} · {t.levels.resultNames[b.grade - 1]}</span><span className="tnum text-ink-60">{d.row(num(b.percent, 0), b.count, num(b.expectedPercent, 0))}</span></div>
                  <div aria-hidden className="relative mt-1 h-3 rounded-full bg-nw-grey-40">
                    <div className="absolute inset-y-0 left-0 rounded-full bg-nw-blue-25" style={{ width: `${(b.expectedPercent / (r.maxPercent || 1)) * 100}%` }} />
                    <div className="absolute inset-y-0 left-0 rounded-full bg-nw-blue" style={{ width: `${(b.percent / (r.maxPercent || 1)) * 100}%`, height: '50%', top: '25%' }} />
                  </div>
                </li>
              ))}
            </ul>
          </Pane>
          <Pane>
            <PaneHeader title={d.findingsTitle} />
            <ul className="divide-y divide-line" data-testid="dist-findings">
              {r.findings.map((f) => {
                const txt = d.findings[f.key]
                return (
                  <li key={f.key} data-finding={f.key} className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2"><span className="text-md font-semibold text-nw-blue">{txt.title}</span>{f.severity > 0 && <Chip tone={tone[f.kind]}>{d.need[f.severity]}</Chip>}{f.diff !== undefined && <span className="text-xs tnum text-ink-60">{f.key === 'polarization' ? d.under(num(f.diff, 0)) : d.over(num(f.diff, 0))}</span>}</div>
                    <p className="mt-1 text-sm text-ink">{txt.text(num(f.actual ?? 0, 0), num(f.expected ?? 0, 0))}</p>
                  </li>
                )
              })}
            </ul>
          </Pane>
          <p className="text-sm text-ink-60">{d.note}</p>
        </>
      )}
    </div>
  )
}

function Bias({ docs, year }: { docs: AppraisalDoc[]; year: string }) {
  const t = useTexts()
  const b = t.hr.stats.bias
  const num = useNum()
  const [manager, setManager] = useState('all')
  const base = raterBias(docs, { year })
  const pickedManager = manager !== 'all' && base.managers.includes(manager) ? manager : 'all'
  // Mitarbeiter-Auswahl: null = alle
  const [emps, setEmps] = useState<string[] | null>(null)
  const r = pickedManager === 'all' && emps === null ? base : raterBias(docs, { year, manager: pickedManager, employees: emps })
  const label = (m: string) => (m === UNKNOWN_MANAGER ? b.unknown : m)
  const tone: Record<BiasType, 'warn' | 'neutral' | 'brand'> = { leniency: 'warn', slight_leniency: 'neutral', neutral: 'brand', slight_strictness: 'neutral', strictness: 'warn' }
  const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '±') + num(Math.abs(n), 2)
  const select = 'h-9 rounded-lg border border-line bg-white px-3 text-sm text-ink transition-[border-color,box-shadow] duration-150 focus:border-nw-blue focus:shadow-[0_0_0_3px_#f2f3f8] focus:outline-none'
  if (base.reviews.length === 0) return <Pane><EmptyState icon="table" title={t.hr.stats.noData} /></Pane>
  return (
    <div className="space-y-5" data-testid="stats-bias">
      <div><label htmlFor="bias-manager" className="dlg-label">{b.manager}</label><select id="bias-manager" className={select} value={pickedManager} onChange={(e) => setManager(e.target.value)}><option value="all">{b.all}</option>{base.managers.map((m) => <option key={m} value={m}>{label(m)}</option>)}</select></div>
      <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={emps === null} onChange={(e) => setEmps(e.target.checked ? null : base.employees)} />{b.allEmployees}</label>
      {emps !== null && (
        <Pane>
          <div className="flex flex-wrap gap-2 border-b border-line px-3 py-2"><Button size="sm" onClick={() => setEmps(quartileEmployees(docs, 'top', year))}>{b.top}</Button><Button size="sm" onClick={() => setEmps(quartileEmployees(docs, 'bottom', year))}>{b.bottom}</Button><Button size="sm" variant="ghost" onClick={() => setEmps([])}>{b.none}</Button></div>
          <ul className="grid max-h-56 gap-1 overflow-y-auto p-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="bias-pick">
            {base.employeeOptions.map((o) => <li key={o.name}><label className="flex items-center gap-2 rounded px-2 py-1 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={emps.includes(o.name)} onChange={(e) => setEmps(e.target.checked ? [...emps, o.name] : emps.filter((x) => x !== o.name))} /><span className="min-w-0 flex-1 truncate">{o.name}</span><span className="tnum text-ink-60">{num(o.avgGps, 2)}</span></label></li>)}
          </ul>
          {emps.length === 0 && <p role="status" className="px-3 pb-3 text-sm text-ink-60">{b.noneHint}</p>}
        </Pane>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="bias-bench">
        <StatCard label={`${b.company} · Ø GPS`} value={num(r.companyAvg, 2)} sub={`${b.count(r.reviews.length)} · ${b.sigma} ${num(r.companyStdDev, 2)}`} />
        <StatCard label={`${b.selection} · Ø GPS`} value={num(r.selectionAvg, 2)} sub={`${b.count(r.selected.length)} · ${b.delta} ${signed(r.selectionDelta)}`} />
        <StatCard label={b.summary.lenient} value={r.summary.lenient} /><StatCard label={b.summary.strict} value={r.summary.strict} sub={`${b.summary.neutral}: ${r.summary.neutral}`} />
      </div>
      <Pane>
        <PaneHeader title={b.listTitle} />
        <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
          <table className="w-full text-sm" data-testid="bias-table">
            <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="px-4 py-2.5 font-medium">{b.manager}</th><th scope="col" className="px-3 py-2.5 text-right font-medium">Ø GPS</th><th scope="col" className="px-3 py-2.5 text-right font-medium">{b.delta}</th><th scope="col" className="px-3 py-2.5 text-right font-medium">{b.sigma}</th><th scope="col" className="px-4 py-2.5 font-medium">{t.hr.docs.cols.status}</th></tr></thead>
            <tbody>
              {r.managerStats.map((m) => (
                <tr key={m.manager} data-manager={m.manager} className="border-b border-line align-top last:border-0">
                  <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">{label(m.manager)}<span className="block text-xs font-normal text-ink-60">{b.count(m.count)}</span></th>
                  <td className="px-3 py-2.5 text-right font-semibold tnum text-nw-blue">{num(m.avgGps, 2)}</td>
                  <td className="px-3 py-2.5 text-right tnum text-ink" data-col="delta">{signed(m.biasIndex)}</td>
                  <td className="px-3 py-2.5 text-right tnum text-ink-60">{num(m.stdDev, 2)}</td>
                  <td className="px-4 py-2.5"><Chip tone={tone[m.biasType]}>{b.types[m.biasType]}</Chip>{m.lacksDifferentiation && <span className="mt-1 block text-xs text-warn">{b.flat}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Pane>
      {emps !== null && emps.length > 0 && (
        <Pane>
          <PaneHeader title={b.details} />
          <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
            <table className="w-full text-sm" data-testid="bias-details">
              <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="px-4 py-2.5 font-medium">{t.hr.docs.cols.employee}</th><th scope="col" className="px-3 py-2.5 font-medium">{b.manager}</th><th scope="col" className="px-3 py-2.5 text-right font-medium">GPS</th><th scope="col" className="px-4 py-2.5 text-right font-medium">{b.delta}</th></tr></thead>
              <tbody>{r.details.map((x) => <tr key={x.id} className="border-b border-line last:border-0"><th scope="row" className="px-4 py-2 text-left font-medium text-ink">{x.employee}</th><td className="px-3 py-2 text-ink-60">{x.manager || '–'}</td><td className="px-3 py-2 text-right tnum text-ink">{num(x.gps, 2)}</td><td className={`px-4 py-2 text-right tnum ${x.tendency === 'avg' ? 'text-ink-60' : 'font-semibold text-ink'}`}>{signed(x.diff)}</td></tr>)}</tbody>
            </table>
          </div>
        </Pane>
      )}
      <p className="text-sm text-ink-60">{b.legend}. {b.note}</p>
    </div>
  )
}

function Radar({ docs, year }: { docs: AppraisalDoc[]; year: string }) {
  const t = useTexts()
  const x = t.hr.stats.radar
  const num = useNum()
  const [ids, setIds] = useState<string[]>([])
  const [lead, setLead] = useState(false)
  // Suche in der Auswahl: filtert nur die Anzeige im Browser; Gewähltes bleibt gewählt, auch wenn es gerade ausgeblendet ist
  const [find, setFind] = useState('')
  const r = radar(docs, ids, { showLeadership: lead, year })
  const names = (id: string) => { const i = (CORE_IDS as readonly string[]).indexOf(id), j = (LEAD_IDS as readonly string[]).indexOf(id); return i >= 0 ? t.gps.coreNames[i] : j >= 0 ? t.gps.leadNames[j] : id }
  const who = (p: { employee: string | null }) => p.employee || x.noName
  if (r.candidates.length === 0) return <Pane><EmptyState icon="table" title={t.hr.stats.noData} /></Pane>
  const fq = find.trim().toLowerCase()
  const shownCands = r.candidates.filter((cand) => !fq || `${who(cand)} ${cand.manager || ''}`.toLowerCase().includes(fq))
  const size = 360, c = size / 2, R = 130, n = r.axes.length
  const point = (i: number, v: number) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; const rad = (v / 5) * R; return [c + rad * Math.cos(a), c + rad * Math.sin(a)] }
  const issue = (q: QualityIssue) => { const i = x.quality.issues; return q.key === 'extremes_unjustified' ? i.extremes_unjustified(q.extremes) : q.key === 'extremes_brief' ? i.extremes_brief(q.extremes, q.length, q.minChars) : q.key === 'extremes_justified' ? i.extremes_justified(q.extremes) : q.key === 'top_performer_docs' ? i.top_performer_docs(num(q.gps, 2)) : q.key === 'low_performer_docs' ? i.low_performer_docs(num(q.gps, 2)) : i[q.key] }
  const qTone = { green: 'ok', amber: 'warn', red: 'danger' } as const
  return (
    <div className="space-y-5" data-testid="stats-radar">
      <Pane>
        <PaneHeader title={x.pick} hint={`${r.selected.length} / ${RADAR_MAX}`} />
        <div className="flex flex-wrap items-center gap-4 border-b border-line px-4 py-3 text-sm">
          <label className="flex items-center gap-2 text-ink"><input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={lead} onChange={(e) => setLead(e.target.checked)} />{x.lead}</label>
          {ids.length > 0 && <Button size="sm" variant="ghost" icon="x" onClick={() => setIds([])}>{x.clear}</Button>}
          {r.candidates.length >= 5 && <SearchField className="min-w-[200px] flex-1 sm:max-w-xs" value={find} onChange={setFind} placeholder={x.search} ariaLabel={x.search} />}
        </div>
        {shownCands.length === 0 && <p role="status" className="px-4 pt-4 text-sm text-ink-60" data-testid="radar-none">{x.searchNone}</p>}
        <ul className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="radar-pick">
          {shownCands.map((cand) => {
            const on = ids.includes(cand.id), full = !on && ids.length >= RADAR_MAX
            return (
              <li key={cand.id}>
                <label className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${on ? 'border-nw-blue bg-nw-blue-06' : 'border-line bg-white'} ${full ? 'opacity-45' : 'cursor-pointer'}`}>
                  <input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={on} disabled={full} onChange={() => setIds(toggleRadarSelection(ids, cand.id))} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{who(cand)}</span><span className="block truncate text-xs text-ink-60">{[cand.manager, `${x.avg} ${num(cand.avgScore, 1)}`].filter(Boolean).join(' · ')}</span></span>
                </label>
              </li>
            )
          })}
        </ul>
      </Pane>
      {!r.ready ? <p role="status" className="text-sm text-ink-60">{x.need(r.selected.length)}</p> : (
        <>
          <Pane>
            <PaneHeader title={x.chart} />
            <div className="grid gap-4 p-4 lg:grid-cols-[auto_1fr]">
              <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={x.chart} className="mx-auto w-full max-w-[360px]" data-testid="radar-chart">
                {[1, 2, 3, 4, 5].map((ring) => <polygon key={ring} points={r.axes.map((_, i) => point(i, ring).join(',')).join(' ')} fill="none" stroke="var(--color-line)" />)}
                {r.axes.map((id, i) => { const [px, py] = point(i, 5); const [lx, ly] = point(i, 5.9); return <g key={id}><line x1={c} y1={c} x2={px} y2={py} stroke="var(--color-line)" /><text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="11" fill="var(--color-ink-60)">{names(id).split(/[\s&/]/)[0]}</text></g> })}
                {r.selected.map((p, k) => <polygon key={p.id} data-profile={p.id} points={p.values.map((v, i) => point(i, v).join(',')).join(' ')} fill={LINES[k]} fillOpacity={0.08} stroke={LINES[k]} strokeWidth={2} />)}
              </svg>
              <ul className="space-y-1.5 self-center text-sm">
                {r.selected.map((p, k) => <li key={p.id} className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: LINES[k] }} /><span className="font-medium text-ink">{who(p)}</span><span className="tnum text-ink-60">{x.avg} {num(p.axisAvg, 2)}{p.gps > 0 ? ` · GPS ${num(p.gps, 2)}` : ''}</span></li>)}
              </ul>
            </div>
          </Pane>
          <div className="grid gap-5 lg:grid-cols-2">
            <Pane className="p-4"><h3 className="text-md font-semibold text-nw-blue">{x.comp.title}</h3><p className="mt-1 text-sm text-ink" data-testid="radar-comp">{r.complementarity ? x.comp[r.complementarity] : ''}</p></Pane>
            <Pane className="p-4"><h3 className="text-md font-semibold text-nw-blue">{x.halo.title}</h3><ul className="mt-1 space-y-1 text-sm text-ink" data-testid="radar-halo">{r.selected.map((p) => <li key={p.id}><span className="font-medium">{who(p)}:</span> {x.halo[p.halo]}</li>)}</ul></Pane>
          </div>
          <Pane>
            <PaneHeader title={x.quality.title} hint={`${x.quality.green} ${r.qualitySummary.green} · ${x.quality.amber} ${r.qualitySummary.amber} · ${x.quality.red} ${r.qualitySummary.red}`} />
            <ul className="divide-y divide-line" data-testid="radar-quality">
              {r.selected.map((p) => (
                <li key={p.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-medium text-ink">{who(p)}</span><Chip tone={qTone[p.quality.status]}>{x.quality[p.quality.status]}</Chip><span className="text-xs tnum text-ink-60">{x.quality.chars(p.quality.commentLength)}</span></div>
                  <ul className="mt-1 list-disc pl-5 text-sm text-ink">{p.quality.issues.map((q, i) => <li key={i}>{issue(q)}</li>)}</ul>
                  {p.quality.rows.length > 0 && (
                    <details className="mt-2 text-sm"><summary className="cursor-pointer text-ink-60">{x.quality.rowsTitle}</summary>
                      <ul className="mt-1 divide-y divide-line rounded-lg border border-line">{p.quality.rows.map((row) => <li key={row.id} className="px-3 py-1.5"><span className="flex justify-between gap-2"><span className="text-ink">{names(row.id)}</span><span className="font-semibold tnum text-nw-blue">{row.score}</span></span><span className={`block text-xs ${row.needsJustification ? 'font-medium text-danger' : 'text-ink-60'}`}>{row.comment || (row.needsJustification ? x.quality.missing : x.quality.noComment)}</span></li>)}</ul>
                    </details>
                  )}
                </li>
              ))}
            </ul>
          </Pane>
          <Pane>
            <PaneHeader title={x.table} />
            <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0} role="region" aria-label={x.table}>
              <table className="w-full text-sm" data-testid="radar-table">
                <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="px-4 py-2.5 font-medium">{x.person}</th>{r.axes.map((id) => <th key={id} scope="col" className="px-2 py-2.5 text-right font-medium">{names(id)}</th>)}<th scope="col" className="px-2 py-2.5 text-right font-medium">{x.avg}</th><th scope="col" className="px-4 py-2.5 text-right font-medium">{t.hr.stats.bias.sigma}</th></tr></thead>
                <tbody>{r.selected.map((p) => <tr key={p.id} className="border-b border-line last:border-0"><th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">{who(p)}</th>{p.values.map((v, i) => <td key={i} className="px-2 py-2.5 text-right tnum text-ink">{v > 0 ? v : '–'}</td>)}<td className="px-2 py-2.5 text-right font-semibold tnum text-nw-blue">{num(p.axisAvg, 2)}</td><td className="px-4 py-2.5 text-right tnum text-ink-60">{num(p.axisStdDev, 2)}</td></tr>)}</tbody>
              </table>
            </div>
          </Pane>
        </>
      )}
    </div>
  )
}
