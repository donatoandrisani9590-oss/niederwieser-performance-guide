'use client'
import Link from 'next/link'
import { useHrData } from '@/data/hr'
import { managerRows, overdueLeaders } from '@/domain/hrView'
import { currentCycleYear } from '@/domain/placement'
import { useTexts } from '@/i18n'
import { Pane, PaneHeader } from '@/ui/components/Layout'
import { Icon } from '@/ui/components/Icon'

/** So viele Führungskräfte stehen auf der Startseite; der Rest steht mit einem Link „N weitere“ auf /hr. */
const SHOWN = 5

/**
 * Startseite für HR (U12): je Führungskraft, was in der laufenden Jahresrunde überfällig ist, als eigener Abschnitt unter
 * „Jetzt dran“ (nicht in dessen Liste, nicht im Rundgang). Nur Anzeige: dieselben Daten und dieselbe Rechnung wie „Stand
 * je Führungskraft“ auf /hr (managerRows, Voreinstellung laufendes Geschäftsjahr); erinnert wird weiter nur dort.
 * Die HR-Daten lädt allein diese Komponente, damit die übrige Startseite nicht auf sie wartet. Solange sie laden, bei
 * einem Fehler oder ohne Überfälliges (regulär von Juli bis November) steht hier nichts.
 */
export function StartHrOverdue({ uid }: { uid: string }) {
  const t = useTexts()
  const p = t.hr.process
  const { members, appraisals, users, loading, error } = useHrData(uid, true)
  if (loading || error) return null
  const year = currentCycleYear()
  const managers = managerRows(members, appraisals, users, year, p.unassigned)
  const rows = overdueLeaders(managers)
  if (rows.length === 0) return null
  // Zwei Konten mit demselben Namen: wie auf /hr steht die Adresse darunter
  const sameName = new Set(managers.map((r) => r.name).filter((n, i, list) => list.indexOf(n) !== i))
  const rest = rows.length - SHOWN
  return (
    <div className="mb-5" data-testid="start-hr-overdue">
      <Pane>
        <PaneHeader title={t.start.hrOverdue.title} hint={t.start.hrOverdue.hint(year)} />
        <ul>
          {rows.slice(0, SHOWN).map((r) => (
            <li key={r.uid || 'none'} className="border-b border-line last:border-0" data-testid="start-hr-overdue-row">
              <Link href="/hr#hr-stand" className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-nw-blue-06/60">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name="users" size={18} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{r.name}</span>
                  {sameName.has(r.name) && r.email && <span className="block break-all text-xs text-ink-60">{r.email}</span>}
                  <span className="block text-sm text-ink-60 sm:truncate">{r.overdue.map((o) => p.overdue.item(p.overdue.steps[o.step], o.names.length)).join(' · ')}</span>
                </span>
                <span className="hidden shrink-0 text-sm font-medium text-nw-blue sm:inline">{t.start.hrOverdue.open}</span>
                <Icon name="chevron-right" size={16} className="shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
        {rest > 0 && (
          <div className="border-t border-line px-4 py-2.5">
            <Link href="/hr#hr-stand" className="inline-flex min-h-8 items-center text-sm font-medium text-nw-blue underline-offset-2 hover:underline max-sm:min-h-11">{t.start.hrOverdue.more(rest)}</Link>
          </div>
        )}
      </Pane>
    </div>
  )
}
