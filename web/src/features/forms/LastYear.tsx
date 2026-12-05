'use client'
import { useState, type ReactNode } from 'react'
import { useTexts } from '@/i18n'
import { Icon } from '@/ui/components/Icon'

// „Vorjahr“: zeigt direkt am Feld, was im Jahr davor an derselben Stelle stand. Nur zum Lesen, ruhig gesetzt,
// lange Texte zunächst gekürzt. Ohne Inhalt erscheint nichts.
export function LastYear({ label, text, children, testid }: { label: string; text?: unknown; children?: ReactNode; testid?: string }) {
  const t = useTexts().form.lastYear
  const [all, setAll] = useState(false)
  const value = String(text ?? '').trim()
  if (!value && !children) return null
  const long = value.length > 220 || value.split('\n').length > 3
  return (
    <div data-testid={testid || 'last-year'} className="mt-1.5 flex items-start gap-2 rounded-lg border border-line-2 bg-panel/70 px-3 py-2 text-sm text-ink-60">
      <Icon name="history" size={14} className="mt-0.5 shrink-0 text-nw-blue" />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-nw-blue">{label}</div>
        {value && <p className={`mt-0.5 whitespace-pre-wrap break-words text-ink ${long && !all ? 'max-h-[4.5em] overflow-hidden' : ''}`}>{value}</p>}
        {value && long && <button type="button" onClick={() => setAll((v) => !v)} className="mt-1 rounded-sm text-xs font-medium text-nw-blue underline-offset-2 hover:underline">{all ? t.less : t.more}</button>}
        {children}
      </div>
    </div>
  )
}
