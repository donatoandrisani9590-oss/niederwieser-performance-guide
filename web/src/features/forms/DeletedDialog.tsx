'use client'
import Link from 'next/link'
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
 * hinter den Hauptknöpfen). Diese Reihenfolge deshalb so lassen. In G2 nur für Beurteilung und Zielvereinbarung
 * ('team'); die Selbstreflexion ergänzt G3.
 */
export function DeletedDialog({ variant, hr, busy, onRetry, onBack }: { variant: 'team'; hr: boolean; busy: boolean; onRetry: () => void; onBack: () => void }) {
  const d = useTexts().form.deleted
  const print = () => {
    onBack()
    // erst nach dem Schließen, damit der Hinweis nicht mitgedruckt wird
    window.setTimeout(() => { try { window.print() } catch { /* Drucken nicht möglich */ } }, 150)
  }
  return (
    <Modal title={d.title} onClose={onBack} busy={busy}>
      <div data-testid="doc-deleted" data-variant={variant}>
        <p className="text-sm text-ink">{d.text}</p>
        <p className="mt-2 text-sm text-ink">{hr ? d.wayHr : d.way}</p>
        {hr && (
          <Link href="/hr/papierkorb" target="_blank" rel="noopener noreferrer" data-testid="doc-deleted-trash"
            className="mt-2 inline-flex items-center rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline print:hidden max-sm:min-h-11">
            {d.trash}<span className="sr-only">{` (${d.newWindow})`}</span>
          </Link>
        )}
      </div>
      <DialogButtons okLabel={d.retry} okDisabled={false} okLoading={busy} onOk={onRetry} cancelLabel={d.back} cancelDisabled={busy} onCancel={onBack} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <p className="text-sm text-ink-60">{d.safe}</p>
        <Button data-testid="doc-deleted-print" className="max-sm:min-h-11" disabled={busy} onClick={print}>{d.print}</Button>
      </div>
    </Modal>
  )
}
