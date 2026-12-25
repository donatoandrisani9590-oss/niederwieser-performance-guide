'use client'
import { useState, useSyncExternalStore } from 'react'
import { useTexts } from '@/i18n'
import { Icon } from '@/ui/components/Icon'

// Der Ablauf im Jahr als Leiste. Erklärt den Prozess ohne Fließtext und zeigt, wo wir heute stehen.
// Welcher Schritt „jetzt“ ist, hängt nur vom Monat ab (Richtwert, keine Fristen).
const STEP_BY_MONTH = [3, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 3]

export function YearCycle({ compact = false }: { /** am Handy nur den aktuellen Schritt zeigen, der Rest klappt auf */ compact?: boolean }) {
  const t = useTexts()
  const [all, setAll] = useState(false)
  // Erst im Browser: beim Vorab-Rendern auf dem Server gibt es kein „heute“
  const inBrowser = useSyncExternalStore(() => () => {}, () => true, () => false)
  const now = inBrowser ? STEP_BY_MONTH[new Date().getMonth()] : null

  const fold = compact && !all && now !== null
  return (
    <>
    <ol className="grid gap-2 md:grid-cols-5" data-testid="year-cycle">
      {t.cycle.steps.map((s, i) => {
        const on = now === i
        return (
          <li key={s.key} aria-current={on ? 'step' : undefined}
            className={`${fold && !on ? 'hidden md:block ' : ''}relative rounded-card border px-3.5 py-3 transition-colors duration-300 ${on ? 'border-nw-blue-25 bg-nw-blue-06' : 'border-line bg-white'}`}>
            <div className="flex items-center gap-2">
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold tnum ${on ? 'bg-nw-blue text-white' : 'bg-nw-grey-40 text-ink-60'}`}>{i + 1}</span>
              <span className="text-sm font-semibold text-nw-blue">{s.title}</span>
            </div>
            <div className="mt-1.5 text-xs font-medium text-ink-60">{s.when}</div>
            <p className="mt-1 text-xs text-ink-60">{s.text}</p>
            {on && <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-nw-blue"><Icon name="map-pin" size={12} />{t.start.cycleNow}</div>}
          </li>
        )
      })}
    </ol>
    {compact && now !== null && <button type="button" data-testid="cycle-all" aria-expanded={all} onClick={() => setAll(!all)} className="mt-2 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-nw-blue md:hidden"><Icon name={all ? 'chevron-up' : 'chevron-down'} size={14} />{all ? t.start.cycleLess : t.start.cycleAll}</button>}
    </>
  )
}
