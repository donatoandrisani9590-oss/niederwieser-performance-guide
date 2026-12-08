'use client'
import { useId, useRef, useState, type ReactNode } from 'react'
import { locale, useTexts } from '@/i18n'
import { Icon } from '@/ui/components/Icon'
import { topUpDigits, topUpHigh, topUpKeyGuard, topUpMissingReason, topUpOf, topUpReasonOf, withTopUp } from '@/domain/bonusTopUp'
import { useUiStore } from '@/state/uiStore'
import { PrintText, printSwap, useGrow, useReadOnly } from './parts'

// Sonderaufstockung zum Bonus (Wunsch des Auftraggebers vom 07.12.2026): ein freiwilliger Zusatzbetrag für besonderes
// Engagement, unabhängig von den Zielen. Steht unter der Bonus-Berechnung, die selbst Zeichen für Zeichen bleibt, wie sie
// ist. Die Auszahlung laut Zielen, die Aufstockung und die Summe stehen je in eigener Zeile; GPS und Zielerreichung
// ändern sich nicht. Ohne Schalter (editable false) zeigt der Kasten einen gespeicherten Betrag nur lesend.
// Sonderaufstockung P2: Eintragen und ändern darf nur die Führungskraft. Für HR und Mitbeurteilende (leadOnly) sagt der
// Lesezweig das, und eine fehlende Begründung steht dort nur als Hinweis (keine Sperre, ergänzen kann nur die Führungskraft).
// Keine KI-Formulierungshilfe an der Begründung und kein Kommentar-Anker: Bonus-Themen bleiben in der Unterlage.
export function BonusTopUp({ fd, onChange, planned, goalTotal, editable, leadOnly = false, showMissing, note }: {
  fd: Record<string, unknown>
  onChange: (patch: Record<string, string>) => void
  planned: number
  goalTotal: number
  /** Eingabe frei: Schalter an, Bogen nicht im Lesemodus */
  editable: boolean
  /** Sonderaufstockung P2: Schalter an, aber dieses Konto ist nicht die Führungskraft (HR, Mitbeurteilende): nur lesen */
  leadOnly?: boolean
  /** Fehlende Begründung deutlich zeigen (nach dem Versuch abzuschließen) */
  showMissing: boolean
  /** „Eingetragen von …“ */
  note?: ReactNode
}) {
  const texts = useTexts()
  const t = texts.form.bonusCalc
  const ro = useReadOnly()
  const amountId = useId(), reasonId = useId(), hintId = useId(), errId = useId()
  const skip = useRef({ n: 0 })
  const [touched, setTouched] = useState(false)
  // UX U1: misst wie die Felder im Bogen auch nach einem Schrittwechsel oder einer neuen Breite neu; ausgeblendet bleibt
  // die Mindesthöhe. Im Druck steht die Begründung ganz (PrintText).
  const grow = useGrow()

  const can = editable && !ro
  const topUp = topUpOf(fd)
  const reason = topUpReasonOf(fd)
  if (!can && topUp === 0) return null
  const sum = withTopUp({ total: goalTotal }, fd)
  const eur = (v: number) => `${Math.round(v).toLocaleString(locale())} €`
  const missing = can && topUpMissingReason(fd)
  const flagMissing = missing && (touched || showMissing)
  const high = topUpHigh(fd, planned)

  return (
    <div className="mt-3 rounded-lg border border-line p-3" data-testid="bonus-topup">
      <h3 className="mb-2 text-sm font-semibold text-nw-blue">{t.topUpTitle}</h3>
      {can ? (
        <>
          <label htmlFor={amountId} className="dlg-label">{t.topUp}{' '}<span className="font-normal text-ink-60">{texts.form.fields.optional}</span></label>
          <div className="flex items-center gap-2">
            <input id={amountId} data-testid="bonus-topup-amount" type="text" inputMode="numeric" autoComplete="off" placeholder="0" value={String(fd.bonusTopUp ?? '')} aria-describedby={hintId}
              onFocus={() => { skip.current.n = 0 }} onBlur={() => { skip.current.n = 0 }}
              onKeyDown={(e) => { if (topUpKeyGuard(e.key, skip.current)) { e.preventDefault(); if (e.key === ',') useUiStore.getState().showToast(t.wholeEuros, 'info') } }}
              onChange={(e) => onChange({ bonusTopUp: topUpDigits(e.target.value) })}
              className="dlg-input w-40 text-right tnum" />
            <span aria-hidden className="text-sm text-ink-60">€</span>
          </div>
          <p id={hintId} className="mt-1 text-xs text-ink-60">{t.topUpHint}</p>
          {high && <p role="status" data-testid="bonus-topup-high" className="mt-1 flex items-start gap-1.5 text-xs text-warn"><Icon name="info" size={14} className="mt-px shrink-0" />{t.topUpHigh}</p>}
          {(topUp > 0 || reason.trim() !== '') && (
            <div className="mt-3">
              <label htmlFor={reasonId} className="dlg-label">{t.topUpReason}{topUp > 0 && <>{' '}<span className="font-normal text-ink-60">{t.required}</span></>}</label>
              <textarea ref={grow} id={reasonId} data-testid="bonus-topup-reason" rows={2} value={reason} placeholder={t.topUpReasonPh}
                aria-invalid={flagMissing || undefined} aria-describedby={flagMissing ? errId : undefined}
                onBlur={() => setTouched(true)} onChange={(e) => onChange({ bonusTopUpReason: e.target.value })}
                className={`dlg-input w-full resize-none overflow-hidden${printSwap(reason)}`} />
              <PrintText value={reason} />
              {flagMissing && <p id={errId} role="status" data-testid="bonus-topup-missing" className="mt-1 flex items-start gap-1.5 text-xs text-danger"><Icon name="info" size={14} className="mt-px shrink-0" />{t.topUpMissing}</p>}
            </div>
          )}
        </>
      ) : (
        <>
          <p className="text-sm text-ink-60">{t.amount}: <span className="font-semibold tnum text-ink" data-testid="bonus-topup-value">{eur(topUp)}</span></p>
          {reason.trim() && <div className="mt-2"><div className="text-xs font-medium text-ink-60">{t.topUpReason}</div><p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-ink">{reason}</p></div>}
          {leadOnly && topUpMissingReason(fd) && <p data-testid="bonus-topup-reason-open" className="mt-1 flex items-start gap-1.5 text-xs text-warn"><Icon name="info" size={14} className="mt-px shrink-0" />{t.topUpReasonOpen}</p>}
          <p className="mt-1 text-xs text-ink-60">{t.topUpHint}</p>
          {leadOnly && <p data-testid="bonus-topup-lead-only" className="mt-1 text-xs text-ink-60">{t.topUpLeadOnly}</p>}
        </>
      )}
      {note}
      {topUp > 0 && (
        <div className="mt-3 border-t border-line pt-3 text-sm">
          <p className="flex flex-wrap justify-between gap-x-3 text-ink-60"><span>{t.byGoals}</span><span className="tnum">{eur(sum.goalBased)}</span></p>
          <p className="flex flex-wrap justify-between gap-x-3 text-ink-60"><span>{t.topUpLine}</span><span className="tnum">+ {eur(sum.topUp)}</span></p>
          <p className="mt-1 flex flex-wrap justify-between gap-x-3 font-semibold text-nw-blue" data-testid="bonus-grand-total"><span>{t.totalTopUp}</span><span className="tnum">{eur(sum.total)}</span></p>
        </div>
      )}
    </div>
  )
}
