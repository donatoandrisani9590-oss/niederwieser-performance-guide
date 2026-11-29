'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { firebase } from '@/data/firebase'
import { isCompanyEmail } from '@/domain/roles'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'

// Anmeldung: ein Weg, klare Zustände, jede Meldung nennt den nächsten Schritt.
export function LoginForm() {
  const t = useTexts().login
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const explain = (code: string) =>
    /invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(code) ? t.errors.invalid
      : /user-disabled/.test(code) ? t.errors.disabled
        : /too-many-requests/.test(code) ? t.errors.tooMany
          : /network-request-failed/.test(code) ? t.errors.network
            : t.errors.unknown

  async function submit(ev: FormEvent) {
    ev.preventDefault()
    setError(''); setInfo('')
    const mail = email.trim().toLowerCase()
    if (!isCompanyEmail(mail)) { setError(t.errors.domain); return }
    setBusy(true)
    try {
      await signInWithEmailAndPassword(firebase().auth, mail, password)
      router.replace('/')
    } catch (e) {
      setError(explain(String((e as { code?: string }).code || '')))
      setBusy(false)
    }
  }

  async function forgot() {
    setError(''); setInfo('')
    const mail = email.trim().toLowerCase()
    if (!mail) { setError(t.forgotNeedMail); return }
    try { await sendPasswordResetEmail(firebase().auth, mail) } catch { /* bewusst gleiche Meldung: verrät nicht, ob es das Konto gibt */ }
    setInfo(t.forgotSent(mail))
  }

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-[-.02em] text-nw-blue">{t.title}</h1>
      <p className="mt-1 text-sm text-ink-60">{t.lead}</p>

      <label htmlFor="login-email" className="dlg-label mt-6">{t.email}</label>
      <input id="login-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)}
        aria-invalid={!!error} aria-describedby={error ? 'login-error' : undefined} className="dlg-input h-10" />

      <label htmlFor="login-password" className="dlg-label">{t.password}</label>
      <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
        aria-invalid={!!error} className="dlg-input h-10" />

      {error && <p id="login-error" role="alert" className="mt-3 rounded-lg border border-[#EBC5C0] bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}
      {info && <p role="status" className="mt-3 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2 text-sm text-ink">{info}</p>}

      <Button type="submit" variant="primary" size="lg" loading={busy} className="mt-5 w-full justify-center">{t.submit}</Button>
      <button type="button" onClick={forgot} className="mt-3 inline-flex min-h-6 items-center rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline">
        {t.forgot}
      </button>
      <p className="mt-8 border-t border-line pt-4 text-xs text-ink-60">{t.linkHint}</p>
    </form>
  )
}
