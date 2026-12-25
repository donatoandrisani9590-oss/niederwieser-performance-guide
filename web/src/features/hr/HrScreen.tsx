'use client'
import { handoverOn } from '@/data/handoverFlag'
import { peopleOn } from '@/data/januaryFlags'
import { syncOn } from '@/data/syncFlag'
import { KiFeedbackCard } from '@/features/ki/Ki'
import { Icon } from '@/ui/components/Icon'
import { hrPages } from '@/features/shell/nav'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { buildBackup, downloadJson } from '@/data/backup'
import { useHrData } from '@/data/hr'
import { Button, linkButton } from '@/ui/components/Button'
import { useUiStore } from '@/state/uiStore'
import { docRows, managerRows, reminderText, shareCandidates, type DocKind, type ManagerRow } from '@/domain/hrView'
import { listState } from '@/domain/listView'
import { DOC_SORT, DOC_SORT_START, nextSort, sortDocRows, type DocSortKey, type ListSort } from '@/domain/listSort'
import { shareReview } from '@/data/members'
import { trashAppraisal } from '@/data/trash'
import { setYearClosed, useClosedYears } from '@/data/notes'
import { hrCsv, hrKpis } from '@/domain/hrCsv'
import { topUpCsv, topUpCsvRows, topUpStored } from '@/domain/topUpCsv'
import { topUpInputOn } from '@/data/bonusTopUp'
import { gpsText } from '@/domain/gpsText'
import { StatCard } from '@/ui/components/Layout'
import { TableScroll } from '@/ui/components/TableScroll'
import { useLang } from '@/i18n'
import { YearBar } from '@/features/common/YearBar'
import { PersonLink } from '@/features/common/PersonLink'
import { openOutlookDraft } from '@/features/common/outlook'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { currentCycleYear, reviewYears } from '@/domain/placement'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { EmptyState, NoMatch, PageHeader, Pane, PaneHeader, ShownCount, Skeleton } from '@/ui/components/Layout'
import { SortHeader } from '@/ui/components/SortHeader'

// HR: Stand je Führungskraft und alle Unterlagen eines Beurteilungsjahres. In dieser Etappe nur lesen;
// eine Unterlage öffnet im selben Bogen bzw. in derselben Lese-Ansicht wie für die Führungskraft.
const KINDS: DocKind[] = ['review', 'goals', 'self', 'pdf']

export function HrScreen() {
  const t = useTexts()
  const h = t.hr
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { members, appraisals, users, loading, error } = useHrData(user?.uid, isHr)
  const [picked, setPicked] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<'all' | DocKind>('all')
  const [status, setStatus] = useState<'all' | 'draft' | 'done'>('all')
  // Sortierung der Unterlagen (U15), nur im Arbeitsspeicher: Start ist die heutige Reihenfolge (nach Mitarbeiter)
  const [sort, setSort] = useState<ListSort<DocSortKey>>(DOC_SORT_START)
  const [backing, setBacking] = useState(false)
  const backup = async () => {
    if (!user) return
    setBacking(true)
    try {
      const file = await buildBackup(user)
      downloadJson(`niederwieser_backup_${new Date().toISOString().split('T')[0]}_${Date.now()}.json`, file)
      const toast = useUiStore.getState().showToast
      if (file.incomplete.length) toast(h.backupPartial(file.incomplete.join(', ')), 'info'); else toast(h.backupDone((file.data.teamAppraisals || []).length), 'success')
    } catch { useUiStore.getState().showToast(h.backupFailed, 'error') } finally { setBacking(false) }
  }

  const [bulk, setBulk] = useState(false)
  const [del, setDel] = useState<{ id: string; label: string; name: string; year: string } | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [remind, setRemind] = useState<ManagerRow | null>(null)
  const locks = useClosedYears(user?.uid)
  const [lockAsk, setLockAsk] = useState(false)
  const [locking, setLocking] = useState(false)
  const lang = useLang()
  const [sharing, setSharing] = useState(false)
  // Sprungmarke aus der Adresse (U12, z. B. /hr#hr-stand von der Startseite): Die Abschnitte stehen erst nach dem Laden
  // da, deshalb einmal anspringen, sobald sie es tun (scroll-mt-20 hält Abstand zum Kopf). Ohne passendes Element nichts
  const ready = isHr && !loading && !error
  useEffect(() => {
    if (!ready) return
    const id = window.location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [ready])
  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{h.onlyHr}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{h.toStart}</Link>} /></div></Pane>

  const years = reviewYears(appraisals)
  const year = picked && years.includes(picked) ? picked : currentCycleYear()
  const next = String(Number(year) + 1)
  const yearClosed = locks.years.includes(year)
  // Adressen, die in mehr als einem Eintrag stehen: Diese Personen bekommen ihre Selbstreflexion nicht zugeordnet
  const dupMails = (() => { const n = new Map<string, number>(); for (const m of members) { const e = String(m.email || '').trim().toLowerCase(); if (e) n.set(e, (n.get(e) || 0) + 1) } return [...n].filter(([, c]) => c > 1).map(([e]) => e) })()
  const managers = managerRows(members, appraisals, users, year, h.process.unassigned)
  // Zwei Zeilen mit demselben Namen sind zwei verschiedene Konten (oder ein altes und ein neues). Sie werden nicht
  // zusammengelegt; die Adresse darunter zeigt, welches Konto gemeint ist.
  const sameName = new Set(managers.map((r) => r.name).filter((n, i, list) => list.indexOf(n) !== i))
  // Rollen-Durchgang H1: Der Name führt zum Team der Führungskraft, wenn es das Konto gibt und es nicht gesperrt ist
  const active = new Set(users.filter((u) => u.disabled !== true).map((u) => String(u.uid || u.id || '')).filter(Boolean))
  const total = managers.reduce((acc, r) => ({ n: acc.n + r.n, review: acc.review + r.review }), { n: 0, review: 0 })
  const all = docRows(members, appraisals, managers, year)
  // Der Name führt nur dann in die Akte, wenn es den Mitarbeiter noch gibt (sonst landete man bei „nicht gefunden“)
  const known = new Set(members.map((m) => m.id))
  const kpi = hrKpis(all.map((r) => r.doc))
  const exportCsv = () => {
    const m = h.more
    const text = hrCsv(docs.map((r) => r.doc), { headers: m.csvHead, self: m.csvSelf, selfPdf: m.csvSelfPdf, goals: m.csvGoals, done: m.csvDone, pdf: m.csvPdf, draft: m.csvDraft }, lang === 'en')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8;' }))
    link.download = 'HR_Dashboard_Export_' + new Date().toISOString().split('T')[0] + '.csv'
    document.body.appendChild(link); link.click(); link.remove()
  }
  // Sonderaufstockung P8: eigene CSV-Datei für HR (Festlegung R1 vom 07.12.2026), exportCsv oben bleibt, wie er ist.
  // Zeilen aus dem ganzen gewählten Geschäftsjahr (all, nicht docs: Suche und Filter wirken nicht), nur digitale
  // Beurteilungen mit geplantem Bonus oder Aufstockung. Der Knopf steht mit Schalter oder wenn im Jahr eine Aufstockung
  // gespeichert ist (wie die Spalte der Gehaltsrunde, P7). Ohne passende Zeile kommt statt einer leeren Datei ein Hinweis.
  const topUpRows = topUpCsvRows(all)
  const showTopUpCsv = topUpInputOn() || topUpStored(topUpRows)
  const exportTopUpCsv = () => {
    const m = h.more
    const toast = useUiStore.getState().showToast
    if (topUpRows.length === 0) { toast(m.topUpCsvNone(year), 'info'); return }
    const text = topUpCsv(topUpRows, { headers: m.topUpCsvHead, done: m.csvDone, draft: m.csvDraft }, lang === 'en')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8;' }))
    link.download = `Sonderaufstockungen_${year}_${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link); link.click(); link.remove()
    toast(m.topUpCsvDone(topUpRows.length, year), 'success')
  }
  const remove = async () => {
    if (!user || !del) return
    setDeleting(true)
    try { await trashAppraisal(del.id, del.year, user); useUiStore.getState().showToast(h.more.deleted, 'success'); setDel(null) } catch { useUiStore.getState().showToast(h.more.deleteFailed, 'error') } finally { setDeleting(false) }
  }
  const sc = shareCandidates(appraisals, members, year)
  const shareAll = async () => {
    if (!user) return
    setSharing(true)
    let ok = 0, failed = 0
    for (const { a, m } of sc.ready) { try { await shareReview(m, a, true, user); ok++ } catch { failed++ } }
    useUiStore.getState().showToast(h.bulk.done(ok, failed, year), failed ? 'info' : 'success')
    setSharing(false); setBulk(false)
  }
  const q = search.trim().toLowerCase()
  const isDone = (s: unknown) => s !== 'draft'
  const docs = all.filter((r) => (kind === 'all' || r.kind === kind) && (status === 'all' || (status === 'done') === isDone(r.doc.status)) && (!q || r.employee.toLowerCase().includes(q) || r.manager.toLowerCase().includes(q)))
  // Unterlagen (U05): Bei Suche, Art oder Stand zeigt der Kopf „n von gesamt“; ohne Treffer setzt „Alle anzeigen“ die drei zurück, das Jahr bleibt
  const docsFiltered = !!q || kind !== 'all' || status !== 'all'
  const docsState = listState(docs.length, all.length, docsFiltered)
  // Nur die Tabelle zeigt die sortierte Kopie; CSV-Export, Trefferzahl und Knöpfe bleiben bei docs (Export unverändert)
  const shown = sortDocRows(docs, sort)
  // Erinnerung: wie die Einladung als fertiger Entwurf in Outlook (Entscheidung vom 30.11.2026: kein eigener Mail-Dienst)
  // Fristen sind reine Kalendertage (JJJJ-MM-TT), unabhängig von der Zeitzone
  const dueDay = (isoDay: string) => { const [y, m, d] = isoDay.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const href = (r: (typeof all)[number]) => {
    const m = encodeURIComponent(String(r.doc.employeeId || ''))
    if (!m) return null
    return r.kind === 'review' ? `/team/beurteilung?m=${m}&jahr=${r.year}&id=${encodeURIComponent(r.doc.id)}` : r.kind === 'goals' ? `/team/ziele?m=${m}&jahr=${r.year}&id=${encodeURIComponent(r.doc.id)}` : r.kind === 'self' ? `/team/selbst?m=${m}&jahr=${year}` : null
  }
  const bar = (x: number, n: number) => (
    <span className="flex items-center gap-2">
      <span className={`w-16 shrink-0 text-sm tnum ${x === n ? 'font-semibold text-ok' : 'text-ink'}`}>{h.process.of(x, n)}</span>
      <span aria-hidden className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-nw-grey-40 sm:block"><span className={`block h-full rounded-full ${x === n ? 'bg-nw-green' : 'bg-nw-blue'}`} style={{ width: `${n ? Math.round((x / n) * 100) : 0}%` }} /></span>
    </span>
  )

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {!loading && !error && dupMails.length > 0 && (
        <div role="status" data-testid="hr-dup-mails" className="mb-4 flex flex-wrap items-start gap-2 rounded-lg border border-warn/30 bg-white px-3 py-2.5 text-sm text-ink">
          <Icon name="alert-triangle" size={16} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1"><span className="font-semibold">{h.dupMails.title(dupMails.length)}</span> {h.dupMails.text} <span className="text-ink-60">{dupMails.slice(0, 5).join(', ')}{dupMails.length > 5 ? ' …' : ''}</span></span>
          <Link href="/hr/zuordnung" className="shrink-0 font-medium text-nw-blue underline-offset-2 hover:underline">{h.dupMails.open}</Link>
        </div>
      )}
      {!loading && !error && <YearBar years={years} value={year} current={currentCycleYear()} onChange={setPicked} hint={t.yearBar.team(year, next)} />}
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{h.errorTitle}</span>} hint={h.errorHint} /></Pane>
        : loading ? <div aria-busy="true" className="space-y-3"><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>
        : (
          <>
            {/* Werkzeuge in drei Gruppen statt einer Knopfreihe: auswerten, Personen, Daten */}
            <nav aria-label={h.jump.label} data-testid="hr-jump" className="no-print mb-4 flex flex-wrap items-center gap-x-1 gap-y-1 text-sm">
              <span className="mr-1 text-ink-60">{h.jump.label}:</span>
              {([['hr-werkzeuge', h.jump.tools], ['hr-stand', h.process.title], ['hr-freigabe', h.bulk.title], ['hr-unterlagen', h.docs.title]] as const).map(([id, label]) => (
                <a key={id} href={`#${id}`} className="inline-flex min-h-8 items-center rounded-lg px-2.5 font-medium text-nw-blue underline-offset-2 hover:bg-nw-blue-06 hover:underline max-sm:min-h-11">{label}</a>
              ))}
            </nav>
            <div id="hr-werkzeuge" className="mb-5 grid scroll-mt-20 gap-3 md:grid-cols-3" data-testid="hr-tools">
              {/* Liste aus shell/nav (hrPages): dieselbe Quelle wie die Unter-Navigation der Seitenleiste (U08) */}
              {hrPages(t, syncOn(), handoverOn(), peopleOn()).map(({ group: title, items: links }, g) => (
                <div key={title} className="rounded-card border border-line bg-white p-2 shadow-card">
                  <div className="eyebrow px-2 pb-1 pt-1.5">{title}</div>
                  <ul>
                    {links.map(({ href, label, icon }) => (
                      <li key={href}>
                        <Link href={href} className="group flex h-9 items-center gap-2.5 rounded-lg px-2 text-sm font-medium text-ink transition-colors duration-150 hover:bg-nw-blue-06 hover:text-nw-blue">
                          <Icon name={icon} size={16} className="shrink-0 text-ink-60 group-hover:text-nw-blue" /><span className="min-w-0 flex-1 truncate">{label}</span>
                          <Icon name="chevron-right" size={14} className="shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                        </Link>
                      </li>
                    ))}
                    {g === 2 && (
                      <li>
                        {/* Gleiche Zeile wie die Links, aber ein Knopf: Er lädt sofort eine Datei herunter (Pfeil nach unten statt nach rechts) */}
                        <button type="button" onClick={backup} disabled={backing} aria-busy={backing || undefined} className="group flex h-9 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm font-medium text-ink transition-colors duration-150 hover:bg-nw-blue-06 hover:text-nw-blue disabled:cursor-not-allowed disabled:text-ink-60">
                          <Icon name="download" size={16} className="shrink-0 text-ink-60 group-hover:text-nw-blue" /><span className="min-w-0 flex-1 truncate">{h.backup}</span>
                        </button>
                      </li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="hr-kpis">
              <StatCard label={h.more.kpi.docs} value={kpi.docs} /><StatCard label={h.more.kpi.done} value={kpi.reviewsDone} /><StatCard label={h.more.kpi.drafts} value={kpi.drafts} tone={kpi.drafts ? 'warn' : 'neutral'} />
              <StatCard label={h.more.kpi.avg} value={kpi.avgGps === null ? '–' : kpi.avgGps.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} />
            </div>
            <div id="hr-stand" className="scroll-mt-20" />
            <Pane className="mb-5">
              <PaneHeader title={h.process.title} hint={t.team.yearOf(year)}>{peopleOn() && <Link href={year === currentCycleYear() ? '/hr/personen' : `/hr/personen?jahr=${year}`} data-testid="hr-people-link" className={linkButton('secondary', 'sm')}>{h.people.all}</Link>}</PaneHeader>
              <p className="px-4 pt-3 text-sm text-ink-60" data-testid="hr-summary">{h.process.summary(total.review, total.n)}</p>
              <div className="flex flex-wrap items-center gap-2 px-4 pt-2" data-testid="year-lock">
                {yearClosed && <Chip tone="neutral" icon="lock">{h.yearLock.closed(year)}</Chip>}
                <Button size="sm" variant={yearClosed ? 'secondary' : 'danger'} className={yearClosed ? '' : 'border-danger/40'} icon={yearClosed ? 'undo' : 'lock'} disabled={!locks.ready} onClick={() => setLockAsk(true)}>{yearClosed ? h.yearLock.reopen(year) : h.yearLock.close(year)}</Button>
              </div>
              <TableScroll pinFirst className="p-4 pt-2">
                <table className="w-full text-sm" data-testid="hr-process">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-60">
                      <th scope="col" className="py-2 pr-3 font-medium">{h.process.cols.manager}</th>
                      <th scope="col" className="px-3 py-2 font-medium">{h.process.cols.self}</th>
                      <th scope="col" className="px-3 py-2 font-medium">{h.process.cols.review}</th>
                      <th scope="col" className="px-3 py-2 font-medium">{h.process.cols.goals(next)}</th>
                      <th scope="col" className="px-3 py-2 font-medium">{h.process.cols.open}</th>
                      <th scope="col" className="py-2 pl-3 font-medium">{h.process.overdue.col}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {managers.map((r) => (
                      <tr key={r.uid || 'none'} className="border-b border-line align-top last:border-0">
                        <th scope="row" className="py-2.5 pr-3 text-left font-medium text-ink">{r.uid && active.has(r.uid) ? <Link href={`/hr/teams?fk=${encodeURIComponent(r.uid)}`} title={h.process.openTeam(r.name)} data-testid="hr-manager-link" className="inline-flex min-h-6 items-center text-nw-blue underline-offset-2 hover:underline max-sm:min-h-11">{r.name}</Link> : r.name}{sameName.has(r.name) && r.email && <span className="block break-all text-xs font-normal text-ink-60" data-testid="hr-manager-mail">{r.email}</span>}<span className="block text-xs font-normal text-ink-60">{h.process.employees(r.n)}</span></th>
                        <td className="px-3 py-2.5">{bar(r.self, r.n)}</td>
                        <td className="px-3 py-2.5">{bar(r.review, r.n)}</td>
                        <td className="px-3 py-2.5">{bar(r.goals, r.n)}</td>
                        <td className="px-3 py-2.5 text-ink-60">{r.open.length === 0 ? <Chip tone="ok">{h.process.nobody}</Chip> : r.open.slice(0, 4).join(', ') + (r.open.length > 4 ? h.process.more(r.open.length - 4) : '')}</td>
                        <td className="py-2.5 pl-3" data-col="overdue">
                          {r.overdue.length === 0 ? <span className="text-ink-60">{h.process.overdue.none}</span> : (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {r.overdue.map((o) => <span key={o.step} title={`${h.process.overdue.since(dueDay(o.due))}: ${o.names.join(', ')}`}><Chip tone="warn">{h.process.overdue.item(h.process.overdue.steps[o.step], o.names.length)}</Chip></span>)}
                              {r.uid && <Button size="sm" variant="ghost" icon="send" aria-label={h.process.overdue.remindFor(r.name)} onClick={() => setRemind(r)}>{h.process.overdue.remind}</Button>}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </Pane>

            <div id="hr-freigabe" className="scroll-mt-20" />
            <Pane className="mb-5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3" data-testid="hr-bulk">
                <div className="min-w-0"><h2 className="text-md font-semibold text-nw-blue">{h.bulk.title}</h2><p className="text-sm text-ink-60">{h.bulk.lead}</p><p className="mt-1 text-sm text-ink">{h.bulk.state(sc.ready.length, sc.shared, sc.noEmail, sc.revoked)}</p></div>
                {sc.ready.length === 0
                  ? <p className="flex items-center gap-1.5 rounded-lg border border-line bg-nw-grey-40 px-3 py-2 text-sm text-ink" data-testid="hr-bulk-none"><Icon name="info" size={16} className="shrink-0 text-ink-60" />{h.bulk.none(year)}</p>
                  : <Button variant="primary" onClick={() => setBulk(true)}>{h.bulk.button(sc.ready.length, year)}</Button>}
              </div>
            </Pane>
            <div id="hr-unterlagen" className="scroll-mt-20" />
            <Pane>
              <PaneHeader title={h.docs.title} hint={<><ShownCount on={docsFiltered} n={docs.length} all={all.length} />{!docsFiltered && h.docs.count(docs.length)}</>} />
              <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
                <div className="min-w-[200px] flex-1"><label htmlFor="hr-search" className="dlg-label">{h.docs.search}</label><input id="hr-search" type="search" className="dlg-input w-full" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
                <div><label htmlFor="hr-kind" className="dlg-label">{h.docs.kind}</label><select id="hr-kind" className="dlg-input w-auto" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}><option value="all">{h.docs.all}</option>{KINDS.map((k) => <option key={k} value={k}>{h.docs.kinds[k]}</option>)}</select></div>
                <div><label htmlFor="hr-status" className="dlg-label">{h.docs.status}</label><select id="hr-status" className="dlg-input w-auto" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}><option value="all">{h.docs.all}</option><option value="draft">{t.form.status.draft}</option><option value="done">{t.form.status.completed}</option></select></div>
                {/* Sonderaufstockung P8: zweiter Export daneben; am Handy darf sein langer Name umbrechen (kein Querscrollen) */}
                <div className="no-print flex flex-wrap gap-2"><Button icon="download" disabled={docs.length === 0} onClick={exportCsv}>{h.more.csv}</Button>{showTopUpCsv && <Button icon="download" className="max-w-full max-sm:h-auto max-sm:whitespace-normal max-sm:py-2 max-sm:text-left max-sm:leading-snug" onClick={exportTopUpCsv}>{h.more.topUpCsv}</Button>}<Button onClick={() => window.print()}>{h.more.print}</Button></div>
              </div>
              {docsState === 'nomatch' ? <NoMatch title={h.docs.empty} onReset={() => { setSearch(''); setKind('all'); setStatus('all') }} focusId="hr-search" /> : docs.length === 0 ? <EmptyState icon="search" title={h.docs.empty} /> : (
                <TableScroll pinFirst>
                  <table className="w-full text-sm" data-testid="hr-docs">
                    <thead>
                      <tr className="border-b border-line text-left text-xs text-ink-60">
                        {([['employee', h.docs.cols.employee, 'px-4'], ['kind', h.docs.cols.kind, 'px-3'], ['status', h.docs.cols.status, 'px-3'], ['gps', h.docs.cols.gps, 'px-3 text-right'], ['manager', h.docs.cols.manager, 'px-3'], ['updated', h.docs.cols.updated, 'px-4']] as const).map(([by, label, cls]) => (
                          <SortHeader key={by} label={label} hint={t.team.sortBy(label)} active={sort.by === by} dir={sort.dir} onSort={() => setSort((s) => nextSort(s, by, DOC_SORT))} className={`${cls} py-2.5 font-medium`} />
                        ))}
                        <th scope="col" className="no-print px-2 py-2.5"><span className="sr-only">{t.team.cols.actions}</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((r) => {
                        const label = h.docs.kindYear(h.docs.kinds[r.kind], r.year)
                        const to = href(r)
                        return (
                          <tr key={r.doc.id} data-doc={r.doc.id} data-row-hover className="group/row border-b border-line transition-colors duration-150 last:border-0 hover:bg-nw-blue-06/60">
                            <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink">{r.employee && known.has(String(r.doc.employeeId || '')) ? <PersonLink id={String(r.doc.employeeId)}>{r.employee}</PersonLink> : (r.employee || '–')}</th>
                            <td className="px-3 py-2.5">{to ? <Link href={to} aria-label={h.docs.open(label, r.employee)} className="font-medium text-nw-blue underline-offset-2 hover:underline">{label}</Link> : label}</td>
                            <td className="px-3 py-2.5">{r.doc.status === 'draft' ? <Chip tone="warn" icon="pencil">{r.kind === 'self' ? t.team.state.selfDraft : t.form.status.draft}</Chip> : <Chip tone="ok" icon="check">{r.kind === 'pdf' ? t.team.state.pdf : r.kind === 'self' ? t.team.state.selfDone : t.form.status.completed}</Chip>}</td>
                            <td className="px-3 py-2.5 text-right font-semibold tnum text-nw-blue">{r.gps === null ? '' : gpsText(r.gps, locale())}</td>
                            <td className="px-3 py-2.5 text-ink-60">{r.manager}</td>
                            <td className="px-4 py-2.5 tnum text-ink-60">{day(r.doc.updatedAt || r.doc.createdAt)}</td>
                            <td className="no-print px-2 py-1.5 text-right"><Button variant="ghost" size="sm" icon="trash" iconOnly className="[@media(hover:hover)]:opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 focus-visible:opacity-100" aria-label={h.more.deleteFor(label, r.employee)} title={h.more.delete} onClick={() => setDel({ id: r.doc.id, label, name: r.employee, year: r.year })} /></td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </TableScroll>
              )}
            </Pane>
          </>
        )}
      <KiFeedbackCard />
      {del && (
        <Modal title={h.more.deleteTitle(del.label, del.name)} onClose={() => setDel(null)} busy={deleting}>
          <p className="text-sm text-ink">{h.more.deleteText}</p>
          <DialogButtons danger okLabel={h.more.deleteOk} okDisabled={deleting} onOk={remove} onCancel={() => setDel(null)} />
        </Modal>
      )}
      {bulk && (
        <Modal title={h.bulk.confirmTitle(sc.ready.length, year)} onClose={() => setBulk(false)} busy={sharing}>
          <p className="text-sm text-ink">{h.bulk.confirmText}</p>
          <DialogButtons okLabel={h.bulk.ok(sc.ready.length)} okDisabled={sharing || sc.ready.length === 0} onOk={shareAll} onCancel={() => setBulk(false)} />
        </Modal>
      )}
      {lockAsk && (
        <Modal title={yearClosed ? h.yearLock.reopenTitle(year) : h.yearLock.closeTitle(year)} onClose={() => setLockAsk(false)} busy={locking}>
          {!yearClosed && <p className="mb-2 flex items-start gap-2 text-sm font-semibold text-danger" data-testid="year-lock-warn"><Icon name="alert-triangle" size={16} className="mt-0.5 shrink-0" />{h.yearLock.closeWarn}</p>}
          <p className="text-sm text-ink">{yearClosed ? h.yearLock.reopenText : h.yearLock.closeText(year, total.n - total.review)}</p>
          <DialogButtons danger={!yearClosed} okLabel={yearClosed ? h.yearLock.reopenOk : h.yearLock.closeOk} okDisabled={locking} onCancel={() => setLockAsk(false)} onOk={async () => {
            if (!user) return
            setLocking(true)
            try { await setYearClosed(year, !yearClosed, user); useUiStore.getState().showToast(yearClosed ? h.yearLock.reopenedDone(year) : h.yearLock.closedDone(year), 'success'); setLockAsk(false) } catch { useUiStore.getState().showToast(h.yearLock.failed, 'error') } finally { setLocking(false) }
          }} />
        </Modal>
      )}
      {remind && (() => {
        const o = h.process.overdue
        const subject = o.subject(year), body = reminderText(remind.name, remind.overdue, { hello: o.hello, intro: o.intro, line: o.line, steps: o.steps, bye: o.bye }, dueDay)
        const copy = () => navigator.clipboard.writeText(`${subject}\n\n${body}`).then(() => useUiStore.getState().showToast(o.copied, 'success'), () => useUiStore.getState().showToast(o.copyFailed, 'info'))
        return (
          <Modal title={o.title(remind.name)} onClose={() => setRemind(null)} size="lg">
            <p className="text-sm text-ink">{o.lead}</p>
            <p className="mt-2 text-sm text-ink-60" data-testid="remind-to">{remind.email ? o.to(remind.email) : o.noMail}</p>
            <label htmlFor="remind-text" className="dlg-label mt-3">{o.textLabel}</label>
            <textarea id="remind-text" readOnly rows={9} className="dlg-input w-full font-sans text-sm" value={`${subject}\n\n${body}`} />
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button icon="copy" onClick={copy}>{o.copy}</Button>
              {remind.email && <a data-testid="remind-mailto" href={`mailto:${encodeURIComponent(remind.email).replace(/%40/g, '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} className="inline-flex h-9 items-center rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink hover:border-nw-blue-25 hover:text-nw-blue">{o.mailApp}</a>}
              <Button onClick={() => setRemind(null)}>{t.form.close}</Button>
              {remind.email && <Button variant="primary" icon="send" data-testid="remind-outlook" onClick={() => { if (!openOutlookDraft(remind.email, subject, body)) useUiStore.getState().showToast(t.teamActions.invitePopup, 'info') }}>{t.teamActions.inviteOutlook}</Button>}
            </div>
          </Modal>
        )
      })()}
    </>
  )
}
