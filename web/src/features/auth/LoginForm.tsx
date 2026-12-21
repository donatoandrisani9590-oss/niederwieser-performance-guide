'use client'
import { sendPasswordResetEmail } from '@/data/write'
import { useLayoutEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { firebase } from '@/data/firebase'
import { useAuth } from '@/features/auth/auth'
import { ensureRegistered, registerAccount } from '@/data/users'
import { cleanFullName } from '@/domain/users'
import { isCompanyEmail } from '@/domain/roles'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'

// Anmeldung: ein Weg, klare Zustände, jede Meldung nennt den nächsten Schritt.
export function LoginForm() {
  const t = useTexts().login
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [confirm, setConfirm] = useState('')
  const r = t.register
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const { lockedOut: locked } = useAuth()
  // Next hält die verlassene Seite im Hintergrund am Leben. Ohne dieses Aufräumen stünden nach dem Abmelden Adresse und
  // Passwort der vorigen Person noch im Formular, und der Knopf bliebe gesperrt („läuft“) bis zum Neuladen.
  useLayoutEffect(() => () => { setEmail(''); setPassword(''); setConfirm(''); setFullName(''); setMode('login'); setBusy(false); setError(''); setInfo('') }, [])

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
    if (mode === 'register') {
      const name = cleanFullName(fullName)
      if (!name) { setError(r.errors.name); return }
      if (!isCompanyEmail(mail)) { setError(r.errors.domain); return }
      if (password.length < 6) { setError(r.errors.weak); return }
      if (password !== confirm) { setError(r.errors.mismatch); return }
      setBusy(true)
      try { await registerAccount(mail, password, name); router.replace('/') } catch (e) {
        const code = String((e as { code?: string }).code || '')
        setError(/email-already-in-use/.test(code) ? r.errors.exists : /weak-password/.test(code) ? r.errors.weak : explain(code))
        setBusy(false)
      }
      return
    }
    if (!isCompanyEmail(mail)) { setError(t.errors.domain); return }
    setBusy(true)
    try {
      const cred = await signInWithEmailAndPassword(firebase().auth, mail, password)
      // läuft nebenher: Die Weiterleitung wartet nicht darauf (sonst käme sie verspätet und würfe zurück auf Start)
      void ensureRegistered(cred.user.uid, mail)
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
      <h1 className="text-2xl font-semibold tracking-[-.02em] text-nw-blue">{mode === 'login' ? t.title : r.tabRegister}</h1>
      <p className="mt-1 text-sm text-ink-60">{mode === 'login' ? t.lead : r.lead}</p>
      {mode === 'login' && <p data-testid="login-has-access" className="mt-3 flex items-start gap-2 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2 text-sm text-ink">{r.hasAccess}</p>}

      {mode === 'register' && <><label htmlFor="login-name" className="dlg-label mt-6">{r.name}</label>
        <input id="login-name" autoComplete="name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="dlg-input h-10" /></>}

      <label htmlFor="login-email" className={`dlg-label ${mode === 'login' ? 'mt-6' : ''}`}>{t.email}</label>
      <input id="login-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)}
        aria-invalid={!!error} aria-describedby={error ? 'login-error' : undefined} className="dlg-input h-10" />

      <label htmlFor="login-password" className="dlg-label">{t.password}</label>
      <input id="login-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required value={password} onChange={(e) => setPassword(e.target.value)}
        aria-invalid={!!error} className="dlg-input h-10" />

      {mode === 'register' && <><label htmlFor="login-confirm" className="dlg-label">{r.confirm}</label>
        <input id="login-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="dlg-input h-10" /></>}

      {locked && !error && <p role="alert" data-testid="login-locked" className="mt-3 rounded-lg border border-[#EBC5C0] bg-danger-bg px-3 py-2 text-sm text-danger">{t.errors.disabled}</p>}
      {error && <p id="login-error" role="alert" className="mt-3 rounded-lg border border-[#EBC5C0] bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}
      {info && <p role="status" className="mt-3 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2 text-sm text-ink">{info}</p>}

      <Button type="submit" variant="primary" size="lg" loading={busy} className="mt-5 w-full justify-center">{mode === 'login' ? t.submit : r.submit}</Button>
      {mode === 'login' && <button type="button" onClick={forgot} className="mt-3 inline-flex min-h-6 items-center rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline">
        {t.forgot}
      </button>}
      <button type="button" data-testid="login-mode" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setInfo('') }} className="mt-3 block min-h-6 rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline">
        {mode === 'login' ? r.toRegister : r.toLogin}
      </button>
      <p className="mt-8 border-t border-line pt-4 text-xs text-ink-60">{t.linkHint}</p>
    </form>
  )
}
