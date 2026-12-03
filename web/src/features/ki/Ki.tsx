'use client'
// KI-Assistent: ein ruhiger Einstieg je Ort statt vieler Knöpfe.
//  - Textfeld: kleines Symbol oben rechts am Feld, sichtbar erst beim Hineinklicken oder Überfahren.
//  - Ziel: kleines Symbol neben dem Papierkorb (SMART-Prüfung).
//  - Bogen und überall sonst: ein Fenster „KI-Assistent“ (Fragen; in der Beurteilung zusätzlich der Gesprächsleitfaden).
// Die KI speichert nichts und setzt nichts. Jede Übernahme ist ein eigener Klick; der Vorschlag steht getrennt vom
// eigenen Text. Sichtbar nur, wenn der Server dieses Konto zulässt (Schalter, Pilotliste).
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { askKi, KI_MAX, useKiAllowed, type KiAnswer, type KiMode } from '@/data/ki'
import { useAuth } from '@/features/auth/auth'
import { useLang, useTexts } from '@/i18n'
import type { Texts } from '@/i18n/de'
import { Button } from '@/ui/components/Button'
import { Toggle } from '@/ui/components/Field'
import { Icon } from '@/ui/components/Icon'
import { Modal } from '@/ui/components/Modal'
import { Segmented } from '@/ui/components/Tabs'
import { useUiStore } from '@/state/uiStore'

type Tab = 'ask' | 'coach'
type FormHooks = { context: () => string; coach: (() => string) | null }
/** Zustand des Fensters. Der geöffnete Bogen meldet sich hier an (Stand als Text, Namen zum Ersetzen). */
const usePanel = create<{ open: boolean; tab: Tab; form: FormHooks | null; names: string[]; show: (tab?: Tab) => void; hide: () => void; setForm: (form: FormHooks | null) => void; setNames: (names: string[]) => void }>((set) => ({
  open: false, tab: 'ask', form: null, names: [],
  show: (tab = 'ask') => set({ open: true, tab }), hide: () => set({ open: false }),
  setForm: (form) => set({ form }), setNames: (names) => set({ names }),
}))

const Ctx = createContext<{ on: boolean; copilot: boolean; names: string[] }>({ on: false, copilot: false, names: [] })

/** Umschließt einen Bogen. names: Namen aus dem Bogen, die der Server vor dem Aufruf durch Platzhalter ersetzt. */
export function KiProvider({ names, copilot = false, off = false, children }: { names: (string | undefined | null)[]; copilot?: boolean; off?: boolean; children: ReactNode }) {
  const { user } = useAuth()
  const on = useKiAllowed(off ? undefined : user?.uid)
  const key = names.map((n) => String(n || '').trim()).filter((n) => n.length >= 3).slice(0, 10).join('\n')
  const value = useMemo(() => ({ on, copilot: on && copilot, names: key ? key.split('\n') : [] }), [on, copilot, key])
  const setNames = usePanel((s) => s.setNames)
  useEffect(() => { setNames(key ? key.split('\n') : []); return () => setNames([]) }, [key, setNames])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Der Bogen meldet seinen Stand an: Das Fenster kann ihn mitsenden und (mit withCoach) den Gesprächsleitfaden anbieten. */
export function useKiForm(build: () => string, withCoach = false) {
  const { copilot } = useContext(Ctx)
  const latest = useRef(build)
  useEffect(() => { latest.current = build })
  const setForm = usePanel((s) => s.setForm)
  useEffect(() => {
    if (!copilot) return
    setForm({ context: () => latest.current(), coach: withCoach ? () => latest.current() : null })
    return () => setForm(null)
  }, [copilot, withCoach, setForm])
}

const errorText = (code: string, t: Texts['ki']['errors']) =>
  code === 'nw/ki-limit' ? t.limit : code === 'nw/ki-too-long' ? t.tooLong : code === 'nw/ki-refused' ? t.refused
    : code === 'nw/ki-not-ready' ? t.notReady : code === 'nw/ki-not-in-pilot' || code === 'nw/ki-not-allowed' || code === 'nw/not-found' ? t.notAllowed : t.failed

function useAsk(mode: KiMode) {
  const t = useTexts().ki
  const lang = useLang()
  const inForm = useContext(Ctx).names
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState<KiAnswer | null>(null)
  const [error, setError] = useState('')
  async function run(text: string, context = '') {
    if (busy) return
    if (text.length + context.length > KI_MAX[mode]) { setError(t.errors.tooLong); return }
    setBusy(true); setError(''); setAnswer(null)
    const names = inForm.length > 0 ? inForm : usePanel.getState().names
    try { setAnswer(await askKi({ mode, text, context, names, lang })) } catch (err) { setError(errorText(String((err as { code?: string }).code || ''), t.errors)) } finally { setBusy(false) }
  }
  return { busy, answer, error, run, reset: () => { setAnswer(null); setError('') } }
}

/** Antwort der KI als Text: Überschriften und Aufzählungen schlicht gesetzt, nie als HTML ausgeführt. */
function KiText({ text }: { text: string }) {
  return (
    <div className="space-y-1.5 text-sm text-ink" data-testid="ki-text">
      {text.split('\n').map((raw, i) => {
        const line = raw.trim()
        if (!line) return null
        const head = /^#{1,6}\s+(.*)$/.exec(line) || /^\*\*(.+?)\*\*:?$/.exec(line)
        if (head) return <h3 key={i} className="pt-2 text-sm font-semibold text-nw-blue first:pt-0">{head[1].replace(/\*\*/g, '')}</h3>
        const bullet = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line)
        const body = (bullet ? bullet[1] : line).replace(/\*\*/g, '')
        return bullet ? <p key={i} className="flex gap-2"><span aria-hidden className="text-ink-60">•</span><span className="min-w-0">{body}</span></p> : <p key={i}>{body}</p>
      })}
    </div>
  )
}

function Note({ truncated }: { truncated?: boolean }) {
  const t = useTexts().ki
  return <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-60" data-testid="ki-note"><Icon name="sparkles" size={12} className="mt-0.5 shrink-0" /><span>{truncated ? `${t.truncated} ` : ''}{t.note}</span></p>
}
const Failure = ({ text }: { text: string }) => (text ? <p role="alert" data-testid="ki-error" className="mt-1.5 text-xs text-danger">{text}</p> : null)
const Card = ({ label, testid, children }: { label: string; testid: string; children: ReactNode }) => (
  <div role="region" aria-label={label} data-testid={testid} className="animate-fade-in mt-2 rounded-lg border border-nw-blue-25 bg-nw-blue-06 p-3">
    <div className="eyebrow mb-1">{label}</div>
    {children}
  </div>
)

/** Kleines Symbol am Rand eines Feldes oder einer Zeile. Ruhig: erscheint erst mit Fokus oder Zeiger im Feld. */
function Spark({ label, busy, quiet, onClick, className, testid }: { label: string; busy: boolean; quiet?: boolean; onClick: () => void; className: string; testid: string }) {
  return (
    <button type="button" aria-label={label} title={label} aria-busy={busy || undefined} disabled={busy} onClick={onClick} data-testid={testid}
      className={`no-print absolute grid h-6 w-6 place-items-center rounded-md text-nw-blue transition-[opacity,background-color] duration-150 hover:bg-nw-blue-06 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-nw-blue disabled:cursor-wait ${busy || !quiet ? 'opacity-100' : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'} ${className}`}>
      <Icon name="sparkles" size={14} className={busy ? 'animate-pulse motion-reduce:animate-none' : undefined} />
    </button>
  )
}

/**
 * Schreibhilfe an einem Textfeld. Das Symbol sitzt oben rechts am Feld (die Hülle des Feldes braucht „group relative“)
 * und erscheint erst, wenn etwas im Feld steht, das sich überarbeiten lässt. Der Vorschlag steht unter dem Feld.
 */
export function KiWrite({ value, onApply }: { value: string; onApply: (text: string) => void }) {
  const t = useTexts().ki
  const { on } = useContext(Ctx)
  const { busy, answer, error, run, reset } = useAsk('write')
  if (!on) return null
  return (
    <>
      {value.trim().length >= 20 && !answer && <Spark quiet testid="ki-write" label={busy ? t.write.busy : t.write.button} busy={busy} onClick={() => run(value)} className="-top-1 right-0" />}
      <Failure text={error} />
      {answer && (
        <Card label={t.write.title} testid="ki-suggestion">
          <p className="whitespace-pre-wrap text-sm text-ink" data-testid="ki-suggestion-text">{answer.text}</p>
          <Note truncated={answer.truncated} />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="primary" onClick={() => { onApply(answer.text); reset(); useUiStore.getState().showToast(t.write.applied, 'success') }}>{t.write.apply}</Button>
            <Button size="sm" variant="ghost" onClick={reset}>{t.write.discard}</Button>
          </div>
        </Card>
      )}
    </>
  )
}

/** SMART-Prüfung eines Ziels: Symbol neben dem Papierkorb der Ziel-Zeile (die Zeile braucht „relative“), Rückfragen darunter. */
export function KiSmart({ n, goal }: { n: number; goal: { name?: unknown; target?: unknown; weight?: unknown } }) {
  const t = useTexts().ki
  const { copilot } = useContext(Ctx)
  const { busy, answer, error, run, reset } = useAsk('copilot')
  const name = String(goal.name || '').trim(), target = String(goal.target || '').trim()
  if (!copilot || !name) return null
  return (
    <div data-testid={`ki-smart-${n - 1}`}>
      {!answer && <Spark testid="ki-smart" label={busy ? t.copilot.busy : t.copilot.smartFor(n)} busy={busy} className="right-12 top-3.5"
        onClick={() => run(`${t.copilot.smartQ}\n\n${t.copilot.goal}: ${name}\n${t.copilot.target}: ${target || '-'}\n${t.copilot.weight}: ${String(goal.weight ?? '') || '-'} %`)} />}
      <Failure text={error} />
      {answer && (
        <Card label={t.copilot.smartTitle(n)} testid="ki-smart-answer">
          <KiText text={answer.text} />
          <Note truncated={answer.truncated} />
          <div className="mt-2"><Button size="sm" variant="ghost" onClick={reset}>{t.close}</Button></div>
        </Card>
      )}
    </div>
  )
}

/** Der eine Knopf im Kopf eines Bogens. */
export function KiOpen() {
  const t = useTexts().ki
  const { copilot } = useContext(Ctx)
  const show = usePanel((s) => s.show)
  if (!copilot) return null
  return <Button size="sm" icon="sparkles" className="no-print" onClick={() => show('ask')} data-testid="ki-open">{t.title}</Button>
}

/** Eintrag in der Seitenleiste: derselbe Assistent von jeder Seite aus. */
export function KiNavEntry({ onOpen }: { onOpen?: () => void }) {
  const t = useTexts().ki
  const { user } = useAuth()
  const on = useKiAllowed(user?.uid)
  const show = usePanel((s) => s.show)
  if (!on) return null
  return (
    <button type="button" data-testid="ki-nav" onClick={() => { onOpen?.(); show('ask') }}
      className="mt-2 flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-ink-60 transition-colors duration-150 hover:bg-nw-blue-06 hover:text-nw-blue">
      <Icon name="sparkles" size={16} className="shrink-0" />{t.title}
    </button>
  )
}

function AskTab({ form }: { form: FormHooks | null }) {
  const t = useTexts().ki
  const id = useId()
  const [question, setQuestion] = useState('')
  const [withForm, setWithForm] = useState(true)
  const { busy, answer, error, run } = useAsk('copilot')
  const ask = (q: string) => { const text = q.trim(); if (text) run(text, form && withForm ? form.context().slice(0, Math.max(0, KI_MAX.copilot - text.length - 50)) : '') }
  return (
    <div data-testid="ki-copilot">
      <label htmlFor={id} className="dlg-label">{t.copilot.label}</label>
      <textarea id={id} rows={3} maxLength={1500} value={question} onChange={(e) => setQuestion(e.target.value)} className="dlg-input w-full" />
      {!answer && !busy && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(form ? t.copilot.examplesForm : t.copilot.examples).map((q) => <button key={q} type="button" onClick={() => { setQuestion(q); ask(q) }} className="rounded-full border border-line bg-white px-2.5 py-1 text-left text-xs text-ink-60 transition-colors duration-150 hover:border-nw-blue-25 hover:text-nw-blue">{q}</button>)}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {form ? <Toggle className="min-w-0 flex-1" checked={withForm} onChange={setWithForm} label={t.copilot.withForm} /> : <span />}
        <Button variant="primary" loading={busy} disabled={busy || !question.trim()} onClick={() => ask(question)}>{busy ? t.copilot.busy : t.copilot.ask}</Button>
      </div>
      <Failure text={error} />
      {answer && <div aria-live="polite"><Card label={t.copilot.answer} testid="ki-copilot-answer"><KiText text={answer.text} /><Note truncated={answer.truncated} /></Card></div>}
    </div>
  )
}

function CoachTab({ build }: { build: () => string }) {
  const t = useTexts().ki
  const [thin, setThin] = useState(false)
  const { busy, answer, error, run } = useAsk('coach')
  const start = () => { const text = build(); if (text.replace(/\s+/g, ' ').length < 200) { setThin(true); return } setThin(false); run(text.slice(0, KI_MAX.coach)) }
  const copy = async () => { try { await navigator.clipboard.writeText(answer?.text || ''); useUiStore.getState().showToast(t.coach.copied, 'success') } catch { useUiStore.getState().showToast(t.errors.failed, 'error') } }
  return (
    <div data-testid="ki-coach">
      {!answer && <p className="text-sm text-ink">{busy ? t.coach.busy : t.coach.lead}</p>}
      {thin && <p role="alert" data-testid="ki-coach-thin" className="mt-2 text-sm text-danger">{t.coach.empty}</p>}
      <Failure text={error} />
      {answer && <div aria-live="polite"><Card label={t.coach.title} testid="ki-coach-answer"><KiText text={answer.text} /><Note truncated={answer.truncated} /></Card></div>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {answer && <Button icon="copy" onClick={copy}>{t.coach.copy}</Button>}
        <Button variant={answer ? 'secondary' : 'primary'} loading={busy} disabled={busy} onClick={start} data-testid="ki-coach-start">{answer ? t.coach.again : t.coach.start}</Button>
      </div>
    </div>
  )
}

/** Das eine Fenster des Assistenten. Liegt einmal in der Hülle der App. */
export function KiPanel() {
  const t = useTexts().ki
  const { user } = useAuth()
  const on = useKiAllowed(user?.uid)
  const { open, tab, form, show, hide } = usePanel()
  if (!on || !open) return null
  const current: Tab = tab === 'coach' && form?.coach ? 'coach' : 'ask'
  return (
    <Modal title={t.title} subtitle={form ? t.leadForm : t.lead} size="lg" onClose={hide}>
      {form?.coach && <Segmented size="sm" className="mb-4" ariaLabel={t.tabs.label} value={current} onChange={(v) => show(v)} options={[{ value: 'ask', label: t.tabs.ask }, { value: 'coach', label: t.tabs.coach }]} />}
      {/* beide Bereiche bleiben erhalten, solange das Fenster offen ist: Ein Wechsel verwirft keine Antwort */}
      <div className={current === 'ask' ? undefined : 'hidden'}><AskTab form={form} /></div>
      {form?.coach && <div className={current === 'coach' ? undefined : 'hidden'}><CoachTab build={form.coach} /></div>}
      <p className="mt-4 border-t border-line pt-3 text-xs text-ink-60">{t.privacy}</p>
    </Modal>
  )
}
