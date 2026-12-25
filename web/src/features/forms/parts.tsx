'use client'
import { smartTips } from '@/domain/smart'
import { locale } from '@/i18n'
import { createContext, useCallback, useContext, useEffect, useId, useState, useSyncExternalStore, type ReactNode, useLayoutEffect, useRef } from 'react'
import { create } from 'zustand'
import { Segmented } from '@/ui/components/Tabs'
import { useRouter } from 'next/navigation'
import { achievementToLevel } from '@/domain/gps'
import type { CompletionCheck, Goal } from '@/domain/documents'
import { useTexts } from '@/i18n'
import { wlbQuestion } from '@/domain/wlb'
import { draftOnKey, saveKeyAction } from '@/domain/saveShortcut'
import { saveWhenIdle } from '@/domain/leaveSave'
import type { Texts } from '@/i18n/de'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { Icon } from '@/ui/components/Icon'
import { EmptyState, Pane } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { Menu, type MenuItem } from '@/ui/components/Menu'
import { useIsMac } from '@/ui/components/shortcut'
import { useFormGuard } from './guard'
import { useUiStore } from '@/state/uiStore'
import { useTeamHref } from '@/state/teamNav'
import { KiSmart, KiWrite } from '@/features/ki/Ki'

// Bausteine der Bögen: Abschnitt, Felder, Ziel-Zeilen mit Gewichts-Leiste, Fußleiste, Nachfragen.

// Geführter Ablauf: Wer mag, füllt den Bogen Schritt für Schritt aus (ein Abschnitt je Bildschirm) statt auf einer
// langen Seite. Die Wahl bleibt gemerkt (Browser-Schlüssel nw_web_form_mode, nur in der neuen App). Alle Abschnitte
// bleiben dabei im Bogen: Es geht nichts verloren, gespeichert und geprüft wird immer der ganze Bogen.
type FlowMode = 'all' | 'steps'
const MODE_KEY = 'nw_web_form_mode'
// Am Handy ist „Schritt für Schritt“ die Vorgabe (ein Abschnitt je Bildschirm), solange niemand selbst gewählt hat
const readMode = (): FlowMode => {
  try {
    if (typeof window === 'undefined') return 'all'
    const kept = window.localStorage.getItem(MODE_KEY)
    if (kept === 'steps' || kept === 'all') return kept
    return window.matchMedia('(max-width: 639px)').matches ? 'steps' : 'all'
  } catch { return 'all' }
}
// open: welche Abschnitte laut den vorhandenen Prüfungen des Bogens noch offen sind (U16). Flüchtige Anzeige wie die
// Titel; nichts davon wird gespeichert.
const useFlowMode = create<{ mode: FlowMode; step: number; count: number; titles: string[]; open: boolean[]; setMode: (mode: FlowMode) => void; setStep: (step: number) => void; setCount: (count: number) => void; setTitles: (titles: string[]) => void; setOpen: (open: boolean[]) => void }>((set) => ({
  mode: readMode(), step: 1, count: 0, titles: [], open: [],
  setMode: (mode) => { try { window.localStorage.setItem(MODE_KEY, mode) } catch { /* ohne Speicher gilt die Wahl bis zum Neuladen */ } set({ mode }) },
  setStep: (step) => set({ step }), setCount: (count) => set({ count }), setTitles: (titles) => set({ titles }), setOpen: (open) => set({ open }),
}))
/** Markierung „noch offen“ hinter einem Abschnittstitel: Punkt fürs Auge, Text für Vorleser (bewusst kein Live-Bereich). */
function OpenMark({ label, onDark }: { label: string; onDark?: boolean }) {
  return <><span aria-hidden data-testid="open-mark" className={`h-2 w-2 shrink-0 rounded-full ${onDark ? 'bg-warn-bg' : 'bg-warn'}`} /><span className="sr-only"> ({label})</span></>
}
// gaps (UX U15): je Abschnitt ein Satz, was noch fehlt, oder null. Dieselben Sätze wie im Dialog beim Abschließen.
const FlowContext = createContext<{ mode: FlowMode; current: number; gaps: readonly (string | null | undefined)[] } | null>(null)
const NO_GAPS: readonly string[] = []
/** Lesemodus eines Bogens (abgeschlossene Beurteilung vor „Bearbeiten“): Felder zeigen, aber nichts ändern. */
export const ReadOnlyContext = createContext(false)
export const useReadOnly = () => useContext(ReadOnlyContext)

// Handy: schmaler als 640 px. Dort bekommt der Bogen einen eigenen Kopf und eine Fußleiste mit einer Hauptaktion.
const PHONE = '(max-width: 639px)'
const subscribePhone = (cb: () => void) => { const m = window.matchMedia(PHONE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }
export const usePhone = () => useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE).matches, () => false)
const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
/** UX U2: Überschrift eines Abschnitts fokussieren, ohne dass der Browser selbst rollt. */
const focusHeading = (sec: HTMLElement) => sec.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
/** UX U2: Wie weit feste Leisten oben die Seite verdecken (Kopfzeile am Handy und Tablet, Kopf des Ablaufs am Handy). */
function coveredTop() {
  let cover = 0
  for (const el of document.querySelectorAll<HTMLElement>('header, #step-flow')) {
    const css = getComputedStyle(el)
    if ((css.position === 'sticky' || css.position === 'fixed') && el.offsetHeight) cover = Math.max(cover, (parseFloat(css.top) || 0) + el.offsetHeight)
  }
  return cover
}
/**
 * UX U2: Nach einem Schrittwechsel beginnt der neue Schritt oben. Gerollt wird erst im nächsten Bild, wenn der neue
 * Abschnitt gezeichnet ist (vorher stimmen die Maße nicht), und so, dass sein Kopf nicht unter den festen Leisten liegt.
 * Ist der Kopf des Ablaufs nicht fest (Rechner, Tablet), bleibt er mit Schritten und Zähler im Blick, solange der
 * Abschnittskopf dann noch im oberen Drittel steht. Danach steht der Fokus auf der Überschrift. Reduzierte Bewegung:
 * ohne weiches Rollen.
 */
function showStep(n: number) {
  requestAnimationFrame(() => {
    const sec = document.getElementById(`flow-sec-${n}`)
    if (!sec) return
    const gap = 16, cover = coveredTop(), top = sec.getBoundingClientRect().top
    let by = top - cover - gap
    const bar = document.getElementById('step-flow')
    if (bar && getComputedStyle(bar).position !== 'sticky') {
      const barTop = bar.getBoundingClientRect().top
      if (top - barTop <= (window.innerHeight - cover) / 3) by = barTop - cover - gap
    }
    focusHeading(sec)
    window.scrollTo({ top: Math.max(0, window.scrollY + by), behavior: calmMotion() ? 'auto' : 'smooth' })
  })
}
/** Stand des geführten Ablaufs für Teile außerhalb des Ablaufs (Fußleiste, Ergebnis). */
export function useFlow() {
  const { mode, step, count, setStep } = useFlowMode()
  const current = Math.min(Math.max(1, step), Math.max(1, count))
  const go = (n: number) => { setStep(n); showStep(n) }
  return { mode, current, count, stepping: mode === 'steps' && count > 0, last: current >= count, go }
}

export function StepFlow({ steps, open, gaps, children }: {
  steps: string[]
  /** Je Schritt: noch offen laut den vorhandenen Prüfungen des Bogens (U16). Ohne Angabe keine Markierung. */
  open?: boolean[]
  /** UX U15: Je Schritt ein Satz, was noch fehlt; steht im Kopf des Abschnitts. Ohne Angabe steht dort nichts. */
  gaps?: readonly (string | null | undefined)[]
  children: ReactNode
}) {
  const t = useTexts().form.flow
  const { mode, setMode, setStep, setCount, setTitles, setOpen } = useFlowMode()
  const phone = usePhone()
  const [sheet, setSheet] = useState(false)
  // Jeder Bogen beginnt bei Schritt 1; beim Verlassen ist kein Ablauf mehr aktiv
  useEffect(() => { setStep(1); setCount(steps.length); return () => setCount(0) }, [steps.length, setStep, setCount])
  const joined = steps.join('\n')
  useEffect(() => { setTitles(joined.split('\n')); return () => setTitles([]) }, [joined, setTitles])
  // Wie die Titel in den Store, damit die Gliederung (FlowOutline) sie ohne eigene Prop liest; beim Verlassen leer
  const openKey = steps.map((_, i) => (open?.[i] ? '1' : '0')).join('')
  useEffect(() => { setOpen(openKey.split('').map((c) => c === '1')); return () => setOpen([]) }, [openKey, setOpen])
  const isOpen = (i: number) => openKey[i] === '1'
  const { current, go } = useFlow()
  const view = <Segmented size="sm" ariaLabel={t.label} value={mode} onChange={setMode} options={[{ value: 'all', label: t.all }, { value: 'steps', label: t.steps }]} />
  return (
    <FlowContext.Provider value={{ mode, current, gaps: gaps ?? NO_GAPS }}>
      {phone && mode === 'steps' ? (
        // Handy: ein Kopf, der immer sichtbar bleibt. Er sagt, wo man ist, und öffnet die Liste aller Schritte.
        <div id="step-flow" data-testid="step-flow" className="no-print sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 mb-4 scroll-mt-16 border-b border-line bg-white/95 px-4 pb-2.5 pt-2 backdrop-blur">
          <button type="button" data-testid="step-open" aria-haspopup="dialog" onClick={() => setSheet(true)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left">
            <span className="min-w-0">
              <span className="block text-xs text-ink-60" role="status" data-testid="step-count">{t.count(current, steps.length)}</span>
              <span className="flex min-w-0 items-center gap-2 text-base font-semibold text-nw-blue"><span className="truncate">{steps[current - 1]}</span>{isOpen(current - 1) && <OpenMark label={t.openMark} />}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-nw-blue">{t.overview}<Icon name="chevron-down" size={16} /></span>
          </button>
          <div aria-hidden className="mt-1 flex gap-1">{steps.map((_, i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-200 ${i < current ? 'bg-nw-blue' : 'bg-nw-blue-12'}`} />)}</div>
        </div>
      ) : (
        <div id="step-flow" data-testid="step-flow" className="no-print mb-4 scroll-mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {view}
            {mode === 'steps' && <span className="text-sm text-ink-60" role="status" data-testid="step-count">{t.count(current, steps.length)}</span>}
          </div>
          {mode === 'steps' && (
            <ol className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label={t.label}>
              {steps.map((title, i) => {
                const n = i + 1, on = n === current
                return (
                  <li key={n} className="shrink-0">
                    <button type="button" aria-current={on ? 'step' : undefined} onClick={() => go(n)}
                      className={`flex h-9 items-center gap-2 rounded-lg border px-2.5 text-sm font-medium transition-colors duration-150 ${on ? 'border-nw-blue bg-nw-blue text-white' : 'border-line bg-white text-ink hover:border-nw-blue-25 hover:text-nw-blue'}`}>
                      <span aria-hidden className={`grid h-5 w-5 place-items-center rounded-full text-xs font-semibold tnum ${on ? 'bg-white text-nw-blue' : 'bg-nw-blue-06 text-nw-blue'}`}>{n}</span>{title}
                      {isOpen(i) && <OpenMark label={t.openMark} onDark={on} />}
                    </button>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      )}
      {sheet && (
        <Modal title={t.overview} onClose={() => setSheet(false)}>
          <ol className="divide-y divide-line rounded-lg border border-line" data-testid="step-list">
            {steps.map((title, i) => {
              const n = i + 1, on = n === current
              return (
                <li key={n}>
                  <button type="button" aria-current={on ? 'step' : undefined} onClick={() => { setSheet(false); go(n) }} className="flex min-h-12 w-full items-center gap-3 px-3 text-left text-base text-ink">
                    <span aria-hidden className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-semibold tnum ${on ? 'bg-nw-blue text-white' : 'bg-nw-blue-06 text-nw-blue'}`}>{n}</span>
                    <span className={`min-w-0 flex-1 ${on ? 'font-semibold text-nw-blue' : ''}`}>{title}</span>
                    {isOpen(i) && <OpenMark label={t.openMark} />}
                    {on && <Icon name="check" size={16} className="shrink-0 text-nw-blue" />}
                  </button>
                </li>
              )
            })}
          </ol>
          <div className="mt-4 flex items-center justify-between gap-3"><span className="text-sm text-ink-60">{t.label}</span><Segmented size="sm" ariaLabel={t.label} value={mode} onChange={(m) => { setMode(m); setSheet(false) }} options={[{ value: 'all', label: t.all }, { value: 'steps', label: t.steps }]} /></div>
        </Modal>
      )}
      {children}
      {mode === 'steps' && !phone && (
        <div className="no-print mb-5 flex items-center justify-between gap-2" data-testid="step-nav">
          <Button icon="chevron-left" disabled={current <= 1} onClick={() => go(current - 1)}>{t.back}</Button>
          <Button variant="primary" disabled={current >= steps.length} onClick={() => go(current + 1)}>{t.next}</Button>
        </div>
      )}
    </FlowContext.Provider>
  )
}

/**
 * Zu einem Abschnitt springen und ein Feld darin fokussieren. Im geführten Ablauf am Handy wird der Abschnitt dafür zum
 * aktuellen Schritt (sonst wäre er ausgeblendet). Reine Bedienhilfe, ändert nichts am Bogen.
 */
export function revealField(n: number, selector: string) {
  useFlowMode.getState().setStep(n)
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(selector)
    if (!el) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
    el.focus({ preventScroll: true })
  })
}

/** Rechner: Inhalt des Bogens neben dem Formular. Zeigt, wo man ist, und springt zu jedem Abschnitt. */
export function FlowOutline() {
  const t = useTexts().form.flow
  const { mode, titles, open } = useFlowMode()
  const { current, go } = useFlow()
  const [seen, setSeen] = useState(1)
  const openCount = titles.filter((_, i) => open[i]).length
  useEffect(() => {
    if (mode !== 'all' || !titles.length || typeof IntersectionObserver === 'undefined') return
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-flow-sec]'))
    const inView = new Set<number>()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) { const n = Number((e.target as HTMLElement).dataset.flowSec); if (e.isIntersecting) inView.add(n); else inView.delete(n) }
      if (inView.size) setSeen(Math.min(...inView))
    }, { rootMargin: '-15% 0px -55% 0px' })
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [mode, titles])
  if (!titles.length) return null
  const active = mode === 'steps' ? current : seen
  const jump = (n: number) => {
    if (mode === 'steps') return go(n)
    const sec = document.getElementById(`flow-sec-${n}`)
    if (!sec) return
    // UX U2: rollen wie bisher, zusätzlich geht der Fokus auf die Überschrift des Abschnitts
    focusHeading(sec)
    sec.scrollIntoView({ block: 'start', behavior: calmMotion() ? 'auto' : 'smooth' })
  }
  return (
    <nav aria-label={t.outline} data-testid="flow-outline" className="no-print mt-4 hidden rounded-lg border border-line bg-white p-2 lg:block">
      <div className="eyebrow px-2 pb-1 pt-1.5">{t.outline}</div>
      <ol>
        {titles.map((title, i) => {
          const n = i + 1, on = n === active
          return (
            <li key={n}>
              <button type="button" aria-current={on ? 'step' : undefined} onClick={() => jump(n)}
                className={`flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm transition-colors duration-150 ${on ? 'bg-nw-blue-06 font-semibold text-nw-blue' : 'text-ink hover:bg-nw-blue-06 hover:text-nw-blue'}`}>
                <span aria-hidden className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-semibold tnum ${on ? 'bg-nw-blue text-white' : 'bg-nw-blue-06 text-nw-blue'}`}>{n}</span>
                <span className="min-w-0 truncate">{title}</span>
                {open[i] && <span className="ml-auto flex shrink-0 items-center"><OpenMark label={t.openMark} /></span>}
              </button>
            </li>
          )
        })}
      </ol>
      {/* Schlichter Text, kein Knopf und kein Live-Bereich: sonst würde beim Tippen ständig vorgelesen */}
      {openCount > 0 && <p className="px-2 pb-1.5 pt-2 text-xs text-ink-60" data-testid="outline-open">{t.openCount(openCount)}</p>}
    </nav>
  )
}

// tools: kleine Umschalter für Hilfen dieses Abschnitts (Vorjahr, Selbstreflexion). Rechts im Kopf; am Handy im geführten
// Ablauf, wo der Kopf nur für Vorleser da ist, als eigene Zeile über dem Inhalt. Nicht im Druck.
export function Section({ n, title, hint, children, testid, tools }: { n: number; title: string; hint?: string; children: ReactNode; testid?: string; tools?: ReactNode }) {
  const t = useTexts()
  const flow = useContext(FlowContext)
  const phone = usePhone()
  // Im geführten Ablauf ist nur der aktuelle Abschnitt zu sehen; im Druck immer alle
  const away = !!flow && flow.mode === 'steps' && flow.current !== n
  // Handy im geführten Ablauf: Der Titel steht schon im Kopf. Die Karte beginnt deshalb gleich mit dem Inhalt.
  const slim = phone && !!flow && flow.mode === 'steps'
  // UX U15: was in diesem Abschnitt noch fehlt, leise unter dem Titel (am Handy über dem Inhalt). Kein Live-Bereich: Sonst
  // würde beim Tippen ständig vorgelesen. Nicht im Druck.
  const gap = flow?.gaps[n - 1]
  const gapLine = gap ? <span className="flex items-start gap-1.5 text-xs text-ink-60" data-testid="section-gap"><span aria-hidden className="mt-1 h-2 w-2 shrink-0 rounded-full bg-warn" /><span className="min-w-0">{gap}</span></span> : null
  // UX U14: „Einblenden:“ sagt, was die Knöpfe daneben tun
  const showLabel = <span className="self-center text-xs text-ink-60">{t.form.lastYear.showLabel}</span>
  return (
    <div id={flow ? `flow-sec-${n}` : undefined} data-flow-sec={flow ? n : undefined} className={away ? 'hidden print:block' : 'scroll-mt-4'}>
      <Pane as="section" className="mb-5">
        <div data-testid={testid}>
          <div className={slim ? 'sr-only print:not-sr-only' : 'flex flex-wrap items-start gap-x-3 gap-y-2 border-b border-line px-4 py-3'}>
            <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-nw-blue-06 text-sm font-semibold tnum text-nw-blue">{n}</span>
            {/* UX U2: per Programm fokussierbar (Ziel nach einem Schrittwechsel), nicht per Tab erreichbar */}
            <div className="min-w-0 flex-1 basis-48"><h2 tabIndex={-1} className="text-base font-semibold text-nw-blue focus:outline-none">{title}</h2>{hint && <p className="mt-0.5 text-sm text-ink-60">{hint}</p>}{gapLine && !slim && <div className="no-print mt-1">{gapLine}</div>}</div>
            {tools && !slim && <div className="no-print ml-auto flex flex-wrap justify-end gap-1.5" data-testid="section-tools">{showLabel}{tools}</div>}
          </div>
          {slim && hint && <p aria-hidden className="border-b border-line px-4 py-3 text-sm text-ink-60">{hint}</p>}
          {slim && gapLine && <div className="no-print border-b border-line px-4 py-2">{gapLine}</div>}
          {slim && tools && <div className="no-print flex flex-wrap gap-1.5 border-b border-line px-4 py-2" data-testid="section-tools">{showLabel}{tools}</div>}
          <div className="p-4">{children}</div>
        </div>
      </Pane>
    </div>
  )
}

/**
 * UX U1: Mitwachsendes Textfeld an seinen Inhalt anpassen. Ein ausgeblendetes Feld (anderer Schritt im geführten Ablauf)
 * hat keine Maße und wird übersprungen: Es bekommt keine Höhe von 0, die Mindesthöhe aus rows bleibt.
 */
function fitHeight(el: HTMLTextAreaElement | null) {
  if (!el || el.getClientRects().length === 0) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight + (el.offsetHeight - el.clientHeight)}px`
}

/**
 * UX U1: Ref für ein mitwachsendes Textfeld. Es misst nach jedem Rendern neu und abonniert dafür Schritt und Ansicht des
 * geführten Ablaufs: Nach jedem Wechsel (das Feld wird sichtbar) misst es, auch wenn der Bogen den Schritt nicht abonniert.
 * Ändert sich nur die Breite des Felds, ohne dass der Bogen neu zeichnet (Selbstreflexion daneben, Tablet gedreht und
 * damit Seitenspalte da), misst es ebenfalls neu.
 */
export function useGrow() {
  const ref = useRef<HTMLTextAreaElement | null>(null)
  useFlowMode((s) => s.step)
  useFlowMode((s) => s.mode)
  useLayoutEffect(() => fitHeight(ref.current))
  return useCallback((el: HTMLTextAreaElement | null) => {
    ref.current = el
    if (!el || typeof ResizeObserver === 'undefined') return
    // Nur bei anderer Breite, damit die eigene Höhenänderung keine Schleife auslöst. Gemessen wird im nächsten Bild:
    // Eine Höhenänderung mitten im Durchlauf des Beobachters meldet der Browser sonst als Fehler.
    let width = -1, frame = 0
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width)
      if (w === width) return
      width = w
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => fitHeight(el))
    })
    ro.observe(el)
    return () => { ro.disconnect(); cancelAnimationFrame(frame); ref.current = null }
  }, [])
}

/**
 * UX U1: Druckfassung eines mitwachsenden Textfelds. Im Druck des Bogens (auch Abschnitte, die im geführten Ablauf
 * ausgeblendet sind, und auf schmalerem Papier) steht der Text als Absatz in Feldoptik, damit nichts abgeschnitten ist.
 * Am Bildschirm unsichtbar. Ein leeres Feld druckt weiter als leeres Feld in seiner Mindesthöhe.
 */
export function PrintText({ value }: { value: string }) {
  if (!value.trim()) return null
  return <p aria-hidden className="dlg-input hidden h-auto whitespace-pre-wrap break-words py-2 print:block">{value}</p>
}
/** UX U1: Das Textfeld selbst weicht im Druck der Druckfassung, sobald es Text enthält. */
export const printSwap = (value: string) => (value.trim() ? ' print:hidden' : '')

export function Field({ label, optional, value, onChange, type = 'text', placeholder, className, inputMode, rows, line, min, max, foldable, fold, context, hints }: {
  label: string; optional?: string; value: string | number; onChange: (v: string) => void
  type?: 'text' | 'date' | 'number'; placeholder?: string; className?: string; inputMode?: 'decimal' | 'numeric'; rows?: number; min?: number; max?: number
  /** Am Handy erst auf Antippen zeigen, solange das Feld leer ist (spart je Kompetenz einen Bildschirm Höhe). */
  foldable?: boolean
  /** Kompetenz-Karte K9 (U17): Wird fold übergeben, entscheidet es allein über das Einklappen, am Rechner wie am Handy
   *  (foldable zählt dann nur noch für den Lesemodus). Einmal offen zu sehen, bleibt das Feld offen, auch wenn fold danach
   *  wieder gilt oder der Text gelöscht wird. */
  fold?: boolean
  /** Kompetenz-Karte K9: Zusatz für Vorleser am Knopf „… hinzufügen“ (sr-only, kein aria-label), etwa der Kompetenzname. */
  context?: string
  /** Breite Zielfelder (21.12.2026): Der Wert bleibt eine Zeile wie bisher (keine Umbrüche in den Daten, auch nicht beim
   *  Einfügen). Am Bildschirm bricht er um und das Feld wächst mit, statt rechts abgeschnitten zu sein. 'ki' zeigt dort
   *  zusätzlich die Schreibhilfe. */
  line?: true | 'ki'
  /** UX U13: Hinweise zu diesem Feld (Selbstreflexion vor Vorjahr). Sie stehen überall zwischen Beschriftung und Eingabe. */
  hints?: ReactNode
}) {
  const id = useId()
  const t = useTexts().form.flow
  const phone = usePhone()
  // Mehrzeilige Felder wachsen mit dem Text (kein Rollbalken im Feld, kein Ziehen am Rand): Die Höhe folgt dem Inhalt,
  // die vorgegebene Zeilenzahl bleibt die Mindesthöhe. Reine Darstellung; der Wert bleibt, wie er ist.
  const grow = useGrow()
  const [opened, setOpened] = useState(false)
  const [kept, setKept] = useState(false)
  const ro = useReadOnly()
  const area = rows ?? (line ? 1 : undefined)
  const apply = (v: string) => onChange(line ? v.replace(/\s*\n\s*/g, ' ') : v)
  const empty = !String(value ?? '').trim()
  if (ro && (foldable || fold) && empty) return null
  const folded = !opened && !kept && empty && (fold !== undefined ? fold : !!foldable && phone)
  // Kompetenz-Karte K9: Ein Feld mit fold, das einmal offen zu sehen war (Text, andere Stufe, aufgeklappt), bleibt offen.
  // So klappt es weder beim Löschen des Texts unter dem Cursor weg noch beim Zurück auf Stufe 3. Den Fokus bekommt es
  // nur nach dem Aufklappen per Knopf (opened), nicht nach der Wahl einer Stufe.
  if (fold !== undefined && !folded && !kept) setKept(true)
  if (folded) {
    return (
      <div className={className}>
        {/* Kompetenz-Karte K9: Der Knopf steht nicht im Druck (auch am Handy nicht mehr); dort steht das leere Feld als
            Kasten in der Mindesthöhe, mit Beschriftung. Der Kasten ist nur Bild: nicht bedienbar, für Vorleser verborgen. */}
        <button type="button" data-testid="field-unfold" onClick={() => setOpened(true)} className="no-print inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-medium text-nw-blue underline-offset-2 hover:underline pointer-fine:min-h-8">
          <Icon name="plus" size={16} />{t.addField(label)}{context && <span className="sr-only">: {context}</span>}
        </button>
        <div aria-hidden data-testid="field-print" className="hidden print:block">
          <p className="dlg-label">{label}{optional && <span className="ml-1 font-normal text-ink-60">{optional}</span>}</p>
          {area ? <textarea tabIndex={-1} readOnly rows={area} className="dlg-input w-full resize-none overflow-hidden" /> : <input tabIndex={-1} readOnly className="dlg-input w-full" />}
        </div>
      </div>
    )
  }
  return (
    <div className={area ? `group relative ${className ?? ''}` : className}>
      <label htmlFor={id} className={area ? 'dlg-label pr-7' : 'dlg-label'}>{label}{optional && <span className="ml-1 font-normal text-ink-60">{optional}</span>}</label>
      {hints && <div className="mb-2 empty:hidden">{hints}</div>}
      {area
        ? <><textarea ref={grow} id={id} rows={area} autoFocus={(foldable || fold) && opened} value={value} placeholder={placeholder} readOnly={ro}
          onKeyDown={line ? (e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault() } : undefined}
          onChange={(e) => {
            // Zeilenumbruch gegen Leerzeichen, eins zu eins: So bleibt der Cursor nach dem Einfügen, wo er war
            if (line && e.target.value.includes('\n')) { const at = e.target.selectionStart; e.target.value = e.target.value.replace(/\n/g, ' '); e.target.setSelectionRange(at, at) }
            onChange(e.target.value)
          }} className={`dlg-input w-full resize-none overflow-hidden${line ? ' py-1.25 max-sm:py-2.75' : ''}${printSwap(String(value ?? ''))}`} /><PrintText value={String(value ?? '')} />{!ro && (rows && !line || line === 'ki') && <KiWrite value={String(value ?? '')} onApply={apply} field={context ? `${label} (${context})` : label} />}</>
        : <input id={id} type={type} inputMode={inputMode} min={min} max={max} value={value} placeholder={placeholder} readOnly={ro} onChange={(e) => onChange(e.target.value)} className="dlg-input w-full" />}
    </div>
  )
}

const weightOf = (g: Goal) => parseFloat(String(g.weight)) || 0

export function WeightBar({ goals }: { goals: Goal[] }) {
  const t = useTexts().form.weights
  const sum = Math.round(goals.reduce((s, g) => s + weightOf(g), 0) * 100) / 100
  const ok = Math.abs(sum - 100) <= 0.5
  return (
    <div className="mt-3">
      <div role="progressbar" aria-label={t.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, sum))} className="h-1.5 overflow-hidden rounded-full bg-nw-blue-12">
        <div className={`h-full rounded-full transition-[width,background-color] duration-300 ${ok ? 'bg-nw-green' : sum > 100 ? 'bg-danger' : 'bg-nw-blue'}`} style={{ width: `${Math.min(100, Math.max(0, sum))}%` }} />
      </div>
      <p role="status" data-testid="weight-sum" className={`mt-1.5 text-sm font-medium ${ok ? 'text-ok' : sum > 100 ? 'text-danger' : 'text-ink-60'}`}>{ok ? t.ok : sum > 100 ? t.over(sum) : t.rest(sum)}</p>
    </div>
  )
}

/** Ziel-Zeilen. Mit withAchievement (Beurteilung) kommen Erreichung und Stufe dazu. Unbekannte Felder eines Ziels bleiben erhalten. */
/** Vermerk „Eingetragen von …“ unter einem Feld: nur am Bildschirm im Bogen der Führungskräfte, nie im Druck. */
export function AuthorNote({ text }: { text: string }) {
  return <p className="no-print mt-1 flex items-center gap-1 text-xs text-ink-60" data-testid="author-note"><Icon name="user" size={12} />{text}</p>
}

/** hint: ruhige Zeile direkt unter Gewicht und Erreichung (UX U12); note: Vermerk und „Kommentieren“ am Ende der Karte. */
export function GoalsEditor({ goals, onChange, withAchievement, bonus = 0, note, hint }: { goals: Goal[]; onChange: (goals: Goal[]) => void; withAchievement?: boolean; bonus?: number; note?: (g: Goal) => ReactNode; hint?: (g: Goal, i: number) => ReactNode }) {
  const t = useTexts()
  const f = t.form.goal
  const ro = useReadOnly()
  const set = (i: number, patch: Partial<Goal>) => onChange(goals.map((g, k) => (k === i ? { ...g, ...patch } : g)))
  // Grenzen (Entscheidung vom 02.12.2026): Gewicht 0 bis 100 %, Erreichung 0 bis 300 %. Gilt nur für neue Eingaben;
  // gespeicherte Werte werden beim Öffnen nicht verändert.
  const num = (v: string, max: number): number | string => (v === '' ? '' : Number.isFinite(Number(v)) ? Math.min(Math.max(Number(v), 0), max) : v)
  return (
    <>
      <ol className="space-y-3" data-testid="goal-rows">
        {goals.map((g, i) => (
          <li key={g.id} className="group/card relative rounded-lg border border-line p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="eyebrow">{f.n(i + 1)}</span>
              {!ro && <Button variant="ghost" size="sm" icon="trash" iconOnly aria-label={f.remove(i + 1)} title={f.remove(i + 1)} onClick={() => onChange(goals.filter((_, k) => k !== i))} />}
            </div>
            {/* Breite Zielfelder (Auftrag vom 21.12.2026): Das Ziel nimmt die ganze Breite ein und wächst mit dem Text. Darunter
                stehen Messgröße und Gewicht, in Beurteilung und Selbstreflexion Gewicht, Erreichung und Stufe. */}
            <div className={`grid gap-3 ${withAchievement ? 'grid-cols-[minmax(0,1fr)_minmax(0,1fr)_64px] md:grid-cols-[130px_150px_80px_minmax(0,1fr)]' : 'md:grid-cols-[minmax(0,1fr)_110px]'}`}>
              <Field line rows={withAchievement ? 1 : 2} className="col-span-full" label={f.name} value={String(g.name ?? '')} placeholder={f.namePh} onChange={(v) => set(i, { name: v })} />
              {!withAchievement && <Field line label={f.target} value={String(g.target ?? '')} placeholder={f.targetPh} onChange={(v) => set(i, { target: v })} />}
              <Field label={f.weight} type="number" inputMode="decimal" min={0} max={100} value={g.weight ?? ''} onChange={(v) => set(i, { weight: num(v, 100) })} />
              {withAchievement && <Field label={t.form.achievement} type="number" inputMode="decimal" min={0} max={300} value={g.achievement ?? ''} onChange={(v) => set(i, { achievement: num(v, 300) })} />}
              {withAchievement && (
                <div><div className="dlg-label">{t.gps.level}</div><div className="grid h-9 place-items-center rounded-lg bg-nw-blue-06 text-sm font-semibold tnum text-nw-blue" data-testid={`goal-level-${i}`}>{achievementToLevel(g.achievement)}</div></div>
              )}
            </div>
            {hint?.(g, i)}
            {!withAchievement && (String(g.name || '').trim() || String(g.target || '').trim()) && smartTips(g).length > 0 && <p className="mt-2 text-xs text-ink-60" data-testid={`smart-${i}`}><span className="font-medium">{t.form.smart.lead}</span> {smartTips(g).map((k) => t.form.smart[k]).join(' · ')}</p>}
            {!withAchievement && bonus > 0 && (parseFloat(String(g.weight)) || 0) > 0 && <p className="mt-1 text-xs tnum text-ink-60" data-testid={`goal-bonus-${i}`}>{t.form.bonusCalc.at100}: {Math.round(bonus * (parseFloat(String(g.weight)) || 0) / 100).toLocaleString(locale())} €</p>}
            {withAchievement && <Field line="ki" context={f.n(i + 1)} foldable className="mt-3" label={t.form.review.goalComment} optional={t.form.fields.optional} value={String(g.comment ?? '')} onChange={(v) => set(i, { comment: v })} />}
            {!withAchievement && !ro && <KiSmart n={i + 1} goal={g} onApply={(next) => set(i, { name: next.name, target: next.target })} />}
            {note?.(g)}
          </li>
        ))}
      </ol>
      {!ro && <div className="mt-3"><Button icon="plus" onClick={() => onChange([...goals, withAchievement ? { id: Date.now(), name: '', weight: 0, achievement: 0, comment: '' } : { id: Date.now(), name: '', weight: 0, target: '', type: 'performance' }])}>{f.add}</Button></div>}
      <WeightBar goals={goals} />
    </>
  )
}

/** Stufe 1 bis 5 wählen. */
export function LevelPicker({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const ro = useReadOnly()
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-1 max-sm:flex max-sm:w-full max-sm:gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-pressed={value === n} aria-label={`${label}: ${n}`} aria-disabled={ro || undefined} onClick={() => { if (!ro) onChange(n) }}
          className={`grid h-9 w-9 place-items-center rounded-full border text-sm font-semibold tnum max-sm:h-11 max-sm:w-auto max-sm:flex-1 max-sm:text-base transition-colors duration-150 ${value === n ? 'border-nw-blue bg-nw-blue text-white' : 'border-line bg-white text-ink-60 hover:border-nw-blue-25 hover:text-nw-blue'}`}>
          {n}
        </button>
      ))}
    </div>
  )
}

/**
 * Work-Life-Balance: fünf beschriebene Stufen statt „sehr schlecht bis sehr gut“ (Wunsch HR vom 04.12.2026). Der Wert bleibt
 * 1 bis 5. UX U7: Man klickt die passende Beschreibung direkt an (vorher runde Knöpfe und darunter dieselbe Liste noch
 * einmal, nicht anklickbar). Der Name jedes Knopfs beginnt mit dem sichtbaren Text und endet mit der Zahl. Gewählt zeigen
 * Rand, Fläche und Haken (nicht nur Farbe, auch im Druck ohne Hintergründe).
 * lead: UX U8, in der Beurteilung schreibt die Führungskraft, dort steht ein anderer Satz.
 */
export function WlbScale({ label, value, onChange, lead, hints }: { label: string; value: number; onChange: (v: number) => void; lead?: string; hints?: ReactNode }) {
  const t = useTexts()
  const ro = useReadOnly()
  const q = wlbQuestion(label)
  return (
    <div data-testid="wlb" role="group" aria-label={q}>
      <div className="dlg-label">{q}</div>
      <p className="mb-2 text-xs text-ink-60">{lead ?? t.gps.wlbLead}</p>
      {hints && <div className="mb-2">{hints}</div>}
      <ol className="grid gap-1.5 text-sm" data-testid="wlb-levels">
        {t.gps.wlbLevels.map((text, i) => {
          const n = i + 1, on = value === n
          return (
            <li key={n} aria-current={on || undefined}>
              <button type="button" aria-pressed={on} aria-disabled={ro || undefined} onClick={() => { if (!ro) onChange(n) }}
                className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors duration-150 max-sm:min-h-11 ${on ? 'border-nw-blue bg-nw-blue-06 text-ink' : `border-line bg-white text-ink-60 ${ro ? 'cursor-default' : 'hover:border-nw-blue-25 hover:text-ink'}`}`}>
                <span aria-hidden className={`w-4 shrink-0 font-semibold tnum ${on ? 'text-nw-blue' : ''}`}>{n}</span>
                <span className="min-w-0 flex-1">{text}<span className="sr-only">: {n}</span></span>
                {on && <Icon name="check" size={16} className="mt-0.5 shrink-0 text-nw-blue" />}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// busy (Klick-Prüfung 19.12.2026): Läuft im Bogen gerade ein Speichern (z. B. automatisch), wartet „OK“ sichtbar, statt
// den Klick still verfallen zu lassen. Abbrechen bleibt möglich.
export function Confirm({ title, text, items, note, okLabel, cancelLabel, danger, busy, onOk, onCancel }: {
  title: string; text?: string; items?: string[]; note?: string; okLabel: string; cancelLabel?: string; danger?: boolean; busy?: boolean; onOk: () => void; onCancel: () => void
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      {text && <p className="text-sm text-ink">{text}</p>}
      {items && items.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">{items.map((x) => <li key={x}>{x}</li>)}</ul>}
      {note && <p className="mt-2 text-sm text-ink-60">{note}</p>}
      <DialogButtons okLabel={okLabel} okDisabled={false} okLoading={busy} onOk={onOk} onCancel={onCancel} cancelLabel={cancelLabel} danger={danger} />
    </Modal>
  )
}

/** Offene Punkte der Abschluss-Prüfung als Sätze. */
export function gapTexts(c: CompletionCheck, t: Texts['form']['check']): string[] {
  const out: string[] = []
  if (c.noGoals) out.push(t.noGoals)
  if (c.unnamedWeighted > 0) out.push(t.unnamed(c.unnamedWeighted))
  if (c.noAchievement > 0) out.push(t.noAch(c.noAchievement, c.named))
  if (c.unrated) out.push(t.unrated(c.unrated))
  if (c.noDevelopment) out.push(t.noDev)
  return out
}

/** UX U15: dieselben offenen Punkte je Abschnitt (1 Gesprächsdaten, 2 Ziele, dann die Entwicklungsmaßnahmen im Abschnitt dev;
 *  in der Beurteilung dazwischen 3 Kompetenzen ohne gewählte Stufe, domain/ratedLevels).
 *  topUp: Satz zur fehlenden Begründung der Sonderaufstockung (nur Beurteilung). */
export function sectionGaps(c: CompletionCheck, t: Texts['form']['check'], dev: 3 | 4, topUp?: string): (string | null)[] {
  const line = (parts: string[]) => (parts.length ? `${t.open} ${parts.join('; ')}` : null)
  const goals = gapTexts({ ...c, noDevelopment: false, unrated: 0 }, t)
  if (c.blockedTotal !== null) goals.push(t.blockedText(c.blockedTotal))
  if (topUp) goals.push(topUp)
  return Array.from({ length: dev }, (_, i) => line(i === 1 ? goals : i === dev - 1 && c.noDevelopment ? [t.noDev] : i === 2 && c.unrated ? [t.unrated(c.unrated)] : []))
}

/** Merkt ungespeicherte Eingaben: Der Browser fragt beim Schließen des Fensters, die Hülle beim Seitenwechsel. */
export function useDirtyGuard(dirty: boolean) {
  const setDirty = useFormGuard((s) => s.setDirty)
  useEffect(() => { setDirty(dirty); return () => setDirty(false) }, [dirty, setDirty])
  useEffect(() => {
    if (!dirty) return
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [dirty])
}

/** Bogen schließen (U19): Der Knopf „Schließen“ der Fußleiste führt bei ungespeicherten Eingaben in dieselbe Rückfrage
 *  der Hülle wie Menü, Wegweiser, Suche und Abmelden; sonst direkt zum Ziel. */
export function leaveForm(dirty: boolean, href: string, push: (href: string) => void) {
  if (dirty) useFormGuard.getState().askLeave(href)
  else push(href)
}

/** Meldet die Speicherfunktion des Bogens für „Speichern und schließen“ in der Rückfrage der Hülle an, solange `offer`
 *  gilt, und beim Verlassen wieder ab (U19). Die Hülle ruft über eine Ref immer die neueste Fassung von `busy` und `save`
 *  auf. Läuft gerade ein Speichern (`busy`), wird zuerst dessen Ergebnis abgewartet (sonst gäbe es eine Doppel-Unterlage);
 *  dauert das länger als die Wartezeit, wird nicht gespeichert und das Ergebnis ist 'timeout' (N2a). Die Meldung dazu
 *  zeigt die Hülle, aber nur, solange die Rückfrage noch auf genau diesen Lauf wartet (N3); die Seite bleibt mit allen
 *  Eingaben. */
export function useLeaveSave(offer: boolean, busy: () => boolean, save: () => Promise<boolean>) {
  const latest = useRef({ busy, save })
  useEffect(() => { latest.current = { busy, save } })
  useEffect(() => {
    if (!offer) return
    const fn = () => saveWhenIdle(() => latest.current.busy(), () => latest.current.save())
    useFormGuard.getState().setSaveDraft(fn)
    return () => { if (useFormGuard.getState().saveDraft === fn) useFormGuard.getState().setSaveDraft(null) }
  }, [offer])
}

export function FormBar({ dirty, saving, onDraft, onComplete, onClose, completeLabel, stateText, stateId = 'form-dirty', savedText, readOnly, extra = [] }: {
  /** Lesemodus: statt Speichern und Abschließen nur „Schließen“ und (wenn erlaubt) „Bearbeiten“ */
  readOnly?: { note: string; onEdit?: () => void }
  dirty: boolean; saving: boolean; onDraft?: () => void; onComplete: () => void; onClose?: () => void
  /** Text der Hauptaktion (Vorgabe „Abschließen“), z. B. „Abschicken“ in der Selbstreflexion */
  completeLabel?: string
  /** Stand neben den Knöpfen (Vorgabe: „Nicht gespeichert“, wenn es ungespeicherte Eingaben gibt) */
  stateText?: string
  stateId?: string
  /** Ruhiger Hinweis, wenn alles gespeichert ist (z. B. „Entwurf gespeichert · 14:32“); weicht dem Stand „nicht gespeichert“ */
  savedText?: string
  /** UX U14: weitere Einträge im Menü „…“ am Handy (Selbstreflexion danebenlegen), aus jedem Schritt erreichbar */
  extra?: MenuItem[]
}) {
  const t = useTexts().form
  const phone = usePhone()
  const flow = useFlow()
  const done = completeLabel || t.complete
  const state = stateText ?? (dirty ? t.unsaved : '')
  // Kürzel-Hinweis wie bei der Suche (U13, U24): Server und erstes Zeichnen „Strg S“ bzw. „Ctrl S“ aus den Texten, auf
  // dem Mac danach „⌘S“. Auf Touch-Geräten ohne Tastatur fehlt der Hinweis neben dem Knopf.
  const keyHint = useIsMac() ? '⌘S' : t.saveShortcut
  // Strg/⌘+S (U04): derselbe Handler wie der Knopf „Entwurf speichern“, nur wenn etwas ungespeichert ist. Das Kürzel
  // wird immer abgefangen, damit der Browser nicht „Seite speichern“ anbietet. Im Lesemodus hängt kein Listener.
  // Der Listener liest den aktuellen Stand über live und wird nicht bei jedem Tastendruck neu angemeldet.
  const live = useRef({ dirty, saving, onDraft })
  useEffect(() => { live.current = { dirty, saving, onDraft } })
  const editable = !readOnly
  useEffect(() => {
    if (!editable) return
    const onKey = (e: KeyboardEvent) => {
      const act = saveKeyAction(e)
      if (act === 'pass') return
      e.preventDefault()
      if (act !== 'save') return
      const cur = live.current
      // Ein Strg+S in einem Fenster (KI, Vergleichsleiste, Hinweis) speichert nicht den Bogen dahinter
      const inDialog = Boolean(document.querySelector('[aria-modal="true"]')) || (e.target instanceof Element && Boolean(e.target.closest('[role="dialog"]')))
      if (draftOnKey({ canDraft: Boolean(cur.onDraft), dirty: cur.dirty, saving: cur.saving, inDialog })) cur.onDraft?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editable])
  const bar = 'sticky bottom-0 z-10 -mx-4 mt-6 border-t border-line bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:-mx-8 md:px-8'
  if (readOnly) {
    const stepping = phone && flow.stepping
    return (
      <div className={bar} data-testid="form-bar" data-readonly="true">
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          <span className="mr-auto inline-flex items-center gap-1.5 text-sm text-ink-60 max-sm:w-full" data-testid="form-readonly"><Icon name="lock" size={14} />{readOnly.note}</span>
          {stepping && <Button size="lg" icon="chevron-left" iconOnly aria-label={t.flow.back} disabled={flow.current <= 1} onClick={() => flow.go(flow.current - 1)} />}
          {stepping && !flow.last && <Button size="lg" className="flex-1 justify-center" variant="primary" data-testid="step-next" onClick={() => flow.go(flow.current + 1)}>{t.flow.next}</Button>}
          {onClose && <Button variant="ghost" onClick={onClose}>{t.close}</Button>}
          {readOnly.onEdit && <Button className="max-sm:flex-1" icon="pencil" data-testid="form-edit" onClick={readOnly.onEdit}>{t.read.edit}</Button>}
        </div>
      </div>
    )
  }
  if (phone && flow.stepping) {
    const items: MenuItem[] = [
      ...extra,
      ...(onDraft ? [{ label: t.saveDraft, icon: 'check' as const, onSelect: onDraft }] : []),
      ...(!flow.last ? [{ label: done, icon: 'send' as const, onSelect: onComplete }] : []),
      ...(onClose ? [{ label: t.close, icon: 'x' as const, separatorBefore: true, onSelect: onClose }] : []),
    ]
    return (
      <div className={bar} data-testid="form-bar">
        <div role="status" className={state ? 'mb-2 text-center text-xs text-ink-60' : 'sr-only'}>{state ? <p data-testid={stateId}>{state}</p> : null}</div>
        {!state && savedText && !dirty ? <p className="mb-2 flex items-center justify-center gap-1 text-xs text-ok" data-testid="form-saved"><Icon name="check" size={12} />{savedText}</p> : null}
        <div className="flex items-center gap-2">
          <Button size="lg" icon="chevron-left" iconOnly aria-label={t.flow.back} disabled={flow.current <= 1 || saving} onClick={() => flow.go(flow.current - 1)} />
          {flow.last
            ? <Button size="lg" className="flex-1 justify-center" variant="primary" onClick={onComplete} disabled={saving} loading={saving}>{done}</Button>
            : <Button size="lg" className="flex-1 justify-center" variant="primary" data-testid="step-next" onClick={() => flow.go(flow.current + 1)} disabled={saving}>{t.flow.next}</Button>}
          {items.length > 0 && <Menu items={items} trigger={<Button size="lg" icon="more" iconOnly aria-label={t.flow.more} title={t.flow.more} disabled={saving} />} />}
        </div>
      </div>
    )
  }
  // Stand neben den Knöpfen als Live-Region: Die Hülle steht immer da (eine erst eingeblendete Region sagt der
  // Screenreader nicht zuverlässig an); leer nimmt sie keinen Platz ein. „Gespeichert“ sagt schon die Meldung unten an,
  // deshalb bleibt form-saved außerhalb (sonst doppelt).
  const shown = Boolean(state) || stateText !== undefined
  return (
    <div className={bar} data-testid="form-bar">
      <div className="flex w-full flex-wrap items-center justify-end gap-2">
        <span role="status" className={state ? 'mr-auto text-sm text-ink-60 max-sm:w-full' : 'sr-only'}>{shown ? <span data-testid={stateId}>{state}</span> : null}</span>
        {!shown && savedText && !dirty ? <span className="mr-auto inline-flex items-center gap-1.5 text-sm text-ok max-sm:w-full" data-testid="form-saved"><Icon name="check" size={14} />{savedText}</span> : null}
        {onClose && <Button variant="ghost" onClick={onClose} disabled={saving}>{t.close}</Button>}
        {onDraft && <kbd aria-hidden="true" className="hidden rounded-sm border border-line px-1 font-sans text-2xs text-ink-60 md:inline pointer-coarse:hidden">{keyHint}</kbd>}
        {onDraft && <Button className="max-sm:flex-1" onClick={onDraft} loading={saving} disabled={saving} title={`${t.saveDraft} (${keyHint})`} aria-keyshortcuts="Control+S Meta+S">{t.saveDraft}</Button>}
        <Button className="max-sm:flex-1" variant="primary" onClick={onComplete} disabled={saving}>{done}</Button>
      </div>
    </div>
  )
}

/** Ergebnis-Zahl: erst zeigen, wenn etwas eingeschätzt ist. Vorher wäre es nur der Rechenwert leerer Felder. */
export function ResultHint({ empty }: { empty: boolean }) {
  const t = useTexts().form.flow
  return <p className="mt-3 text-xs text-ink-60" data-testid="result-hint">{empty ? t.resultEmpty : t.resultExplain}</p>
}

/** In jedem Bogen sichtbar: den gespeicherten Stand als PDF ansehen und drucken. Ungespeicherte Eingaben zuerst speichern.
 *  Der Knopf ist nie ausgegraut: Ohne gespeicherten Stand sagt er, was fehlt (vorher wirkte er wie „geht nicht“). */
// onSave (Entscheidung vom 20.12.2026, nur Selbstreflexion als Entwurf): Getipptes wird vorher als Entwurf gespeichert,
// dann öffnet das PDF. Ohne onSave bleibt es bei der Bitte, zuerst zu speichern.
export function PdfButton({ saved, dirty, onOpen, onSave }: { saved: boolean; dirty: boolean; onOpen: () => void; onSave?: () => Promise<boolean> }) {
  const t = useTexts().form.pdf
  const [busy, setBusy] = useState(false)
  const click = async () => {
    if (dirty && onSave) {
      if (busy) return
      setBusy(true)
      try { if (await onSave()) onOpen() } finally { setBusy(false) }
      return
    }
    if (!saved) useUiStore.getState().showToast(t.needsSave, 'info')
    else if (dirty) useUiStore.getState().showToast(t.dirty, 'info')
    else onOpen()
  }
  return <Button size="sm" icon="download" data-testid="form-pdf" title={saved || (dirty && onSave) ? t.hint : t.needsSave} loading={busy} onClick={click}>{t.button}</Button>
}

export function StatusChip({ status }: { status: string | undefined }) {
  const t = useTexts().form.status
  return status === 'completed' ? <Chip tone="ok" icon="check">{t.completed}</Chip> : status === 'draft' ? <Chip tone="warn" icon="pencil">{t.draft}</Chip> : <Chip tone="brand">{t.fresh}</Chip>
}

/** Seite, wenn der Bogen nicht geöffnet werden kann: sagt warum und führt zurück.
 *  Ziele-Nachtrag Z2: kind 'pdf' ist dagegen ein reiner Hinweis im Zielvereinbarungsbogen (nichts wird gestoppt):
 *  Für das Jahr liegt die Zielvereinbarung schon als PDF vor, eine digitale darf zusätzlich angelegt werden, das PDF
 *  bleibt unverändert. Nicht im Druck. */
// self: Bogen aus „Mein Bereich“ (eigene Selbstreflexion): zurück nach /ich statt in die Team-Liste (Klick-Prüfung 19.12.2026)
export function FormNotice({ kind, self = false }: { kind: 'missing' | 'wrong' | 'denied' | 'error' | 'pdf'; self?: boolean }) {
  const all = useTexts()
  const t = all.form.wrong
  const router = useRouter()
  // Zurück in die Team-Liste mit dem zuletzt gewählten Jahr und Filter (U02)
  const teamHref = useTeamHref()
  if (kind === 'pdf') {
    return (
      <p role="note" data-testid="form-notice-pdf" className="no-print mb-4 flex items-start gap-2 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2.5 text-sm text-ink">
        <Icon name="file-text" size={16} className="mt-0.5 shrink-0 text-nw-blue" />
        <span className="min-w-0">{all.form.goalsCheck.pdf}</span>
      </p>
    )
  }
  return (
    <Pane>
      <div role="alert" data-testid="form-notice">
        <EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.title}</span>} hint={kind === 'denied' ? all.progress.denied : kind === 'wrong' ? t.text : kind === 'missing' ? t.missing : t.error}
          action={<Button onClick={() => router.push(self ? '/ich' : teamHref)}>{self ? t.backMe : t.back}</Button>} />
      </div>
    </Pane>
  )
}
