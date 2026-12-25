'use client'
import { DropdownMenu } from 'radix-ui'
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
  // Menü auf Radix: Pfeiltasten, Anfangsbuchstabe, Esc, Fokus-Rückgabe und Ausrichtung am Bildrand kommen von dort
  return (
    <div className={`relative inline-block ${className || ''}`} data-testid="lang-switch">
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <button type="button" aria-label={`${t.label}: ${NATIVE[lang]}`} title={t.label}
            className="group inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-2 text-xs font-semibold text-ink transition-colors duration-150 hover:border-nw-blue-25 hover:text-nw-blue">
            <Flag lang={lang} /><span aria-hidden>{lang.toUpperCase()}</span><Icon name="chevron-down" size={14} className="shrink-0 text-ink-60 transition-transform duration-150 group-data-[state=open]:rotate-180 motion-reduce:transition-none" />
          </button>
        </DropdownMenu.Trigger>
        {/* ohne Portal: Das Menü gehört im Baum zur Sprachwahl */}
        <DropdownMenu.Content align="end" sideOffset={4} collisionPadding={8} aria-label={t.label} className="z-50 w-44 animate-fade-in rounded-lg border border-line bg-white p-1 shadow-float">
          <DropdownMenu.RadioGroup value={lang} onValueChange={(l) => setLang(l as (typeof LANGS)[number])}>
            {LANGS.map((l) => (
              <DropdownMenu.RadioItem key={l} value={l} lang={l}
                className={`flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-md px-2 text-left text-sm outline-none transition-colors duration-150 data-[highlighted]:bg-nw-blue-06 ${l === lang ? 'font-semibold text-nw-blue' : 'text-ink'}`}>
                <Flag lang={l} /><span className="flex-1">{NATIVE[l]}</span>{l === lang && <Icon name="check" size={14} className="shrink-0" />}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </div>
  )
}
