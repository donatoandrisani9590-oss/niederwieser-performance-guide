'use client'
// Änderung begründen (freigegeben am 22.12.2026, docs/konzept/AENDERUNG-BEGRUENDEN.md): Wer eine schon einmal
// abgeschlossene Beurteilung geändert wieder abschließt, sieht die Änderung alt und neu und nennt den Grund. Im selben
// Fenster wird der Mitarbeiter informiert (freigegeben), oder die Führungskraft entscheidet über die erste Freigabe.
import type { Recompletion, ReleaseMode } from '@/domain/recompletion'
import { changeReasonOk } from '@/domain/reviewChanges'
import { ChangeList } from '@/features/reader/ChangeList'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { DialogButtons, Modal } from '@/ui/components/Modal'

export function ChangeDialog({ ask, name, noMail, gaps, reason, onReason, onOk, onCancel }: {
  ask: Recompletion; name: string
  /** Zuständige Führungskraft, aber der Mitarbeiter hat keine E-Mail-Adresse: Freigeben geht nicht */
  noMail: boolean
  /** Offene Punkte der Abschluss-Prüfung (wie im Fenster „Beurteilung abschließen?“) */
  gaps: string[]
  reason: string; onReason: (v: string) => void
  /** share: gleich informieren oder freigeben; ohne Angabe nur abschließen */
  onOk: (share?: ReleaseMode) => void
  onCancel: () => void
}) {
  const t = useTexts()
  const r = t.reshare, a = r.ask
  const { mode, shared } = ask
  const ready = changeReasonOk(reason)
  const what = mode === 'inform' ? a.inform(name) : mode === 'choose' ? a.choose(name) : shared ? a.later(name) : a.note(name)
  const hint = mode === 'inform' ? r.reasonHint : mode === 'choose' ? a.hintChoose : shared ? a.hintLater : a.hintNote
  return (
    <Modal title={a.title} onClose={onCancel} size="lg">
      <div data-testid="change-dialog" data-mode={mode}>
        <h4 className="mb-2 text-sm font-semibold text-nw-blue">{mode === 'inform' ? r.changesTitle : a.sinceDone}</h4>
        <div className="max-h-56 overflow-y-auto rounded-lg border border-line bg-white px-3 py-2" tabIndex={0} role="group" aria-label={mode === 'inform' ? r.changesTitle : a.sinceDone}><ChangeList changes={ask.changes} testid="complete-changes" /></div>
        {gaps.length > 0 && <div className="mt-4 text-sm text-ink"><p>{t.form.check.open}</p><ul className="mt-1 list-disc space-y-1 pl-5">{gaps.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        <label htmlFor="complete-reason" className="dlg-label mt-4">{r.reason}</label>
        <textarea id="complete-reason" rows={3} className="dlg-input w-full" aria-describedby="complete-reason-hint" value={reason} onChange={(e) => onReason(e.target.value)} />
        <p id="complete-reason-hint" className="mt-1 text-xs text-ink-60">{hint}</p>
        <p className="mt-3 text-sm text-ink" data-testid="change-effect">{what}{noMail ? ` ${a.noMail(name)}` : ''}</p>
        <DialogButtons okLabel={mode === 'inform' ? a.okInform : mode === 'choose' ? a.okShare : a.ok} okDisabled={!ready} onOk={() => onOk(mode === 'inform' ? 'inform' : mode === 'choose' ? 'first' : undefined)} onCancel={onCancel}
          extra={mode === 'choose' ? <Button disabled={!ready} onClick={() => onOk()}>{a.okOnly}</Button> : undefined} />
      </div>
    </Modal>
  )
}
