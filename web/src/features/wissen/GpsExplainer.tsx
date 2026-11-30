'use client'
import { useState } from 'react'
import { achievementToLevel, gpsScore } from '@/domain/gps'
import { locale, useTexts } from '@/i18n'
import { PageHeader, Pane, PaneHeader } from '@/ui/components/Layout'
import { Toggle } from '@/ui/components/Field'

// „So entsteht dein GPS“: Die Formel zum Anfassen. Jede Zahl auf der Seite rechnet mit demselben Rechenkern
// wie später die Bögen (src/domain/gps.ts).
const fmt = (n: number, digits = 2) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
const clamp = (v: string, max: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0 }

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-pressed={value === n} aria-label={`${label}: ${n}`} onClick={() => onChange(n)}
          className={`grid h-8 w-8 place-items-center rounded-full border text-sm font-semibold tnum transition-colors duration-150 ${value === n ? 'border-nw-blue bg-nw-blue text-white' : 'border-line bg-white text-ink-60 hover:border-nw-blue-25 hover:text-nw-blue'}`}>
          {n}
        </button>
      ))}
    </div>
  )
}

export function GpsExplainer() {
  const t = useTexts().gps
  const [goals, setGoals] = useState([{ weight: 60, achievement: 115 }, { weight: 40, achievement: 95 }])
  const [core, setCore] = useState([4, 3, 4, 3, 4])
  const [lead, setLead] = useState([3, 4, 3, 4, 3])
  const [isLeader, setIsLeader] = useState(false)

  const sum = goals.reduce((s, g) => s + g.weight, 0)
  const r = gpsScore({ goals, core: core.map((rating) => ({ weight: 20, rating })), lead: lead.map((rating) => ({ weight: 20, rating })), isLeader })
  const setGoal = (i: number, patch: Partial<{ weight: number; achievement: number }>) => setGoals((g) => g.map((x, k) => (k === i ? { ...x, ...patch } : x)))
  const num = 'h-9 w-20 rounded-lg border border-line bg-white px-2 text-right text-sm tnum text-ink transition-[border-color,box-shadow] duration-150 focus:border-nw-blue focus:shadow-[0_0_0_3px_#f2f3f8] focus:outline-none'

  return (
    <>
      <PageHeader title={t.title} meta={t.lead} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <Pane>
            <PaneHeader title={t.step1} />
            <div className="space-y-3 p-4">
              <p className="text-sm text-ink-60">{t.step1Text}</p>
              <div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
                <table className="w-full text-sm" data-testid="gps-goals">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-60">
                      <th scope="col" className="py-2 pr-3 font-medium" />
                      <th scope="col" className="px-2 py-2 text-right font-medium">{t.weight}</th>
                      <th scope="col" className="px-2 py-2 text-right font-medium">{t.achievement}</th>
                      <th scope="col" className="px-2 py-2 text-right font-medium">{t.level}</th>
                      <th scope="col" className="py-2 pl-2 text-right font-medium">{t.contribution}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {goals.map((g, i) => {
                      const level = achievementToLevel(g.achievement)
                      return (
                        <tr key={i} className="border-b border-line last:border-0">
                          <th scope="row" className="py-2 pr-3 text-left font-medium text-ink">{t.goal(i + 1)}</th>
                          <td className="px-2 py-2 text-right">
                            <input type="number" inputMode="decimal" min={0} max={100} value={g.weight} aria-label={`${t.goal(i + 1)}: ${t.weight} in %`}
                              onChange={(e) => setGoal(i, { weight: clamp(e.target.value, 100) })} className={num} /> %
                          </td>
                          <td className="px-2 py-2 text-right">
                            <input type="number" inputMode="decimal" min={0} max={300} value={g.achievement} aria-label={`${t.goal(i + 1)}: ${t.achievement} in %`}
                              onChange={(e) => setGoal(i, { achievement: clamp(e.target.value, 300) })} className={num} /> %
                          </td>
                          <td className="px-2 py-2 text-right font-semibold tnum text-nw-blue" data-testid={`gps-level-${i}`}>{level}</td>
                          <td className="py-2 pl-2 text-right tnum text-ink-60">{sum > 0 ? fmt((level * g.weight) / sum) : '–'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {sum !== 100 && <p role="status" className="rounded-lg border border-[#EBD9B4] bg-warn-bg px-3 py-2 text-sm text-warn">{t.sumHint(sum)}</p>}
            </div>
          </Pane>

          <Pane>
            <PaneHeader title={t.step2} />
            <div className="space-y-4 p-4">
              <p className="text-sm text-ink-60">{t.step2Text}</p>
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{t.core}</span>
                  <span className="text-sm text-ink-60">{t.avg}: <span className="font-semibold tnum text-nw-blue">{fmt(r.wieCore)}</span></span>
                </div>
                <ul className="divide-y divide-line">
                  {core.map((v, i) => (
                    <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="text-sm text-ink">{t.coreNames[i]}</span>
                      <Stepper label={t.coreNames[i]} value={v} onChange={(n) => setCore((c) => c.map((x, k) => (k === i ? n : x)))} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-line pt-4">
                <Toggle checked={isLeader} onChange={setIsLeader} label={t.leader} />
                <p className="mt-1 text-xs text-ink-60">{t.leaderHint}</p>
                {isLeader && (
                  <div className="mt-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">{t.lead2}</span>
                      <span className="text-sm text-ink-60">{t.avg}: <span className="font-semibold tnum text-nw-blue">{fmt(r.wieLead)}</span></span>
                    </div>
                    <ul className="divide-y divide-line">
                      {lead.map((v, i) => (
                        <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span className="text-sm text-ink">{t.leadNames[i]}</span>
                          <Stepper label={t.leadNames[i]} value={v} onChange={(n) => setLead((c) => c.map((x, k) => (k === i ? n : x)))} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </Pane>

          <Pane>
            <PaneHeader title={t.table} />
            <div className="p-4">
              <ol className="grid gap-2 sm:grid-cols-5">
                {t.ranges.map((range, i) => {
                  const on = goals.some((g) => achievementToLevel(g.achievement) === i + 1)
                  return (
                    <li key={range} className={`rounded-lg border px-3 py-2.5 ${on ? 'border-nw-blue-25 bg-nw-blue-06' : 'border-line bg-white'}`}>
                      <div className="text-lg font-semibold tnum text-nw-blue">{i + 1}</div>
                      <div className="text-sm font-medium text-ink">{t.levelNames[i]}</div>
                      <div className="text-xs text-ink-60">{range}</div>
                      {on && <div className="mt-1 text-xs font-semibold text-nw-blue">{t.yourLevel}</div>}
                    </li>
                  )
                })}
              </ol>
            </div>
          </Pane>
        </div>

        {/* Ergebnis: bleibt beim Scrollen sichtbar und rechnet live mit */}
        <aside className="lg:sticky lg:top-6 lg:self-start" aria-live="polite">
          <Pane>
            <PaneHeader title={t.step3} />
            <div className="p-4">
              <div className="text-center">
                <div className="eyebrow">GPS</div>
                <div className="mt-1 text-[44px] font-semibold leading-none tracking-[-.02em] tnum text-nw-blue" data-testid="gps-result">{fmt(r.gps)}</div>
              </div>
              <dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
                <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.was}</dt><dd className="tnum text-ink"><span className="text-ink-60">{isLeader ? '50 % × ' : '50 % × '}</span><span className="font-semibold" data-testid="gps-was">{fmt(r.was)}</span></dd></div>
                <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.wie}</dt><dd className="tnum text-ink"><span className="text-ink-60">{isLeader ? '25 % × ' : '50 % × '}</span><span className="font-semibold">{fmt(r.wieCore)}</span></dd></div>
                {isLeader && <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.wieLead}</dt><dd className="tnum text-ink"><span className="text-ink-60">25 % × </span><span className="font-semibold">{fmt(r.wieLead)}</span></dd></div>}
              </dl>
              <p className="mt-3 rounded-lg bg-nw-grey-40 px-3 py-2 text-xs tnum text-ink-60" data-testid="gps-formula">
                <span className="font-semibold text-ink">{t.formula}: </span>
                {isLeader
                  ? `${fmt(0.5, 1)} × ${fmt(r.was)} + ${fmt(0.25)} × ${fmt(r.wieCore)} + ${fmt(0.25)} × ${fmt(r.wieLead)} = ${fmt(r.gps)}`
                  : `${fmt(0.5, 1)} × ${fmt(r.was)} + ${fmt(0.5, 1)} × ${fmt(r.wieCore)} = ${fmt(r.gps)}`}
              </p>
            </div>
          </Pane>
        </aside>
      </div>
    </>
  )
}
