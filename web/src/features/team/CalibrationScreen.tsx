'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { useTeam } from '@/data/team'
import { calibration, peerMatches, sortRows, type CalSort } from '@/domain/calibration'
import { CORE_IDS, LEAD_IDS } from '@/domain/gps'
import { currentCycleYear, reviewYears } from '@/domain/placement'
import { gpsText } from '@/domain/gpsText'
import { locale, useTexts } from '@/i18n'
import { Tag } from '@/ui/components/Badge'
import { Icon } from '@/ui/components/Icon'
import { EmptyState, PageHeader, Pane, PaneHeader, Skeleton, StatCard } from '@/ui/components/Layout'
import { SortHeader } from '@/ui/components/SortHeader'
import { YearBar } from '@/features/common/YearBar'
import { useTeamHref } from '@/state/teamNav'

// Kalibrierung des eigenen Teams: Kennzahlen, Verteilung, Stufen je Kompetenz und Hinweise (nur lesen).
// Farbe trägt hier Bedeutung nur zusätzlich: Jede Zelle zeigt die Stufe als Zahl.
const tone = (n: number) => (n >= 4 ? 'bg-ok-bg text-ok' : n === 3 ? 'bg-nw-blue-06 text-nw-blue' : n === 2 ? 'border border-warn/30 bg-white text-warn' : 'bg-danger-bg text-danger')

export function CalibrationScreen() {
  const t = useTexts()
  const c = t.cal
  const { user } = useAuth()
  const { appraisals, loading, error } = useTeam(user?.uid, user?.email)
  // Zurück in die Team-Liste mit dem zuletzt gewählten Jahr und Filter (U02)
  const teamHref = useTeamHref()
  const [picked, setPicked] = useState<string | null>(null)
  const years = reviewYears(appraisals)
  const year = picked && years.includes(picked) ? picked : currentCycleYear()
  const cal = calibration(appraisals, year)
  const [sort, setSort] = useState<CalSort>({ by: 'gps', dir: 'desc' })
  const shown = sortRows(cal.rows, sort)
  const peers = peerMatches(cal.rows)
  const nameOfComp = (id: string) => { const i = (CORE_IDS as readonly string[]).indexOf(id), j = (LEAD_IDS as readonly string[]).indexOf(id); return i >= 0 ? t.gps.coreNames[i] : j >= 0 ? t.gps.leadNames[j] : id }
  // Spaltenköpfe (U09, gemeinsamer Baustein SortHeader): erster Klick absteigend, danach Wechsel; title wie bisher, der Knopf heißt wie die Spalte (U24)
  const toggle = (by: string) => setSort({ by, dir: sort.by === by && sort.dir === 'desc' ? 'asc' : 'desc' })
  const f = (n: number, digits = 1) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const withLead = cal.rows.some((r) => r.leader)
  const cols = [...CORE_IDS.map((id, i) => ({ id, name: t.gps.coreNames[i] })), ...(withLead ? LEAD_IDS.map((id, i) => ({ id, name: t.gps.leadNames[i] })) : [])]
  const max = Math.max(1, ...cal.distribution.map((d) => d.count))
  const warnText = (w: (typeof cal.warnings)[number]) => w.kind === 'killer' ? c.killer(w.name, gpsText(w.gps, locale()), w.competency === 'komm' ? t.gps.coreNames[1] : t.gps.leadNames[0])
    : w.kind === 'distribution' ? c.distribution(f(w.percent, 0), w.top, w.total) : c.level1(w.name, gpsText(w.gps, locale()))

  return (
    <>
      <PageHeader title={c.title} meta={c.lead} />
      {!loading && <YearBar years={years} value={year} current={currentCycleYear()} onChange={setPicked} hint={t.yearBar.reviews(year)} />}
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.team.errorTitle}</span>} hint={t.team.errorHint} /></Pane>
        : loading ? <div aria-busy="true" className="space-y-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-56 w-full" /></div>
        : cal.rows.length === 0 ? <Pane><EmptyState icon="sliders" title={<span className="font-semibold text-ink">{c.emptyTitle}</span>} hint={c.emptyHint} action={<Link href={teamHref} className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{c.toTeam}</Link>} /></Pane>
        : (
          <>
            <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="cal-stats">
              <StatCard label={c.stats.completed} value={cal.stats.completed} unit={cal.stats.drafts > 0 ? `· ${cal.stats.drafts} ${c.stats.drafts}` : undefined} />
              <StatCard label={c.stats.avg} value={f(cal.stats.avgGps, 2)} sub={`${c.stats.spread}: ${f(cal.stats.stdDev, 2)} (${c.stats.spreadHint})`} />
              <StatCard label={c.stats.was} value={cal.stats.avgWas > 0 ? f(cal.stats.avgWas, 2) : '–'} sub={c.stats.wasHint} />
              <StatCard label={c.stats.wie} value={cal.stats.avgWie > 0 ? f(cal.stats.avgWie, 2) : '–'} sub={c.stats.wieHint} />
            </div>

            {/* Ohne Befund reicht eine Zeile; die Karte „Hinweise“ erscheint nur, wenn es Hinweise gibt (vorher halb leer) */}
            {cal.warnings.length === 0 && <p className="mb-5 flex items-center gap-2 rounded-card border border-line bg-white px-4 py-3 text-sm text-ok shadow-card" data-testid="cal-ok"><Icon name="check-circle" size={16} className="shrink-0" /><span><span className="font-semibold">{c.warnTitle}:</span> {c.none}</span></p>}
            <div className={`mb-5 grid items-start gap-5 ${cal.warnings.length > 0 ? 'lg:grid-cols-2' : ''}`}>
              {cal.warnings.length > 0 && (
                <Pane>
                  <PaneHeader title={c.warnTitle} />
                  <ul className="divide-y divide-line" data-testid="cal-warnings">{cal.warnings.map((w, i) => (
                    <li key={i} className="flex gap-2.5 px-4 py-3 text-sm text-ink"><Icon name={w.kind === 'killer' ? 'alert-triangle' : 'info'} size={16} className={`mt-0.5 shrink-0 ${w.kind === 'killer' ? 'text-danger' : 'text-warn'}`} />{warnText(w)}</li>
                  ))}</ul>
                </Pane>
              )}
              <Pane>
                <PaneHeader title={c.dist} />
                <ul className="space-y-2 p-4" data-testid="cal-dist">
                  {cal.distribution.slice().reverse().map((d) => (
                    <li key={d.level} className="grid max-w-3xl grid-cols-[minmax(0,3fr)_minmax(0,2fr)_2rem] items-center gap-3 text-sm">
                      <span className="leading-snug text-ink">{c.distRow(d.level, t.levels.resultNames[d.level - 1])}</span>
                      <span aria-hidden className="h-2 overflow-hidden rounded-full bg-nw-grey-40"><span className="block h-full rounded-full bg-nw-blue" style={{ width: `${(d.count / max) * 100}%` }} /></span>
                      <span className="text-right font-semibold tnum text-ink">{d.count}</span>
                    </li>
                  ))}
                </ul>
              </Pane>
            </div>

            {peers.length > 0 && (
              <Pane className="mb-5">
                <PaneHeader title={c.peer.title} hint={c.peer.lead} />
                <ul className="divide-y divide-line" data-testid="cal-peers">{peers.map((m) => <li key={m.compId} className="px-4 py-2.5 text-sm"><span className="font-medium text-nw-blue">{nameOfComp(m.compId)}:</span> <span className="text-ink">{c.peer.match(m.mentor.name, m.mentor.score, m.mentee.name, m.mentee.score)}</span></li>)}</ul>
                <p className="border-t border-line px-4 py-2.5 text-xs text-ink-60">{c.peer.note}</p>
              </Pane>
            )}
            <Pane>
              <PaneHeader title={c.heat} hint={t.team.yearOf(year)} />
              <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
                <table className="w-full text-sm" data-testid="cal-heat">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-60">
                      <SortHeader label={c.name} hint={c.sortBy(c.name)} active={sort.by === 'name'} dir={sort.dir} onSort={() => toggle('name')} className="px-4 py-2.5 font-medium" />
                      <SortHeader label="GPS" hint={c.sortBy('GPS')} active={sort.by === 'gps'} dir={sort.dir} onSort={() => toggle('gps')} className="px-2 py-2.5 text-right font-medium" />
                      {cols.map((col) => <SortHeader key={col.id} label={col.name} short={col.name.split(/[ &]/)[0]} hint={c.sortBy(col.name)} active={sort.by === col.id} dir={sort.dir} onSort={() => toggle(col.id)} className="max-w-[7rem] px-2 py-2.5 text-center font-medium" />)}
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr key={r.id} data-review={r.id} className="border-b border-line last:border-0">
                        <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">{r.name}{r.status === 'draft' && <Tag tone="warn" className="ml-2">{c.draft}</Tag>}</th>
                        <td className="px-2 py-2.5 text-right font-semibold tnum text-nw-blue">{gpsText(r.gps, locale())}</td>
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
