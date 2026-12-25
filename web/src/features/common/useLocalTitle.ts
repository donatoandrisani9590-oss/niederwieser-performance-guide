'use client'
import { useEffect } from 'react'
import { useLang, useTexts } from '@/i18n'

// Titel im Browser-Reiter in der gewählten Sprache, für Seiten außerhalb der Hülle (z. B. die Anmeldung).
// Deutsch liefert bereits der Server aus; das Framework setzt seinen Titel nach einem Wechsel erneut, deshalb wird nachgezogen.
export function useLocalTitle(label: string) {
  const lang = useLang()
  const t = useTexts()
  useEffect(() => {
    if (lang === 'de' || !label) return
    const wanted = `${label} · ${t.app.name} · ${t.app.company}`
    const apply = () => { if (document.title !== wanted) document.title = wanted }
    apply()
    const watch = new MutationObserver(apply)
    watch.observe(document.head, { childList: true, subtree: true, characterData: true })
    return () => watch.disconnect()
  }, [lang, label, t])
}
