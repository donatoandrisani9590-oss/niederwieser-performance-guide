'use client'
import { dueInfo } from '@/domain/hrView'
import { currentCycleYear } from '@/domain/placement'
import type { NextStep } from '@/domain/teamView'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'

// Frist zum nächsten Schritt (U07), gleich in „Jetzt dran“ und unter Mein Team. Aus dem vorhandenen Chip gebaut, kein
// neues Grundelement. Das Datum steht immer sichtbar im Text, damit es auch mit Tastatur, am Handy und im
// Vorleseprogramm ankommt. Das Warnsymbol unterscheidet „überfällig“ vom Chip „Entwurf“ (gleicher Ton, Stift-Symbol).
// Nur im laufenden Geschäftsjahr: In Vorjahren stünde sonst „seit 400 Tagen überfällig“.
// Selbstreflexion (U07b): Frist aus dem eingetragenen Gesprächstermin (`scheduledAt`), erst ab 2 Tage davor, siehe
// dueInfo. `who` nennt in einer Gruppe mit mehreren Personen, zu wem die gezeigte Frist gehört.

/** Bis zu so vielen Tagen vor der Frist zählt die Zeile die Tage mit; weiter entfernte Fristen zeigen nur das Datum. */
const COUNT_FROM = 14
// Fristen sind reine Kalendertage (JJJJ-MM-TT): lokal aus den Datumsteilen formatiert, wie in der HR-Übersicht
const dueDay = (isoDay: string) => { const [y, m, d] = isoDay.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }

export function DueNote({ step, year, scheduledAt, who, className }: { step: NextStep; year: string; scheduledAt?: string | null; who?: string; className?: string }) {
  const t = useTexts().due
  const info = year === currentCycleYear() ? dueInfo(step, year, new Date(), scheduledAt) : null
  if (!info) return null
  const label = who ? t.sinceFor(dueDay(info.due), who) : t.since(dueDay(info.due))
  // font-normal: In den Karten steht die Zeile in einem dd mit font-medium
  const cls = `text-xs font-normal text-ink-60 ${className ?? ''}`
  if (info.overdue) {
    return (
      <span data-testid="due-note" className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${cls}`}>
        <span>{label}</span>
        <Chip tone="warn" icon="alert-triangle">{t.overdue(info.days)}</Chip>
      </span>
    )
  }
  return <span data-testid="due-note" className={`block ${cls}`}>{label}{info.days <= COUNT_FROM && ` · ${info.days === 0 ? t.today : t.left(info.days)}`}</span>
}
