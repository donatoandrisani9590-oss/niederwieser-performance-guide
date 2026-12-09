'use client'
import Link from 'next/link'
import { useEffect, useId } from 'react'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { DialogButtons, Modal } from '@/ui/components/Modal'

/**
 * Inzwischen gelöscht G2 (Entscheidung des Auftraggebers vom 08.12.2026, Antwort 2 „ja“): Hinweis, wenn die geöffnete
 * Unterlage beim Speichern nicht mehr da ist (saveDocument meldet DeletedMeanwhile, geschrieben wurde nichts). Die
 * Eingaben bleiben im Bogen. Der Weg zurück ist vorsichtig formuliert, weil nicht jede Löschung über den Papierkorb geht;
 * HR bekommt den Link zum Papierkorb (neues Fenster, der Bogen bleibt offen). „Erneut speichern“ speichert normal (ohne
 * „Trotzdem“), „Drucken“ sichert die Eingaben, auch ungespeicherte (Druckfassung der Textfelder).
 * Anfangsfokus: Modal fokussiert den ersten Knopf, das ist „Zurück zum Bogen“ (Links zählen nicht, „Drucken“ steht
 * hinter den Hauptknöpfen). Diese Reihenfolge deshalb so lassen.
 * Fassungen: 'team' Beurteilung und Zielvereinbarung (G2). Inzwischen gelöscht G3, Selbstreflexion: 'self' wie 'team'
 * mit eigenem Text und Weg, ohne Papierkorb-Link; 'replaced', wenn es für das Jahr inzwischen eine andere Selbstreflexion
 * gibt: kein „Erneut speichern“ (es gäbe nichts, wohin), „Drucken“ ist der Hauptknopf.
 */
export function DeletedDialog({ variant, hr, busy, again, onRetry, onBack }: { variant: 'team' | 'self' | 'replaced'; hr: boolean; busy: boolean; again?: boolean; onRetry: () => void; onBack: () => void }) {
  const d = useTexts().form.deleted
  // Nachbesserung nach der Gesamtprüfung: Text und Weg als Beschreibung des Dialogs (aria-describedby). Der Fokus steht
  // auf „Zurück zum Bogen“; ohne Verknüpfung erführen Vorleser nicht, dass nichts gespeichert ist und was zu tun ist.
  const id = useId()
  // Nachbesserung nach der Gesamtprüfung (WCAG 2.4.3): Nach dem Schließen zurück in den Bogen statt an den Seitenanfang.
  // Ausgelöst per Klick war der Speicherknopf beim Öffnen gesperrt, Modal gibt den Fokus dann an <body> zurück. Nur in
  // diesem Fall auf den Knopf in der Fußleiste („Entwurf speichern“, sonst den Hauptknopf); hat ein anderer Dialog oder
  // ein Feld den Fokus, bleibt er dort.
  useEffect(() => () => {
    window.setTimeout(() => {
      const a = document.activeElement
      if (a && a !== document.body) return
      document.querySelector<HTMLElement>('[data-testid="form-bar"] button[aria-keyshortcuts]:not([disabled]), [data-testid="form-bar"] button.bg-nw-blue:not([disabled])')?.focus({ preventScroll: true })
    }, 0)
  }, [])
  const print = () => {
    onBack()
    // erst nach dem Schließen, damit der Hinweis nicht mitgedruckt wird
    window.setTimeout(() => { try { window.print() } catch { /* Drucken nicht möglich */ } }, 150)
  }
  const text = variant === 'self' ? d.selfText : variant === 'replaced' ? d.replacedText : d.text
  const way = variant === 'self' ? d.waySelf : variant === 'replaced' ? d.wayReplaced : hr ? d.wayHr : d.way
  const trash = hr && variant === 'team'
  return (
    <Modal title={d.title} onClose={onBack} busy={busy} describedBy={`${id}-t ${id}-w`}>
      <div data-testid="doc-deleted" data-variant={variant}>
        <p id={`${id}-t`} className="text-sm text-ink">{text}</p>
        <p id={`${id}-w`} className="mt-2 text-sm text-ink">{way}</p>
        {trash && (
          <Link href="/hr/papierkorb" target="_blank" rel="noopener noreferrer" data-testid="doc-deleted-trash"
            className="mt-2 inline-flex items-center rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline print:hidden max-sm:min-h-11">
            {d.trash}<span className="sr-only">{` (${d.newWindow})`}</span>
          </Link>
        )}
      </div>
      {variant === 'replaced' ? (
        <DialogButtons okLabel={d.print} okDisabled={false} onOk={print} cancelLabel={d.back} cancelDisabled={busy} onCancel={onBack} />
      ) : (
        <>
          {/* Nachbesserung nach der Gesamtprüfung: „Erneut speichern“ ohne Erfolg (noch nicht zurückgeholt) sagt das an. Die
              Hülle steht immer (Live-Region); während des Speicherns leer, damit jeder weitere Versuch neu angesagt wird. */}
          <p role="status" data-testid="doc-deleted-again" className={again && !busy ? 'mt-3 text-sm text-ink' : 'sr-only'}>{again && !busy ? d.again : ''}</p>
          <DialogButtons okLabel={d.retry} okDisabled={false} okLoading={busy} onOk={onRetry} cancelLabel={d.back} cancelDisabled={busy} onCancel={onBack} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-sm text-ink-60">{d.safe}</p>
            <Button data-testid="doc-deleted-print" className="max-sm:min-h-11" disabled={busy} onClick={print}>{d.print}</Button>
          </div>
        </>
      )}
    </Modal>
  )
}
