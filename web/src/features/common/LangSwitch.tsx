'use client'
import { LANGS, setLang, useLang, useTexts } from '@/i18n'
import { Segmented } from '@/ui/components/Tabs'

// Sprachwahl: Deutsch, Italienisch, Englisch. Wirkt sofort und bleibt für den nächsten Besuch gemerkt.
export function LangSwitch({ className }: { className?: string }) {
  const t = useTexts().lang
  const lang = useLang()
  return <Segmented size="sm" ariaLabel={t.label} value={lang} onChange={setLang} className={className} options={LANGS.map((l) => ({ value: l, label: l.toUpperCase(), title: t.names[l] }))} />
}
