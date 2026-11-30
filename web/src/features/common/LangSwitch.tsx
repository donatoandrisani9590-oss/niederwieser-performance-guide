'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { LANGS, setLang, useLang, useTexts } from '@/i18n'
import { Icon } from '@/ui/components/Icon'

// Sprachwahl: Flagge und Kürzel der aktuellen Sprache als Knopf; ein Klick klappt die drei Sprachen mit Flagge und
// ausgeschriebenem Namen auf. Wirkt sofort und bleibt für den nächsten Besuch gemerkt.
// Die Flaggen sind Bilddateien (public/flags), keine Farben des Designsystems.
const FLAG = { de: '/flags/de.svg', it: '/flags/it.svg', en: '/flags/gb.svg' } as const
const NATIVE = { de: 'Deutsch', it: 'Italiano', en: 'English' } as const
// eslint-disable-next-line @next/next/no-img-element -- winzige SVG-Flagge, keine Bildoptimierung nötig
const Flag = ({ lang }: { lang: keyof typeof FLAG }) => <img src={FLAG[lang]} alt="" width={20} height={14} className="h-3.5 w-5 shrink-0 rounded-[2px] border border-line object-cover" />

export function LangSwitch({ className }: { className?: string }) {
  const t = useTexts().lang
  const lang = useLang()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const outside = (e: MouseEvent) => { if (root.current && e.target instanceof Node && !root.current.contains(e.target)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); root.current?.querySelector('button')?.focus() } }
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', esc) }
  }, [open])
  const move = (e: React.KeyboardEvent, dir: 1 | -1) => {
    e.preventDefault()
    const items = [...(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') || [])]
    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    items[(at + dir + items.length) % items.length]?.focus()
  }

  return (
    <div ref={root} className={`relative inline-block ${className || ''}`} data-testid="lang-switch">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} aria-label={`${t.label}: ${NATIVE[lang]}`} title={t.label}
        onClick={() => setOpen((o) => !o)} onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true) } }}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-2 text-xs font-semibold text-ink transition-colors duration-150 hover:border-nw-blue-25 hover:text-nw-blue">
        <Flag lang={lang} /><span aria-hidden>{lang.toUpperCase()}</span><Icon name="chevron-down" size={14} className={`shrink-0 text-ink-60 transition-transform duration-150 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label={t.label} className="absolute right-0 z-50 mt-1 w-44 rounded-lg border border-line bg-white p-1 shadow-card"
          onKeyDown={(e) => { if (e.key === 'ArrowDown') move(e, 1); else if (e.key === 'ArrowUp') move(e, -1) }}>
          {LANGS.map((l) => (
            <button key={l} type="button" role="menuitemradio" aria-checked={l === lang} lang={l} autoFocus={l === lang}
              onClick={() => { setLang(l); setOpen(false); root.current?.querySelector('button')?.focus() }}
              className={`flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm transition-colors duration-150 hover:bg-nw-blue-06 ${l === lang ? 'font-semibold text-nw-blue' : 'text-ink'}`}>
              <Flag lang={l} /><span className="flex-1">{NATIVE[l]}</span>{l === lang && <Icon name="check" size={14} className="shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
