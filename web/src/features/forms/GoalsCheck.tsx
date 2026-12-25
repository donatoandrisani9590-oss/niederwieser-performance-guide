'use client'
import { useId } from 'react'
import { useTexts } from '@/i18n'
import { Icon } from '@/ui/components/Icon'
import { DialogButtons, Modal } from '@/ui/components/Modal'

// Ziele-Nachtrag Z2: keine doppelte digitale Zielvereinbarung. Nur im Zielvereinbarungsbogen, nur mit Schalter und nur
// im Namen der Führungskraft (useFormContext und GoalsForm). Nur Anzeige, ändert nichts an einer Unterlage.

/** Infozeile: Die Adresse ohne Kennung hat die vorhandene digitale Zielvereinbarung geöffnet, statt eine zweite anzulegen. Nicht im Druck. */
export function GoalsOpenedNote({ year }: { year: string }) {
  const t = useTexts().form.goalsCheck
  return (
    <p role="note" data-testid="goals-existing-opened" className="no-print mb-4 flex items-start gap-2 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2.5 text-sm text-ink">
      <Icon name="info" size={16} className="mt-0.5 shrink-0 text-nw-blue" />
      <span className="min-w-0">{t.opened(year)}</span>
    </p>
  )
}

/**
 * Rückfrage vor dem ersten Schreiben: Inzwischen gibt es für Person und Jahr eine digitale Zielvereinbarung (z. B. aus
 * der bisherigen App). Es wurde nichts gespeichert. „Vorhandene öffnen“ öffnet sie über ihre Kennung, „Zurück“ lässt die
 * Eingaben im Bogen stehen. Text und Hinweis sind als Beschreibung mit dem Dialog verknüpft (Vorleser).
 */
export function GoalsRaceDialog({ year, onOpen, onBack }: { year: string; onOpen: () => void; onBack: () => void }) {
  const t = useTexts().form.goalsCheck.race
  const id = useId()
  return (
    <Modal title={t.title} onClose={onBack} describedBy={`${id}-t ${id}-n`}>
      <div data-testid="goals-race">
        <p id={`${id}-t`} className="text-sm text-ink">{t.text(year)}</p>
        <p id={`${id}-n`} className="mt-2 text-sm text-ink-60">{t.note}</p>
      </div>
      <DialogButtons okLabel={t.open} okDisabled={false} onOk={onOpen} cancelLabel={t.back} onCancel={onBack} />
    </Modal>
  )
}
