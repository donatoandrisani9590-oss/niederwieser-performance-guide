'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { downloadJson } from '@/data/backup'
import { useHrData } from '@/data/hr'
import { canDeleteAccounts, confirmEmails, deleteUserAccount, loadAccounts, type AccountState, logExport, renameUser, sendReset, setUserLocked } from '@/data/users'
import { isReadOnly } from '@/data/write'
import { isCompanyEmail, isHrAdmin } from '@/domain/roles'
import { canLock, cleanFullName, filterUsers, userCounts, userExport, userRows, userUid, type UserFilter, type UserRow } from '@/domain/users'
import { listState } from '@/domain/listView'
import { USER_SORT, USER_SORT_START, nextSort, sortUserRows, type ListSort, type UserSortKey } from '@/domain/listSort'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { EmptyState, NoMatch, PageHeader, Pane, ShownCount, Skeleton } from '@/ui/components/Layout'
import { TableScroll } from '@/ui/components/TableScroll'
import { Menu, type MenuItem } from '@/ui/components/Menu'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { SortHeader } from '@/ui/components/SortHeader'
import { Segmented } from '@/ui/components/Tabs'
import { useUiStore } from '@/state/uiStore'
import { InitialAccess } from './InitialAccess'
import { NewPasswordDialog } from './NewPassword'

// Benutzer (nur HR): Konten ansehen, Namen ändern, neues Passwort vergeben, sperren und entsperren, Passwort-Reset, Export.
// Konto löschen läuft über den Server (nur wenn er bereit ist) und nur für Konten ohne eigenes Team.
// Rollen werden nur angezeigt; vergeben werden sie nicht über ein Datenbankfeld.
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)

export function UsersScreen() {
  const t = useTexts()
  const h = t.hr.users
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { members, appraisals, users, loading, error } = useHrData(user?.uid, isHr)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<UserFilter>('all')
  // Sortierung (U15), nur im Arbeitsspeicher: Start ist die heutige Reihenfolge (nach Name)
  const [sort, setSort] = useState<ListSort<UserSortKey>>(USER_SORT_START)
  const [ask, setAsk] = useState<{ kind: 'rename' | 'reset' | 'lock' | 'delete'; row: UserRow } | null>(null)
  // Adresse bestätigt? Nur bekannt, wenn der Server-Teil bereit ist (sonst bleibt die Anzeige weg)
  const [verified, setVerified] = useState<Record<string, boolean> | null>(null)
  const [accounts, setAccounts] = useState<AccountState[] | null>(null)
  const [confirm, setConfirm] = useState<UserRow[] | null>(null)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [server, setServer] = useState(false)
  // Neues Passwort direkt aus der Liste (Auftrag vom 07.12.2026); dieselbe Prüfung wie der Server (nicht das eigene, kein HR-Konto)
  const [pwRow, setPwRow] = useState<UserRow | null>(null)
  useEffect(() => {
    if (!isHr || !user || isReadOnly()) return
    let on = true
    void canDeleteAccounts().then((ok) => { if (on) setServer(ok) })
    void loadAccounts().then((list) => { if (!on) return; setAccounts(list); setVerified(list ? Object.fromEntries(list.map((a) => [a.uid, a.verified])) : null) })
    return () => { on = false }
  }, [isHr, user])

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>

  // Konten, die sich anmelden können, aber (noch) keinen Eintrag in der Liste haben: aus der bisherigen App, vor der Liste angelegt
  const known = new Set(users.map(userUid))
  const all = userRows([...users, ...(accounts || []).filter((a) => !known.has(a.uid)).map((a) => ({ id: a.uid, uid: a.uid, email: a.email, noEntry: true }))], members)
  const counts = userCounts(all)
  const rows = filterUsers(all, filter, search)
  // Leerzustand und Trefferzahl (U05): Die Zahl steht nur bei aktiver Suche (das Segment nennt seine Zahl selbst)
  const searching = search.trim() !== ''
  const state = listState(rows.length, all.length, searching || filter !== 'all')
  // Nur die Tabelle zeigt die sortierte Kopie; Zähler, Auswahl und „Alle bestätigen“ bleiben bei all und rows
  const shown = sortUserRows(rows, sort)
  const sortHead = (by: UserSortKey, label: string, cls: string) => <SortHeader label={label} hint={t.team.sortBy(label)} active={sort.by === by} dir={sort.dir} onSort={() => setSort((s) => nextSort(s, by, USER_SORT))} className={`${cls} py-2.5 font-medium`} />
  const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '–' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const run = async (work: () => Promise<unknown>, done: string, failed = h.failed) => {
    if (!user) return
    setBusy(true)
    try { await work(); toast(done); setAsk(null) } catch { toast(failed, 'error') } finally { setBusy(false) }
  }
  const open = (r: UserRow) => !!verified && verified[r.uid] === false && isCompanyEmail(String(r.u.email || ''))
  const openAll = all.filter(open)
  const doConfirm = async () => {
    if (!confirm) return
    setBusy(true)
    try {
      const r = await confirmEmails(confirm.map((x) => x.uid))
      setVerified((v) => ({ ...(v || {}), ...Object.fromEntries(r.confirmed.map((uid) => [uid, true])) }))
      toast(h.verify.done(r.confirmed.length, r.skipped.length), r.confirmed.length ? 'success' : 'info'); setConfirm(null)
    } catch { toast(h.verify.failed, 'error') } finally { setBusy(false) }
  }
  const exportUser = (r: UserRow) => {
    if (!user) return
    const data = userExport(r, members, appraisals, user.email || '')
    downloadJson(`Export_${r.name.replace(/[^\wÄÖÜäöüß-]+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`, data)
    void logExport(r, user, data.teamMembers.length, data.teamAppraisals.length)
    toast(h.exported(data.teamMembers.length, data.teamAppraisals.length))
  }
  const canSetPw = (r: UserRow) => { const mail = String(r.u.email || '').toLowerCase(); return server && isCompanyEmail(mail) && mail !== String(user?.email || '').toLowerCase() && !isHrAdmin(mail) }
  const pwItem = (r: UserRow): MenuItem[] => (canSetPw(r) ? [{ label: h.newPw.menu, icon: 'key', onSelect: () => setPwRow(r) }] : [])
  const items = (r: UserRow): MenuItem[] => {
    if (r.u.noEntry === true) return [...pwItem(r), { label: h.reset, icon: 'send', disabled: !r.u.email, onSelect: () => setAsk({ kind: 'reset', row: r }) }, ...(open(r) ? [{ label: h.verify.one, icon: 'shield-check', onSelect: () => setConfirm([r]) } as MenuItem] : [])]
    const list: MenuItem[] = [
      { label: h.rename, icon: 'pencil', onSelect: () => { setValue(String(r.u.fullName || r.u.name || '')); setAsk({ kind: 'rename', row: r }) } },
      ...pwItem(r),
      { label: h.reset, icon: 'send', disabled: !r.u.email, onSelect: () => setAsk({ kind: 'reset', row: r }) },
      { label: h.export, icon: 'download', onSelect: () => exportUser(r) },
    ]
    if (open(r)) list.push({ label: h.verify.one, icon: 'shield-check', onSelect: () => setConfirm([r]) })
    if (r.disabled || canLock(r, user?.uid || '')) list.push({ label: r.disabled ? h.unlock : h.lock, icon: 'lock', danger: !r.disabled, separatorBefore: true, onSelect: () => setAsk({ kind: 'lock', row: r }) })
    if (server && canLock(r, user?.uid || '')) list.push({ label: h.del, icon: 'trash', danger: true, onSelect: () => { setValue(''); setAsk({ kind: 'delete', row: r }) } })
    return list
  }
  const name = cleanFullName(value)

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {server && <InitialAccess ownEmail={user?.email || ''} />}
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-64 w-full" /></div>
        : (
          <Pane>
            <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
              <div className="min-w-[200px] flex-1"><label htmlFor="users-search" className="dlg-label">{h.search}</label><input id="users-search" type="search" className="dlg-input w-full" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
              <ShownCount on={searching} n={rows.length} all={all.length} className="pb-2" />
              {openAll.length > 0 && <Button icon="shield-check" data-testid="verify-all" onClick={() => setConfirm(openAll)}>{h.verify.all(openAll.length)}</Button>}
              <div className="max-w-full overflow-x-auto"><Segmented ariaLabel={h.filter} value={filter} onChange={setFilter} options={(['all', 'team', 'noteam', 'disabled'] as const).map((k) => ({ value: k, label: h.filters[k](counts[k]) }))} /></div>
            </div>
            {state === 'nomatch' ? <NoMatch title={h.empty} onReset={() => { setFilter('all'); setSearch('') }} focusId="users-search" /> : rows.length === 0 ? <EmptyState icon="search" title={h.empty} /> : (
              <TableScroll pinFirst>
                <table className="w-full text-sm" data-testid="users-table">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-60">
                      {sortHead('name', h.cols.name, 'px-4')}<th scope="col" className="px-3 py-2.5 font-medium">{h.cols.email}</th>{sortHead('role', h.cols.role, 'px-3')}
                      {sortHead('team', h.cols.team, 'px-3 text-right')}{sortHead('registered', h.cols.registered, 'px-3')}<th scope="col" className="px-3 py-2.5 font-medium">{h.cols.status}</th>
                      <th scope="col" className="px-4 py-2.5"><span className="sr-only">{t.team.cols.actions}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr key={r.uid} data-user={String(r.u.email || r.uid)} className="border-b border-line last:border-0 has-[[aria-expanded=true]]:bg-nw-blue-06">
                        <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">{r.name}</th>
                        <td className="px-3 py-2.5 text-ink-60">{String(r.u.email || '')}</td>
                        <td className="px-3 py-2.5 text-ink">{h.roles[r.role]}</td>
                        <td className="px-3 py-2.5 text-right tnum text-ink">{r.team || ''}</td>
                        <td className="px-3 py-2.5 tnum text-ink-60">{day(r.u.createdAt)}</td>
                        <td className="px-3 py-2.5" data-col="status"><span className="inline-flex flex-wrap items-center gap-1.5">{r.disabled ? <Chip tone="danger" icon="lock">{h.locked}</Chip> : <Chip tone="ok" icon="check">{h.active}</Chip>}{r.u.noEntry === true && <Chip title={h.noEntryHint}>{h.noEntry}</Chip>}{verified && verified[r.uid] !== undefined && (verified[r.uid] ? <Chip tone="ok" icon="shield-check">{h.verify.yes}</Chip> : <Chip tone="warn">{h.verify.no}</Chip>)}</span></td>
                        <td className="px-4 py-1.5 text-right"><Menu items={items(r)} trigger={<Button size="sm" iconRight="chevron-down" aria-label={h.menu(r.name)} title={h.menu(r.name)}>{t.team.cols.actions}</Button>} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            )}
          </Pane>
        )}
      {/* Nur ein hinterlegter Name, nie der Teil der Adresse vor dem @ (sonst „Hallo m.muster,“ in der Mail) */}
      {pwRow && <NewPasswordDialog email={String(pwRow.u.email || '').toLowerCase()} name={pwRow.u.noEntry === true ? '' : String(pwRow.u.fullName || pwRow.u.name || '').trim()} onClose={() => setPwRow(null)} />}
      {confirm && (
        <Modal title={h.verify.title(confirm.length)} onClose={() => setConfirm(null)} busy={busy}>
          <div data-testid="verify-dialog">
            <p className="text-sm text-ink">{h.verify.text}</p>
            <p className="mt-3 text-sm font-medium text-ink">{h.verify.list(confirm.length)}</p>
            <ul className="mt-1 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-sm text-ink">{confirm.slice(0, 12).map((r) => <li key={r.uid}>{r.name} · {String(r.u.email || '')}</li>)}{confirm.length > 12 && <li>…</li>}</ul>
            <p className="mt-3 text-sm text-ink-60">{h.verify.hint}</p>
          </div>
          <DialogButtons okLabel={h.verify.ok} okDisabled={busy} onOk={doConfirm} onCancel={() => setConfirm(null)} />
        </Modal>
      )}
      {ask?.kind === 'rename' && (
        <Modal title={h.rename} subtitle={String(ask.row.u.email || '')} onClose={() => setAsk(null)} busy={busy}>
          <label htmlFor="user-name" className="dlg-label">{h.renameLabel}</label>
          <input id="user-name" className="dlg-input w-full" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" />
          {value.trim() && !name && <p role="status" className="mt-1 text-xs text-warn">{h.renameHint}</p>}
          <DialogButtons okLabel={h.renameSave} okDisabled={!name || name === String(ask.row.u.fullName || ask.row.u.name || '') || busy} onOk={() => run(() => renameUser(ask.row, name!, user!), h.renamed)} onCancel={() => setAsk(null)} />
        </Modal>
      )}
      {ask?.kind === 'reset' && (
        <Modal title={h.resetTitle(String(ask.row.u.email))} onClose={() => setAsk(null)} busy={busy}>
          <p className="text-sm text-ink">{h.resetText(ask.row.name)}</p>
          <DialogButtons okLabel={h.resetOk} okDisabled={busy} onOk={() => run(() => sendReset(ask.row, user!), h.resetSent(String(ask.row.u.email)), h.resetFailed)} onCancel={() => setAsk(null)} />
        </Modal>
      )}
      {ask?.kind === 'lock' && (
        <Modal title={ask.row.disabled ? h.unlockTitle(ask.row.name) : h.lockTitle(ask.row.name)} onClose={() => setAsk(null)} busy={busy}>
          {!ask.row.disabled && <p className="text-sm text-ink">{h.lockText(ask.row.name)}</p>}
          <DialogButtons danger={!ask.row.disabled} okLabel={ask.row.disabled ? h.unlock : h.lock} okDisabled={busy} onOk={() => run(() => setUserLocked(ask.row, !ask.row.disabled, user!), ask.row.disabled ? h.unlockedDone : h.lockedDone)} onCancel={() => setAsk(null)} />
        </Modal>
      )}
      {ask?.kind === 'delete' && (
        <Modal title={h.delTitle(ask.row.name)} subtitle={String(ask.row.u.email || '')} onClose={() => setAsk(null)} busy={busy}>
          {ask.row.team > 0 ? (
            <>
              <p className="text-sm text-ink" data-testid="delete-blocked">{h.delBlocked(ask.row.name, ask.row.team)}</p>
              <p className="mt-3"><Link href="/hr/zuordnung" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{h.delToReassign}</Link></p>
              <DialogButtons okLabel={t.form.close} okDisabled={false} onOk={() => setAsk(null)} onCancel={() => setAsk(null)} />
            </>
          ) : (
            <>
              <p className="text-sm text-ink">{h.delText(ask.row.name)}</p>
              <label htmlFor="user-delete" className="dlg-label mt-4">{h.delLabel(String(ask.row.u.email || ''))}</label>
              <input id="user-delete" className="dlg-input w-full" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" />
              <DialogButtons danger okLabel={h.delOk} okDisabled={busy || !ask.row.u.email || value.trim().toLowerCase() !== String(ask.row.u.email).toLowerCase()} onOk={() => run(() => deleteUserAccount(ask.row), h.delDone, h.delFailed)} onCancel={() => setAsk(null)} />
            </>
          )}
        </Modal>
      )}
    </>
  )
}
