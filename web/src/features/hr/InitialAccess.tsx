'use client'
import { useState } from 'react'
import { setInitialAccess, type InitialAccess as Result } from '@/data/users'
import { isCompanyEmail, isHrAdmin } from '@/domain/roles'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { DialogButtons, Modal } from '@/ui/components/Modal'

// HR: Zugang mit Initialpasswort. Der Server legt das Konto an oder setzt das Passwort neu; die Person muss es bei
// der ersten Anmeldung ändern. Das Passwort wird nur einmal angezeigt.
export function InitialAccess({ ownEmail }: { ownEmail: string }) {
  const h = useTexts().hr.users.initialPw
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState<(Result & { email: string }) | null>(null)
  const [copied, setCopied] = useState(false)
  const mail = email.trim().toLowerCase()
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) && isCompanyEmail(mail) && mail !== ownEmail.toLowerCase() && !isHrAdmin(mail)
  const run = async () => {
    setBusy(true); setErr('')
    try { const r = await setInitialAccess(mail, name.trim()); setResult({ ...r, email: mail }); setCopied(false); setEmail(''); setName('') }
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
          <DialogButtons okLabel={h.go} okDisabled={busy} onOk={run} onCancel={() => setAsk(false)} />
        </Modal>
      )}
      {result && (
        <Modal title={h.done(result.email)} onClose={() => setResult(null)}>
          <div data-testid="initial-result">
            <p className="text-sm text-ink">{result.created ? h.created : h.reset}</p>
            <div className="mt-3 flex items-center gap-2">
              <code className="tnum rounded-lg border border-line bg-nw-blue-06 px-3 py-2 text-base font-semibold text-ink" data-testid="initial-password">{result.password}</code>
              <Button size="sm" icon="copy" onClick={() => { void navigator.clipboard?.writeText(result.password).then(() => setCopied(true)).catch(() => {}) }}>{copied ? h.copied : h.copy}</Button>
            </div>
            <p className="mt-3 text-sm text-ink-60">{h.once}</p>
          </div>
          <div className="mt-5 flex justify-end"><Button variant="primary" onClick={() => setResult(null)}>{h.close}</Button></div>
        </Modal>
      )}
    </section>
  )
}
