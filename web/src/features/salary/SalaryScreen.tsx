'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/features/auth/auth'
import { topUpInputOn } from '@/data/bonusTopUp'
import { useHrData } from '@/data/hr'
import { grantAccess, loadSalary, revokeAccess, saveSalary, useSalaryAccess, useSalaryHistory, type Loaded, type SaveResult } from '@/data/salary'
import { isEmail } from '@/domain/memberActions'
import { topUpByName, topUpNameKey } from '@/domain/topUpView'
import { accessFor, canEditSalary, importFromReviews, increase, recommendation, totals, updateRow, visibleRows, type Band, type SalaryAccessDoc, type SalaryRow, type Sort, type SortField } from '@/domain/salary'
import { locale, useTexts } from '@/i18n'
import { Chip, Tag } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { EmptyState, PageHeader, Pane, Skeleton, StatCard } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { TableScroll } from '@/ui/components/TableScroll'
import { useUiStore } from '@/state/uiStore'
import { useFormGuard } from '@/features/forms/guard'
import { useDirtyGuard, useLeaveSave } from '@/features/forms/parts'

// Gehaltsrunde: Budget, Tabelle mit Erhöhungen, Zugriffe (HR) und Verlauf. Gespeichert wird dieselbe Unterlage wie
// in der bisherigen App (salaryReviewData/current, als Ganzes), zwei Sekunden nach der letzten Eingabe.
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)
const BANDS: Band[] = [5, 4, 3, 2, 1]
const bandTone = (b: Band) => (b >= 4 ? 'ok' : b === 3 ? 'brand' : b === 2 ? 'warn' : 'danger') as 'ok' | 'brand' | 'warn' | 'danger'
const input = 'h-8 rounded-lg border border-line bg-white px-2 text-right text-sm text-ink tnum transition-[border-color,box-shadow] duration-150 focus:border-nw-blue focus:shadow-[0_0_0_3px_#f2f3f8] focus:outline-none'

export function SalaryScreen() {
  const t = useTexts()
  const s = t.salary
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const { list } = useSalaryAccess(user?.uid)
  const access = list ? accessFor(user?.email, list, isHr) : isHr ? accessFor(user?.email, [], true) : null
  const allowed = !!access && access.accessSalary
  const hr = useHrData(user?.uid, isHr)
  const history = useSalaryHistory(allowed && isHr)

  const [data, setData] = useState<{ budget: number; rows: SalaryRow[] } | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [state, setState] = useState<'idle' | 'dirty' | 'saving' | 'saved' | 'failed'>('idle')
  const [ask, setAsk] = useState<Extract<SaveResult, { kind: 'conflict' | 'empty' }> | null>(null)
  const [discard, setDiscard] = useState(false)
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState<Sort>({ field: 'name', direction: 'asc' })
  const [removeRow, setRemoveRow] = useState<SalaryRow | null>(null)
  const [invite, setInvite] = useState(false)
  const [revoke, setRevoke] = useState<SalaryAccessDoc | null>(null)
  const stamp = useRef('')
  const latest = useRef<{ budget: number; rows: SalaryRow[] } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loaded = useRef(false)

  // Einmal laden, sobald der Zugriff feststeht
  useEffect(() => {
    if (!allowed || loaded.current) return
    loaded.current = true
    loadSalary().then((l) => { stamp.current = l.stamp; latest.current = { budget: l.budget, rows: l.rows }; setData(latest.current) }, () => { loaded.current = false; setLoadError(true) })
  }, [allowed])

  const adopt = (l: Loaded) => { stamp.current = l.stamp; latest.current = { budget: l.budget, rows: l.rows }; setData(latest.current); setState('idle') }
  // true: gespeichert (oder nichts zu speichern). false: Konflikt, leere Liste oder Fehler; die Seite zeigt dann ihre Frage.
  const save = async (force: { conflict?: boolean; empty?: boolean } = {}): Promise<boolean> => {
    const cur = latest.current
    if (!cur || !user) return true
    if (timer.current) { clearTimeout(timer.current); timer.current = null }
    setState('saving')
    try {
      const r = await saveSalary(cur.budget, cur.rows, stamp.current, user.email || '', force)
      if (r.kind === 'saved') { stamp.current = r.stamp; setAsk(null); setState(latest.current === cur ? 'saved' : 'dirty'); return true }
      setAsk(r); setState('dirty'); return false
    } catch { setState('failed'); return false }
  }
  const change = (next: { budget: number; rows: SalaryRow[] }) => {
    latest.current = next; setData(next); setState('dirty')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => { void save() }, 2000)
  }
  // Wechsel über Menü, Suche, Glocke oder Abmelden mit offener Eingabe (D5): Die Hülle speichert ohne Rückfrage über
  // save() und wechselt erst danach. Bei Konflikt bleibt die Seite mit der Konflikt-Frage (Entscheidung 20.12.2026).
  useDirtyGuard(state === 'dirty' || state === 'saving' || state === 'failed')
  useLeaveSave(true, () => state === 'saving', () => save())
  useEffect(() => { useFormGuard.getState().setQuiet(true); return () => useFormGuard.getState().setQuiet(false) }, [])
  // Seite verlassen mit offener Eingabe ohne die Hülle (z. B. Zurück im Browser): sofort speichern (ohne Nachfrage wird nie überschrieben)
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; const cur = latest.current; if (cur && user) void saveSalary(cur.budget, cur.rows, stamp.current, user.email || '').catch(() => {}) } }, [user])

  if (user && list && !allowed) return <Pane><div role="alert" data-testid="salary-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{s.denied}</span>} action={<Link href="/" className="text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.hr.toStart}</Link>} /></div></Pane>
  const year = new Date().getFullYear()
  if (loadError) return <><PageHeader title={s.title(year)} meta={s.lead} /><Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{s.loadFailed}</span>} hint={s.loadFailedHint} /></Pane></>
  if (!access || !data) return <><PageHeader title={s.title(year)} meta={s.lead} /><div aria-busy="true" className="space-y-3"><Skeleton className="h-28 w-full" /><Skeleton className="h-64 w-full" /></div></>

  const canEdit = canEditSalary(access)
  const eur = (n: number) => new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n || 0)
  const num = (n: number, digits: number) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const sum = totals(data.rows, data.budget)
  const rows = visibleRows(data.rows, access, filter, sort)
  // Sonderaufstockung P7: Aufstockung je Person aus den Beurteilungen, die HR oben ohnehin lädt (useHrData). Nur zur
  // Anzeige: nie in data.rows, buildSalaryDoc oder sanitizeRow, nie in increase, totals, Kennzahlen oder Budget.
  const topUps = isHr && !hr.loading && !hr.error ? topUpByName(hr.appraisals) : null
  // Spalte nur für HR, wenn der Schalter an ist oder eine Zeile eine gespeicherte Aufstockung hat
  // (gespeicherte Werte sind wie im Bogen immer zu sehen). Geprüft über alle Zeilen, damit die Spalte beim Suchen bleibt.
  const topUpFor = (emp: SalaryRow) => topUps?.get(topUpNameKey(emp.name))
  const showTopUp = isHr && (topUpInputOn() || (!!topUps && data.rows.some((r) => (topUpFor(r)?.amount || 0) > 0)))
  const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '' : d.toLocaleString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  const edit = (id: SalaryRow['id'], field: Parameters<typeof updateRow>[2], raw: string) => change({ budget: data.budget, rows: updateRow(data.rows, id, field, Math.min(Math.max(parseFloat(raw) || 0, 0), field === 'increasePercent' ? 100 : 9999999)) })
  const doImport = () => {
    const r = importFromReviews(data.rows, hr.appraisals)
    if (r.added === 0 && r.updated === 0) { toast(s.importNone, 'info'); return }
    change({ budget: data.budget, rows: r.rows }); toast(s.importDone(r.added, r.updated))
  }
  const head = (field: SortField, label: string, cls = '') => {
    const active = sort.field === field
    return (
      <th scope="col" aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'} className={`px-2 py-2.5 font-medium ${cls}`}>
        <button type="button" title={s.sortBy(label)} onClick={() => setSort({ field, direction: active && sort.direction === 'asc' ? 'desc' : 'asc' })} className="inline-flex items-center gap-1 rounded text-xs font-medium text-ink-60 hover:text-nw-blue focus-visible:outline-2 focus-visible:outline-nw-blue">
          {label}<span aria-hidden className="w-2">{active ? (sort.direction === 'asc' ? '↑' : '↓') : ''}</span>
        </button>
      </th>
    )
  }
  const status = state === 'saving' ? s.saving : state === 'saved' ? s.saved : state === 'dirty' ? s.unsaved : ''
  const barTone = sum.status === 'over' ? 'bg-traffic-red' : sum.status === 'warning' ? 'bg-traffic-amber' : 'bg-nw-green'

  return (
    <>
      <PageHeader title={s.title(year)} meta={s.lead} actions={<span className="flex items-center gap-2"><span role="status" data-testid="salary-state" className="text-xs text-ink-60">{status}</span><Tag tone="brand">{s.roles[access.role]}</Tag></span>} />
      {state === 'failed' && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-4 py-3 text-sm text-danger">{s.saveFailed}<Button size="sm" onClick={() => save()}>{s.retry}</Button></div>}

      <Pane className="mb-5 p-4">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="h-2 overflow-hidden rounded-full bg-nw-grey-40" role="img" aria-label={s.planned(eur(sum.totalCosts), num(sum.usedPct, 0))}><div className={`h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${barTone}`} style={{ width: `${Math.max(0, Math.min(sum.usedPct, 100))}%` }} /></div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 text-xs tnum" data-testid="salary-budget">
              <span className="font-semibold text-ink">{s.planned(eur(sum.totalCosts), num(sum.usedPct, 0))}</span>
              <span className={`font-semibold ${sum.status === 'over' ? 'text-danger' : 'text-ink-60'}`}>{sum.status === 'over' ? s.over(eur(Math.abs(sum.remaining))) : s.available(eur(sum.remaining))}</span>
            </div>
          </div>
          {isHr && <div><label htmlFor="salary-budget-input" className="dlg-label">{s.budget}</label><input id="salary-budget-input" type="number" min={0} max={999999999} step={1000} className={`${input} w-32`} value={data.budget} onChange={(e) => change({ budget: Math.min(Math.max(parseFloat(e.target.value) || 0, 0), 999999999), rows: data.rows })} /></div>}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" data-testid="salary-kpis">
          <StatCard label={s.kpi.employees} value={sum.count} />
          <StatCard label={s.kpi.avgIncrease} value={num(sum.avgIncrease, 1)} unit="%" />
          <StatCard label={s.kpi.avgGps} value={num(sum.avgGps, 2)} />
          <StatCard label={s.kpi.top} value={sum.highPerformers} />
          <StatCard label={s.kpi.withIncrease} value={sum.withIncrease} />
          <StatCard label={s.kpi.total} value={eur(sum.totalNewSalaries)} />
        </div>
      </Pane>

      <details className="mb-5 rounded-card border border-line bg-white">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-nw-blue">{s.rec.title}</summary>
        <div className="overflow-x-auto px-4 pb-4">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="py-2 pr-3 font-medium">{s.rec.cols.gps}</th><th scope="col" className="px-3 py-2 font-medium">{s.rec.cols.rating}</th><th scope="col" className="px-3 py-2 font-medium">{s.rec.cols.inc}</th><th scope="col" className="py-2 pl-3 font-medium">{s.rec.cols.text}</th></tr></thead>
            <tbody>{BANDS.map((b) => { const lo = [0, 1, 1.51, 2.51, 3.51, 4.51][b]; return (
              <tr key={b} className="border-b border-line last:border-0"><th scope="row" className="py-2 pr-3 text-left font-medium tnum text-ink">{s.rec.rows[b].range}</th><td className="px-3 py-2"><Chip tone={bandTone(b)}>{s.rec.rows[b].rating}</Chip></td><td className="px-3 py-2 font-semibold tnum text-ink">{recommendation(lo).label}</td><td className="py-2 pl-3 text-ink-60">{s.rec.rows[b].text}</td></tr>) })}</tbody>
          </table>
          <p className="mt-3 text-xs text-ink-60">{s.rec.note}</p>
        </div>
      </details>

      <Pane className="mb-5">
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <div className="min-w-[200px] flex-1"><label htmlFor="salary-search" className="dlg-label">{s.search}</label><input id="salary-search" type="search" className="dlg-input w-full" value={filter} onChange={(e) => setFilter(e.target.value)} /></div>
          <span className="pb-2 text-xs tnum text-ink-60" data-testid="salary-count">{s.count(rows.length, data.rows.length)}</span>
          {isHr && <Button icon="download" disabled={hr.loading} onClick={doImport}>{s.import}</Button>}
        </div>
        {rows.length === 0 ? <EmptyState icon="table" title={data.rows.length === 0 ? s.empty : filter ? s.emptyFiltered : s.nothingAssigned} hint={data.rows.length === 0 && isHr ? s.emptyHint : undefined} /> : (
          // Sonderaufstockung P7: gemeinsame Hülle wie die übrigen Personentabellen (U18c). Die Spalte mit dem Namen bleibt
          // beim seitlichen Rollen stehen, sonst sieht man am Handy bei der Spalte ganz rechts nicht mehr, wessen Zeile es ist.
          <TableScroll pinFirst>
            <table className="w-full text-sm" data-testid="salary-table">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-60">
                  {head('name', s.cols.employee, 'pl-4')}{head('gpsScore', s.cols.gps)}{head('baseSalary', s.cols.base, 'text-right')}
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">{s.cols.bonus}</th><th scope="col" className="px-2 py-2.5 text-right font-medium">{s.cols.total}</th>
                  {head('increasePercent', s.cols.inc, 'text-right')}{head('newBaseSalary', s.cols.newBase, 'text-right')}
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">{s.cols.newBonus}</th>{head('totalNew', s.cols.newTotal, 'text-right')}
                  {showTopUp && <th scope="col" data-col="topUp" className="border-l border-line px-2 py-2.5 text-right font-medium">{s.topUp.col}</th>}
                  {isHr && <th scope="col" className="px-2 py-2.5 pr-4"><span className="sr-only">{t.team.cols.actions}</span></th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((emp) => {
                  const c = increase(emp), gps = emp.gpsScore || 0, rec = recommendation(gps), name = emp.name || '–'
                  const tu = showTopUp ? topUpFor(emp) : undefined, hasTopUp = !!tu && tu.amount > 0
                  const cell = (field: Parameters<typeof updateRow>[2], label: string, value: number | null | undefined, width: string, extra: Record<string, unknown> = {}) => canEdit
                    ? <input type="number" min={0} max={field === 'increasePercent' ? 100 : 9999999} aria-label={s.field(label, name)} data-field={field} className={`${input} ${width}`} value={value || ''} placeholder="0" onChange={(e) => edit(emp.id, field, e.target.value)} {...extra} />
                    : <span className="tnum">{field === 'increasePercent' ? `${num(value || 0, 1)} %` : eur(value || 0)}</span>
                  return (
                    <tr key={String(emp.id)} data-row={String(emp.id)} className="border-b border-line last:border-0">
                      <th scope="row" className="px-2 py-2 pl-4 text-left font-medium text-ink">{name}{emp.position ? <span className="block max-w-[180px] truncate text-xs font-normal text-ink-60">{emp.position}</span> : null}</th>
                      <td className="px-2 py-2"><Chip tone={bandTone(rec.band)}>{num(gps, 2)}</Chip></td>
                      <td className="px-2 py-2 text-right">{cell('baseSalary', s.cols.base, emp.baseSalary, 'w-28')}</td>
                      <td className="px-2 py-2 text-right">{cell('currentBonus', s.cols.bonus, emp.currentBonus, 'w-24')}</td>
                      <td className="px-2 py-2 text-right tnum text-ink-60" data-col="total">{eur(c.totalCurrent)}</td>
                      <td className="px-2 py-2 text-right">{cell('increasePercent', s.cols.inc, emp.increasePercent, 'w-20', { step: 0.5, max: 30, title: s.recommended(rec.label) })}</td>
                      <td className="px-2 py-2 text-right font-medium tnum text-ink" data-col="newBase">{eur(c.newBaseSalary)}</td>
                      <td className="px-2 py-2 text-right">{cell('newBonus', s.cols.newBonus, c.newBonusAmount, 'w-24')}</td>
                      <td className="px-2 py-2 text-right font-semibold tnum text-nw-blue" data-col="newTotal">{eur(c.totalNew)}</td>
                      {showTopUp && (
                        <td data-col="topUp" className="whitespace-nowrap border-l border-line px-2 py-2 text-right">
                          {!topUps ? null : (
                            <>
                              {hasTopUp
                                ? <span className="block font-medium tnum text-ink">{eur(tu.amount)}</span>
                                : <><span aria-hidden className="text-ink-60">–</span><span className="sr-only">{s.topUp.none}</span></>}
                              {/* Jahr und Entwurf der herangezogenen Beurteilung auch ohne Betrag: Ist das Vorjahr abgeschlossen und steht
                                  die Aufstockung nur im Entwurf, nimmt topUpByName das Vorjahr (P1); sonst wirkte „–“ wie „nirgends“ */}
                              {tu && (tu.year || !tu.done) && <span className="mt-0.5 flex flex-wrap items-center justify-end gap-1.5 text-xs text-ink-60">{tu.year ? s.topUp.from(tu.year) : null}{!tu.done && <Chip tone="warn" icon="pencil">{t.form.status.draft}</Chip>}</span>}
                              {/* Begründung sichtbar (auch am Handy und per Tastatur lesbar), gekürzt auf zwei Zeilen, ganz im title. Feste
                                  Breite: Die Spalte passt am Handy (390 px) ganz neben die stehende Namensspalte */}
                              {hasTopUp && tu.reason && <span className="mt-0.5 ml-auto line-clamp-2 w-40 whitespace-normal text-left text-xs text-ink-60" title={tu.reason}><span className="sr-only">{s.topUp.reason} </span>{tu.reason}</span>}
                            </>
                          )}
                        </td>
                      )}
                      {isHr && <td className="px-2 py-2 pr-4 text-right"><Button variant="ghost" size="sm" icon="trash" iconOnly aria-label={s.removeFor(name)} title={s.remove} onClick={() => setRemoveRow(emp)} /></td>}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableScroll>
        )}
        {showTopUp && rows.length > 0 && <p data-testid="salary-topup-note" className="border-t border-line px-4 py-2 text-xs text-ink-60">{s.topUp.note}</p>}
      </Pane>

      {access.canInvite && list && (
        <Pane className="mb-5 p-4" >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="text-md font-semibold text-nw-blue">{s.access.title(list.length)}</h2><p className="text-sm text-ink-60">{s.access.lead}</p></div>
            <Button icon="user-plus" onClick={() => setInvite(true)}>{s.access.invite}</Button>
          </div>
          {list.length === 0 ? <p className="mt-3 text-sm text-ink-60">{s.access.none}</p> : (
            <ul className="mt-3 divide-y divide-line rounded-lg border border-line" data-testid="salary-access">
              {list.slice().sort((a, b) => String(a.email).localeCompare(String(b.email))).map((a) => (
                <li key={a.id || a.email} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="min-w-0"><span className="font-medium text-ink">{a.email}</span>
                    <span className="block text-xs text-ink-60">{a.role === 'executive' ? s.roles.executive : s.roles.manager}{a.role === 'manager' ? ` · ${s.access.assigned((a.teamMemberIds || []).length)}` : ''} · {[a.accessSalary !== false && s.access.scopeSalary, a.accessGoals !== false && s.access.scopeGoals].filter(Boolean).join(', ')}{a.grantedBy ? ` · ${s.access.by(a.grantedBy, day(a.grantedAt))}` : ''}</span></span>
                  <Button variant="ghost" size="sm" icon="x" iconOnly aria-label={s.access.removeFor(String(a.email))} title={s.access.remove} onClick={() => setRevoke(a)} />
                </li>
              ))}
            </ul>
          )}
        </Pane>
      )}

      {isHr && history.length > 0 && (
        <details className="mb-5 rounded-card border border-line bg-white" data-testid="salary-history">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-nw-blue">{s.history.title(history.length)}</summary>
          <div className="overflow-x-auto px-4 pb-4">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-ink-60">{(['when', 'who', 'employee', 'field', 'from', 'to'] as const).map((k) => <th key={k} scope="col" className="px-2 py-2 font-medium">{s.history.cols[k]}</th>)}</tr></thead>
              <tbody>{history.map((h) => <tr key={h.id} className="border-b border-line last:border-0"><td className="px-2 py-1.5 tnum text-ink-60">{day(h.changedAt)}</td><td className="px-2 py-1.5 text-ink-60">{h.changedBy}</td><td className="px-2 py-1.5 text-ink">{h.employeeName}</td><td className="px-2 py-1.5 text-ink">{s.history.fields[String(h.field)] || String(h.field || '')}</td><td className="px-2 py-1.5 tnum text-ink-60">{String(h.oldValue ?? '')}</td><td className="px-2 py-1.5 tnum text-ink">{String(h.newValue ?? '')}</td></tr>)}</tbody>
            </table>
          </div>
        </details>
      )}

      {/* Entscheidung vom 20.12.2026: X, Escape und „Aktuellen Stand laden“ verwerfen die eigenen Eingaben erst nach einer
          Rückfrage im selben Fenster. „Zurück“ (auch X und Escape in der Rückfrage) führt zur ersten Frage, nichts geht verloren. */}
      {ask && discard && (
        <Modal title={s.conflict.discard.title} busy={state === 'saving'} onClose={() => setDiscard(false)}>
          <p className="text-sm text-ink">{s.conflict.discard.text}</p>
          <DialogButtons danger okLabel={s.conflict.discard.ok} okDisabled={false} onOk={() => { adopt(ask.current); setAsk(null); setDiscard(false); toast(s.conflict.reloaded, 'info') }} cancelLabel={s.conflict.discard.back} onCancel={() => setDiscard(false)} />
        </Modal>
      )}
      {ask?.kind === 'conflict' && !discard && (
        <Modal title={s.conflict.title} busy={state === 'saving'} onClose={() => setDiscard(true)}>
          <p className="text-sm text-ink">{s.conflict.text(ask.by, day(ask.at))}</p>
          <DialogButtons danger okLabel={s.conflict.ok} okDisabled={false} okLoading={state === 'saving'} onOk={() => save({ conflict: true })} cancelLabel={s.conflict.cancel} onCancel={() => setDiscard(true)} />
        </Modal>
      )}
      {ask?.kind === 'empty' && !discard && (
        <Modal title={s.emptySave.title(ask.count)} busy={state === 'saving'} onClose={() => setDiscard(true)}>
          <p className="text-sm text-ink">{s.emptySave.text}</p>
          <DialogButtons danger okLabel={s.emptySave.ok} okDisabled={false} okLoading={state === 'saving'} onOk={() => save({ conflict: true, empty: true })} cancelLabel={s.conflict.cancel} onCancel={() => setDiscard(true)} />
        </Modal>
      )}
      {removeRow && (
        <Modal title={s.removeTitle(removeRow.name || '–')} onClose={() => setRemoveRow(null)}>
          <p className="text-sm text-ink">{s.removeText}</p>
          <DialogButtons danger okLabel={s.removeOk} okDisabled={false} onOk={() => { change({ budget: data.budget, rows: data.rows.filter((e) => e.id !== removeRow.id) }); setRemoveRow(null) }} onCancel={() => setRemoveRow(null)} />
        </Modal>
      )}
      {invite && list && <InviteDialog list={list} rows={data.rows} members={hr.members.map((m) => ({ id: m.id, name: String(m.name || '') }))} accounts={hr.users.filter((u) => u.disabled !== true && u.email).map((u) => ({ email: String(u.email), name: String(u.name || u.fullName || u.email) }))} by={user?.email || ''} onClose={() => setInvite(false)} />}
      {revoke && (
        <Modal title={s.access.removeTitle} onClose={() => setRevoke(null)}>
          <p className="text-sm text-ink">{s.access.removeText(String(revoke.email))}</p>
          <DialogButtons danger okLabel={s.access.remove} okDisabled={false} onOk={() => { revokeAccess(String(revoke.email)).then(() => toast(s.access.removed), () => toast(s.access.failed, 'error')); setRevoke(null) }} onCancel={() => setRevoke(null)} />
        </Modal>
      )}
    </>
  )
}

function InviteDialog({ list, rows, members, accounts, by, onClose }: { list: SalaryAccessDoc[]; rows: SalaryRow[]; members: { id: string; name: string }[]; accounts: { email: string; name: string }[]; by: string; onClose: () => void }) {
  const t = useTexts()
  const a = t.salary.access
  const [picked, setPicked] = useState('')
  const [manual, setManual] = useState('')
  const [role, setRole] = useState<'manager' | 'executive'>('manager')
  const [scope, setScope] = useState({ accessSalary: true, accessGoals: true })
  // Zugewiesen wird je Person: die Zeile der Gehaltsrunde und der Mitarbeiter-Eintrag (für das Ziel-Dashboard) mit
  // demselben Namen. Beide Kennungen stehen wie bisher in teamMemberIds.
  const norm = (v: unknown) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ')
  const people = [...new Map([...rows.map((r) => [norm(r.name), String(r.name || '')] as const), ...members.map((m) => [norm(m.name), m.name] as const)].filter(([k]) => k)).entries()].sort((x, y) => x[1].localeCompare(y[1], 'de'))
  const [names, setNames] = useState<string[]>([])
  const ids: unknown[] = [...rows.filter((r) => names.includes(norm(r.name))).map((r) => r.id), ...members.filter((m) => names.includes(norm(m.name))).map((m) => m.id)]
  const [busy, setBusy] = useState(false)
  const email = (picked || manual.trim()).toLowerCase()
  const free = accounts.filter((u) => !list.some((x) => String(x.email || '').toLowerCase() === u.email.toLowerCase())).sort((x, y) => x.name.localeCompare(y.name, 'de'))
  const scopeOk = scope.accessSalary || scope.accessGoals
  // Entscheidung vom 20.12.2026: Hat die eingetippte Adresse schon Zugriff, steht ein Hinweis da und der Knopf heißt
  // „Überschreiben“. Gespeichert wird wie bisher (grantAccess), nur nicht mehr still.
  const existing = email ? list.find((x) => String(x.email || '').toLowerCase() === email) : undefined
  const select = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink transition-[border-color,box-shadow] duration-150 focus:border-nw-blue focus:shadow-[0_0_0_3px_#f2f3f8] focus:outline-none'
  const ok = async () => {
    setBusy(true)
    try { await grantAccess(email, role, role === 'manager' ? ids : [], scope, by); toast(a.done(email)); onClose() } catch { toast(a.failed, 'error') } finally { setBusy(false) }
  }
  return (
    <Modal title={a.inviteTitle} onClose={onClose} busy={busy}>
      <label htmlFor="inv-user" className="dlg-label">{a.user}</label>
      <select id="inv-user" className={select} value={picked} onChange={(e) => { setPicked(e.target.value); if (e.target.value) setManual('') }}>
        <option value="">{a.choose}</option>
        {free.map((u) => <option key={u.email} value={u.email}>{u.name} ({u.email})</option>)}
      </select>
      <label htmlFor="inv-mail" className="dlg-label mt-3">{a.manual}</label>
      <input id="inv-mail" type="email" className="dlg-input w-full" value={manual} onChange={(e) => { setManual(e.target.value); if (e.target.value) setPicked('') }} />
      {existing && <p role="alert" data-testid="invite-existing" className="mt-1 text-xs text-warn">{a.existing(existing.role === 'executive' ? a.roleExecutive : a.roleManager)}</p>}
      <label htmlFor="inv-role" className="dlg-label mt-3">{a.role}</label>
      <select id="inv-role" className={select} value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
        <option value="manager">{a.roleManager}</option><option value="executive">{a.roleExecutive}</option>
      </select>
      <fieldset className="mt-3"><legend className="dlg-label">{a.scope}</legend>
        <div className="flex flex-wrap gap-4 text-sm text-ink">
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={scope.accessSalary} onChange={(e) => setScope({ ...scope, accessSalary: e.target.checked })} />{a.scopeSalary}</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={scope.accessGoals} onChange={(e) => setScope({ ...scope, accessGoals: e.target.checked })} />{a.scopeGoals}</label>
        </div>
        {!scopeOk && <p role="status" className="mt-1 text-xs text-warn">{a.needScope}</p>}
      </fieldset>
      {role === 'manager' && people.length > 0 && (
        <fieldset className="mt-3"><legend className="dlg-label">{a.rows}</legend>
          <div className="max-h-40 overflow-y-auto rounded-lg border border-line p-2">
            {people.map(([key, name]) => (
              <label key={key} className="flex items-center gap-2 px-1 py-1 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-nw-blue" checked={names.includes(key)} onChange={(e) => setNames(e.target.checked ? [...names, key] : names.filter((x) => x !== key))} />{name}</label>
            ))}
          </div>
          <p className="mt-1 text-xs text-ink-60">{a.rowsHint}</p>
        </fieldset>
      )}
      <DialogButtons danger={!!existing} okLabel={existing ? a.overwrite : a.ok} okDisabled={!isEmail(email) || !scopeOk || busy} onOk={ok} onCancel={onClose} />
    </Modal>
  )
}
