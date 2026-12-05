'use client'
import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { scrollEdges } from './scrollEdges'

// Hülle für breite Tabellen (U18b), gemeinsam für alle seitlich rollenden Tabellen. Gibt die bisherige Hülle unverändert
// aus: overflow-x-auto, Fokusrahmen, per Tab erreichbar (tabIndex 0, nötig für die axe-Regel scrollable-region-focusable),
// dazu role, aria-label und Zusatzklassen des Aufrufers. Neu ist nur ein Rahmen „relative“ darum.
// Kantenhinweis: Solange rechts noch Spalten verborgen sind, liegt am rechten Rand ein Verlauf nach Weiß. Er ist ein
// eigenes Element neben der Hülle, kein mask-image (das schnitte den Fokusrahmen ab), ohne Übergang, nicht klickbar,
// für Screenreader verborgen und im Druck aus (no-print). Die Ecken folgen dem Radius der Karte, damit der Verlauf
// nicht über deren runde Ecke hinausmalt.
// Den Zustand setzt useScrollEdges direkt am DOM der Hülle (data-edge-start, data-edge-end), ohne setState.
// scroll-pr-6: Per Tab fokussierte Zellen rollen nicht unter den Verlauf (WCAG 2.2, 2.4.11).
// Angeheftete erste Spalte (U18c, nur mit pinFirst, setzt data-pin): Steht in Spalte 1 die Person, bleibt sie beim
// seitlichen Rollen stehen. Die Regeln dazu stehen in globals.css. useScrollEdges schreibt die Breite der ersten
// Spalte als --pin-w und den Innenabstand links der Hülle als --pin-pad an die Hülle (die Spalte haftet am Innenabstand,
// etwa bei hr-process mit p-4). scroll-padding-left in der Summe hält per Tab fokussierte Zellen rechts neben der Spalte
// sichtbar (WCAG 2.2, 2.4.11). Zellen und Testanker der Tabelle bleiben unverändert, es kommt keine Zelle dazu.

/**
 * Setzt data-edge-start und data-edge-end an der Hülle, jeweils nur, wenn dort wirklich etwas weggerollt ist, und
 * schreibt die Höhe der waagrechten Bildlaufleiste als --edge-bar an den Rahmen (klassische Leisten, etwa am
 * Windows-Desktop; überlagernde Leisten ergeben 0). Der Verlauf endet darüber und überdeckt die Leiste nicht.
 * Mit pin zusätzlich die Breite der ersten Spalte als --pin-w und den Innenabstand links als --pin-pad an der Hülle.
 */
function useScrollEdges(ref: RefObject<HTMLDivElement | null>, pin: boolean) {
  useEffect(() => {
    const box = ref.current
    const frame = box?.parentElement
    if (!box || !frame) return
    // Breite der Hülle (Fenster) und der Tabelle (Inhalt, Schrift, Jahreswechsel) ändern, ob rechts etwas verborgen ist
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => sync())
    // Erste Zelle der ersten Zeile: Ihre Breite ist die Breite der angehefteten Spalte; sie wird mitbeobachtet, weil
    // sich die Spalte ändern kann, ohne dass die Tabelle breiter oder schmaler wird (Sortieren, Filtern)
    let cell: Element | null = null
    const mark = (name: string, on: boolean) => { if (box.hasAttribute(name) !== on) box.toggleAttribute(name, on) }
    const sync = () => {
      const edge = scrollEdges(box.scrollLeft, box.scrollWidth, box.clientWidth)
      mark('data-edge-start', edge.start)
      mark('data-edge-end', edge.end)
      const bar = `${Math.max(0, box.offsetHeight - box.clientHeight)}px`
      if (frame.style.getPropertyValue('--edge-bar') !== bar) frame.style.setProperty('--edge-bar', bar)
      if (!pin) return
      const first = box.querySelector('tr > :first-child')
      if (first !== cell) {
        if (cell) sizes?.unobserve(cell)
        cell = first
        if (cell) sizes?.observe(cell)
      }
      const width = `${cell instanceof HTMLElement ? cell.offsetWidth : 0}px`
      if (box.style.getPropertyValue('--pin-w') !== width) box.style.setProperty('--pin-w', width)
      const pad = `${parseFloat(getComputedStyle(box).paddingLeft) || 0}px`
      if (box.style.getPropertyValue('--pin-pad') !== pad) box.style.setProperty('--pin-pad', pad)
    }
    sync()
    box.addEventListener('scroll', sync, { passive: true })
    if (sizes) {
      sizes.observe(box)
      for (const child of Array.from(box.children)) sizes.observe(child)
    }
    // Wird die Tabelle gegen ein neues Element getauscht (z. B. key-Wechsel), das neue Kind beobachten
    const swaps = typeof MutationObserver === 'undefined' ? null : new MutationObserver((records) => {
      for (const record of records) {
        record.removedNodes.forEach((node) => { if (node instanceof Element) sizes?.unobserve(node) })
        record.addedNodes.forEach((node) => { if (node instanceof Element) sizes?.observe(node) })
      }
      sync()
    })
    swaps?.observe(box, { childList: true })
    return () => { box.removeEventListener('scroll', sync); sizes?.disconnect(); swaps?.disconnect() }
  }, [ref, pin])
}

export function TableScroll({
  children,
  className,
  role,
  ariaLabel,
  pinFirst = false,
}: {
  children: ReactNode
  /** zusätzliche Klassen der Hülle, z. B. Innenabstand */
  className?: string
  role?: 'region'
  ariaLabel?: string
  /** erste Spalte beim seitlichen Rollen anheften; nur, wenn dort die Person steht (U18c) */
  pinFirst?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  useScrollEdges(box, pinFirst)
  return (
    <div className="relative">
      <div ref={box} data-pin={pinFirst ? '' : undefined} className={`peer overflow-x-auto scroll-pr-6 focus-visible:outline-2 focus-visible:outline-nw-blue${pinFirst ? ' scroll-pl-[calc(var(--pin-pad,0px)_+_var(--pin-w,0px))]' : ''}${className ? ` ${className}` : ''}`} tabIndex={0} role={role} aria-label={ariaLabel}>
        {children}
      </div>
      <span aria-hidden="true" data-testid="edge-end" className="no-print pointer-events-none absolute top-0 right-0 bottom-[var(--edge-bar,0px)] hidden w-6 rounded-r-card bg-gradient-to-l from-white peer-data-[edge-end]:block" />
    </div>
  )
}
