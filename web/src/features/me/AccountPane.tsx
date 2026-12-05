'use client'
import { useState } from 'react'
import { useAuth } from '@/features/auth/auth'
import { changeOwnPassword, renameSelf, sendOwnReset } from '@/data/users'
import { cleanFullName } from '@/domain/users'
import { useTexts } from '@/i18n'
import { shownName } from '@/domain/memberActions'
import { useUiStore } from '@/state/uiStore'
import { Button } from '@/ui/components/Button'
import { Pane, PaneHeader } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'

// Mein Konto: eigenen Namen und eigenes Passwort ändern. Die E-Mail-Adresse wird nur gezeigt:
// An ihr hängt, welche Unterlagen zu dieser Person gehören; ändern kann sie deshalb nur HR.
const codeOf = (err: unknown) => String((err as { code?: string })?.code || '')

export function AccountPane() {
  const all = useTexts()
  const t = all.me.account
  const { user, displayName, refresh } = useAuth()
  const toast = useUiStore((s) => s.showToast)
  const [ask, setAsk] = useState<'name' | 'password' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [pw, setPw] = useState({ current: '', next: '', repeat: '' })
  if (!user) return null

  const close = () => { if (!busy) { setAsk(null); setError(''); setPw({ current: '', next: '', repeat: '' }) } }
  const fail = (err: unknown) => {
    const code = codeOf(err)
    setError(code === 'nw/read-only' ? all.common.readOnly.blocked
      : /wrong-password|invalid-credential|invalid-login/.test(code) ? t.errors.current
      : /weak-password/.test(code) ? all.login.register.errors.weak
      : /too-many-requests/.test(code) ? t.errors.tooMany
      : /network/.test(code) ? t.errors.network : t.errors.other)
  }
  const clean = cleanFullName(name)
  const saveName = async () => {
    if (!clean) return
    setBusy(true); setError('')
    try { await renameSelf(clean); refresh(); setAsk(null); toast(t.nameSaved, 'success') } catch (err) { fail(err) } finally { setBusy(false) }
  }
  const short = pw.next.length > 0 && pw.next.length < 6
  const mismatch = pw.repeat.length > 0 && pw.next !== pw.repeat
  const same = pw.next.length >= 6 && pw.next === pw.current
  const pwReady = pw.current.length > 0 && pw.next.length >= 6 && pw.next === pw.repeat && !same
  const savePw = async () => {
    if (!pwReady) return
    setBusy(true); setError('')
    try { await changeOwnPassword(pw.current, pw.next); setAsk(null); setPw({ current: '', next: '', repeat: '' }); toast(t.passwordSaved, 'success') } catch (err) { fail(err) } finally { setBusy(false) }
  }
  const reset = async () => {
    setBusy(true); setError('')
    try { await sendOwnReset(); setAsk(null); toast(t.resetSent(user.email || ''), 'success') } catch (err) { fail(err) } finally { setBusy(false) }
  }
  const row = 'grid grid-cols-1 items-center gap-x-4 gap-y-1 border-b border-line px-4 py-3 last:border-0 sm:grid-cols-[11rem_minmax(0,1fr)_auto]'

  return (
    <Pane className="mt-5" dataTour="my-account">
      <div data-testid="my-account">
        <PaneHeader title={t.title} hint={t.hint} />
        <dl>
          <div className={row}>
            <dt className="text-sm font-medium text-ink">{t.name}</dt>
            <dd className="min-w-0 truncate text-sm text-ink" data-testid="account-name">{shownName(user.displayName, user.email) || displayName}</dd>
            <dd><Button size="sm" icon="pencil" onClick={() => { setName(user.displayName || ''); setAsk('name') }}>{t.changeName}</Button></dd>
          </div>
          <div className={row}>
            <dt className="text-sm font-medium text-ink">{t.email}</dt>
            <dd className="min-w-0 text-sm text-ink sm:col-span-2"><span className="block truncate">{user.email}</span><span className="block text-xs text-ink-60">{t.emailHint}</span></dd>
          </div>
          <div className={row}>
            <dt className="text-sm font-medium text-ink">{t.password}</dt>
            <dd className="text-sm text-ink-60">{t.passwordHint}</dd>
            <dd><Button size="sm" icon="lock" onClick={() => setAsk('password')}>{t.changePassword}</Button></dd>
          </div>
        </dl>
      </div>

      {ask === 'name' && (
        <Modal title={t.changeName} subtitle={user.email || ''} onClose={close} busy={busy}>
          <label htmlFor="own-name" className="dlg-label">{t.nameLabel}</label>
          <input id="own-name" className="dlg-input w-full" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-describedby="own-name-hint" />
          <p id="own-name-hint" className={`mt-1 text-xs ${name.trim() && !clean ? 'text-warn' : 'text-ink-60'}`}>{name.trim() && !clean ? all.login.register.errors.name : t.nameHint}</p>
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
          <DialogButtons okLabel={t.save} okDisabled={!clean || clean === (user.displayName || '') || busy} onOk={saveName} onCancel={close} />
        </Modal>
      )}
      {ask === 'password' && (
        <Modal title={t.changePassword} subtitle={user.email || ''} onClose={close} busy={busy}>
          <form onSubmit={(e) => { e.preventDefault(); void savePw() }}>
            {/* für Passwort-Verwaltungen: zu welchem Konto das Passwort gehört */}
            <input type="text" autoComplete="username" value={user.email || ''} readOnly hidden />
            <label htmlFor="pw-current" className="dlg-label">{t.current}</label>
            <input id="pw-current" type="password" className="dlg-input w-full" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
            <label htmlFor="pw-next" className="dlg-label mt-3">{t.next}</label>
            <input id="pw-next" type="password" className="dlg-input w-full" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" aria-describedby="pw-next-hint" />
            <p id="pw-next-hint" className={`mt-1 text-xs ${short || same ? 'text-warn' : 'text-ink-60'}`}>{same ? t.errors.same : t.rule}</p>
            <label htmlFor="pw-repeat" className="dlg-label mt-3">{all.login.register.confirm}</label>
            <input id="pw-repeat" type="password" className="dlg-input w-full" value={pw.repeat} onChange={(e) => setPw({ ...pw, repeat: e.target.value })} autoComplete="new-password" aria-describedby="pw-repeat-hint" />
            <p id="pw-repeat-hint" role="status" className="mt-1 min-h-4 text-xs text-warn">{mismatch ? all.login.register.errors.mismatch : ''}</p>
            {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
            <p className="mt-3 text-xs text-ink-60">{t.sessions}</p>
            <button type="submit" hidden />
          </form>
          <DialogButtons okLabel={t.save} okDisabled={!pwReady || busy} onOk={savePw} onCancel={close}
            extra={<button type="button" disabled={busy} onClick={reset} className="mr-auto inline-flex min-h-6 items-center rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.forgot}</button>} />
        </Modal>
      )}
    </Pane>
  )
}
