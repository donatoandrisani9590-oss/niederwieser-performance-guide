'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { useHrData } from '@/data/hr'
import { hrShareMember, hrUnshareMember, reassignMember } from '@/data/members'
import { mailName, type Person } from '@/domain/memberActions'
import { isCompanyEmail } from '@/domain/roles'
import type { MemberDoc } from '@/domain/placement'
import { useTexts } from '@/i18n'
import { Button } from '@/ui/components/Button'
import { EmptyState, PageHeader, Pane, Skeleton } from '@/ui/components/Layout'
import { useUiStore } from '@/state/uiStore'

// Teams der Führungskräfte (nur HR): je Führungskraft die eigenen und die mit ihr geteilten Mitarbeiter.
// Dazunehmen nimmt niemandem etwas weg: Teilen hängt nur eine Adresse an die Teilen-Liste; allein zuordnen geht nur,
// wenn die Person bisher keine zuständige Führungskraft mit Konto hat. Einen Wechsel macht HR unter Berichtslinien.
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)
const low = (v: unknown) => String(v || '').trim().toLowerCase()
const sharedOf = (m: MemberDoc) => ((Array.isArray(m.sharedWith) ? m.sharedWith : []) as string[]).map(low)

export function TeamsScreen() {
  const t = useTexts()
  const h = t.hr.teams
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { members, users, loading, error } = useHrData(user?.uid, isHr)
  // Rollen-Durchgang H2: Die gewählte Führungskraft steht in der Adresse (/hr/teams?fk=<Konto>), damit Verweise dorthin
  // führen und die Wahl beim Neuladen bleibt. Unbekannte Kennung: wie ohne Auswahl. Ersetzt den Eintrag im Verlauf.
  const uid = useSearchParams().get('fk') || ''
  const setUid = (id: string) => window.history.replaceState(null, '', id ? `/hr/teams?fk=${encodeURIComponent(id)}` : '/hr/teams')
  const [add, setAdd] = useState('')
  const [mode, setMode] = useState<'assign' | 'share'>('share')
  const [busy, setBusy] = useState(false)

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>

  const accounts: Person[] = users.filter((u) => u.disabled !== true).map((u) => ({ uid: String(u.uid || u.id || ''), email: String(u.email || ''), name: String(u.name || u.fullName || u.email || '') })).filter((p) => p.uid).sort((a, b) => a.name.localeCompare(b.name, 'de'))
  const mailByUid = new Map<string, string>()
  for (const m of members) if (m.userId && m.ownerEmail && !mailByUid.has(String(m.userId))) mailByUid.set(String(m.userId), low(m.ownerEmail))
  const hasOwner = (m: MemberDoc) => accounts.some((p) => p.uid === String(m.userId || ''))
  const ownerOf = (m: MemberDoc): Person => {
    const id = String(m.userId || ''), mail = String(m.ownerEmail || '') || mailByUid.get(id) || ''
    return accounts.find((p) => p.uid === id) || { uid: id, email: mail, name: mail || t.hr.process.unassigned }
  }
  const byName = (a: MemberDoc, b: MemberDoc) => String(a.name || '').localeCompare(String(b.name || ''), 'de')
  const ownOf = (p: Person) => members.filter((m) => String(m.userId || '') === p.uid)
  const sharedFor = (p: Person) => (p.email ? members.filter((m) => String(m.userId || '') !== p.uid && sharedOf(m).includes(low(p.email))) : [])
  const manager = accounts.find((p) => p.uid === uid) || null
  const own = manager ? ownOf(manager).sort(byName) : []
  const shared = manager ? sharedFor(manager).sort(byName) : []
  const inTeam = new Set([...own, ...shared].map((m) => m.id))
  const candidates = manager ? members.filter((m) => !inTeam.has(m.id)).sort(byName) : []
  const picked = candidates.find((m) => m.id === add) || null
  const canAssign = !!picked && !hasOwner(picked)
  const canShare = !!manager && isCompanyEmail(manager.email)
  const useMode: 'assign' | 'share' = picked && !canAssign ? 'share' : mode
  const choose = (id: string) => { setAdd(id); const m = candidates.find((x) => x.id === id); setMode(m && !hasOwner(m) ? 'assign' : 'share') }
  const doAdd = async () => {
    if (!user || !manager || !picked) return
    setBusy(true)
    try {
      const name = String(picked.name || '')
      if (useMode === 'assign') {
        const ok = await reassignMember(picked, ownerOf(picked), manager, {}, user)
        toast(ok ? h.doneAssign(name, manager.name) : h.nothing, ok ? 'success' : 'info')
      } else {
        const added = await hrShareMember(picked, [low(manager.email)], ownerOf(picked).email, user)
        toast(added.length ? h.doneShare(name, manager.name) : h.nothing, added.length ? 'success' : 'info')
      }
      setAdd('')
    } catch { toast(t.hr.lines.failed, 'error') } finally { setBusy(false) }
  }
  const stop = async (m: MemberDoc) => {
    if (!user || !manager) return
    setBusy(true)
    try { await hrUnshareMember(m, low(manager.email), user); toast(h.stopped(String(m.name || ''))) } catch { toast(t.hr.lines.failed, 'error') } finally { setBusy(false) }
  }
  const person = (m: MemberDoc, sub: string, action?: React.ReactNode) => (
    <li key={m.id} data-member={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-ink">
      <span className="min-w-0"><span className="font-medium">{String(m.name || '–')}</span><span className="block truncate text-xs text-ink-60">{[String(m.position || ''), sub].filter(Boolean).join(' · ')}</span></span>
      {action}
    </li>
  )

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
        : (
          <div className="flex flex-col gap-4" data-testid="teams-screen">
            <Pane>
              <div className="p-4">
                <label htmlFor="teams-manager" className="dlg-label">{h.pick}</label>
                <select id="teams-manager" className="dlg-input w-full max-w-md" value={manager?.uid || ''} onChange={(e) => { setUid(e.target.value); setAdd('') }}>
                  <option value="">{h.choose}</option>
                  {accounts.map((p) => <option key={p.uid} value={p.uid}>{h.option(p.name, ownOf(p).length + sharedFor(p).length)}</option>)}
                </select>
                <p className="mt-2 text-sm text-ink-60"><Link href="/hr/zuordnung" className="font-medium text-nw-blue underline-offset-2 hover:underline">{h.toLines}</Link></p>
              </div>
            </Pane>
            {!manager ? <Pane><EmptyState icon="users" title={h.start} /></Pane> : (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  <Pane>
                    <h2 className="border-b border-line px-4 py-3 text-sm font-semibold text-nw-blue">{h.own} <span className="tnum font-normal text-ink-60">({own.length})</span></h2>
                    {own.length === 0 ? <p className="px-4 py-3 text-sm text-ink-60">{h.none}</p> : (
                      <ul className="divide-y divide-line" data-testid="teams-own">
                        {own.map((m) => person(m, sharedOf(m).length ? h.alsoWith(sharedOf(m).map(mailName).join(', ')) : ''))}
                      </ul>
                    )}
                  </Pane>
                  <Pane>
                    <h2 className="border-b border-line px-4 py-3 text-sm font-semibold text-nw-blue">{h.shared} <span className="tnum font-normal text-ink-60">({shared.length})</span></h2>
                    {shared.length === 0 ? <p className="px-4 py-3 text-sm text-ink-60">{h.none}</p> : (
                      <ul className="divide-y divide-line" data-testid="teams-shared">
                        {shared.map((m) => person(m, h.ledBy(ownerOf(m).name), <Button variant="ghost" size="sm" icon="x" iconOnly aria-label={h.stopFor(String(m.name || ''))} title={h.stop} disabled={busy} onClick={() => stop(m)} />))}
                      </ul>
                    )}
                  </Pane>
                </div>
                <Pane>
                  <div className="p-4" data-testid="teams-add">
                    <h2 className="text-sm font-semibold text-nw-blue">{h.addTitle}</h2>
                    <label htmlFor="teams-add-member" className="dlg-label mt-3">{h.addLabel}</label>
                    <select id="teams-add-member" className="dlg-input w-full max-w-md" value={add} onChange={(e) => choose(e.target.value)}>
                      <option value="">{h.addChoose}</option>
                      {candidates.map((m) => <option key={m.id} value={m.id}>{h.candidate(String(m.name || '–'), ownerOf(m).name)}</option>)}
                    </select>
                    {picked && (
                      <fieldset className="mt-3">
                        <legend className="dlg-label">{h.mode}</legend>
                        <label className="flex items-start gap-2 text-sm text-ink"><input type="radio" name="teams-mode" className="mt-0.5 h-4 w-4 accent-nw-blue" checked={useMode === 'assign'} disabled={!canAssign} onChange={() => setMode('assign')} /><span><span className="font-medium">{h.assign}</span><span className="block text-ink-60">{canAssign ? h.assignHint(manager.name) : h.assignOff(ownerOf(picked).name)}</span></span></label>
                        <label className="mt-2 flex items-start gap-2 text-sm text-ink"><input type="radio" name="teams-mode" className="mt-0.5 h-4 w-4 accent-nw-blue" checked={useMode === 'share'} disabled={!canShare} onChange={() => setMode('share')} /><span><span className="font-medium">{h.share}</span><span className="block text-ink-60">{canShare ? h.shareHint(manager.name, ownerOf(picked).name) : h.shareOff}</span></span></label>
                      </fieldset>
                    )}
                    <div className="mt-4"><Button variant="primary" icon="user-plus" disabled={!picked || busy || (useMode === 'share' && !canShare)} onClick={doAdd}>{h.add}</Button></div>
                  </div>
                </Pane>
              </>
            )}
          </div>
        )}
    </>
  )
}
