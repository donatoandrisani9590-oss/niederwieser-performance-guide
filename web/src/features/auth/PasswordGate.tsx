'use client'
import { useId, useState } from 'react'
import { finishInitialPassword } from '@/data/users'
import { useAuth } from '@/features/auth/auth'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'

// Sperrseite nach der Anmeldung mit dem Initialpasswort von HR: erst ein eigenes Passwort festlegen, dann geht es weiter.
export function PasswordGate() {
  const t = useTexts()
  const v = t.login.initial
  const { user, signOut } = useAuth()
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const a = useId(), b = useId()
  if (!user) return null
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (next.length < 8) { setErr(v.short); return }
    if (next !== repeat) { setErr(v.differ); return }
    setBusy(true); setErr('')
    try { await finishInitialPassword(next) }
    catch (ex) { const code = String((ex as { code?: string }).code || ''); setErr(/weak-password/.test(code) ? v.weak : /requires-recent-login/.test(code) ? v.relogin : v.failed) }
    setBusy(false)
  }
  return (
    <main className="grid min-h-full place-items-center p-6" data-testid="password-gate">
      <form onSubmit={save} className="w-full max-w-md rounded-card border border-line bg-white p-6">
        <h1 className="text-xl font-semibold tracking-[-.02em] text-nw-blue">{v.title}</h1>
        <p className="mt-2 text-sm text-ink">{v.text}</p>
        <label htmlFor={a} className="dlg-label mt-4">{v.next}</label>
        <input id={a} type="password" autoComplete="new-password" className="dlg-input w-full" value={next} onChange={(e) => setNext(e.target.value)} aria-describedby={a + 'h'} />
        <p id={a + 'h'} className="mt-1 text-xs text-ink-60">{v.hint}</p>
        <label htmlFor={b} className="dlg-label mt-3">{v.repeat}</label>
        <input id={b} type="password" autoComplete="new-password" className="dlg-input w-full" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        {err && <p role="alert" id="password-gate-error" className="mt-3 rounded-lg border border-[#EBC5C0] bg-danger-bg px-3 py-2 text-sm text-danger">{err}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="primary" type="submit" loading={busy}>{v.save}</Button>
          <Button variant="ghost" type="button" disabled={busy} onClick={() => signOut()}>{t.nav.signOut}</Button>
        </div>
      </form>
    </main>
  )
}
