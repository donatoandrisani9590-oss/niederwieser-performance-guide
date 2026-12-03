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
export const useTour = create<{ active: TourId | null; offer: TourId | null; start: (id: TourId) => void; stop: () => void; setOffer: (id: TourId | null) => void }>((set) => ({
  active: null, offer: null, start: (id) => set({ active: id, offer: null }), stop: () => set({ active: null }), setOffer: (offer) => set({ offer }),
}))

const PAD = 6, GAP = 12
// Automatisch gesteuerte Browser (Tests) bekommen den Rundgang nicht von selbst, sonst läge er über jedem Ablauf
const autoAllowed = () => !navigator.webdriver || (window as { __nwTourAuto?: boolean }).__nwTourAuto === true
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Bietet den Rundgang einer Seite beim ersten Besuch an (kleiner Hinweis am Rand, kein Fenster), sobald ihr Inhalt
 *  steht und kein Fenster offen ist. Gäbe es nur einen einzigen Schritt, bleibt der Hinweis weg. */
function useAutoStart(pathname: string, count: (id: TourId) => number) {
  const counter = useRef(count)
  useEffect(() => { counter.current = count })
  useEffect(() => {
    useTour.getState().setOffer(null)
    const id = tourIdFor(pathname)
    if (!id || !autoAllowed() || seenTours().includes(id)) return
    let tries = 0, calm = 0
    const timer = window.setInterval(() => {
      tries += 1
      if (useTour.getState().active) return
      // erst, wenn nichts mehr lädt und kein Fenster offen ist, und das zweimal hintereinander
      calm = document.querySelector('[role="dialog"], [role="alertdialog"], #nw-main [aria-busy="true"]:not(button)') ? 0 : calm + 1
      if (calm >= 2) { window.clearInterval(timer); if (!seenTours().includes(id) && counter.current(id) >= 2) useTour.getState().setOffer(id) }
      else if (tries > 60) window.clearInterval(timer)
    }, 350)
    return () => window.clearInterval(timer)
  }, [pathname])
}

export function TourLayer({ pathname, role }: { pathname: string; role?: Role }) {
  const t = useTexts()
  const active = useTour((s) => s.active)
  const offer = useTour((s) => s.offer)
  useAutoStart(pathname, (id) => tourFor(id, t, role).filter(available).length)
  // Seitenwechsel beendet einen laufenden Rundgang
  useEffect(() => () => useTour.getState().stop(), [pathname])
  if (!active) return offer ? <TourOffer id={offer} /> : null
  return <TourRun key={active} id={active} steps={tourFor(active, t, role)} />
}

/** Dezenter Hinweis statt eines Fensters: Die Seite bleibt bedienbar; der Rundgang startet nur auf Wunsch. */
function TourOffer({ id }: { id: TourId }) {
  const t = useTexts().tour
  const dismiss = () => { markSeen(id); useTour.getState().setOffer(null) }
  return createPortal(
    <div role="status" data-testid="tour-offer" className="no-print fixed bottom-[calc(9.5rem+env(safe-area-inset-bottom))] right-3 z-40 flex max-w-[min(340px,calc(100vw-24px))] items-start gap-2.5 rounded-card border border-line bg-white p-3 shadow-float motion-safe:animate-fade-in md:bottom-6 md:right-6">
      <Icon name="info" size={16} className="mt-0.5 shrink-0 text-nw-blue" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink">{t.offer}</p>
        <div className="mt-2"><Button size="sm" variant="primary" data-testid="tour-offer-start" onClick={() => useTour.getState().start(id)}>{t.offerStart}</Button></div>
      </div>
      <button type="button" onClick={dismiss} aria-label={t.offerClose} title={t.offerClose} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-60 hover:bg-nw-blue-06 hover:text-nw-blue max-sm:h-11 max-sm:w-11"><Icon name="x" size={16} /></button>
    </div>,
    document.body,
  )
}

interface Rect { top: number; left: number; width: number; height: number }
// Ecke des hellen Ausschnitts: derselbe Radius wie der Rahmen (rounded-lg)
const CORNER = 8, GLIDE = 280
/** Abgerundetes Rechteck als Pfad; zusammen mit der Fläche des Fensters (evenodd) wird daraus der helle Ausschnitt. */
function hole(r: Rect): string {
  const k = Math.max(0, Math.min(CORNER, r.width / 2, r.height / 2)), w = r.width - 2 * k, h = r.height - 2 * k
  return `M${r.left + k} ${r.top}h${w}a${k} ${k} 0 0 1 ${k} ${k}v${h}a${k} ${k} 0 0 1 ${-k} ${k}h${-w}a${k} ${k} 0 0 1 ${-k} ${-k}v${-h}a${k} ${k} 0 0 1 ${k} ${-k}z`
}
/** Steht die Stelle fest im Fenster (Menü, Knopfleiste am unteren Rand)? Dann wird nicht zu ihr gerollt. */
const pinned = (n: HTMLElement | null): boolean => !!n && n !== document.body && (/fixed|sticky/.test(getComputedStyle(n).position) || pinned(n.parentElement))

function TourRun({ id, steps: all }: { id: TourId; steps: TourStep[] }) {
  const t = useTexts().tour
  // Nur Stellen, die es gerade gibt (einmal beim Start bestimmt)
  const [steps] = useState(() => all.filter(available))
  const [i, setI] = useState(0)
  // Die gemessene Stelle gehört zu einem Schritt: Bis der neue Schritt gemessen ist, bleibt die Karte unsichtbar,
  // damit der neue Text nie an der alten Stelle aufblitzt.
  const [spot, setSpot] = useState<{ i: number; rect: Rect | null }>({ i: -1, rect: null })
  const [cardH, setCardH] = useState(0)
  const card = useRef<HTMLDivElement>(null)
  const nextBtn = useRef<HTMLButtonElement>(null)
  // Wohin der Fokus am Ende zurückgeht: dorthin, wo er vor dem Rundgang war
  const [back] = useState(() => document.activeElement as HTMLElement | null)
  const shown = useRef<Rect | null>(null)
  const step = steps[i]

  const close = useCallback(() => { markSeen(id); useTour.getState().stop() }, [id])
  useEffect(() => { if (steps.length === 0) close() }, [steps.length, close])
  // Fokus beim Ende zurück an die Stelle, von der der Rundgang kam
  useEffect(() => () => { markSeen(id); back?.focus?.({ preventScroll: true }) }, [id, back])

  const read = useCallback((): Rect | null => {
    const el = step?.target ? visibleTarget(step.target) : null
    if (!el) return null
    const b = el.getBoundingClientRect()
    const top = Math.max(4, b.top - PAD), left = Math.max(4, b.left - PAD)
    const bottom = Math.min(window.innerHeight - 4, b.bottom + PAD), right = Math.min(document.documentElement.clientWidth - 4, b.right + PAD)
    return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) }
  }, [step])

  useLayoutEffect(() => {
    const el = step?.target ? visibleTarget(step.target) : null
    const head = document.querySelector<HTMLElement>('[data-tour="head"]')?.offsetHeight ?? 0
    const box = el?.getBoundingClientRect()
    // Eine Stelle, die fest im Fenster steht und zu sehen ist, braucht kein Rollen (sonst wandert die Seite darunter weg)
    if (el && box && !(pinned(el) && box.top >= head && box.bottom <= window.innerHeight)) {
      // Stelle und Karte zusammen in die Mitte rollen, damit die Karte daneben Platz hat. Ist die Stelle dafür zu
      // hoch, kommt ihr Anfang nach oben (unter die Kopfzeile am Handy) und die Karte liegt über ihrem unteren Teil.
      const free = window.innerHeight - head - box.height - (card.current?.offsetHeight ?? 0) - GAP - 2 * PAD
      const margin = el.style.scrollMarginTop
      el.style.scrollMarginTop = `${head + (free >= 16 ? free / 2 : PAD + 8)}px`
      el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' })
      el.style.scrollMarginTop = margin
    }

    // Die Hervorhebung gleitet von der alten zur neuen Stelle (nicht, wenn das Gerät keine Bewegung wünscht).
    // Das Ziel wird in jedem Bild neu gemessen, weil die Seite währenddessen rollt.
    const from = shown.current, start = performance.now()
    let raf = 0, gliding = !!from && !reducedMotion()
    const put = (rect: Rect | null) => { shown.current = rect; setSpot({ i, rect }) }
    const frame = (now: number) => {
      const to = read()
      if (!gliding || !from || !to) { gliding = false; put(to); return }
      const p = Math.min(1, (now - start) / GLIDE), e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2
      const mix = (a: number, b: number) => a + (b - a) * e
      put({ top: mix(from.top, to.top), left: mix(from.left, to.left), width: mix(from.width, to.width), height: mix(from.height, to.height) })
      if (p < 1) raf = requestAnimationFrame(frame); else gliding = false
    }
    const sync = () => { if (gliding) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) }
    raf = requestAnimationFrame(frame)
    window.addEventListener('scroll', sync, true); window.addEventListener('resize', sync)
    // nach dem weichen Rollen noch einmal nachmessen
    const late = window.setTimeout(sync, 450)
    // Nachmessen auch, wenn sich die Seite von selbst ändert: Inhalt lädt nach, eine Liste wächst, eine Schrift kommt an
    const sizes = new ResizeObserver(sync)
    sizes.observe(document.body); if (el) sizes.observe(el)
    const changes = new MutationObserver(sync)
    changes.observe(document.getElementById('nw-main') ?? document.body, { childList: true, subtree: true })
    // Höhe der Karte: bestimmt, ob sie unter oder über die Stelle passt
    const watch = new ResizeObserver(() => setCardH(card.current?.offsetHeight ?? 0))
    if (card.current) watch.observe(card.current)
    return () => { cancelAnimationFrame(raf); window.clearTimeout(late); watch.disconnect(); sizes.disconnect(); changes.disconnect(); window.removeEventListener('scroll', sync, true); window.removeEventListener('resize', sync) }
  }, [step, i, read])

  const last = i === steps.length - 1
  const next = () => (last ? close() : setI(i + 1))
  const prev = () => setI(Math.max(0, i - 1))
  // Tasten gelten im ganzen Fenster, auch wenn der Fokus die Karte verlassen hat (Klick auf die abgedunkelte Seite):
  // Tab bleibt in der Karte, Esc beendet, Pfeiltasten blättern. Eine gedrückt gehaltene Taste blättert nicht durch.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keys.current = (e) => {
      if (!card.current || e.altKey || e.ctrlKey || e.metaKey) return
      if (trapTab(e, card.current)) return
      if (e.key === 'Escape') { e.preventDefault(); close() }
      else if (e.repeat) { if (e.key === 'Enter' || e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault() }
      else if (e.key === 'ArrowRight') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
    }
  })
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', on, true)
    return () => window.removeEventListener('keydown', on, true)
  }, [])

  const ready = !!step && spot.i === i && cardH > 0
  // Fokus auf „Weiter“, sobald die Karte steht: Mit der Eingabetaste geht es Schritt für Schritt voran
  useEffect(() => { if (ready) (nextBtn.current ?? card.current)?.focus({ preventScroll: true }) }, [ready, i])

  if (!step) return null
  const vw = document.documentElement.clientWidth, vh = window.innerHeight
  const cardW = Math.min(380, vw - 24)
  const rect = spot.rect
  // Einleitung ohne Stelle: alles abgedunkelt, Karte in der Mitte
  const r = rect ?? { top: vh / 2, left: vw / 2, width: 0, height: 0 }
  // Feste Plätze: Die Karte steht unten (am Rechner rechts unten), damit „Weiter“ nicht von Schritt zu Schritt wandert.
  // Liegt die hervorgehobene Stelle genau dort, nimmt sie den nächsten freien festen Platz (oben rechts, unten links,
  // oben links). Nur wenn alle belegt sind, rückt sie direkt über oder unter die Stelle.
  const EDGE = vw >= 640 ? 24 : 12
  const left = vw >= 640 ? vw - cardW - EDGE : (vw - cardW) / 2
  const bottomTop = vh - cardH - EDGE
  const headH = document.querySelector<HTMLElement>('[data-tour="head"]')?.offsetHeight ?? 0
  const topY = headH + EDGE
  const hit = (x: number, y: number, gap: number) => r.left < x + cardW + gap && r.left + r.width > x - gap && r.top < y + cardH + gap && r.top + r.height > y - gap
  const docks: [number, number][] = vw >= 640 ? [[left, bottomTop], [left, topY], [EDGE, bottomTop], [EDGE, topY]] : [[left, bottomTop], [left, topY]]
  const beside: [number, number] | null = r.top - GAP - cardH >= 4 ? [left, r.top - GAP - cardH] : r.top + r.height + GAP + cardH <= vh - 4 ? [left, r.top + r.height + GAP] : null
  const dock = !rect ? docks[0] : docks.find(([x, y]) => !hit(x, y, GAP)) ?? docks.find(([x, y]) => !hit(x, y, 0)) ?? beside ?? docks[0]
  const top = !rect ? Math.max(8, (vh - cardH) / 2) : dock[1]
  const centered = !rect
  const hold = (e: React.MouseEvent) => e.preventDefault()

  return createPortal(
    <div data-testid="tour" className="no-print">
      {/* Eine Fläche über dem ganzen Fenster mit einem abgerundeten Ausschnitt: Der Rest ist abgedunkelt und nicht anklickbar */}
      <svg aria-hidden className="fixed inset-0 z-[80] h-full w-full" onMouseDown={hold}>
        <path fillRule="evenodd" className="fill-ink/50" d={`M0 0H${vw}V${vh}H0Z${rect ? hole(rect) : ''}`} />
      </svg>
      {/* Die Stelle selbst bleibt hell, ist während des Rundgangs aber gesperrt */}
      {rect && <div aria-hidden data-testid="tour-spot" onMouseDown={hold} className="fixed z-[80] rounded-lg border-2 border-nw-blue" style={{ top: r.top, left: r.left, width: r.width, height: r.height }} />}
      <div ref={card} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1} data-testid="tour-card"
        className="fixed z-[81] max-h-[calc(100dvh-16px)] overflow-y-auto rounded-card border border-line bg-white p-4 shadow-float outline-none motion-safe:animate-fade-in" style={{ top, left: centered ? Math.max(12, (vw - cardW) / 2) : dock[0], width: cardW, visibility: ready ? 'visible' : 'hidden' }}>
        <div className="flex items-start gap-2">
          <h2 id="tour-title" className="min-w-0 flex-1 text-md font-semibold text-nw-blue">{step.title}</h2>
          <button type="button" onClick={close} aria-label={t.close} title={t.close} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-60 hover:bg-nw-blue-06 hover:text-nw-blue"><Icon name="x" size={16} /></button>
        </div>
        <p id="tour-text" className="mt-1.5 text-sm text-ink">{step.text}</p>
        <p className="mt-3 text-xs text-ink-60 tnum" data-testid="tour-count">{t.count(i + 1, steps.length)}</p>
        <div className="mt-2 flex items-center justify-end gap-2">
          {!last && <Button variant="ghost" size="md" className="mr-auto" onClick={close}>{t.skip}</Button>}
          {i > 0 && <Button variant="secondary" size="md" onClick={prev}>{t.back}</Button>}
          <Button ref={nextBtn} variant="primary" size="md" onClick={next} data-testid="tour-next">{last ? t.done : t.next}</Button>
        </div>
        {/* Für Vorlesehilfen: Jeder Schritt wird angesagt, auch wenn der Fokus auf „Weiter“ bleibt */}
        <div className="sr-only" aria-live="polite" aria-atomic="true">{t.count(i + 1, steps.length)}: {step.title}. {step.text}</div>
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
