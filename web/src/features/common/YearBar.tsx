'use client'
import { yearRange, yearWindow } from '@/domain/placement'
import { useTexts } from '@/i18n'
import { Icon } from '@/ui/components/Icon'

// Geschäftsjahr-Leiste: zeigt deutlich, welches Jahr gerade zu sehen ist, und wechselt es mit einem Klick oder den
// Pfeilen. Die Jahre laufen lückenlos bis zum laufenden Jahr; jedes neue Jahr kommt von selbst dazu.
export function YearBar({ years, value, current, onChange, hint, testid = 'year-bar', allLabel }: {
  years: string[]; value: string; current: string; onChange: (year: string) => void; hint?: string; testid?: string
  /** Zusätzlicher Knopf für „alle Jahre“ (Wert 'all'), wo eine Übersicht über alle Jahre sinnvoll ist */
  allLabel?: string
}) {
  const t = useTexts().yearBar
  const range = yearRange(years, current)
  const isAll = value === 'all'
  const shown = yearWindow(range, isAll ? current : value)
  const at = range.indexOf(value)
  const arrow = 'grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-white text-ink-60 transition-colors duration-150 hover:border-nw-blue-25 hover:text-nw-blue disabled:cursor-not-allowed disabled:opacity-40'
  return (
    <div data-testid={testid} className="no-print mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card border border-nw-blue-25 bg-white px-4 py-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-nw-blue"><Icon name="calendar" size={18} className="shrink-0" /><span id={`${testid}-label`}>{t.label}</span></div>
      <div role="group" aria-labelledby={`${testid}-label`} className="flex items-center gap-1.5">
        {allLabel && <button type="button" aria-pressed={isAll} onClick={() => onChange('all')} className={`h-9 rounded-lg border px-3 text-sm font-semibold transition-colors duration-150 ${isAll ? 'border-nw-blue bg-nw-blue text-white' : 'border-line bg-white text-ink hover:border-nw-blue-25 hover:text-nw-blue'}`}>{allLabel}</button>}
        <button type="button" className={arrow} aria-label={t.prev} title={t.prev} disabled={at <= 0} onClick={() => onChange(range[at - 1])}><Icon name="chevron-left" size={16} /></button>
        {shown.map((y) => {
          const on = y === value
          return (
            <button key={y} type="button" aria-pressed={on} aria-current={y === current ? 'date' : undefined} onClick={() => onChange(y)}
              className={`relative h-9 min-w-[64px] rounded-lg border px-3 text-base font-semibold tnum transition-colors duration-150 ${on ? 'border-nw-blue bg-nw-blue text-white' : 'border-line bg-white text-ink hover:border-nw-blue-25 hover:text-nw-blue'}`}>
              {y}{y === current && <span aria-hidden className={`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white ${on ? 'bg-nw-green' : 'bg-nw-blue'}`} />}
            </button>
          )
        })}
        <button type="button" className={arrow} aria-label={t.next} title={t.next} disabled={at < 0 || at >= range.length - 1} onClick={() => onChange(range[at + 1])}><Icon name="chevron-right" size={16} /></button>
      </div>
      <p className="min-w-0 flex-1 basis-64 text-sm text-ink-60" data-testid={`${testid}-hint`}>
        {!isAll && <span className="font-medium text-ink">{value === current ? t.isCurrent(value) : Number(value) < Number(current) ? t.isPast(value) : t.isNext(value)} </span>}{hint || ''}
      </p>
    </div>
  )
}
