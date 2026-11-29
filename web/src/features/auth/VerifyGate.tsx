'use client'
import { useState } from 'react'
import { sendEmailVerification } from 'firebase/auth'
import { firebase } from '@/data/firebase'
import { useAuth } from '@/features/auth/auth'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'

// Sperrseite für Konten, die ihre E-Mail-Adresse noch bestätigen müssen: sagt, was zu tun ist, und bietet jeden Schritt an.
export function VerifyGate() {
  const t = useTexts()
  const v = t.login.verify
  const { user, signOut } = useAuth()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null)
  if (!user) return null
  const mail = user.email || ''
  const resend = async () => {
    setBusy(true); setMsg(null)
    try { await sendEmailVerification(user); setMsg({ text: v.sent(mail), bad: false }) }
    catch (e) { setMsg({ text: /too-many-requests/.test(String((e as { code?: string }).code || '')) ? v.wait : v.failed, bad: true }) }
    setBusy(false)
  }
  const check = async () => {
    setBusy(true); setMsg(null)
    try {
      const cur = firebase().auth.currentUser
      await cur?.reload()
      if (cur?.emailVerified) { try { await cur.getIdToken(true) } catch { /* wird beim nächsten Zugriff erneuert */ } window.location.reload(); return }
      setMsg({ text: v.notYet, bad: true })
    } catch { setMsg({ text: v.failed, bad: true }) }
    setBusy(false)
  }
  return (
    <main className="grid min-h-full place-items-center p-6" data-testid="verify-gate">
      <div className="w-full max-w-md rounded-card border border-line bg-white p-6">
        <h1 className="text-xl font-semibold tracking-[-.02em] text-nw-blue">{v.title}</h1>
        <p className="mt-2 text-sm text-ink">{v.text(mail)}</p>
        <p className="mt-1 text-sm text-ink-60">{v.hint}</p>
        {msg && <p role={msg.bad ? 'alert' : 'status'} className={`mt-3 rounded-lg border px-3 py-2 text-sm ${msg.bad ? 'border-[#EBC5C0] bg-danger-bg text-danger' : 'border-nw-blue-25 bg-nw-blue-06 text-ink'}`}>{msg.text}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="primary" loading={busy} onClick={check}>{v.check}</Button>
          <Button disabled={busy} onClick={resend}>{v.resend}</Button>
          <Button variant="ghost" disabled={busy} onClick={() => signOut()}>{t.nav.signOut}</Button>
        </div>
      </div>
    </main>
  )
}
