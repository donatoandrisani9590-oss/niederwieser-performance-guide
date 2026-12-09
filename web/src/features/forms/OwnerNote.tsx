'use client'
import type { FormContext } from '@/domain/documents'
import { isReadOnly } from '@/data/write'
import { useTexts } from '@/i18n'
import { Icon } from '@/ui/components/Icon'

// Ziele-Nachtrag Z1: Infozeile, wem eine neue Unterlage gehört, die HR oder ein Mitbeurteilender im Namen der
// Führungskraft anlegt (ctx.onBehalf aus useFormContext, nur mit Schalter). Vor dem ersten Speichern „im Namen von …“,
// danach „gehört …“ (setCtx behält onBehalf); nach dem Neuladen ist es eine vorhandene Unterlage, die Zeile entfällt.
// Person ohne verknüpfte Führungskraft (noOwner): Hinweis, den Namen selbst einzutragen. Nicht in der Leseprobe (dort
// wird nichts angelegt), nicht im Druck. Nur Anzeige, ändert nichts an der Unterlage.
export type OwnerNoteKind = 'goals'

export function OwnerNote({ kind, ctx }: { kind: OwnerNoteKind; ctx: FormContext }) {
  const t = useTexts().form.owner[kind]
  if (!ctx.onBehalf || isReadOnly()) return null
  const name = ctx.managerName.trim()
  const hint = !!ctx.noOwner
  return (
    <p role="note" data-testid={hint ? `${kind}-owner-hint` : `${kind}-owner-note`} className="mb-4 flex items-start gap-2 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2.5 text-sm text-ink print:hidden">
      <Icon name="info" size={16} className="mt-0.5 shrink-0 text-nw-blue" />
      <span>{hint ? t.hint : ctx.existing ? t.after(name) : t.before(name)}</span>
    </p>
  )
}
