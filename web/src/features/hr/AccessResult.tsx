'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { accessMailText, type MailLang } from '@/domain/accessMail'
import { useLang, useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { Segmented } from '@/ui/components/Tabs'

// Ergebnis eines Startpassworts (Initialpasswort oder neues Passwort durch HR): das Passwort einmalig zum Kopieren und ein
// fertiger Mail-Text in der Sprache der Person. Nichts davon wird gespeichert.
export function AccessResult({ email, name, password, created, note }: { email: string; name: string; password: string; created: boolean; note: string }) {
  const h = useTexts().hr.users.initialPw
  const [lang, setLang] = useState<MailLang>(useLang())
  const [copied, setCopied] = useState<'pw' | 'mail' | null>(null)
  const url = typeof window === 'undefined' ? '' : window.location.origin
  const mail = accessMailText(lang, { name, email, password, url, created })
  const text = `${mail.subject}\n\n${mail.body}`
  const copy = (value: string, what: 'pw' | 'mail') => { void navigator.clipboard?.writeText(value).then(() => setCopied(what)).catch(() => {}) }
  // Beim Erscheinen steht der Fokus auf „Kopieren“: Der Knopf, der das Ergebnis ausgelöst hat, ist dann weg, und ohne
  // dies landete der Fokus auf der Seite (Tastatur, Screenreader; Prüfung 07.12.2026)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { root.current?.querySelector<HTMLButtonElement>('button')?.focus() }, [])
  // Der Screenreader liest mit dem Knopf auch Bestätigung und Passwort vor, nicht nur „Kopieren“ (Prüfung 07.12.2026)
  const id = useId()
  return (
    <div data-testid="initial-result" ref={root}>
      <p id={`${id}-note`} className="text-sm text-ink">{note}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="tnum rounded-lg border border-line bg-nw-blue-06 px-3 py-2 text-base font-semibold text-ink" id={`${id}-pw`} data-testid="initial-password">{password}</code>
        <Button size="sm" icon="copy" aria-describedby={`${id}-note ${id}-pw`} onClick={() => copy(password, 'pw')}>{copied === 'pw' ? h.copied : h.copy}</Button>
      </div>
      <p className="mt-3 text-sm text-ink-60">{h.once}</p>
      <div className="mt-4 border-t border-line pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-nw-blue">{h.mailTitle}</h3>
          <Segmented size="sm" ariaLabel={h.mailLang} value={lang} onChange={(v) => { setLang(v); setCopied(null) }} options={(['de', 'it', 'en'] as const).map((k) => ({ value: k, label: h.langs[k] }))} />
        </div>
        <textarea readOnly rows={10} aria-label={h.mailTitle} data-testid="access-mail" className="dlg-input mt-2 w-full font-sans text-sm" value={text} />
        <div className="mt-2 flex justify-end"><Button size="sm" icon="copy" onClick={() => copy(text, 'mail')}>{copied === 'mail' ? h.mailCopied : h.mailCopy}</Button></div>
      </div>
    </div>
  )
}
