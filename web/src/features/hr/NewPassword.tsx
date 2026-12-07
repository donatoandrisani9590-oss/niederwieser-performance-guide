'use client'
import { useState } from 'react'
import { setInitialAccess } from '@/data/users'
import { ServerError } from '@/data/write'
import { chosenPasswordProblem } from '@/domain/passwords'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { AccessResult } from './AccessResult'

// HR > Benutzer: einem Konto direkt aus der Liste ein neues Passwort geben (Auftrag des Auftraggebers vom 07.12.2026).
// Läuft über denselben Server-Teil wie das Initialpasswort: Das bisherige Passwort gilt danach nicht mehr, und die Person
// muss bei der nächsten Anmeldung ein eigenes festlegen. HR wählt: Zufallspasswort (empfohlen) oder selbst festgelegt.
// Solange der Server arbeitet, ist auch „Abbrechen“ gesperrt (wie Escape und X), der Browser fragt vor Neuladen nach,
// und der Fokus bleibt im Dialog: Das Passwort wird gesetzt und muss danach angezeigt werden, sonst gälte das alte
// nicht mehr und das neue kennte niemand (Prüfungen 07.12.2026).
export function NewPasswordDialog({ email, name, onClose }: { email: string; name: string; onClose: () => void }) {
  const t = useTexts()
  const h = t.hr.users.newPw
  const [mode, setMode] = useState<'auto' | 'own'>('auto')
  const [value, setValue] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState<{ password: string; created: boolean } | null>(null)
  const who = name || email
  const problem = mode === 'own' ? chosenPasswordProblem(value, email) : null
  const run = async () => {
    setBusy(true); setErr('')
    try { const r = await setInitialAccess(email, name, mode === 'own' ? value : undefined); setResult({ password: r.password, created: r.created }); setValue('') }
    catch (e) { setErr(e instanceof ServerError && e.code === 'nw/weak-password' ? h.weak : t.hr.users.initialPw.failed) }
    setBusy(false)
  }
  if (result) return (
    <Modal title={h.title(who)} subtitle={email} onClose={onClose} size="lg">
      <AccessResult email={email} name={name} password={result.password} created={result.created} note={result.created ? t.hr.users.initialPw.created : h.done} />
      <div className="mt-5 flex justify-end"><Button variant="primary" onClick={onClose}>{t.hr.users.initialPw.close}</Button></div>
    </Modal>
  )
  return (
    <Modal title={h.title(who)} subtitle={email} onClose={onClose} busy={busy}>
      <div data-testid="new-password">
        <p className="text-sm text-ink">{h.lead(who)}</p>
        <fieldset className="mt-4">
          <legend className="dlg-label">{h.how}</legend>
          <label className="flex items-start gap-2 text-sm text-ink"><input type="radio" name="new-pw-mode" className="mt-0.5 h-4 w-4 accent-nw-blue" checked={mode === 'auto'} onChange={() => setMode('auto')} /><span><span className="font-medium">{h.auto}</span><span className="block text-ink-60">{h.autoHint}</span></span></label>
          <label className="mt-2 flex items-start gap-2 text-sm text-ink"><input type="radio" name="new-pw-mode" className="mt-0.5 h-4 w-4 accent-nw-blue" checked={mode === 'own'} onChange={() => setMode('own')} /><span className="font-medium">{h.own}</span></label>
        </fieldset>
        {mode === 'own' && (
          <div className="mt-3 pl-6">
            <label htmlFor="new-pw-value" className="dlg-label">{h.label}</label>
            <input id="new-pw-value" type={show ? 'text' : 'password'} className="dlg-input w-full" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="new-password" aria-describedby="new-pw-hint" />
            <p id="new-pw-hint" role="status" className={`mt-1 text-xs ${value && problem ? 'text-warn' : 'text-ink-60'}`}>{value && problem ? h.problems[problem] : h.hint}</p>
            <label className="mt-2 flex items-center gap-2 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={show} onChange={(e) => setShow(e.target.checked)} />{h.show}</label>
          </div>
        )}
        {err && <p role="alert" className="mt-3 text-sm text-danger">{err}</p>}
      </div>
      <DialogButtons okLabel={h.ok} okDisabled={mode === 'own' && problem !== null} okLoading={busy} onOk={run} onCancel={() => { if (!busy) onClose() }} cancelDisabled={busy} />
    </Modal>
  )
}
