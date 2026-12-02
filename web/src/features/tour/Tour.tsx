'use client'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import type { Role } from '@/domain/roles'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { Icon } from '@/ui/components/Icon'
import { trapTab } from '@/ui/components/useFocusTrap'
import { markSeen, seenTours, tourFor, tourIdFor, visibleTarget, type TourId, type TourStep } from './tours'

const available = (s: TourStep) => !s.target || !!visibleTarget(s.target)

// Rundgang: Beim ersten Besuch einer Seite wird eine Stelle nach der anderen hervorgehoben und kurz erklärt.
// Der Rest der Seite ist solange abgedunkelt. „Überspringen“ und Esc beenden ihn; über „Rundgang“ im Menü startet er erneut.
export const useTour = create<{ active: TourId | null; start: (id: TourId) => void; stop: () => void }>((set) => ({
  active: null, start: (id) => set({ active: id }), stop: () => set({ active: null }),
}))

const PAD = 6, GAP = 12
// Automatisch gesteuerte Browser (Tests) bekommen den Rundgang nicht von selbst, sonst läge er über jedem Ablauf
const autoAllowed = () => !navigator.webdriver || (window as { __nwTourAuto?: boolean }).__nwTourAuto === true
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Startet den Rundgang einer Seite beim ersten Besuch, sobald ihr Inhalt steht und kein Fenster offen ist. */
function useAutoStart(pathname: string) {
  useEffect(() => {
    const id = tourIdFor(pathname)
    if (!id || !autoAllowed() || seenTours().includes(id)) return
    let tries = 0, calm = 0
    const timer = window.setInterval(() => {
      tries += 1
      if (useTour.getState().active) return
      // erst, wenn nichts mehr lädt und kein Fenster offen ist, und das zweimal hintereinander
      calm = document.querySelector('[role="dialog"], [role="alertdialog"], #nw-main [aria-busy="true"]:not(button)') ? 0 : calm + 1
      if (calm >= 2) { window.clearInterval(timer); if (!seenTours().includes(id)) useTour.getState().start(id) }
      else if (tries > 60) window.clearInterval(timer)
    }, 350)
    return () => window.clearInterval(timer)
  }, [pathname])
}

export function TourLayer({ pathname, role }: { pathname: string; role?: Role }) {
  const t = useTexts()
  const active = useTour((s) => s.active)
  useAutoStart(pathname)
  // Seitenwechsel beendet einen laufenden Rundgang
  useEffect(() => () => useTour.getState().stop(), [pathname])
  if (!active) return null
  return <TourRun key={active} id={active} steps={tourFor(active, t, role)} />
}

function TourRun({ id, steps: all }: { id: TourId; steps: TourStep[] }) {
  const t = useTexts().tour
  // Nur Stellen, die es gerade gibt (einmal beim Start bestimmt)
  const [steps] = useState(() => all.filter(available))
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null)
  const [cardH, setCardH] = useState(0)
  const card = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLElement | null>(null)
  const step = steps[i]

  const close = useCallback(() => { markSeen(id); useTour.getState().stop() }, [id])
  useEffect(() => { if (steps.length === 0) close() }, [steps.length, close])
  // Fokus beim Ende zurück an die Stelle, von der der Rundgang kam
  useEffect(() => { back.current = document.activeElement as HTMLElement | null; return () => { markSeen(id); back.current?.focus?.() } }, [id])

  const measure = useCallback(() => {
    const el = step?.target ? visibleTarget(step.target) : null
    if (!el) { setRect(null); return }
    const r = el.getBoundingClientRect()
    const top = Math.max(4, r.top - PAD), left = Math.max(4, r.left - PAD)
    const bottom = Math.min(window.innerHeight - 4, r.bottom + PAD), right = Math.min(window.innerWidth - 4, r.right + PAD)
    setRect({ top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) })
  }, [step])

  useLayoutEffect(() => {
    const el = step?.target ? visibleTarget(step.target) : null
    if (el) {
      // Stelle und Karte zusammen in die Mitte rollen, damit die Karte daneben Platz hat. Ist die Stelle dafür zu
      // hoch, kommt ihr Anfang nach oben (unter die Kopfzeile am Handy) und die Karte liegt über ihrem unteren Teil.
      const head = document.querySelector<HTMLElement>('[data-tour="head"]')?.offsetHeight ?? 0
      const free = window.innerHeight - head - el.getBoundingClientRect().height - (card.current?.offsetHeight ?? 0) - GAP - 2 * PAD
      const margin = el.style.scrollMarginTop
      el.style.scrollMarginTop = `${head + (free >= 16 ? free / 2 : PAD + 8)}px`
      el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' })
      el.style.scrollMarginTop = margin
    }
    card.current?.focus({ preventScroll: true })
    let raf = 0
    const sync = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure) }
    sync()
    window.addEventListener('scroll', sync, true); window.addEventListener('resize', sync)
    // nach dem weichen Rollen noch einmal nachmessen
    const late = window.setTimeout(sync, 450)
    // Höhe der Karte: bestimmt, ob sie unter oder über die Stelle passt
    const watch = new ResizeObserver(() => setCardH(card.current?.offsetHeight ?? 0))
    if (card.current) watch.observe(card.current)
    return () => { cancelAnimationFrame(raf); window.clearTimeout(late); watch.disconnect(); window.removeEventListener('scroll', sync, true); window.removeEventListener('resize', sync) }
  }, [step, measure])

  if (!step) return null
  const last = i === steps.length - 1
  const next = () => (last ? close() : setI(i + 1))
  const prev = () => setI(Math.max(0, i - 1))
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (card.current && trapTab(e, card.current)) return
    if (e.key === 'Escape') { e.preventDefault(); close() }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next() }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
  }

  const vw = window.innerWidth, vh = window.innerHeight
  const cardW = Math.min(380, vw - 24)
  // Einleitung ohne Stelle: alles abgedunkelt, Karte in der Mitte
  const r = rect ?? { top: vh / 2, left: vw / 2, width: 0, height: 0 }
  const below = r.top + r.height + GAP + cardH <= vh - 8
  const above = r.top - GAP - cardH >= 8
  // Passt sie weder darunter noch darüber, dann daneben; erst wenn auch das nicht geht, über den unteren Teil der Stelle
  const right = r.left + r.width + GAP + cardW <= vw - 8
  const beside = !!rect && !below && !above && (right || r.left - GAP - cardW >= 8)
  const top = !rect ? Math.max(12, (vh - cardH) / 2) : below ? r.top + r.height + GAP : above ? r.top - GAP - cardH
    : beside ? Math.max(8, Math.min(r.top, vh - cardH - 12)) : Math.max(8, vh - cardH - 12)
  const left = beside ? (right ? r.left + r.width + GAP : r.left - GAP - cardW) : Math.max(12, Math.min(r.left + r.width / 2 - cardW / 2, vw - cardW - 12))
  const shade = 'fixed z-[80] bg-ink/50'

  return createPortal(
    <div data-testid="tour" className="no-print">
      {/* Vier Flächen um die Stelle: Der Rest ist abgedunkelt und nicht anklickbar */}
      <div aria-hidden className={shade} style={{ top: 0, left: 0, right: 0, height: r.top }} />
      <div aria-hidden className={shade} style={{ top: r.top + r.height, left: 0, right: 0, bottom: 0 }} />
      <div aria-hidden className={shade} style={{ top: r.top, left: 0, width: r.left, height: r.height }} />
      <div aria-hidden className={shade} style={{ top: r.top, left: r.left + r.width, right: 0, height: r.height }} />
      {/* Die Stelle selbst bleibt hell, ist während des Rundgangs aber gesperrt */}
      {rect && <div aria-hidden data-testid="tour-spot" className="fixed z-[80] rounded-lg border-2 border-nw-blue" style={{ top: r.top, left: r.left, width: r.width, height: r.height }} />}
      <div ref={card} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1} onKeyDown={onKey} data-testid="tour-card"
        className="fixed z-[81] rounded-card border border-line bg-white p-4 shadow-float outline-none motion-safe:animate-fade-in" style={{ top, left, width: cardW }}>
        <div className="flex items-start gap-2">
          <h2 id="tour-title" className="min-w-0 flex-1 text-md font-semibold text-nw-blue">{step.title}</h2>
          <button type="button" onClick={close} aria-label={t.close} title={t.close} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-60 hover:bg-nw-blue-06 hover:text-nw-blue"><Icon name="x" size={16} /></button>
        </div>
        <p id="tour-text" className="mt-1.5 text-sm text-ink">{step.text}</p>
        <p className="mt-3 text-xs text-ink-60 tnum" data-testid="tour-count" aria-live="polite">{t.count(i + 1, steps.length)}</p>
        <div className="mt-2 flex items-center justify-end gap-2">
          {!last && <Button variant="ghost" size="md" className="mr-auto" onClick={close}>{t.skip}</Button>}
          {i > 0 && <Button variant="secondary" size="md" onClick={prev}>{t.back}</Button>}
          <Button variant="primary" size="md" onClick={next} data-testid="tour-next">{last ? t.done : t.next}</Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Knopf: den Rundgang der aktuellen Seite (noch einmal) starten. Im Menü mit Text, in einer Kopfzeile nur als Symbol. */
export function TourReplay({ pathname, onStart, compact }: { pathname: string; onStart?: () => void; compact?: boolean }) {
  const t = useTexts().tour
  const id = tourIdFor(pathname)
  if (!id) return null
  const run = () => { onStart?.(); window.setTimeout(() => useTour.getState().start(id), 0) }
  if (compact) return <Button variant="ghost" size="lg" icon="info" iconOnly aria-label={t.replay} data-testid="tour-replay" onClick={run} />
  return (
    <button type="button" data-testid="tour-replay" onClick={run}
      className="mt-2 flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-ink-60 transition-colors duration-150 hover:bg-nw-blue-06 hover:text-nw-blue">
      <Icon name="info" size={16} className="shrink-0" />{t.replay}
    </button>
  )
}
