'use client'
import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useAuth } from '@/features/auth/auth'
import { useMyArea } from '@/data/myArea'
import { meetingDateOn } from '@/data/januaryFlags'
import { myMeeting, type MyMeeting } from '@/domain/myMeeting'
import { MeetingWhen } from '@/features/common/MeetingWhen'
import { acknowledgeReview } from '@/data/documents'
import { DocReader, type ReaderKind } from '@/features/reader/DocReader'
import { ReviewHistory } from '@/features/reader/ReviewHistory'
import { acknowledgedCurrent, type SharedHistoryEntry } from '@/domain/reviewChanges'
import type { AppraisalDoc } from '@/domain/placement'
import { Button, linkButton } from '@/ui/components/Button'
import { useUiStore } from '@/state/uiStore'
import { AccountPane } from './AccountPane'
import { isSubmitted, myAreaYears, namedGoals, type MyAreaYear } from '@/domain/myArea'
import { currentCycleYear, yearRange } from '@/domain/placement'
import { YearBar } from '@/features/common/YearBar'
import { sendEmailVerification } from '@/data/write'
import { firebase } from '@/data/firebase'
import { goalRows } from '@/domain/progress'
import { storedGps } from '@/domain/teamView'
import { gpsText } from '@/domain/gpsText'
import { locale, useTexts } from '@/i18n'
import type { Texts } from '@/i18n/de'
import { Chip, Tag, type Tone } from '@/ui/components/Badge'
import type { IconName } from '@/ui/components/Icon'
import { Icon } from '@/ui/components/Icon'
import { PageHeader, Pane, Skeleton } from '@/ui/components/Layout'

// Mein Bereich: die eigenen Unterlagen je Jahr. In dieser Etappe nur lesen; welche Unterlagen überhaupt
// geladen werden, regelt src/data/myArea.ts (nur Eigenes, Beurteilungen nur in der freigegebenen Fassung).
const day = (raw: unknown) => { if (!raw) return ''; const d = new Date(String(raw)); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }

function Notice({ tone, icon, title, text, children }: { tone: 'warn' | 'danger'; icon: IconName; title: string; text: string; children?: ReactNode }) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`mb-5 flex gap-3 rounded-card border bg-white px-4 py-3.5 ${tone === 'danger' ? 'border-danger/30' : 'border-warn/30'}`}>
      <Icon name={icon} size={18} className={`mt-0.5 shrink-0 ${tone === 'danger' ? 'text-danger' : 'text-warn'}`} />
      <div className="min-w-0"><div className="text-sm font-semibold text-ink">{title}</div><p className="mt-0.5 text-sm text-ink-60">{text}</p>{children}</div>
    </div>
  )
}

// E-Mail-Adresse bestätigen: Erst danach zeigt „Mein Bereich“ Ziele und freigegebene Beurteilungen, die die
// Führungskraft für diese Adresse angelegt hat (sonst könnte ein fremdes Konto mit derselben Adresse sie sehen).
function VerifyAction() {
  const all = useTexts()
  const t = all.me, v = all.login.verify
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null)
  if (!user) return null
  const send = async () => {
    setBusy(true); setMsg(null)
    try { await sendEmailVerification(user); setMsg({ text: v.sent(user.email || ''), bad: false }) }
    catch (e) { const code = String((e as { code?: string }).code || ''); setMsg({ text: code === 'nw/read-only' ? all.common.readOnly.blocked : /too-many-requests/.test(code) ? v.wait : v.failed, bad: true }) }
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
    <div className="mt-3" data-testid="verify-action">
      <div className="flex flex-wrap gap-2"><Button size="sm" variant="primary" icon="send" disabled={busy} onClick={send}>{t.verifySend}</Button><Button size="sm" disabled={busy} onClick={check}>{v.check}</Button></div>
      {msg && <p role={msg.bad ? 'alert' : 'status'} className={`mt-2 text-sm ${msg.bad ? 'text-danger' : 'text-ink'}`}>{msg.text}</p>}
    </div>
  )
}

function Line({ label, testid, chip, children }: { label: string; testid: string; chip: { tone: Tone; icon?: IconName }; children: ReactNode }) {
  return (
    <div role="listitem" data-testid={testid} className="grid grid-cols-1 gap-x-4 gap-y-1 border-b border-line px-4 py-3 last:border-0 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <div className="flex items-center gap-2 self-start text-sm font-medium text-ink">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${chip.tone === 'ok' ? 'bg-ok-bg text-ok' : chip.tone === 'warn' ? 'border border-warn/30 bg-white text-warn' : 'bg-nw-grey-40 text-ink-60'}`}>
          <Icon name={chip.icon || 'minus'} size={13} />
        </span>
        {label}
      </div>
      <div className="min-w-0 text-sm text-ink-60">{children}</div>
    </div>
  )
}

function YearPane({ y, current, t, view, lights, pct, unverified, meeting, onOpen }: { y: MyAreaYear; current: boolean; meeting: MyMeeting | null; unverified: boolean; t: Texts['me']; view: string; lights: Texts['progress']['lights']; pct: (n: number) => string; onOpen: (doc: AppraisalDoc, kind: ReaderKind, year: string) => void }) {
  const [goalsOpen, setGoalsOpen] = useState(false)
  const open = (doc: AppraisalDoc, kind: ReaderKind, label: string) => <button type="button" aria-label={`${label}: ${view}`} onClick={() => onOpen(doc, kind, y.year)} className="inline-flex min-h-6 items-center rounded-sm font-medium text-nw-blue underline-offset-2 hover:underline">{view}</button>
  const goals = namedGoals(y.goals)
  // Zwischenstand der Führungskraft: Ampel, Datum und Fortschritt (die Notiz bleibt bei der Führungskraft)
  const progress = goalRows(y.goals)
  const gps = storedGps(y.review || undefined)
  const selfWhen = y.self ? day(isSubmitted(y.self) ? y.self.submittedAt || y.self.updatedAt || y.self.createdAt : y.self.updatedAt || y.self.createdAt) : ''
  const selfDone = !!y.self && isSubmitted(y.self)
  const selfState: { tone: Tone; icon?: IconName } = selfDone || (!y.self && y.selfPdf) ? { tone: 'ok', icon: 'check' } : y.self ? { tone: 'warn', icon: 'pencil' } : { tone: 'neutral' }
  return (
    <Pane as="section" className="mb-4">
      <div data-testid={`my-year-${y.year}`}>
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <h2 className="text-base font-semibold text-nw-blue">{t.yearLabel(y.year)}</h2>
          {current && <Tag tone="brand">{t.current}</Tag>}
        </div>
        <div role="list">
          <Line label={t.rows.goals} testid="row-goals" chip={y.goals ? { tone: 'ok', icon: 'check' } : { tone: 'neutral' }}>
            {!y.goals ? (unverified ? <span data-testid="needs-verify">{t.needsVerify}</span> : t.goals.none) : y.goals.type !== 'goals' ? t.goals.pdf : (
              <>
                {/* Eine Zeile: Stand, die ganze Unterlage ansehen, die Ziele hier aufklappen */}
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="text-ink">{t.goals.some(goals.length, day((y.goals.formData as { date?: string } | undefined)?.date || y.goals.updatedAt || y.goals.createdAt))}</span>
                  {open(y.goals, 'goals', t.rows.goals)}
                  {goals.length > 0 && (
                    <button type="button" data-testid="goals-toggle" aria-expanded={goalsOpen} aria-controls={`my-goals-${y.year}`} onClick={() => setGoalsOpen((v) => !v)} className="inline-flex min-h-6 items-center gap-1 rounded-sm font-medium text-nw-blue underline-offset-2 hover:underline">
                      <Icon name="chevron-right" size={14} className={`transition-transform duration-150 motion-reduce:transition-none ${goalsOpen ? 'rotate-90' : ''}`} />{t.goals.show}
                    </button>
                  )}
                </span>
                {goals.length > 0 && goalsOpen && (
                  <div id={`my-goals-${y.year}`}>
                    <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
                      {goals.map((g, i) => (
                        <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-3 py-2">
                          <span className="min-w-0 whitespace-pre-line break-words text-ink">{g.name}</span>
                          {progress[i]?.last && <span className="flex items-center gap-2" data-testid="my-goal-progress"><Chip tone={({ green: 'ok', amber: 'warn', red: 'danger' } as const)[progress[i].last!.light]}>{lights[progress[i].last!.light]}</Chip><span className="tnum text-ink-60">{day(progress[i].last!.at)}{progress[i].pct !== null ? ' · ' + pct(progress[i].pct!) : ''}</span></span>}
                          {g.weight > 0 && <span className="shrink-0 tnum text-ink-60"><span className="sr-only">{t.goals.weight}: </span>{g.weight} %</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </Line>
          <Line label={t.rows.self} testid="row-self" chip={selfState}>
            {!y.self
              ? (y.selfPdf ? t.self.pdf : current ? t.self.notStarted : t.self.none)
              : <><span className="text-ink">{selfDone ? t.self.submitted(selfWhen) : current ? t.self.draft(selfWhen) : t.self.oldDraft(selfWhen)}</span>{y.selfOthers > 0 && <span className="text-xs"> · {t.self.others(y.selfOthers)}</span>}<span className="ml-4">{open(y.self, 'self', t.rows.self)}</span></>}
          </Line>
          {/* Gesprächstermin (24.12.2026, M7): nur, wenn jemand einen eingetragen hat und das Gespräch noch nicht geführt ist */}
          {meeting && <Line label={t.rows.meeting} testid="row-meeting" chip={{ tone: 'neutral', icon: 'calendar' }}><MeetingWhen m={meeting} /></Line>}
          <Line label={t.rows.review} testid="row-review" chip={y.review ? { tone: 'ok', icon: 'check' } : { tone: 'neutral' }}>
            {!y.review ? (unverified ? t.needsVerify : t.review.none) : (
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-ink">{t.review.shared(day(y.review.sharedWithEmployeeAt))}{y.review.employeeAcknowledgedAt ? ` · ${t.review.read(day(y.review.employeeAcknowledgedAt))}` : ''}</span>
                {gps !== null && <Chip tone="brand">{t.review.gps} {gpsText(gps, locale())}</Chip>}<span className="ml-2">{open(y.review, 'review', t.rows.review)}</span>
              </span>
            )}
          </Line>
        </div>
      </div>
    </Pane>
  )
}

export function MyAreaScreen() {
  const all = useTexts()
  const t = all.me
  const { user } = useAuth()
  const area = useMyArea(user)
  const cur = currentCycleYear()
  const meeting = meetingDateOn() ? myMeeting(area.members, cur) : null
  const years = myAreaYears(area.docs, cur)
  const curSelf = years.find((y) => y.year === cur)?.self || null
  // Verweis von der Startseite (Rollen-Durchgang M1): /ich?beurteilung=2026 öffnet gleich die freigegebene Beurteilung dieses
  // Jahres. Neuer, freiwilliger Parameter; gibt es sie nicht, steht „Mein Bereich“ wie immer da.
  const wanted = useSearchParams().get('beurteilung')
  const linkedReview = wanted ? years.find((y) => y.year === wanted)?.review || null : null
  const [picks, setOpened] = useState<{ doc: AppraisalDoc; kind: ReaderKind; year: string } | null>(null)
  const opened = picks || (linkedReview && wanted ? { doc: linkedReview, kind: 'review' as const, year: wanted } : null)
  // Frühere freigegebene Fassung einer Beurteilung (nur lesen), geöffnet aus „Nachträgliche Änderungen“
  const [prev, setPrev] = useState<SharedHistoryEntry | null>(null)
  // Gezeigt wird ein Geschäftsjahr zur Zeit; vorgewählt ist das laufende
  const [picked, setPicked] = useState<string | null>(null)
  // Die Lese-Ansicht hat keine eigene Adresse. Damit „Zurück“ im Browser wieder zu „Mein Bereich“ führt (und nicht zur
  // Seite davor), bekommt sie einen Eintrag im Verlauf auf derselben Adresse. Keine neue Route, kein neuer Parameter.
  const openDoc = (o: { doc: AppraisalDoc; kind: ReaderKind; year: string }) => {
    setOpened(o)
    try { window.history.pushState({ ...(window.history.state || {}), nwReader: true }, '') } catch { /* ohne Verlauf bleibt es beim Knopf „Zurück“ der Ansicht */ }
  }
  const closeDoc = () => { setPrev(null); if ((window.history.state as { nwReader?: boolean } | null)?.nwReader) window.history.back(); else { setOpened(null); if (wanted) { setPicked(wanted); window.history.replaceState(null, '', '/ich') } } }
  useEffect(() => {
    const pop = () => setOpened(null)
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [])
  // Klick-Prüfung 19.12.2026: „Gelesen und besprochen“ nur einmal schreiben, auch bei Doppelklick
  const [acking, setAcking] = useState(false)
  const range = yearRange(years.map((y) => y.year), cur)
  const year = picked && range.includes(picked) ? picked : cur
  const shownYear = years.find((y) => y.year === year) || { year, goals: null, self: null, selfOthers: 0, selfPdf: null, review: null }
  const next = !curSelf ? t.next.notStarted : isSubmitted(curSelf) ? t.next.submitted(day(curSelf.submittedAt || curSelf.updatedAt)) : t.next.draft(day(curSelf.updatedAt || curSelf.createdAt))

  if (opened && area.status === 'ready' && prev && opened.kind === 'review') {
    const c = all.reshare
    const when = day(prev.prevAt || prev.at)
    return <DocReader doc={{ ...(prev.prev as AppraisalDoc), id: opened.doc.id }} kind="review" year={opened.year} title={c.prevTitle(when)} onBack={() => setPrev(null)}
      extra={<div className="no-print mb-4 rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink" role="note" data-testid="reader-prev">{c.prevNote} <Button size="sm" variant="ghost" className="text-nw-blue" onClick={() => setPrev(null)}>{c.backToCurrent}</Button></div>} />
  }
  if (opened && area.status === 'ready') {
    const d = opened.doc
    const ack = async () => {
      if (acking) return
      setAcking(true)
      try {
        const at = await acknowledgeReview(d.id, user?.email || '')
        setOpened({ ...opened, doc: { ...d, employeeAcknowledgedAt: at } })
        useUiStore.getState().showToast(all.reader.ackDone, 'success')
      } catch { useUiStore.getState().showToast(all.reader.ackFailed, 'error') } finally { setAcking(false) }
    }
    return <DocReader doc={d} kind={opened.kind} year={opened.year} onBack={closeDoc}
      extra={opened.kind === 'review' ? (
        <>
          <div className="no-print mb-4 flex flex-wrap items-center gap-2" data-testid="reader-shared">
            <Chip tone="ok">{all.reader.sharedOn(day(d.sharedWithEmployeeAt))}</Chip>
            {d.sharedChangedAt ? <Chip tone="warn" icon="pencil">{all.reshare.changedOn(day(d.sharedChangedAt), String(d.sharedChangedByName || ''))}</Chip> : null}
            {/* Nach einer nachträglichen Änderung gilt die frühere Bestätigung für die frühere Fassung (steht im Verlauf) */}
            {d.employeeAcknowledgedAt && acknowledgedCurrent(d) ? <Chip tone="neutral">{all.reader.readOn(day(d.employeeAcknowledgedAt))}</Chip> : <Button size="sm" variant="primary" onClick={ack} loading={acking}>{all.reader.ack}</Button>}
          </div>
          {d.employeeAcknowledgedAt && !acknowledgedCurrent(d) && <p className="no-print -mt-2 mb-4 text-sm text-ink-60" data-testid="reader-ack-again">{all.reshare.ackAgain}</p>}
          <ReviewHistory doc={d} onOpenPrev={setPrev} />
        </>
      ) : opened.kind === 'self' && opened.year === cur && curSelf && d.id === curSelf.id ? (
        <div className="no-print mb-4 flex flex-wrap items-center gap-2" data-testid="reader-self-edit">
          <Link href="/ich/selbstreflexion" className={linkButton('primary', 'lg')}><Icon name="pencil" size={14} />{isSubmitted(curSelf) ? all.selfForm.edit : all.selfForm.resume}</Link>
        </div>
      ) : undefined} />
  }

  return (
    <>
      <PageHeader title={t.title} meta={t.lead} />
      {area.status === 'error' ? <Notice tone="danger" icon="alert-triangle" title={t.errorTitle} text={t.errorText} />
        : area.status === 'loading' ? <div aria-busy="true" className="space-y-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-44 w-full" /></div>
        : (
          <div data-testid="my-area">
            {area.unverified && <Notice tone="warn" icon="info" title={t.unverifiedTitle} text={t.unverifiedText}><VerifyAction /></Notice>}
            {area.conflict && <Notice tone="warn" icon="alert-triangle" title={t.conflictTitle} text={t.conflictText} />}
            <div data-testid="my-next" className="mb-5 flex flex-wrap gap-3 rounded-card border border-nw-blue-25 bg-nw-blue-06 px-4 py-3.5">
              <Icon name={curSelf && isSubmitted(curSelf) ? 'check-circle' : 'pencil'} size={18} className="mt-0.5 shrink-0 text-nw-blue" />
              <div className="min-w-0 flex-1"><h2 className="text-sm font-semibold text-nw-blue">{t.nextTitle(cur)}</h2><p className="mt-0.5 text-sm text-ink">{next}</p></div>
              <Link href="/ich/selbstreflexion" className={`${linkButton('primary', 'lg')} self-center max-sm:w-full`}>{!curSelf ? all.selfForm.start : isSubmitted(curSelf) ? all.selfForm.edit : all.selfForm.resume}</Link>
            </div>
            <h2 className="eyebrow mb-2">{t.docsHead}</h2>
            <YearBar years={years.map((y) => y.year)} value={year} current={cur} onChange={setPicked} hint={all.yearBar.me(year)} />
            <YearPane key={shownYear.year} y={shownYear} current={shownYear.year === cur} unverified={area.unverified} meeting={shownYear.year === cur ? meeting : null} t={t} view={all.reader.view} lights={all.progress.lights} pct={all.progress.pct} onOpen={(doc, kind, y) => openDoc({ doc, kind, year: y })} />
            <h2 className="eyebrow mb-2 mt-8" data-testid="my-account-head">{t.accountHead}</h2>
            <AccountPane />
            <p className="mt-4 text-xs text-ink-60">{t.readOnly}</p>
          </div>
        )}
    </>
  )
}
