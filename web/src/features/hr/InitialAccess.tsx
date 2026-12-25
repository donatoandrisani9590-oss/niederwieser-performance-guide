'use client'
import { useState } from 'react'
import { setInitialAccess, type InitialAccess as Result } from '@/data/users'
import { isCompanyEmail, isHrAdmin } from '@/domain/roles'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { AccessResult } from './AccessResult'

// HR: Zugang mit Initialpasswort. Der Server legt das Konto an oder setzt das Passwort neu; die Person muss es bei
// der ersten Anmeldung ändern. Das Passwort wird nur einmal angezeigt.
export function InitialAccess({ ownEmail }: { ownEmail: string }) {
  const h = useTexts().hr.users.initialPw
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState<(Result & { email: string; name: string }) | null>(null)
  const mail = email.trim().toLowerCase()
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) && isCompanyEmail(mail) && mail !== ownEmail.toLowerCase() && !isHrAdmin(mail)
  const run = async () => {
    setBusy(true); setErr('')
    try { const r = await setInitialAccess(mail, name.trim()); setResult({ ...r, email: mail, name: name.trim() }); setEmail(''); setName('') }
    catch { setErr(h.failed) }
    setBusy(false); setAsk(false)
  }
  return (
    <section className="mb-5 rounded-card border border-line bg-white p-4 shadow-card" data-testid="initial-access" aria-labelledby="initial-access-title">
      <h2 id="initial-access-title" className="text-base font-semibold text-nw-blue">{h.title}</h2>
      <p className="mt-1 text-sm text-ink-60">{h.lead}</p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1"><label htmlFor="initial-email" className="dlg-label">{h.email}</label><input id="initial-email" type="email" className="dlg-input w-full" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="min-w-56 flex-1"><label htmlFor="initial-name" className="dlg-label">{h.name}</label><input id="initial-name" className="dlg-input w-full" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <Button variant="primary" icon="user-plus" disabled={!ok || busy} onClick={() => setAsk(true)}>{h.go}</Button>
      </div>
      {mail !== '' && !ok && <p role="status" className="mt-2 text-xs text-warn">{h.bad}</p>}
      {err && <p role="alert" className="mt-2 text-sm text-danger">{err}</p>}
      {ask && (
        <Modal title={h.askTitle(mail)} onClose={() => setAsk(false)} busy={busy}>
          <p className="text-sm text-ink">{h.askText}</p>
          <DialogButtons okLabel={h.go} okDisabled={false} okLoading={busy} onOk={run} onCancel={() => setAsk(false)} cancelDisabled={busy} />
        </Modal>
      )}
      {result && (
        <Modal title={h.done(result.email)} onClose={() => setResult(null)} size="lg">
          <AccessResult email={result.email} name={result.name} password={result.password} created={result.created} note={result.created ? h.created : h.reset} />
          <div className="mt-5 flex justify-end"><Button variant="primary" onClick={() => setResult(null)}>{h.close}</Button></div>
        </Modal>
      )}
    </section>
  )
}
