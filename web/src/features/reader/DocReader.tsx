'use client'
import type { ReactNode } from 'react'
import { formTexts } from '@/content/formTexts'
import { achievementToLevel, bonusPayout, CORE_IDS, LEAD_IDS } from '@/domain/gps'
import { topUpOf, topUpReasonOf, withTopUp } from '@/domain/bonusTopUp'
import type { AppraisalDoc } from '@/domain/placement'
import { locale, useLang, useTexts } from '@/i18n'
import { wlbAnswer, wlbQuestion } from '@/domain/wlb'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { PageHeader, Pane, PaneHeader } from '@/ui/components/Layout'
import { ResultBand } from '@/ui/components/ResultBand'
import { TableScroll } from '@/ui/components/TableScroll'
import { useUiStore } from '@/state/uiStore'

// Lese-Ansicht einer Unterlage: Zielvereinbarung, Beurteilung oder Selbstreflexion. Zeigt nur, was gespeichert ist,
// und rechnet nichts neu. Druck über den Browser („Als PDF speichern“).
export type ReaderKind = 'goals' | 'review' | 'self'
const str = (v: unknown) => String(v == null ? '' : v).trim()
const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
const list = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : [])

// Drucken über den Browser. Der Seitentitel wird für die Dauer des Drucks zum Namen der Unterlage:
// Der Browser schlägt ihn als Dateinamen des PDFs vor (Art, Jahr, Person).
function printAs(name: string, onFail: () => void) {
  const before = document.title
  const restore = () => { document.title = before; window.removeEventListener('afterprint', restore) }
  window.addEventListener('afterprint', restore)
  document.title = name
  try { window.print() } catch { restore(); onFail() }
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <Pane as="section" className="mb-4 break-inside-avoid print:shadow-none"><PaneHeader title={title} /><div className="p-4 text-sm text-ink">{children}</div></Pane>
}
function Text({ label, value }: { label: string; value: unknown }) {
  if (!str(value)) return null
  return <div className="mb-3 last:mb-0"><div className="text-xs font-medium text-ink-60">{label}</div><p className="mt-0.5 whitespace-pre-wrap break-words">{str(value)}</p></div>
}

// Sonderaufstockung P5 (Entscheidung vom 07.12.2026): Bei einer Beurteilung stehen Sonderaufstockung und Begründung
// immer da, auch für die beurteilte Person in „Mein Bereich“. Sie bekommt dort nur die freigegebene Fassung
// (sharedSnapshot, data/myArea.ts) und sieht nie eine Auszahlung (R3): weder laut Zielen noch als Summe, nur Betrag und
// Begründung neben dem geplanten Bonus. Gezeigt wird, was in der übergebenen Unterlage steht; gerechnet wird nichts.
// Sonderaufstockung P6: Ausnahme ist showPayout, den nur der Bogen der Beurteilung setzt (ReviewForm: Führungskraft, HR,
// Mitbeurteilende sehen dort dieselben Zeilen). Dann stehen unter der Aufstockung Auszahlung laut Zielen, Sonderaufstockung
// und Summe, nur zur Anzeige und nie gespeichert. „Mein Bereich“ setzt ihn nicht.
export function DocReader({ doc, kind, year, title, onBack, extra, draftLabel, showPayout = false }: { doc: AppraisalDoc; kind: ReaderKind; year: string; title?: string; onBack: () => void; extra?: ReactNode; draftLabel?: string; showPayout?: boolean }) {
  const t = useTexts()
  const r = t.reader, f = t.form
  const labels = formTexts(useLang())
  const num = (n: number, digits = 2) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const day = (raw: unknown) => { const d = new Date(str(raw)); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
  const fd = obj(doc.formData)
  const goals = list<Record<string, unknown>>(doc.goals).filter((g) => g && str(g.name))
  const rated = kind !== 'goals'
  const bonus = parseFloat(str(fd.plannedBonus)) || 0
  const topUp = kind === 'review' ? topUpOf(fd) : 0
  // Sonderaufstockung P6: wie der Kasten im Bogen (BonusTopUp). bonusPayout (unverändert) mit der ungefilterten Zielliste
  // wie im Bogen (s.goals, auch Ziele ohne Namen); nur Einträge, die kein Objekt sind (null), fallen weg, statt die Ansicht
  // abstürzen zu lassen. Bonus-Berechnung nur mit geplantem Bonus und Zielen (dieselbe Bedingung wie hasCalc im Bogen).
  // Ohne sie steht nur der Betrag da, keine Auszahlung laut Zielen und keine Summe.
  const calc = bonusPayout(list<Record<string, unknown>>(doc.goals).filter((g) => g && typeof g === 'object'), fd.plannedBonus)
  const payout = showPayout && topUp > 0 && calc.planned > 0 && calc.rows.length > 0 ? withTopUp(calc, fd) : null
  const eur = (v: number) => `${Math.round(v).toLocaleString(locale())} €`
  const topUpBox = (
    <div data-testid="reader-topup">
      <p className="text-sm text-ink-60">{r.topUp}: <span className="font-semibold tnum text-ink">{topUp.toLocaleString(locale())} €</span></p>
      <Text label={r.topUpReason} value={topUpReasonOf(fd)} />
      {payout && (
        <div className="mt-3 border-t border-line pt-3 text-sm" data-testid="reader-payout">
          <p className="flex flex-wrap justify-between gap-x-3 text-ink-60"><span>{f.bonusCalc.byGoals}</span><span className="tnum">{eur(payout.goalBased)}</span></p>
          <p className="flex flex-wrap justify-between gap-x-3 text-ink-60"><span>{f.bonusCalc.topUpLine}</span><span className="tnum">+ {eur(payout.topUp)}</span></p>
          <p className="mt-1 flex flex-wrap justify-between gap-x-3 font-semibold text-nw-blue" data-testid="reader-grand-total"><span>{f.bonusCalc.totalTopUp}</span><span className="tnum">{eur(payout.total)}</span></p>
        </div>
      )}
    </div>
  )

  // Kompetenzen: Beurteilung aus coreScores, Selbstreflexion aus selfCoreScores (ältere Fassungen) oder der Liste
  const scores = (ids: readonly string[], sc: unknown, co: unknown, listKey: 'coreList' | 'leadList', names: string[]) => {
    const fromList = new Map(list<Record<string, unknown>>(doc[listKey]).map((c) => [str(c.id), c]))
    return ids.map((id, i) => {
      const rating = Number(obj(sc)[id] ?? fromList.get(id)?.rating) || 0
      return { id, name: names[i], rating, comment: str(obj(co)[id] ?? fromList.get(id)?.comment) }
    }).filter((c) => c.rating > 0)
  }
  const core = kind === 'review' ? scores(CORE_IDS, doc.coreScores, doc.coreComments, 'coreList', t.gps.coreNames) : kind === 'self' ? scores(CORE_IDS, doc.selfCoreScores, doc.selfCoreComments, 'coreList', t.gps.coreNames) : []
  const withLead = kind === 'review' ? !!(doc.includeLeadership || doc.isManager) : !!doc.isManager
  const lead = !withLead ? [] : kind === 'review' ? scores(LEAD_IDS, doc.leaderScores, doc.leaderComments, 'leadList', t.gps.leadNames) : scores(LEAD_IDS, doc.selfLeaderScores, doc.selfLeaderComments, 'leadList', t.gps.leadNames)
  const gps = kind === 'review' ? Number(doc.gpsScore) || 0 : kind === 'self' ? Number(doc.finalGPS) || 0 : 0
  const measures = list<Record<string, unknown>>(doc.devPlan).filter((d) => d && str(d.measure))
  const devGoals = list<Record<string, unknown>>(doc.devGoals).filter((d) => d && str(d.name))
  const career = list<boolean>(doc.careerChecks).map((on, i) => (on ? labels.careerOptions[i] : null)).filter((x): x is string => !!x)

  // N4: Wie der Entwurf heißt, sagt der Aufrufer: Führungskraft und HR lesen eine angefangene Selbstreflexion als
  // „Begonnen“ (U26/U27), der Mitarbeiter sieht in seiner eigenen Vorschau weiter „Entwurf“ wie in seinem Bogen.
  // Nur der angezeigte Text, der Stand bleibt draft.
  const draft = draftLabel || f.status.draft
  // Druck: Kopf mit den Stammangaben; der Dateiname des PDFs nennt Art, Jahr und Person (für die Ablage in der Personalakte)
  const p = r.paper
  const person = str(doc.employeeName) || str(fd.employee)
  const docTitle = r.title(r.kinds[kind], year)
  const meta: [string, string][] = [
    [p.employee, person], [p.position, str(doc.position || doc.employeePosition || fd.position)],
    [f.fields.manager, str(fd.manager || doc.managerName)], [p.year, year],
    [p.date, day(fd.date)], [p.status, doc.status === 'draft' ? draft : doc.status === 'completed' ? f.status.completed : ''],
  ]
  const print = () => printAs([docTitle, person].filter(Boolean).join(' – '), () => useUiStore.getState().showToast(p.failed, 'error'))

  const comps = (items: typeof core) => (
    <ul className="divide-y divide-line">
      {items.map((c) => (
        <li key={c.id} className="py-2.5 first:pt-0 last:pb-0">
          <div className="flex items-baseline justify-between gap-3"><span className="font-medium">{c.name}</span><span className="shrink-0 font-semibold tnum text-nw-blue">{c.rating}</span></div>
          <p className="text-xs text-ink-60">{labels.anchors[c.id as keyof typeof labels.anchors]?.[c.rating - 1] || ''}</p>
          {c.comment && <p className="mt-1 whitespace-pre-wrap break-words">{c.comment}</p>}
        </li>
      ))}
    </ul>
  )

  return (
    <div data-testid="doc-reader">
      <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" icon="arrow-left" onClick={onBack} className="-ml-2 text-nw-blue">{r.back}</Button>
        <Button variant="primary" size="sm" icon="download" data-testid="reader-print" onClick={print}>{r.print}</Button>
      </div>
      <p className="no-print mb-3 text-xs text-ink-60" data-testid="reader-print-hint">{p.hint}</p>

      {/* Briefkopf nur im Druck: So ist das PDF eine Unterlage für die Personalakte, nicht ein Abbild des Bildschirms */}
      <div className="hidden print:block" data-testid="paper-head">
        <div className="flex items-end justify-between gap-4 border-b-2 border-nw-blue pb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/nw-logo.svg" alt={t.app.company} width={150} height={50} className="h-auto w-[150px]" />
          <div className="text-right text-xs text-ink-60"><div className="font-semibold text-nw-blue">{p.sub}</div><div>{p.confidential}</div></div>
        </div>
        <h1 className="mt-5 text-xl font-semibold text-nw-blue">{docTitle}</h1>
        <dl className="mb-5 mt-3 grid grid-cols-2 border-l border-t border-line text-sm" data-testid="paper-meta">
          {meta.map(([k, v]) => <div key={k} className="flex gap-2 border-b border-r border-line px-3 py-1.5"><dt className="w-32 shrink-0 text-xs text-ink-60">{k}</dt><dd className="min-w-0 break-words font-medium text-ink">{v || '–'}</dd></div>)}
        </dl>
      </div>

      <PageHeader className="print:hidden" title={title || r.title(r.kinds[kind], year)}
        meta={<>
          <span className="font-medium text-ink">{str(doc.employeeName) || str(fd.employee)}</span>
          {str(doc.position || doc.employeePosition || fd.position) && <><span aria-hidden>·</span><span>{str(doc.position || doc.employeePosition || fd.position)}</span></>}
          {str(fd.manager || doc.managerName) && <><span aria-hidden>·</span><span>{f.fields.manager}: {str(fd.manager || doc.managerName)}</span></>}
          {day(fd.date) && <><span aria-hidden>·</span><span>{day(fd.date)}</span></>}
        </>}
        actions={doc.status === 'draft' ? <Chip tone="warn" icon="pencil">{draft}</Chip> : undefined} />
      {extra}

      {gps > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-card border border-nw-blue-25 bg-nw-blue-06 px-4 py-3" data-testid="reader-result">
          <div>
            <div className="eyebrow">GPS</div><div className="text-xl font-semibold tnum text-nw-blue" data-testid="reader-gps">{num(gps)}</div>
            {/* Einordnung des gespeicherten GPS (nur am Bildschirm; die Druckfassung bleibt unverändert) */}
            <ResultBand gps={gps} testid="reader-gps-band" />
          </div>
          {Number(doc.wasScore) > 0 && <div className="text-sm text-ink-60">{t.gps.was}: <span className="font-semibold tnum text-ink">{num(Number(doc.wasScore))}</span></div>}
          {Number(doc.wieCoreScore) > 0 && <div className="text-sm text-ink-60">{t.gps.wie}: <span className="font-semibold tnum text-ink">{num(Number(doc.wieCoreScore))}</span></div>}
        </div>
      )}

      {goals.length > 0 && (
        <Block title={f.sections.goals}>
          <TableScroll>
            <table className="w-full" data-testid="reader-goals">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-60">
                  <th scope="col" className="py-2 pr-3 font-medium">{f.goal.name}</th>
                  <th scope="col" className="px-2 py-2 text-right font-medium">{f.goal.weight}</th>
                  {rated && <th scope="col" className="px-2 py-2 text-right font-medium">{f.achievement}</th>}
                  {rated && <th scope="col" className="py-2 pl-2 text-right font-medium">{t.gps.level}</th>}
                </tr>
              </thead>
              <tbody>
                {goals.map((g, i) => (
                  <tr key={i} className="border-b border-line align-top last:border-0">
                    <th scope="row" className="py-2 pr-3 text-left font-normal">
                      <span className="whitespace-pre-line break-words font-medium">{str(g.name)}</span>
                      {str(g.target) && <span className="block whitespace-pre-line break-words text-xs text-ink-60">{f.goal.target}: {str(g.target)}</span>}
                      {str(g.comment) && <span className="block whitespace-pre-line break-words text-xs text-ink-60">{str(g.comment)}</span>}
                    </th>
                    <td className="px-2 py-2 text-right tnum">{str(g.weight) || '–'} %</td>
                    {rated && <td className="px-2 py-2 text-right tnum">{str(g.achievement) || '0'} %</td>}
                    {rated && <td className="py-2 pl-2 text-right font-semibold tnum text-nw-blue">{achievementToLevel(g.achievement)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
          {bonus > 0 && <p className="mt-3 text-sm text-ink-60">{r.bonus}: <span className="font-semibold tnum text-ink">{Math.round(bonus).toLocaleString(locale())} €</span></p>}
          {topUp > 0 && <div className="mt-3 border-t border-line pt-3">{topUpBox}</div>}
        </Block>
      )}
      {/* Ohne benannte Ziele fehlt der Block „Ziele“; die Aufstockung steht dann für sich */}
      {goals.length === 0 && topUp > 0 && <Block title={r.topUp}>{topUpBox}</Block>}

      {core.length > 0 && <Block title={t.gps.core}>{comps(core)}</Block>}
      {lead.length > 0 && <Block title={t.gps.lead2}>{comps(lead)}</Block>}

      {(str(fd.strengths1) || str(fd.strengths2) || str(fd.development1) || str(fd.development2) || measures.length > 0) && (
        <Block title={f.review.sections.strengths}>
          <Text label={labels.strengthsProfessional} value={fd.strengths1} />
          <Text label={labels.strengthsPersonal} value={fd.strengths2} />
          <Text label={r.development} value={[str(fd.development1), str(fd.development2)].filter(Boolean).join('\n')} />
          {measures.length > 0 && (
            <div>
              <div className="text-xs font-medium text-ink-60">{f.review.measure.title}</div>
              <ul className="mt-1 divide-y divide-line">
                {measures.map((d, i) => <li key={i} className="py-1.5"><span className="font-medium">{str(d.measure)}</span>{(str(d.responsible) || str(d.deadline)) && <span className="text-ink-60"> · {[str(d.responsible), day(d.deadline)].filter(Boolean).join(' · ')}</span>}</li>)}
              </ul>
            </div>
          )}
        </Block>
      )}

      {devGoals.length > 0 && (
        <Block title={f.sections.devGoals}>
          <ul className="divide-y divide-line">
            {devGoals.map((d, i) => <li key={i} className="py-1.5"><span className="font-medium">{str(d.name)}</span>{str(d.target) && <span className="text-ink-60"> · {str(d.target)}</span>}{day(d.deadline) && <span className="text-ink-60"> · {day(d.deadline)}</span>}</li>)}
          </ul>
        </Block>
      )}

      {(career.length > 0 || str(fd.careerComment) || str(fd.wishesNextYear)) && (
        <Block title={f.review.sections.career}>
          {career.length > 0 && <div className="mb-3"><div className="text-xs font-medium text-ink-60">{r.checks}</div><ul className="mt-0.5 list-disc pl-5">{career.map((c) => <li key={c}>{c}</li>)}</ul></div>}
          <Text label={labels.comments} value={fd.careerComment} />
          <Text label={t.selfForm.fields.wishes} value={fd.wishesNextYear} />
        </Block>
      )}

      {(['feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6'] as const).some((q) => str(fd[q])) || str(fd.feedbackManager) || Number(fd.feedbackQ7) > 0 ? (
        <Block title={f.review.sections.feedback}>
          {(['feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6'] as const).map((q) => <Text key={q} label={labels[q]} value={fd[q]} />)}
          {Number(fd.feedbackQ7) > 0 && <Text label={wlbQuestion(labels.feedbackQ7)} value={wlbAnswer(fd.feedbackQ7, t.gps.wlbLevels)} />}
          <Text label={t.selfForm.fields.feedbackManager} value={fd.feedbackManager} />
        </Block>
      ) : null}

      {/* Unterschriften und Fußzeile nur im Druck */}
      <div className="hidden break-inside-avoid print:block" data-testid="paper-sign">
        <div className="mt-6 rounded-card border border-nw-blue-25 px-6 py-5">
          <div className="text-center text-sm font-semibold text-nw-blue">{p.signatures}</div>
          <p className="mt-1 text-center text-xs text-ink-60">{kind === 'self' ? p.signNoteSelf : p.signNote}</p>
          <div className="mt-14 flex justify-between gap-10">
            {(kind === 'self' ? [p.signEmp] : [p.signEmp, p.signMgr]).map((who) => (
              <div key={who} className="w-[42%] text-center"><div className="border-b border-ink" /><div className="mt-1.5 text-xs text-ink">{who}</div><div className="text-xs text-ink-60">{p.dateSign}</div></div>
            ))}
          </div>
        </div>
        <p className="mt-6 border-t border-line pt-2 text-center text-xs text-ink-60">{t.app.company} · {p.sub} · {p.printed(new Date().toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }))} · {p.confidential}</p>
      </div>
    </div>
  )
}
