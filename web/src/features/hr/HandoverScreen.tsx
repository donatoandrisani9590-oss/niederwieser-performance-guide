'use client'
import { useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { formTexts } from '@/content/formTexts'
import { downloadJson } from '@/data/backup'
import { handoverOn } from '@/data/handoverFlag'
import { useHrData } from '@/data/hr'
import { handoverCsv, handoverFile, handoverRows, type Gap, type HandoverEntry, type HandoverKind, type HandoverRow, type Hint } from '@/domain/handover'
import { useAuth } from '@/features/auth/auth'
import { PersonLink } from '@/features/common/PersonLink'
import { de } from '@/i18n/de'
import { locale, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { EmptyState, NoMatch, PageHeader, Pane, PaneHeader, Skeleton, StatCard } from '@/ui/components/Layout'
import { Modal } from '@/ui/components/Modal'
import { TableScroll } from '@/ui/components/TableScroll'
import { useUiStore } from '@/state/uiStore'

// Übergabe an das Personalsystem vorbereiten (nur HR, Schalter data/handoverFlag; docs/konzept/UEBERGABE.md, 22.12.2026).
// NUR LESEN: Die Seite ändert keine Unterlage, merkt sich keinen Stand und sendet nichts. Vorschau, Tabelle und Datei
// entstehen ausschließlich aus HandoverEntry (feste Liste erlaubter Felder), nie aus der Unterlage selbst.
const linkClass = 'font-medium text-nw-blue underline-offset-2 hover:underline'
// Namen der Kompetenzen und Zielvorstellungen immer deutsch, damit die Datei nicht von der Anzeigesprache abhängt
const NAMES = { core: de.gps.coreNames, lead: de.gps.leadNames, career: formTexts('de').careerOptions }
const EMAIL_GAPS: Gap[] = ['noEmail', 'foreignEmail', 'emailTwice']
const TONE = { ready: 'ok', open: 'warn', pdf: 'neutral' } as const
const ICON = { ready: 'check-circle', open: 'alert-triangle', pdf: 'file-text' } as const

export function HandoverScreen() {
  const t = useTexts()
  const h = t.hr.handover
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr'), on = handoverOn()
  const { members, appraisals, users, loading, error } = useHrData(user?.uid, isHr && on)
  const [year, setYear] = useState('all')
  const [kind, setKind] = useState<'all' | HandoverKind>('all')
  const [state, setState] = useState<'all' | HandoverRow['state']>('all')
  const [open, setOpen] = useState<HandoverRow | null>(null)
  const [ask, setAsk] = useState(false)
  const rows = useMemo(() => handoverRows({ docs: appraisals, members, users, names: NAMES }), [appraisals, members, users])

  if (!isHr) return <Pane><div role="alert" data-testid="hr-denied"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{t.hr.onlyHr}</span>} action={<Link href="/" className={'text-sm ' + linkClass}>{t.hr.toStart}</Link>} /></div></Pane>
  if (!on) return <><PageHeader title={h.title} /><Pane><div data-testid="handover-off"><EmptyState icon="lock" title={<span className="font-semibold text-ink">{h.off}</span>} action={<Link href="/hr" className={'text-sm ' + linkClass}>{t.nav.hr}</Link>} /></div></Pane></>

  const num = (n: number, digits = 2) => n.toLocaleString(locale(), { minimumFractionDigits: 0, maximumFractionDigits: digits })
  const years = [...new Set(rows.map((r) => r.year))].sort((a, b) => b.localeCompare(a))
  // Jahr und Art bestimmen Zahlen und Datei; „Stand“ blendet nur Zeilen der Liste aus
  const picked = rows.filter((r) => (year === 'all' || r.year === year) && (kind === 'all' || r.kind === kind))
  const shown = picked.filter((r) => state === 'all' || r.state === state)
  const ready = picked.filter((r) => r.state === 'ready'), withHints = ready.filter((r) => r.hints.length > 0).length
  const of = (s: HandoverRow['state']) => picked.filter((r) => r.state === s).length
  const docName = (r: HandoverRow) => `${h.kinds[r.kind]} ${r.year}`
  const hintText = (r: HandoverRow, x: Hint) => (x === 'gpsDiffers' ? h.hints.gpsDiffers(num(r.entry?.overall || 0), num(r.recalculated || 0)) : h.hints[x])

  const save = (as: 'csv' | 'json') => {
    const name = [h.fileName, year === 'all' ? '' : year, new Date().toISOString().split('T')[0]].filter(Boolean).join('_')
    if (as === 'json') downloadJson(name + '.json', handoverFile(ready))
    else {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([handoverCsv(ready, { headers: h.csvHead, kinds: h.kinds, sections: h.sections, fields: h.fields }, t.locale.startsWith('en'))], { type: 'text/csv;charset=utf-8;' }))
      link.download = name + '.csv'
      document.body.appendChild(link); link.click(); link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    }
    setAsk(false)
    useUiStore.getState().showToast(h.done(ready.length), 'success')
  }

  return (
    <>
      <PageHeader title={h.title} meta={h.lead} />
      {error ? <Pane><EmptyState icon="alert-triangle" title={<span className="font-semibold text-ink">{t.hr.errorTitle}</span>} hint={t.hr.errorHint} /></Pane>
        : loading ? <div aria-busy="true"><Skeleton className="h-40 w-full" /></div>
        : (
          <div data-testid="handover-screen">
            <p className="mb-5 max-w-[90ch] text-sm text-ink-60" data-testid="handover-never">{h.readOnly} {h.never}</p>
            <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="handover-counts">
              <StatCard label={h.counts.ready} value={ready.length} tone={ready.length ? 'ok' : 'neutral'} /><StatCard label={h.counts.hints} value={withHints} /><StatCard label={h.counts.open} value={of('open')} tone={of('open') ? 'warn' : 'neutral'} /><StatCard label={h.counts.pdf} value={of('pdf')} />
            </div>
            <Pane>
              <PaneHeader title={h.list}><Button size="sm" variant="primary" icon="download" disabled={ready.length === 0} onClick={() => setAsk(true)} data-testid="handover-create">{ready.length ? h.create(ready.length) : h.createNone}</Button></PaneHeader>
              {rows.length === 0 ? <EmptyState icon="file-text" title={h.empty} /> : (
                <>
                  <div className="flex flex-wrap gap-x-3 border-b border-line px-4 pb-3">
                    <div><label htmlFor="handover-year" className="dlg-label">{h.filters.year}</label><select id="handover-year" className="dlg-input w-auto" value={year} onChange={(e) => setYear(e.target.value)}><option value="all">{h.filters.allYears}</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select></div>
                    <div><label htmlFor="handover-kind" className="dlg-label">{h.filters.kind}</label><select id="handover-kind" className="dlg-input w-auto" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}><option value="all">{h.filters.allKinds}</option>{(['review', 'goals', 'self'] as const).map((k) => <option key={k} value={k}>{h.kinds[k]}</option>)}</select></div>
                    <div><label htmlFor="handover-state" className="dlg-label">{h.filters.state}</label><select id="handover-state" className="dlg-input w-auto" value={state} onChange={(e) => setState(e.target.value as typeof state)}><option value="all">{h.filters.allStates}</option>{(['ready', 'open', 'pdf'] as const).map((s) => <option key={s} value={s}>{h.states[s]}</option>)}</select></div>
                  </div>
                  {shown.length === 0 ? <NoMatch title={h.noMatch} focusId="handover-year" onReset={() => { setYear('all'); setKind('all'); setState('all') }} /> : (
                    <TableScroll pinFirst>
                      <table className="w-full text-sm" data-testid="handover-list">
                        <thead>
                          <tr className="border-b border-line text-left text-xs text-ink-60">
                            <th scope="col" className="px-4 py-2.5 font-medium">{h.cols.person}</th><th scope="col" className="px-3 py-2.5 font-medium">{h.cols.doc}</th><th scope="col" className="px-3 py-2.5 font-medium">{h.cols.state}</th><th scope="col" className="px-4 py-2.5"><span className="sr-only">{h.preview}</span></th>
                          </tr>
                        </thead>
                        <tbody>
                          {shown.map((r) => (
                            <tr key={r.id} data-doc={r.id} data-state={r.state} className="border-b border-line align-top last:border-0">
                              <th scope="row" className="px-4 py-3 text-left font-medium text-ink">{r.memberId ? <PersonLink id={r.memberId}>{r.name || '–'}</PersonLink> : r.name || '–'}<span className="block text-xs font-normal text-ink-60 max-sm:break-all sm:whitespace-nowrap">{r.email}</span></th>
                              <td className="whitespace-nowrap px-3 py-3 text-ink">{docName(r)}</td>
                              <td className="min-w-64 px-3 py-3">
                                <Chip tone={TONE[r.state]} icon={ICON[r.state]}>{h.states[r.state]}</Chip>
                                {(r.gaps.length > 0 || r.hints.length > 0 || r.state === 'pdf') && (
                                  <ul className="mt-1.5 space-y-0.5 text-xs">
                                    {r.gaps.map((g) => <li key={g} data-gap={g} className="text-ink">{h.gaps[g]}{EMAIL_GAPS.includes(g) && <> <Link href="/hr/zugaenge" className={linkClass}>{h.toAccess}</Link></>}</li>)}
                                    {r.hints.map((x) => <li key={x} data-hint={x} className="text-ink-60">{h.hint}: {hintText(r, x)}</li>)}
                                    {r.state === 'pdf' && <li className="text-ink-60">{h.pdfNote}</li>}
                                  </ul>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right">{r.entry && <Button size="sm" icon="eye" aria-label={h.previewFor(docName(r), r.name || '–')} onClick={() => setOpen(r)}>{h.preview}</Button>}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableScroll>
                  )}
                </>
              )}
            </Pane>
          </div>
        )}
      {open?.entry && (
        <Modal title={docName(open)} subtitle={open.name} size="lg" onClose={() => setOpen(null)} describedBy="handover-preview-lead">
          <p id="handover-preview-lead" className="text-sm text-ink-60">{h.previewLead}{open.state === 'open' && <span className="font-medium text-warn"> {h.previewOpen}</span>}</p>
          <Preview e={open.entry} />
          <p className="mt-4 text-sm text-ink-60">{h.never}</p>
          <div className="mt-5 flex justify-end"><Button variant="primary" onClick={() => setOpen(null)}>{t.board.close}</Button></div>
        </Modal>
      )}
      {ask && ready.length > 0 && (
        <Modal title={h.dialogTitle(ready.length)} onClose={() => setAsk(false)} describedBy="handover-dialog-text">
          <div data-testid="handover-dialog" className="space-y-3 text-sm">
            <p id="handover-dialog-text" className="text-ink">{h.dialogText}</p>
            <ul className="divide-y divide-line rounded-lg border border-line">
              {(['review', 'goals', 'self'] as const).map((k) => ({ k, n: ready.filter((r) => r.kind === k).length })).filter((x) => x.n > 0).map(({ k, n }) => <li key={k} className="flex justify-between gap-3 px-3 py-2 text-ink"><span>{h.kinds[k]}</span><span className="font-semibold tnum">{n}</span></li>)}
            </ul>
            {picked.length > ready.length && <p className="text-ink-60">{h.left(picked.length - ready.length)}</p>}
            {withHints > 0 && <p className="text-ink-60">{h.withHints(withHints)}</p>}
            <p className="text-ink-60">{h.never}</p>
            <p className="font-medium text-ink">{h.confidential}</p>
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button onClick={() => setAsk(false)}>{t.form.conflict.cancel}</Button><Button icon="download" onClick={() => save('json')}>{h.json}</Button><Button variant="primary" icon="download" onClick={() => save('csv')}>{h.csv}</Button>
          </div>
        </Modal>
      )}
    </>
  )
}

/** Zeigt jede Angabe einer Übergabe. Bekommt nur HandoverEntry, nie die Unterlage. */
function Preview({ e }: { e: HandoverEntry }) {
  const h = useTexts().hr.handover, f = h.fields, s = h.sections
  const pct = (n: number | null) => (n === null ? '–' : `${n.toLocaleString(locale(), { maximumFractionDigits: 2 })} %`)
  const when = (raw: string) => { const d = new Date(raw); return !raw || isNaN(d.getTime()) ? '–' : d.toLocaleString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  const day = (raw: string) => (/^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw.split('-').reverse().join('.') : raw)
  const block = (title: string, items: ReactNode[]) => (
    <section className="mt-4"><h3 className="mb-1 text-sm font-semibold text-nw-blue">{title}</h3>
      {items.length === 0 ? <p className="text-sm text-ink-60">{h.nothing}</p> : <ul className="divide-y divide-line rounded-lg border border-line">{items.map((x, i) => <li key={i} className="px-3 py-2 text-sm">{x}</li>)}</ul>}
    </section>
  )
  const line = (label: string, text: ReactNode, sub = '') => <><span className="block text-xs text-ink-60">{label}</span>{text && <span className="block whitespace-pre-wrap break-words text-ink">{text}</span>}{sub && <span className="block whitespace-pre-wrap break-words text-xs text-ink-60">{sub}</span>}</>
  const note = (label: string, text: string) => (text ? [line(label, text)] : [])
  const facts: [string, string][] = [[f.email, e.employee.email], [f.position, e.employee.position], [f.manager, [e.manager.name, e.manager.email].filter(Boolean).join(' · ')], [f.date, day(e.date)], [f.changed, when(e.changedAt)], [f.id, e.documentId], [f.version, e.version]]
  return (
    <div data-testid="handover-preview" className="mt-3">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border border-line px-3 py-2 text-sm">
        {facts.map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-60">{k}</dt><dd className="min-w-0 break-all text-ink">{v || '–'}</dd></div>)}
        {e.overall !== null && <><dt className="text-ink-60">{s.overall}</dt><dd className="font-semibold tnum text-nw-blue">{e.overall.toLocaleString(locale(), { maximumFractionDigits: 2 })}</dd></>}
      </dl>
      {block(h.blocks.goals, e.goals.map((g) => (
        <><span className="block whitespace-pre-wrap break-words font-medium text-ink">{g.name}</span><span className="block text-xs tnum text-ink-60">{f.weight}: {pct(g.weight)}{e.kind !== 'goals' && ` · ${f.achievement}: ${pct(g.achievement)}`}</span>{g.target && <span className="block whitespace-pre-wrap break-words text-xs text-ink-60">{f.target}: {g.target}</span>}{g.comment && <span className="mt-0.5 block whitespace-pre-wrap break-words text-ink">{g.comment}</span>}</>
      )))}
      {e.kind !== 'goals' && block(h.blocks.competences, e.competences.map((c) => (
        <><span className="flex justify-between gap-3"><span className="text-ink">{c.name || `${f.noName} (${c.id})`}{c.area === 'leadership' && <span className="ml-2 text-xs text-ink-60">{s.leadership}</span>}</span><span className="shrink-0 font-semibold tnum text-nw-blue"><span className="sr-only">{f.level} </span>{c.level}</span></span>{c.comment && <span className="mt-0.5 block whitespace-pre-wrap break-words text-ink-60">{c.comment}</span>}</>
      )))}
      {block(h.blocks.more, [
        ...note(s.strengthPro, e.strengths.professional), ...note(s.strengthPersonal, e.strengths.personal), ...e.development.fields.flatMap((x) => note(s.devField, x)),
        ...e.development.goals.map((g) => line(s.devGoal, g.name, [g.target, g.deadline && `${f.until} ${day(g.deadline)}`].filter(Boolean).join(' · '))),
        ...e.development.measures.map((m) => line(s.measure, m.measure, [m.responsible, m.deadline && `${f.until} ${day(m.deadline)}`].filter(Boolean).join(' · '))),
        ...e.career.choices.map((c) => line(s.career, c)), ...note(s.career, e.career.comment), ...note(s.wishes, e.career.wishes),
      ])}
    </div>
  )
}
