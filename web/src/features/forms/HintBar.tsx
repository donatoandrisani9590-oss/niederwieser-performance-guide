'use client'
import { useState, type ReactNode } from 'react'
import type { HintState } from '@/domain/sectionHints'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { Toggle } from '@/ui/components/Field'
import { Icon } from '@/ui/components/Icon'
import { usePhone } from './parts'

// UX U14 und U20: die Leiste über dem Bogen, gleich in Beurteilung und Selbstreflexion. Oben der Satz zur Selbstreflexion,
// darunter ihr Knopf und die Schalter für alle Abschnitte. Am Handy steht nur eine Zeile, die Schalter klappen auf.
// Reine Anzeige: Nichts davon ändert den Bogen, nichts wird gespeichert, nichts steht im Druck.
export interface HintSwitch { key: string; label: string; state: HintState; onChange: (on: boolean) => void }

export function HintBar({ note, peek, switches }: { note?: ReactNode; peek?: { label: string; on: boolean; toggle: () => void }; switches: HintSwitch[] }) {
  const t = useTexts().form.lastYear
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const controls = !!peek || switches.length > 0
  if (!note && !controls) return null
  // Zusammengeklappt nur am Handy und nur, wenn es mehr als eine Sache zu zeigen gibt
  const fold = phone && switches.length + (peek ? 1 : 0) > 1
  const list = switches.map((s) => (
    <Toggle key={s.key} className="max-sm:min-h-11" checked={s.state === true} onChange={s.onChange}
      label={<>{s.label}{s.state === 'mixed' && <span className="text-ink-60"> ({t.partial})</span>}</>} />
  ))
  return (
    <div className="no-print mb-4 rounded-card border border-line bg-white px-3 py-2 shadow-card">
      {note && <p className="flex items-start gap-2 py-0.5 text-sm text-ink-60" data-testid="self-note"><Icon name="info" size={16} className="mt-0.5 shrink-0" /><span className="min-w-0">{note}</span></p>}
      {controls && (
        <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${note ? 'mt-2 border-t border-line-2 pt-2' : ''}`} data-testid="context-bar">
          {peek && <Button size="sm" icon="panel-right" aria-pressed={peek.on} onClick={peek.toggle}>{peek.label}</Button>}
          {fold
            ? <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} data-testid="hint-more" className="ml-auto inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-medium text-nw-blue">{t.showLabel.replace(/:$/, '')}<Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} /></button>
            : list}
          {fold && open && <div className="grid w-full gap-1">{list}</div>}
        </div>
      )}
    </div>
  )
}
