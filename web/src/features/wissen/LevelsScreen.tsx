'use client'
import Link from 'next/link'
import { LEVEL_RANGES, RESULT_BANDS } from '@/domain/gps'
import { locale, useTexts } from '@/i18n'
import { Tag } from '@/ui/components/Badge'
import { Icon } from '@/ui/components/Icon'
import { PageHeader, Pane, PaneHeader } from '@/ui/components/Layout'

// „Die fünf Stufen“: dieselbe Skala an drei Stellen (Kompetenzen, Ziele, Ergebnis). Grenzen kommen aus dem Rechenkern.
const fmt = (n: number) => n.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const more = 'inline-flex items-center gap-1 rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline'

export function LevelsScreen() {
  const all = useTexts()
  const t = all.levels
  const th = 'px-3 py-2.5 text-left text-xs font-medium text-ink-60 first:pl-4 last:pr-4'
  const td = 'px-3 py-3 align-top first:pl-4 last:pr-4'
  const badge = (n: number) => <span className="grid h-7 w-7 place-items-center rounded-full bg-nw-blue-06 text-sm font-semibold tnum text-nw-blue">{n}</span>
  return (
    <>
      <PageHeader title={t.title} meta={t.lead} />

      <Pane className="mb-5">
        <PaneHeader title={t.compTitle} />
        <div className="p-4">
          <p className="max-w-[72ch] text-sm text-ink-60">{t.compText}</p>
          <ol className="mt-3 grid gap-2 md:grid-cols-5" data-testid="levels-comp">
            {t.names.map((name, i) => (
              <li key={name} className={`rounded-lg border px-3 py-2.5 ${i === 2 ? 'border-nw-blue-25 bg-nw-blue-06' : 'border-line bg-white'}`}>
                <div className="flex items-center justify-between gap-2"><span className="text-lg font-semibold tnum text-nw-blue">{i + 1}</span>{i === 2 && <Tag tone="brand">{t.baseline}</Tag>}</div>
                <div className="text-sm font-semibold text-ink">{name}</div>
                <p className="mt-1 text-xs text-ink-60">{t.texts[i]}</p>
              </li>
            ))}
          </ol>
          <Link href="/wissen/kompetenzen" className={`${more} mt-3`}>{t.compLink}<Icon name="arrow-right" size={14} /></Link>
        </div>
      </Pane>

      <Pane className="mb-5">
        <PaneHeader title={t.rulesTitle} />
        <ol className="grid gap-3 p-4 md:grid-cols-3">
          {t.rules.map((r, i) => (
            <li key={r.title} className="flex gap-3">
              {badge(i + 1)}
              <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-ink">{r.title}</div><p className="mt-0.5 text-sm text-ink-60">{r.text}</p></div>
            </li>
          ))}
        </ol>
      </Pane>

      <div className="grid gap-5 lg:grid-cols-2">
        <Pane>
          <PaneHeader title={t.goalTitle} />
          <p className="px-4 pt-4 text-sm text-ink-60">{t.goalText}</p>
          <table className="mt-2 w-full text-sm" data-testid="levels-goals">
            <thead><tr className="border-b border-line"><th scope="col" className={th}>{t.colRange}</th><th scope="col" className={th}>{t.colLevel}</th><th scope="col" className={th}>{t.colMeaning}</th></tr></thead>
            <tbody>
              {[...LEVEL_RANGES].reverse().map((r) => (
                <tr key={r.level} className="border-b border-line last:border-0">
                  <th scope="row" className={`${td} text-left font-normal tnum text-ink`}>{all.gps.ranges[r.level - 1]}</th>
                  <td className={`${td} font-semibold tnum text-nw-blue`}>{r.level}</td>
                  <td className={`${td} text-ink`}>{all.gps.levelNames[r.level - 1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-line px-4 py-3"><Link href="/wissen/gps" className={more}>{t.goalLink}<Icon name="arrow-right" size={14} /></Link></div>
        </Pane>

        <Pane>
          <PaneHeader title={t.resultTitle} />
          <p className="px-4 pt-4 text-sm text-ink-60">{t.resultText}</p>
          <table className="mt-2 w-full text-sm" data-testid="levels-result">
            <thead><tr className="border-b border-line"><th scope="col" className={th}>{t.colGps}</th><th scope="col" className={th}>{t.colLevel}</th><th scope="col" className={th}>{t.colMeaning}</th></tr></thead>
            <tbody>
              {[...RESULT_BANDS].reverse().map((b) => (
                <tr key={b.level} className="border-b border-line last:border-0">
                  <th scope="row" className={`${td} text-left font-normal tnum text-ink`}>{t.range(fmt(b.level === 1 ? 1 : b.min), fmt(b.max))}</th>
                  <td className={`${td} font-semibold tnum text-nw-blue`}>{b.level}</td>
                  <td className={`${td} text-ink`}>{t.resultNames[b.level - 1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Pane>
      </div>
    </>
  )
}
