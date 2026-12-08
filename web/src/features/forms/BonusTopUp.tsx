'use client'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { locale, useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { Icon } from '@/ui/components/Icon'
import { TOPUP_KEYS, TOPUP_MAX_DIGITS, topUpDigits, topUpHigh, topUpKeyGuard, topUpMissingReason, topUpOf, topUpReasonOf, topUpTooLong, withTopUp } from '@/domain/bonusTopUp'
import { useUiStore } from '@/state/uiStore'
import { Confirm, PrintText, printSwap, useGrow, useReadOnly } from './parts'

// Sonderaufstockung zum Bonus (Wunsch des Auftraggebers vom 07.12.2026): ein freiwilliger Zusatzbetrag für besonderes
// Engagement, unabhängig von den Zielen. Steht unter der Bonus-Berechnung (ohne sie am Ende des Abschnitts „Ziele“), die
// selbst Zeichen für Zeichen bleibt, wie sie ist. Die Auszahlung laut Zielen, die Aufstockung und die Summe stehen je in
// eigener Zeile; GPS und Zielerreichung ändern sich nicht. Ohne Eingaberecht (editable false: kein Schalter, nicht die
// Führungskraft, Jahr gesperrt oder Leseprobe) zeigt der Kasten einen gespeicherten Betrag nur lesend.
// Sonderaufstockung P2: Eintragen und ändern darf nur die Führungskraft. Für HR und Mitbeurteilende (leadOnly) sagt der
// Lesezweig das, und eine fehlende Begründung steht dort nur als Hinweis (keine Sperre, ergänzen kann nur die Führungskraft).
// Sonderaufstockung P3: Für die Führungskraft steht der Kasten erst offen, wenn etwas dasteht oder sie den Knopf
// „Sonderaufstockung hinzufügen“ drückt. Öffnen schreibt nichts (alte Unterlagen bekommen ohne Eingabe keine neuen
// Schlüssel). „Sonderaufstockung entfernen“ leert Betrag und Begründung nach einer Rückfrage.
// Sonderaufstockung P4: Auch ohne geplanten Bonus möglich (dann als Sonderbonus). Ohne Bonus-Berechnung (hasCalc false)
// steht unten nur die Zeile „Sonderaufstockung“, keine „Auszahlung laut Zielen“ und keine Summe; im Lesezweig entfällt
// auch diese Zeile, weil der Betrag dort schon oben steht (wie in der PDF-Ansicht). Mehr als sechs Stellen übernimmt das
// Feld nicht und sagt das in einem Hinweis, statt still zu kürzen (R5, nur Schutz gegen Tippfehler).
// Sonderaufstockung P5: Die beurteilte Person sieht die Aufstockung in der freigegebenen Fassung (Stand vom Tag des
// Teilens). Zeigt diese einen anderen Stand, steht für die Führungskraft ein Hinweis da (stale), auch wenn der Kasten zu
// ist oder sie die Aufstockung entfernt hat; unten im Kasten, damit beim Tippen nichts über dem Feld springt.
// Keine KI-Formulierungshilfe an der Begründung und kein Kommentar-Anker: Bonus-Themen bleiben in der Unterlage.
export function BonusTopUp({ fd, onChange, planned, goalTotal, hasCalc, editable, leadOnly = false, showMissing, note, stale }: {
  fd: Record<string, unknown>
  onChange: (patch: Record<string, string>) => void
  planned: number
  goalTotal: number
  /** Sonderaufstockung P4: Es gibt eine Bonus-Berechnung (geplanter Bonus und Ziele), dieselbe Bedingung wie bonus-calc */
  hasCalc: boolean
  /** Eingabe frei: Schalter an, Konto ist die Führungskraft, Jahr nicht gesperrt, keine Leseprobe (topUpEditable im Bogen); im Lesemodus des Bogens trotzdem nur lesen */
  editable: boolean
  /** Sonderaufstockung P2: Schalter an, aber dieses Konto ist nicht die Führungskraft (HR, Mitbeurteilende): nur lesen */
  leadOnly?: boolean
  /** Fehlende Begründung deutlich zeigen (nach dem Versuch abzuschließen) */
  showMissing: boolean
  /** „Eingetragen von …“ */
  note?: ReactNode
  /** Sonderaufstockung P5: Hinweis, dass die freigegebene Fassung einen anderen Stand zeigt (nur für die Führungskraft) */
  stale?: string
}) {
  const texts = useTexts()
  const t = texts.form.bonusCalc
  const ro = useReadOnly()
  const amountId = useId(), reasonId = useId(), hintId = useId(), errId = useId(), longId = useId()
  const skip = useRef({ n: 0 })
  const [touched, setTouched] = useState(false)
  // Sonderaufstockung P4 (R5): Die letzte Eingabe hatte zu viele Stellen und wurde nicht übernommen
  const [tooLong, setTooLong] = useState(false)
  // UX U1: misst wie die Felder im Bogen auch nach einem Schrittwechsel oder einer neuen Breite neu; ausgeblendet bleibt
  // die Mindesthöhe. Im Druck steht die Begründung ganz (PrintText).
  const grow = useGrow()

  const can = editable && !ro
  const topUp = topUpOf(fd)
  const reason = topUpReasonOf(fd)
  // Sonderaufstockung P3: offen, wenn ein Betrag oder eine Begründung dasteht oder der Knopf gedrückt wurde (shown).
  // shown beginnt mit dem gespeicherten Stand und wird bei jeder Eingabe gesetzt: Leert die Führungskraft einen
  // gespeicherten Betrag ohne Begründung, bleibt der Kasten offen.
  const [shown, setShown] = useState(() => topUpOf(fd) > 0 || topUpReasonOf(fd).trim() !== '')
  const [askRemove, setAskRemove] = useState(false)
  const amountRef = useRef<HTMLInputElement>(null), addRef = useRef<HTMLButtonElement>(null)
  // Fokus nach dem nächsten Zeichnen: ins Betragsfeld (Knopf gedrückt) oder zurück an den Knopf (entfernt). Läuft nach
  // dem Schließen der Rückfrage, deren Hintergrund dann nicht mehr gesperrt ist.
  const focusTo = useRef<'amount' | 'add' | null>(null)
  useEffect(() => {
    const to = focusTo.current
    if (!to) return
    focusTo.current = null
    ;(to === 'amount' ? amountRef.current : addRef.current)?.focus()
  })
  const open = topUp > 0 || reason.trim() !== '' || shown
  // Sonderaufstockung P3 (Nachbesserung): Am Handy bricht der Knopftext um, statt die Seite seitlich rollen zu lassen
  // (Italienisch ist bei 320 px länger als die Zeile). Varianten stehen nach den Grundklassen des Buttons und gewinnen.
  const wrap = 'max-w-full max-sm:h-auto max-sm:whitespace-normal max-sm:py-2 max-sm:text-left max-sm:leading-snug'
  // Sonderaufstockung P5: Der Bereich steht immer da (wie beim Hinweis zu den Stellen), damit Screenreader den Hinweis
  // beim Erscheinen ansagen. Nur am Bildschirm.
  const staleArea = <div role="status" className="no-print">{stale && <p data-testid="bonus-topup-stale" className="mt-2 flex items-start gap-1.5 text-xs text-warn"><Icon name="info" size={14} className="mt-px shrink-0" />{stale}</p>}</div>
  if (!can && topUp === 0) return stale ? <div className="mt-1">{staleArea}</div> : null
  if (can && !open) {
    return (
      <div className="no-print mt-3">
        <Button ref={addRef} icon="plus" className={wrap} data-testid="bonus-topup-add" onClick={() => { focusTo.current = 'amount'; setShown(true) }}>{t.topUpAdd}</Button>
        {staleArea}
      </div>
    )
  }
  // Entfernen: Beide Schlüssel werden '' (nicht gelöscht, weil mit merge gespeichert wird). Trägt keiner etwas, ändert
  // sich nichts am Bogen (kein ungespeicherter Stand), der Kasten schließt nur.
  const filled = TOPUP_KEYS.some((k) => fd[k] !== undefined && fd[k] !== '')
  const remove = () => {
    if (filled) onChange({ bonusTopUp: '', bonusTopUpReason: '' })
    focusTo.current = 'add'
    setAskRemove(false); setShown(false); setTouched(false); setTooLong(false)
  }
  const sum = withTopUp({ total: goalTotal }, fd)
  const eur = (v: number) => `${Math.round(v).toLocaleString(locale())} €`
  const missing = can && topUpMissingReason(fd)
  const flagMissing = missing && (touched || showMissing)
  const high = topUpHigh(fd, planned)

  return (
    <div className="mt-3 rounded-lg border border-line p-3" data-testid="bonus-topup">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="text-sm font-semibold text-nw-blue">{t.topUpTitle}</h3>
        {can && <Button variant="ghost" size="sm" icon="trash" className={`no-print ${wrap}`} data-testid="bonus-topup-remove" onClick={() => (topUp > 0 || reason.trim() !== '' ? setAskRemove(true) : remove())}>{t.topUpRemove}</Button>}
      </div>
      {can ? (
        <>
          <label htmlFor={amountId} className="dlg-label">{t.topUp}{' '}<span className="font-normal text-ink-60">{texts.form.fields.optional}</span></label>
          <div className="flex items-center gap-2">
            <input ref={amountRef} id={amountId} data-testid="bonus-topup-amount" type="text" inputMode="numeric" autoComplete="off" placeholder="0" value={String(fd.bonusTopUp ?? '')} aria-describedby={tooLong ? `${hintId} ${longId}` : hintId}
              onFocus={() => { skip.current.n = 0 }} onBlur={() => { skip.current.n = 0 }}
              onKeyDown={(e) => { if (topUpKeyGuard(e.key, skip.current)) { e.preventDefault(); if (e.key === ',') useUiStore.getState().showToast(t.wholeEuros, 'info') } }}
              onChange={(e) => {
                // Sonderaufstockung P4 (R5): zu viele Stellen nicht übernehmen (das Feld behält den bisherigen Wert), nur Hinweis
                if (topUpTooLong(e.target.value)) { setTooLong(true); return }
                setTooLong(false); setShown(true); onChange({ bonusTopUp: topUpDigits(e.target.value) })
              }}
              className="dlg-input w-40 text-right tnum" />
            <span aria-hidden className="text-sm text-ink-60">€</span>
          </div>
          {/* Sonderaufstockung P4 (R5): Der Bereich steht immer da, damit Screenreader den Hinweis beim Erscheinen ansagen */}
          <div role="status">{tooLong && <p id={longId} data-testid="bonus-topup-too-long" className="mt-1 flex items-start gap-1.5 text-xs text-warn"><Icon name="info" size={14} className="mt-px shrink-0" />{t.topUpTooLong(TOPUP_MAX_DIGITS, eur(10 ** TOPUP_MAX_DIGITS - 1))}</p>}</div>
          <p id={hintId} className="mt-1 text-xs text-ink-60">{t.topUpHint}</p>
          {high && <p role="status" data-testid="bonus-topup-high" className="mt-1 flex items-start gap-1.5 text-xs text-warn"><Icon name="info" size={14} className="mt-px shrink-0" />{t.topUpHigh}</p>}
          {(topUp > 0 || reason.trim() !== '') && (
            <div className="mt-3">
              <label htmlFor={reasonId} className="dlg-label">{t.topUpReason}{topUp > 0 && <>{' '}<span className="font-normal text-ink-60">{t.required}</span></>}</label>
              <textarea ref={grow} id={reasonId} data-testid="bonus-topup-reason" rows={2} value={reason} placeholder={t.topUpReasonPh}
                aria-invalid={flagMissing || undefined} aria-describedby={flagMissing ? errId : undefined}
                onBlur={() => setTouched(true)} onChange={(e) => { setShown(true); onChange({ bonusTopUpReason: e.target.value }) }}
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
      {/* Lesezweig ohne Bonus-Berechnung: Der Betrag steht schon oben (bonus-topup-value), eine zweite Zeile wirkte wie ein zweiter Betrag */}
      {topUp > 0 && (hasCalc || can) && (
        <div className="mt-3 border-t border-line pt-3 text-sm">
          {hasCalc ? (
            <>
              <p className="flex flex-wrap justify-between gap-x-3 text-ink-60"><span>{t.byGoals}</span><span className="tnum">{eur(sum.goalBased)}</span></p>
              <p className="flex flex-wrap justify-between gap-x-3 text-ink-60"><span>{t.topUpLine}</span><span className="tnum">+ {eur(sum.topUp)}</span></p>
              <p className="mt-1 flex flex-wrap justify-between gap-x-3 font-semibold text-nw-blue" data-testid="bonus-grand-total"><span>{t.totalTopUp}</span><span className="tnum">{eur(sum.total)}</span></p>
            </>
          ) : (
            // Sonderaufstockung P4: ohne Bonus-Berechnung keine Auszahlung laut Zielen (0 €) und keine Summe, nur der Betrag
            <p className="flex flex-wrap justify-between gap-x-3 text-ink-60" data-testid="bonus-topup-line"><span>{t.topUpLine}</span><span className="font-semibold tnum text-ink">{eur(sum.topUp)}</span></p>
          )}
        </div>
      )}
      {staleArea}
      {askRemove && <Confirm danger title={t.topUpRemoveTitle} text={t.topUpRemoveText} okLabel={t.topUpRemoveOk} onOk={remove} onCancel={() => setAskRemove(false)} />}
    </div>
  )
}
