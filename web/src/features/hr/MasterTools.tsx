'use client'
import { useState } from 'react'
import { reassignMember, saveMasterData } from '@/data/members'
import { emailTakenBy } from '@/domain/access'
import { masterValid, type PlanRow } from '@/domain/masterData'
import type { Person } from '@/domain/memberActions'
import { docYear, type AppraisalDoc, type MemberDoc } from '@/domain/placement'
import { useTexts } from '@/i18n'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { useUiStore } from '@/state/uiStore'

// HR-Stammdaten (hinter dem Schalter): mehrere Personen auf einmal zuordnen, Zuordnung aus einer Datei, Stammdaten ändern.
// Geschrieben wird immer nur der Mitarbeiter-Eintrag, Schritt für Schritt wie bei der Einzel-Zuordnung. Unterlagen bleiben unberührt.
type Who = { uid: string; email?: string | null }
export interface Move { m: MemberDoc; from: Person; to: Person }
const toast = (msg: string, kind: 'success' | 'error' | 'info' = 'success') => useUiStore.getState().showToast(msg, kind)
const SELECT = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink transition-[border-color,box-shadow] duration-150 focus:border-nw-blue focus:shadow-[0_0_0_3px_#f2f3f8] focus:outline-none'

/** Wie viele Unterlagen aus wie vielen Jahren hängen an diesen Mitarbeitern? Nur zur Anzeige vor dem Wechsel. */
export function docsOf(members: MemberDoc[], appraisals: AppraisalDoc[]): { docs: number; years: number } {
  const ids = new Set(members.map((m) => m.id))
  const mine = appraisals.filter((a) => ids.has(String(a.employeeId || '')))
  return { docs: mine.length, years: new Set(mine.map((a) => docYear(a)).filter(Boolean)).size }
}

/** Führt die Wechsel nacheinander aus. Ein Fehler hält die übrigen nicht auf; gezählt wird beides. */
function useMoves(user: Who | null | undefined, onDone: () => void) {
  const t = useTexts()
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const run = async (moves: Move[], opts: { reason: string; keepAccess: boolean }) => {
    if (!user || moves.length === 0) return
    let ok = 0, failed = 0
    setProgress({ done: 0, total: moves.length })
    for (const mv of moves) {
      try { await reassignMember(mv.m, mv.from, mv.to, opts, user); ok++ } catch { failed++ }
      setProgress({ done: ok + failed, total: moves.length })
    }
    setProgress(null)
    toast(t.hr.master.bulkDone(ok, failed), failed ? 'error' : 'success')
    onDone()
  }
  return { progress, run }
}

export function BulkDialog({ picked, accounts, ownerOf, appraisals, user, onClose }: { picked: MemberDoc[]; accounts: Person[]; ownerOf: (m: MemberDoc) => Person; appraisals: AppraisalDoc[]; user: Who | null | undefined; onClose: () => void }) {
  const t = useTexts()
  const h = t.hr.lines, x = t.hr.master
  const [to, setTo] = useState('')
  const [reason, setReason] = useState('')
  const [keep, setKeep] = useState(false)
  const { progress, run } = useMoves(user, onClose)
  const target = accounts.find((p) => p.uid === to)
  const moves: Move[] = target ? picked.filter((m) => String(m.userId || '') !== target.uid).map((m) => ({ m, from: ownerOf(m), to: target })) : []
  const info = docsOf(moves.map((v) => v.m), appraisals)
  return (
    <Modal title={x.bulkTitle(picked.length)} onClose={onClose} busy={!!progress} size="lg">
      <div data-testid="bulk-dialog">
        <label htmlFor="bulk-to" className="dlg-label">{h.to}</label>
        <select id="bulk-to" className={SELECT} value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">{h.choose}</option>
          {accounts.map((p) => <option key={p.uid} value={p.uid}>{p.name}{p.email && p.email !== p.name ? ` (${p.email})` : ''}</option>)}
        </select>
        <label htmlFor="bulk-reason" className="dlg-label mt-3">{h.reason}<span className="ml-1 font-normal text-ink-60">{t.form.fields.optional}</span></label>
        <input id="bulk-reason" className="dlg-input w-full" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
        <label className="mt-3 flex items-start gap-2 text-sm text-ink"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-nw-blue" checked={keep} onChange={(e) => setKeep(e.target.checked)} /><span>{h.keep}</span></label>
        {target && (
          <div className="mt-4" data-testid="bulk-preview">
            <div className="dlg-label">{x.bulkList}</div>
            <ul className="max-h-48 divide-y divide-line overflow-y-auto rounded-lg border border-line">
              {picked.map((m) => {
                const same = String(m.userId || '') === target.uid
                return <li key={m.id} className={`px-3 py-2 text-sm ${same ? 'text-ink-60' : 'text-ink'}`}>{same ? x.rowSame(String(m.name || ''), target.name) : x.row(String(m.name || ''), ownerOf(m).name, target.name)}</li>
              })}
            </ul>
            {moves.length > 0 && <p className="mt-3 text-sm text-ink" data-testid="move-preview">{x.preview(info.docs, info.years, target.name)}</p>}
          </div>
        )}
        <p className="mt-3 text-sm text-ink-60">{h.note}</p>
        {progress && <p role="status" className="mt-3 text-sm text-ink">{x.progress(progress.done, progress.total)}</p>}
      </div>
      <DialogButtons okLabel={x.csvRun(moves.length)} okDisabled={moves.length === 0 || !!progress} onOk={() => run(moves, { reason, keepAccess: keep })} onCancel={onClose} />
    </Modal>
  )
}

export function CsvDialog({ plan, appraisals, user, onClose }: { plan: PlanRow[]; appraisals: AppraisalDoc[]; user: Who | null | undefined; onClose: () => void }) {
  const t = useTexts()
  const h = t.hr.lines, x = t.hr.master
  const [reason, setReason] = useState('')
  const { progress, run } = useMoves(user, onClose)
  const moves: Move[] = plan.filter((r) => r.status === 'ok' && r.member && r.from && r.to).map((r) => ({ m: r.member!, from: r.from!, to: r.to! }))
  const info = docsOf(moves.map((v) => v.m), appraisals)
  return (
    <Modal title={x.csvTitle} onClose={onClose} busy={!!progress} size="lg">
      <div data-testid="csv-dialog">
        {plan.length === 0 ? <p className="text-sm text-ink" role="alert">{x.csvEmpty}</p> : (
          <>
            <p className="text-sm font-medium text-ink" data-testid="csv-summary">{x.csvSummary(moves.length, plan.length - moves.length)}</p>
            <div className="mt-3 max-h-64 overflow-auto rounded-lg border border-line focus-visible:outline-2 focus-visible:outline-nw-blue" tabIndex={0}>
              <table className="w-full text-sm">
                <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="px-3 py-2 font-medium">{x.csvCols.line}</th><th scope="col" className="px-3 py-2 font-medium">{x.csvCols.employee}</th><th scope="col" className="px-3 py-2 font-medium">{x.csvCols.change}</th><th scope="col" className="px-3 py-2 font-medium">{x.csvCols.status}</th></tr></thead>
                <tbody>
                  {plan.map((r) => (
                    <tr key={r.line} data-status={r.status} className="border-b border-line align-top last:border-0">
                      <td className="tnum px-3 py-2 text-ink-60">{r.line}</td>
                      <td className="px-3 py-2 text-ink">{String(r.member?.name || r.employee)}</td>
                      <td className="px-3 py-2 text-ink">{r.from && r.to ? `${r.from.name} → ${r.to.name}` : r.manager}</td>
                      <td className={`px-3 py-2 ${r.status === 'ok' ? 'font-medium text-ok' : r.status === 'same' ? 'text-ink-60' : 'text-warn'}`}>{x.status[r.status]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {moves.length > 0 && <p className="mt-3 text-sm text-ink" data-testid="move-preview">{x.previewAll(info.docs, info.years)}</p>}
            <label htmlFor="csv-reason" className="dlg-label mt-3">{h.reason}<span className="ml-1 font-normal text-ink-60">{t.form.fields.optional}</span></label>
            <input id="csv-reason" className="dlg-input w-full" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
            <p className="mt-3 text-sm text-ink-60">{h.note}</p>
            {progress && <p role="status" className="mt-3 text-sm text-ink">{x.progress(progress.done, progress.total)}</p>}
          </>
        )}
      </div>
      <DialogButtons okLabel={x.csvRun(moves.length)} okDisabled={moves.length === 0 || !!progress} onOk={() => run(moves, { reason, keepAccess: false })} onCancel={onClose} />
    </Modal>
  )
}

export function MasterDialog({ m, members, user, onClose }: { m: MemberDoc; members: MemberDoc[]; user: Who | null | undefined; onClose: () => void }) {
  const t = useTexts()
  const x = t.hr.master
  const [input, setInput] = useState({ email: String(m.email || ''), position: String(m.position || ''), department: String(m.department || '') })
  const [busy, setBusy] = useState(false)
  const name = String(m.name || '')
  const mail = input.email.trim().toLowerCase()
  const mailChanged = mail !== String(m.email || '').trim().toLowerCase()
  const taken = mail && mailChanged ? emailTakenBy(members, m, mail) : undefined
  const changed = mailChanged || input.position.trim() !== String(m.position || '').trim() || input.department.trim() !== String(m.department || '').trim()
  const save = async () => {
    if (!user) return
    setBusy(true)
    try { await saveMasterData(m, input, user); toast(x.editSaved(name)); onClose() } catch { toast(t.hr.lines.failed, 'error') } finally { setBusy(false) }
  }
  const field = (key: 'email' | 'position' | 'department', label: string, type = 'text') => (
    <>
      <label htmlFor={`master-${key}`} className="dlg-label mt-3 first:mt-0">{label}</label>
      <input id={`master-${key}`} type={type} className="dlg-input w-full" value={input[key]} maxLength={key === 'email' ? 200 : 120} autoComplete="off" onChange={(e) => setInput({ ...input, [key]: e.target.value })} />
    </>
  )
  return (
    <Modal title={x.editTitle(name)} onClose={onClose} busy={busy}>
      <div data-testid="master-dialog">
        {field('email', x.email, 'email')}
        {mailChanged && !taken && <p role="status" className="mt-1 text-xs text-warn">{x.emailWarn}</p>}
        {taken && <p role="alert" className="mt-1 text-xs text-danger">{x.emailTaken(String(taken.name || ''))}</p>}
        {field('position', x.position)}
        {field('department', x.department)}
        <p className="mt-3 text-sm text-ink-60">{x.editNote}</p>
      </div>
      <DialogButtons okLabel={x.editSave} okDisabled={busy || !changed || !!taken || !masterValid(input)} onOk={save} onCancel={onClose} />
    </Modal>
  )
}
