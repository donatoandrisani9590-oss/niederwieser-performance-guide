'use client'
// KI-Assistent: ein ruhiger Einstieg je Ort statt vieler Knöpfe.
//  - Textfeld: kleines Symbol oben rechts am Feld, sichtbar erst beim Hineinklicken oder Überfahren.
//  - Ziel: kleines Symbol neben dem Papierkorb (SMART-Prüfung mit Vorschlag für die Formulierung).
//  - Bogen und überall sonst: ein Chat-Fenster „KI-Assistent“ (Fragen; in der Beurteilung zusätzlich der
//    Gesprächsleitfaden). Es sperrt die Seite nicht, lässt sich verschieben und ein- und ausblenden.
// Die KI speichert nichts und setzt nichts. Jede Übernahme ist ein eigener Klick; der Vorschlag steht getrennt vom
// eigenen Text. Sichtbar nur, wenn der Server dieses Konto zulässt (Schalter, Pilotliste).
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { formTexts } from '@/content/formTexts'
import { askKi, KI_MAX, loadKiFeedback, sendKiFeedback, useKiAllowed, type KiAnswer, type KiFeedbackSummary, type KiMode, type KiReason } from '@/data/ki'
import { kiInTeam, kiKnownNames, kiMemberDocs, kiRecords, kiTeam } from '@/data/kiRecords'
import { allowedPages, boldParts, pagesText, splitMarks, type KiGoalDraft, type KiPage } from '@/domain/kiMarks'
import { terminMember, todayLine, type KiTermin } from '@/domain/kiTermin'
import { setSchedule } from '@/data/members'
import { currentCycleYear, memberStatus, type MemberDoc } from '@/domain/placement'
import { statusText, type OwnSelf } from '@/domain/kiStatus'
import { isSubmitted, myAreaYears } from '@/domain/myArea'
import { openSteps, teamHrefForSteps } from '@/domain/teamView'
import { useMyArea } from '@/data/myArea'
import { useTeam } from '@/data/team'
import { greetingLine, kiDocYear, mentionedMembers, namesIn, recordNames, recordsText, rosterText, type KiTextLabels } from '@/domain/kiText'
import { useAuth } from '@/features/auth/auth'
import { leaveGuard } from '@/features/forms/guard'
import { locale, useLang, useTexts } from '@/i18n'
import type { Texts } from '@/i18n/de'
import { Button } from '@/ui/components/Button'
import { Toggle } from '@/ui/components/Field'
import { Icon } from '@/ui/components/Icon'
import { Segmented } from '@/ui/components/Tabs'
import { useUiStore } from '@/state/uiStore'

type Tab = 'ask' | 'coach' | 'compare'
type FormHooks = { kind?: FormKind; context: () => string; coach: (() => string) | null; memberId: string; year: string }
type Msg = { id: number; who: 'me' | 'ki'; text: string; truncated?: boolean; error?: boolean; pending?: boolean; stopped?: boolean; termin?: 'saved' | 'dismissed' }
let msgId = 0
/** Zustand des Fensters. Der geöffnete Bogen meldet sich hier an (Stand als Text, Namen zum Ersetzen). */
const usePanel = create<{ abort: AbortController | null; setAbort: (abort: AbortController | null) => void; drop: (ids: number[]) => void; open: boolean; used: boolean; tab: Tab; form: FormHooks | null; names: string[]; seen: string[]; msgs: Msg[]; show: (tab?: Tab) => void; hide: () => void; setForm: (form: FormHooks | null) => void; setNames: (names: string[]) => void; add: (msg: Omit<Msg, 'id'>) => number; patch: (id: number, change: Partial<Msg>) => void; clear: () => void }>((set, get) => ({
  // laufende Antwort im Chat: „Anhalten“ und „Neues Gespräch“ brechen sie ab
  abort: null, setAbort: (abort) => set({ abort }), drop: (ids) => set((s) => ({ msgs: s.msgs.filter((m) => !ids.includes(m.id)) })),
  open: false, used: false, tab: 'ask', form: null, names: [], msgs: [],
  // Namen, die in diesem Gespräch schon vorkamen: Der Verlauf geht mit, also werden sie auch bei jeder weiteren Frage ersetzt
  seen: [],
  show: (tab = 'ask') => set({ open: true, used: true, tab }), hide: () => set({ open: false }),
  setForm: (form) => set({ form }), setNames: (names) => set({ names }),
  add: (msg) => { const id = ++msgId; set((s) => ({ msgs: [...s.msgs, { ...msg, id }] })); return id },
  patch: (id, change) => set((s) => ({ msgs: s.msgs.map((m) => (m.id === id ? { ...m, ...change } : m)) })), clear: () => { get().abort?.abort(); set({ msgs: [], seen: [], abort: null }) },
}))

/** Art des Bogens. Die festen deutschen Namen stehen so in der Anweisung an die KI (Schreibhilfe: wer schreibt über wen). */
type FormKind = 'self' | 'goals' | 'review'
const KIND: Record<FormKind, string> = { self: 'Selbstreflexion', goals: 'Zielvereinbarung', review: 'Beurteilung' }
const Ctx = createContext<{ on: boolean; copilot: boolean; names: string[]; kind?: FormKind }>({ on: false, copilot: false, names: [] })

/** Umschließt einen Bogen. names: Namen aus dem Bogen, die der Server vor dem Aufruf durch Platzhalter ersetzt. */
export function KiProvider({ names, kind, copilot = false, off = false, children }: { names: (string | undefined | null)[]; kind?: FormKind; copilot?: boolean; off?: boolean; children: ReactNode }) {
  const { user } = useAuth()
  const on = useKiAllowed(off ? undefined : user?.uid)
  const key = names.map((n) => String(n || '').trim()).filter((n) => n.length >= 3).slice(0, 10).join('\n')
  const value = useMemo(() => ({ on, copilot: on && copilot, names: key ? key.split('\n') : [], kind }), [on, copilot, key, kind])
  const setNames = usePanel((s) => s.setNames)
  useEffect(() => { setNames(key ? key.split('\n') : []); return () => setNames([]) }, [key, setNames])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Der Bogen meldet seinen Stand an: Das Fenster kann ihn mitsenden und (mit withCoach) den Gesprächsleitfaden anbieten.
 *  Ohne memberId ist es der eigene Bogen (Selbstreflexion): Dann gehen die eigenen früheren Unterlagen mit. */
export function useKiForm(build: () => string, withCoach = false, memberId = '', year = '') {
  const { on, kind } = useContext(Ctx)
  const latest = useRef(build)
  useEffect(() => { latest.current = build })
  const setForm = usePanel((s) => s.setForm)
  useEffect(() => {
    if (!on) return
    setForm({ kind, context: () => [`Bogen: ${kind ? KIND[kind] : '-'}${year ? ` ${year}` : ''}`, latest.current()].join('\n'), coach: withCoach ? () => latest.current() : null, memberId, year })
    return () => setForm(null)
  }, [on, kind, withCoach, memberId, year, setForm])
}

const errorText = (code: string, t: Texts['ki']['errors']) =>
  code === 'nw/ki-limit' ? t.limit : code === 'nw/ki-too-long' ? t.tooLong : code === 'nw/ki-refused' ? t.refused
    : code === 'nw/ki-not-ready' ? t.notReady : code === 'nw/ki-not-in-pilot' || code === 'nw/ki-not-allowed' || code === 'nw/not-found' ? t.notAllowed : t.failed

/** Vor jedem Aufruf: Welche bekannten Namen stehen in dem, was hinausgeht? Der Server ersetzt sie durch Platzhalter. */
function useNamesFor() {
  const { user, roles, displayName } = useAuth()
  return async (sent: string, more: string[]) => namesIn(sent, [displayName, ...more, ...(user ? await kiKnownNames(user, roles.includes('hr')) : [])])
}
function useAsk(mode: KiMode) {
  const t = useTexts().ki
  const lang = useLang()
  const inForm = useContext(Ctx).names
  const namesFor = useNamesFor()
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState<KiAnswer | null>(null)
  const [error, setError] = useState('')
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), []) // Bogen verlassen: niemand liest die Antwort mehr
  async function run(text: string, context = '', moreNames: string[] = []) {
    if (busy) return
    if (text.length + context.length > KI_MAX[mode]) { setError(t.errors.tooLong); return }
    const ctrl = new AbortController()
    abort.current = ctrl
    setBusy(true); setError(''); setAnswer(null)
    // Die Schreibhilfe kommt in einem Stück (der Vorschlag wird als Ganzes übernommen); alles andere läuft mit.
    try { const names = await namesFor(`${text}\n${context}`, [...(inForm.length > 0 ? inForm : usePanel.getState().names), ...moreNames]); setAnswer(await askKi({ mode, text, context, names, lang }, mode === 'write' ? undefined : (soFar) => { if (!ctrl.signal.aborted) setAnswer({ text: soFar, truncated: false }) }, ctrl.signal)) }
    catch (err) { if (!ctrl.signal.aborted) { setAnswer(null); setError(errorText(String((err as { code?: string }).code || ''), t.errors)) } } finally { setBusy(false) }
  }
  return { busy, answer, error, run, stop: () => abort.current?.abort(), fail: setError, reset: () => { setAnswer(null); setError('') } }
}

/** Zeile „KI liest mit …“, „KI denkt nach …“, solange noch kein Text da ist. Das Modell denkt vor der Antwort nach. */
function Thinking({ className = '', testid }: { className?: string; testid?: string }) {
  const steps = useTexts().ki.chat.wait
  const [step, setStep] = useState(0)
  useEffect(() => { const timers = [setTimeout(() => setStep(1), 3000), setTimeout(() => setStep(2), 15000)]; return () => timers.forEach(clearTimeout) }, [])
  return <p data-testid={testid} className={`flex w-fit items-center gap-2 text-sm text-ink-60 ${className}`}><Icon name="sparkles" size={14} className="animate-pulse text-nw-blue motion-reduce:animate-none" />{steps[step]}</p>
}

const Line = ({ text }: { text: string }) => <>{boldParts(text).map((p, i) => (p.bold ? <strong key={i} className="font-semibold">{p.text}</strong> : <span key={i}>{p.text}</span>))}</>
type Item = { mark: string; text: string; deep: boolean }
type Block = { kind: 'head' | 'text'; text: string } | { kind: 'list'; ordered: boolean; items: Item[] }
/** Antwort der KI als Text: Überschriften, Listen, Schritte und Fettes schlicht gesetzt, nie als HTML ausgeführt. */
function KiText({ text }: { text: string }) {
  const blocks: Block[] = []
  for (const raw of splitMarks(text).clean.split('\n')) {
    const line = raw.trim()
    if (!line || /^-{3,}$/.test(line)) continue
    const head = /^#{1,6}\s+(.*)$/.exec(line) || /^\*\*([^*]+)\*\*:?$/.exec(line)
    if (head) { blocks.push({ kind: 'head', text: head[1].replace(/\*\*/g, '') }); continue }
    const item = /^([-*•]|\d+[.)])\s+(.*)$/.exec(line)
    if (!item) { blocks.push({ kind: 'text', text: line }); continue }
    const step = /^\d/.test(item[1]), deep = /^\s{2,}/.test(raw), last = blocks[blocks.length - 1]
    const entry = { mark: step ? item[1].replace(')', '.') : '•', text: item[2], deep }
    if (last?.kind === 'list' && (deep || last.ordered === step)) last.items.push(entry); else blocks.push({ kind: 'list', ordered: step, items: [entry] })
  }
  return (
    <div className="space-y-2 text-sm leading-relaxed text-ink" data-testid="ki-text">
      {blocks.map((b, i) => {
        if (b.kind === 'list') {
          const List = b.ordered ? 'ol' : 'ul'
          return <List key={i} className="space-y-1">{b.items.map((x, k) => <li key={k} className={`flex gap-2 ${x.deep ? 'pl-5' : ''}`}><span aria-hidden className={`shrink-0 tnum ${b.ordered && !x.deep ? 'font-semibold text-nw-blue' : 'text-ink-60'}`}>{x.mark}</span><span className="min-w-0"><Line text={x.text} /></span></li>)}</List>
        }
        if (b.kind === 'head') return <h3 key={i} className="pt-1.5 text-sm font-semibold text-nw-blue first:pt-0">{b.text}</h3>
        return <p key={i}><Line text={b.text} /></p>
      })}
    </div>
  )
}
/** Antwort als schlichter Text für die Zwischenablage (ohne Sterne und Rauten). */
const plain = (text: string) => splitMarks(text).clean.replace(/\*\*/g, '').replace(/^#{1,6}\s+/gm, '')
async function copyText(text: string, done: string, failed: string) {
  try { await navigator.clipboard.writeText(text); useUiStore.getState().showToast(done, 'success') } catch { useUiStore.getState().showToast(failed, 'error') }
}

function Note({ truncated }: { truncated?: boolean }) {
  const t = useTexts().ki
  return <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-60" data-testid="ki-note"><Icon name="sparkles" size={12} className="mt-0.5 shrink-0" /><span>{truncated ? `${t.truncated} ` : ''}{t.note}</span></p>
}
const Failure = ({ text }: { text: string }) => (text ? <p role="alert" data-testid="ki-error" className="mt-1.5 text-xs text-danger">{text}</p> : null)
const Card = ({ label, testid, children }: { label: string; testid: string; children: ReactNode }) => (
  <div role="region" aria-label={label} data-testid={testid} className="animate-fade-in mt-2 rounded-lg border border-nw-blue-25 bg-nw-blue-06 p-3">
    <div className="eyebrow mb-1">{label}</div>
    {children}
  </div>
)

/**
 * Rückmeldung zu einer Antwort: Daumen hoch sendet sofort; Daumen runter fragt nach dem Grund und sendet dann.
 * Es geht kein Inhalt hinaus, nur Funktion, Sprache, Daumen und Grund.
 */
const REASONS: (KiReason | 'other')[] = ['wrong', 'unclear', 'language', 'length', 'other']
function Vote({ mode }: { mode: KiMode }) {
  const t = useTexts().ki.vote
  const lang = useLang()
  const [state, setState] = useState<'open' | 'why' | 'sent'>('open')
  const send = (vote: 'up' | 'down', reason?: KiReason) => { setState('sent'); sendKiFeedback({ vote, mode, lang, reason }).catch(() => { /* eine Rückmeldung, die nicht ankommt, stört die Arbeit nicht */ }) }
  const btn = 'grid h-6 w-6 place-items-center rounded-md text-ink-60 transition-colors duration-150 hover:bg-white hover:text-nw-blue max-sm:h-11 max-sm:w-11'
  if (state === 'sent') return <p role="status" data-testid="ki-vote-thanks" className="mt-2 text-xs text-ink-60">{t.thanks}</p>
  return (
    <div data-testid="ki-vote" className="mt-2 flex flex-wrap items-center gap-1 text-xs text-ink-60">
      {state === 'open' ? (
        <>
          <span className="mr-1">{t.ask}</span>
          <button type="button" aria-label={t.up} title={t.up} data-testid="ki-vote-up" className={btn} onClick={() => send('up')}><Icon name="thumbs-up" size={14} /></button>
          <button type="button" aria-label={t.down} title={t.down} data-testid="ki-vote-down" className={btn} onClick={() => setState('why')}><Icon name="thumbs-down" size={14} /></button>
        </>
      ) : (
        <>
          <span className="mr-1 w-full">{t.why}</span>
          {REASONS.map((r) => <button key={r} type="button" data-testid={`ki-vote-${r}`} onClick={() => send('down', r === 'other' ? undefined : r)} className="rounded-full border border-line bg-white px-2.5 py-1 text-xs text-ink-60 transition-colors duration-150 hover:border-nw-blue-25 hover:text-nw-blue max-sm:min-h-11">{t.reasons[r]}</button>)}
        </>
      )}
    </div>
  )
}

/** Beschriftungen, mit denen Unterlagen als Text an die KI gehen (in der Sprache der Oberfläche). */
export function useKiLabels(): KiTextLabels {
  const all = useTexts(), t = all.ki, lang = useLang()
  return useMemo(() => {
    const p = t.coach.parts, f = formTexts(lang), clean = (q: string) => q.replace(/^\d+\.\s*/, '')
    return { ...t.records.labels, kinds: t.records.kinds, year: p.year, goals: p.goals, target: t.copilot.target, weight: t.copilot.weight, achievement: p.achievement, comment: p.comment, comps: p.comps, level: p.level, measures: p.measures, core: all.gps.coreNames, lead: all.gps.leadNames,
      fields: { ...t.records.fields, careerComment: p.career, wishesNextYear: p.wishes, feedbackQ1: clean(f.feedbackQ1), feedbackQ2: clean(f.feedbackQ2), feedbackQ3: clean(f.feedbackQ3), feedbackQ4: clean(f.feedbackQ4), feedbackQ5: clean(f.feedbackQ5), feedbackQ6: clean(f.feedbackQ6), feedbackQ7: clean(f.feedbackQ7) } }
  }, [all, t, lang])
}

/** Kleine Auswahl zum Anklicken (Beispiele, Anschlussfragen, Tonfall). */
const CHIP = 'rounded-full border border-line bg-white px-2.5 py-1 text-left text-xs text-ink-60 transition-colors duration-150 hover:border-nw-blue-25 hover:text-nw-blue max-sm:min-h-11'

/** Kleines Symbol am Rand eines Feldes oder einer Zeile. Ruhig: erscheint erst mit Fokus oder Zeiger im Feld. */
function Spark({ label, busy, quiet, onClick, className, testid }: { label: string; busy: boolean; quiet?: boolean; onClick: () => void; className: string; testid: string }) {
  return (
    <button type="button" aria-label={label} title={label} aria-busy={busy || undefined} disabled={busy} onClick={onClick} data-testid={testid}
      className={`no-print absolute grid h-6 w-6 place-items-center rounded-md text-nw-blue transition-[opacity,background-color] duration-150 hover:bg-nw-blue-06 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-nw-blue disabled:cursor-wait ${busy || !quiet ? 'opacity-100' : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'} ${className}`}>
      <Icon name="sparkles" size={14} className={busy ? 'animate-pulse motion-reduce:animate-none' : undefined} />
    </button>
  )
}

/** Nach dem Übernehmen lässt sich der vorherige Text zurückholen, solange im Feld noch genau der Vorschlag steht. */
function UndoLine({ show, onUndo }: { show: boolean; onUndo: () => void }) {
  const t = useTexts().ki.write
  if (!show) return null
  return <button type="button" data-testid="ki-undo" onClick={() => { onUndo(); useUiStore.getState().showToast(t.undone, 'info') }} className="no-print mt-1 inline-flex min-h-8 items-center gap-1.5 text-xs font-medium text-nw-blue underline-offset-2 hover:underline max-sm:min-h-11"><Icon name="undo" size={12} />{t.undo}</button>
}

const TONES = [['shorter', 'kürzer'], ['factual', 'sachlicher'], ['warmer', 'wertschätzender']] as const
/**
 * Schreibhilfe an einem Textfeld. Das Symbol sitzt oben rechts am Feld (die Hülle des Feldes braucht „group relative“)
 * und erscheint erst, wenn etwas im Feld steht, das sich überarbeiten lässt. Der Vorschlag steht unter dem Feld.
 * field: Beschriftung des Feldes; sie geht mit, damit die KI weiß, worum es geht und wer über wen schreibt.
 */
export function KiWrite({ value, onApply, field }: { value: string; onApply: (text: string) => void; field?: string }) {
  const t = useTexts().ki
  const { on, kind } = useContext(Ctx)
  const { busy, answer, error, run, reset } = useAsk('write')
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(null)
  if (!on) return null
  const about = [kind ? `Bogen: ${KIND[kind]}` : '', field ? `Feld: ${field}` : ''].filter(Boolean).join('\n')
  const marks = answer ? splitMarks(answer.text) : null
  return (
    <>
      {value.trim().length >= 20 && !answer && <Spark quiet testid="ki-write" label={busy ? t.write.busy : t.write.button} busy={busy} onClick={() => run(value, about)} className="-top-1 right-0" />}
      {busy && <Thinking className="mt-2" testid="ki-write-busy" />}
      <Failure text={error} />
      <UndoLine show={!!undo && undo.after === value && !answer && !busy} onUndo={() => { if (undo) onApply(undo.before); setUndo(null) }} />
      {answer && marks && (
        <Card label={t.write.title} testid="ki-suggestion">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink" data-testid="ki-suggestion-text">{marks.clean}</p>
          {marks.tip && <p data-testid="ki-tip" className="mt-2 flex items-start gap-1.5 rounded-lg bg-white px-2.5 py-2 text-sm text-ink"><Icon name="info" size={14} className="mt-0.5 shrink-0 text-nw-blue" /><span className="min-w-0"><span className="font-medium">{t.write.tip}:</span> {marks.tip}</span></p>}
          <Note truncated={answer.truncated} />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="primary" onClick={() => { setUndo({ before: value, after: marks.clean }); onApply(marks.clean); reset(); useUiStore.getState().showToast(t.write.applied, 'success') }}>{t.write.apply}</Button>
            <Button size="sm" variant="ghost" onClick={reset}>{t.write.discard}</Button>
            <span role="group" aria-label={t.write.tonesLabel} className="flex flex-wrap gap-1.5 sm:ml-auto">
              {TONES.map(([key, wish]) => <button key={key} type="button" data-testid={`ki-tone-${key}`} onClick={() => run(marks.clean, `${about}\nWunsch: ${wish}`)} className={CHIP}>{t.write.tones[key]}</button>)}
            </span>
          </div>
        </Card>
      )}
    </>
  )
}

/**
 * SMART-Prüfung eines Ziels: Symbol neben dem Papierkorb der Ziel-Zeile (die Zeile braucht „relative“), Rückfragen und ein
 * Vorschlag für die Formulierung darunter. Am Ziel ändert sich nur etwas, wenn die Person „Übernehmen“ klickt.
 */
export function KiSmart({ n, goal, onApply }: { n: number; goal: { name?: unknown; target?: unknown; weight?: unknown }; onApply?: (goal: KiGoalDraft) => void }) {
  const t = useTexts().ki
  const { copilot } = useContext(Ctx)
  const { busy, answer, error, run, reset } = useAsk('copilot')
  const [undo, setUndo] = useState<{ before: KiGoalDraft; after: KiGoalDraft } | null>(null)
  const name = String(goal.name || '').trim(), target = String(goal.target || '').trim()
  if (!copilot || !name) return null
  const marks = answer ? splitMarks(answer.text) : null
  // „Ziel-Karte“ steht so in der Anweisung: Die Formulierung kommt dann getrennt vom Text und lässt sich übernehmen
  const start = () => run(`${t.copilot.smartQ}\n\n${t.copilot.goal}: ${name}\n${t.copilot.target}: ${target || '-'}\n${t.copilot.weight}: ${String(goal.weight ?? '') || '-'} %`,
    ['Ziel-Karte: ja', todayLine(), usePanel.getState().form?.context() || ''].filter(Boolean).join('\n\n').slice(0, 20000))
  return (
    <div data-testid={`ki-smart-${n - 1}`}>
      {!answer && <Spark testid="ki-smart" label={busy ? t.copilot.busy : t.copilot.smartFor(n)} busy={busy} className="right-12 top-3.5" onClick={start} />}
      {busy && !marks?.clean && <Thinking className="mt-2" testid="ki-smart-busy" />}
      <Failure text={error} />
      <UndoLine show={!!undo && undo.after.name === name && undo.after.target === target && !answer && !busy} onUndo={() => { if (undo) onApply?.(undo.before); setUndo(null) }} />
      {answer && marks && (marks.clean || marks.goal) && (
        <Card label={t.copilot.smartTitle(n)} testid="ki-smart-answer">
          <KiText text={marks.clean} />
          {!busy && marks.goal && onApply && (
            <div data-testid="ki-goal-draft" className="mt-3 rounded-lg border border-line bg-white p-3">
              <div className="eyebrow mb-1">{t.copilot.smartDraft}</div>
              <p className="text-sm font-medium text-ink">{marks.goal.name}</p>
              {marks.goal.target && <p className="mt-0.5 text-sm text-ink-60">{t.copilot.target}: {marks.goal.target}</p>}
              {/_{2,}/.test(marks.goal.name + marks.goal.target) && <p className="mt-1.5 text-xs text-ink-60">{t.copilot.smartGaps}</p>}
            </div>
          )}
          {!busy && <Note truncated={answer.truncated} />}
          {!busy && <Vote mode="copilot" />}
          <div className="mt-2 flex flex-wrap gap-2">
            {!busy && marks.goal && onApply && <Button size="sm" variant="primary" data-testid="ki-goal-apply" onClick={() => { const next = { name: marks.goal!.name, target: marks.goal!.target || target }; setUndo({ before: { name, target }, after: next }); onApply(next); reset(); useUiStore.getState().showToast(t.copilot.smartApplied, 'success') }}>{t.write.apply}</Button>}
            {!busy && <Button size="sm" variant="ghost" onClick={reset}>{t.close}</Button>}
          </div>
        </Card>
      )}
    </div>
  )
}

/** Der eine Knopf im Kopf eines Bogens. */
export function KiOpen() {
  const t = useTexts().ki
  const { copilot } = useContext(Ctx)
  const { open, show, hide } = usePanel()
  if (!copilot) return null
  return <Button size="sm" icon="sparkles" className="no-print" aria-expanded={open} onClick={() => (open ? hide() : show('ask'))} data-testid="ki-open">{t.title}</Button>
}

/** Eintrag in der Seitenleiste: derselbe Assistent von jeder Seite aus. */
/** Startseite: der Assistent als eigene Kachel. Sichtbar nur, wenn dieses Konto die KI nutzen darf. */
export function KiStartCard() {
  const t = useTexts().ki
  const { user } = useAuth()
  const on = useKiAllowed(user?.uid)
  const show = usePanel((s) => s.show)
  if (!on) return null
  return (
    <button type="button" data-testid="ki-start" onClick={() => show('ask')}
      className="group mb-5 flex w-full items-center gap-3 rounded-card border border-line bg-white px-4 py-3 text-left shadow-card transition-[border-color,box-shadow] duration-150 hover:border-nw-blue-25 hover:shadow-float">
      <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue-06 text-nw-blue"><Icon name="sparkles" size={18} /></span>
      <span className="min-w-0 flex-1"><span className="block text-md font-semibold text-nw-blue">{t.title}</span><span className="block text-sm text-ink-60">{t.startCard}</span></span>
      <Icon name="chevron-right" size={16} className="shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </button>
  )
}

export function KiNavEntry({ onOpen }: { onOpen?: () => void }) {
  const t = useTexts().ki
  const { user } = useAuth()
  const on = useKiAllowed(user?.uid)
  const show = usePanel((s) => s.show)
  if (!on) return null
  return (
    <button type="button" data-testid="ki-nav" onClick={() => { onOpen?.(); show('ask') }}
      className="mt-3 flex h-9 w-full items-center gap-2.5 rounded-lg border border-nw-blue-12 bg-nw-blue-06 px-2.5 text-left text-sm font-medium text-nw-blue transition-colors duration-150 hover:border-nw-blue-25">
      <Icon name="sparkles" size={16} className="shrink-0" />{t.title}
    </button>
  )
}

/** Der Chat: Verlauf oben, Eingabe unten. Der Verlauf lebt nur im Browser, bis das Gespräch geleert oder die Seite neu geladen wird. */
/** Vorschlag der KI für einen Gesprächstermin. Gespeichert wird erst mit dem Klick, mit den Rechten der Person. */
function TerminCard({ termin, state, onState }: { termin: KiTermin; state?: 'saved' | 'dismissed'; onState: (state: 'saved' | 'dismissed') => void }) {
  const t = useTexts().ki.termin
  const { user, roles } = useAuth()
  const isHr = roles.includes('hr')
  const [member, setMember] = useState<{ id: string; name: string } | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    if (!user) return
    kiTeam(user, isHr).then((team) => { if (alive) setMember(terminMember(termin.name, team)) }).catch(() => { if (alive) setMember(null) })
    return () => { alive = false }
  }, [user, isHr, termin.name])
  if (member === undefined) return null
  const when = termin.at.toLocaleString(locale(), { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  const save = async () => {
    if (!user || !member) return
    setBusy(true); setFailed(false)
    try { await setSchedule({ id: member.id } as MemberDoc, termin.at, user); onState('saved') } catch { setFailed(true) } finally { setBusy(false) }
  }
  return (
    <div data-testid="ki-termin" className="mt-2 rounded-lg border border-line bg-white p-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-nw-blue"><Icon name="calendar" size={14} />{t.title}</p>
      {!member ? <p className="mt-1 text-sm text-ink-60" data-testid="ki-termin-unknown">{t.notFound(termin.name)}</p> : (
        <>
          <p className="mt-1 text-sm text-ink" data-testid="ki-termin-what">{member.name} · {when}</p>
          {state === 'saved' ? <p role="status" className="mt-1.5 flex items-center gap-1.5 text-sm text-ok" data-testid="ki-termin-saved"><Icon name="check" size={14} />{t.saved}</p>
            : state === 'dismissed' ? <p className="mt-1.5 text-sm text-ink-60">{t.dismissed}</p>
              : <div className="mt-2 flex flex-wrap gap-2"><Button size="sm" variant="primary" loading={busy} disabled={busy} onClick={save} data-testid="ki-termin-save">{t.save}</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => onState('dismissed')}>{t.dismiss}</Button></div>}
          {failed && <p role="alert" className="mt-1.5 text-xs text-danger">{t.failed}</p>}
        </>
      )}
    </div>
  )
}

/**
 * Der Stand der angemeldeten Person: eigene Selbstreflexion und je Person im Team, was erledigt und was offen ist.
 * Dieselben Abfragen und dieselbe Zuordnung wie Startseite und „Mein Team“ (nur lesen). Daraus entstehen der Text
 * für die KI und die anklickbare Liste „Das steht bei dir an“.
 */
function useKiStatus() {
  const t = useTexts()
  const { user } = useAuth()
  const team = useTeam(user?.uid, user?.email)
  const area = useMyArea(user)
  const year = currentCycleYear(), nextYear = String(Number(year) + 1)
  const rows = team.loading ? [] : team.members.map((m) => ({ name: String(m.name || '').trim() || '–', who: String(m.name || '').trim() || '–', status: memberStatus(m, year, team.appraisals) }))
  const mySelf = myAreaYears(area.docs, year).find((y) => y.year === year)?.self || null
  const ownSelf: OwnSelf | null = area.status !== 'ready' ? null : !mySelf ? 'open' : isSubmitted(mySelf) ? 'done' : 'draft'
  const day = (iso: string) => { const d = new Date(iso); return isNaN(d.getTime()) ? iso : d.toLocaleString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  const names = (who: string[]) => who.slice(0, 3).join(', ') + (who.length > 3 ? ' ' + t.start.more(who.length - 3) : '')
  const todo: { key: string; href: string; label: string; sub: string }[] = []
  // Schlüssel eindeutig (N3): Die eigene Selbstreflexion und der Team-Schritt „self“ stehen oft zugleich in der Liste
  if (ownSelf && ownSelf !== 'done') todo.push({ key: 'own-self', href: '/ich/selbstreflexion', label: t.start.mySelf.title(year), sub: ownSelf === 'draft' ? t.start.mySelf.draft : t.start.mySelf.notStarted })
  // Dasselbe Ziel wie „Jetzt dran“ auf der Startseite (U10): die passend gefilterte Team-Liste
  for (const g of openSteps(rows)) todo.push({ key: `step-${g.step}`, href: teamHrefForSteps([g.step]), label: t.start.tasks[g.step](g.who.length, nextYear), sub: names(g.who) })
  return { text: statusText({ year, ownSelf, rows, day }, t.ki.status), todo: todo.slice(0, 4), lead: rows.length > 0 }
}

/** Verlauf für die nächste Frage: ohne Meldungen und ohne die Fragen dazu. Sonst zöge eine abgelehnte Frage die nächste mit. */
const failed = (m?: Msg) => m?.who === 'ki' && (!!m.error || !m.text)
const answered = (msgs: Msg[]) => msgs.filter((m, i) => !failed(m) && !(m.who === 'me' && failed(msgs[i + 1])))

/** Eine Antwort im Chat: Text, Verweise auf Seiten, Terminvorschlag, darunter Kopieren und Rückmeldung. */
function Answer({ msg: m, last, pages }: { msg: Msg; last: boolean; pages: KiPage[] }) {
  const t = useTexts().ki
  const marks = splitMarks(m.text)
  return (
    <div data-testid={last ? 'ki-copilot-answer' : 'ki-chat-answer'} aria-busy={m.pending || undefined} className="animate-fade-in mr-8 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2">
      <KiText text={m.text} />
      {!m.pending && marks.termin && <TerminCard termin={marks.termin} state={m.termin} onState={(termin) => usePanel.getState().patch(m.id, { termin })} />}
      {!m.pending && pages.length > 0 && (
        <div data-testid="ki-pages" className="mt-2 flex flex-wrap gap-1.5">
          {pages.map((p) => <Link key={p.href} href={p.href} onClick={leaveGuard(p.href)} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-nw-blue-25 bg-white px-2.5 text-sm font-medium text-nw-blue transition-colors duration-150 hover:border-nw-blue max-sm:min-h-11">{t.chat.openPage(p.label)}<Icon name="arrow-right" size={14} className="shrink-0" /></Link>)}
        </div>
      )}
      {m.stopped && <p data-testid="ki-stopped" className="mt-2 text-xs text-ink-60">{t.chat.stopped}</p>}
      {!m.pending && (last || m.truncated) && <Note truncated={m.truncated} />}
      {!m.pending && <div className="flex items-start justify-between gap-2"><Vote mode="copilot" /><button type="button" data-testid="ki-copy" aria-label={t.chat.copy} title={t.chat.copy} onClick={() => copyText(plain(m.text), t.chat.copied, t.errors.failed)} className="mt-2 grid h-6 w-6 shrink-0 place-items-center rounded-md text-ink-60 transition-colors duration-150 hover:bg-white hover:text-nw-blue max-sm:h-11 max-sm:w-11"><Icon name="copy" size={14} /></button></div>}
    </div>
  )
}

function AskTab({ form, role, pages }: { form: FormHooks | null; role: string; pages: KiPage[] }) {
  const t = useTexts().ki
  const lang = useLang()
  const labels = useKiLabels()
  const { user, roles, displayName } = useAuth()
  const isHr = roles.includes('hr')
  const namesFor = useNamesFor()
  const id = useId()
  const [question, setQuestion] = useState('')
  const [withForm, setWithForm] = useState(true)
  const [busy, setBusy] = useState(false)
  const status = useKiStatus()
  const msgs = usePanel((s) => s.msgs)
  const path = usePathname()
  const log = useRef<HTMLDivElement>(null)
  const stick = useRef(true) // mitlaufen, solange die Person nicht selbst nach oben geblättert hat
  const input = useRef<HTMLTextAreaElement>(null)
  const tail = msgs[msgs.length - 1]?.text.length || 0
  useEffect(() => { const el = log.current; if (el && stick.current) el.scrollTop = el.scrollHeight }, [msgs.length, busy, tail])
  async function ask(q: string) {
    const text = q.trim()
    if (!text || busy) return
    const { add, patch, names, seen, setAbort, msgs } = usePanel.getState() // Verlauf im Augenblick der Frage
    const ctrl = new AbortController()
    setAbort(ctrl); stick.current = true
    add({ who: 'me', text }); setQuestion(''); setBusy(true); input.current?.focus({ preventScroll: true })
    // Die KI merkt sich nichts: Der bisherige Verlauf geht als Kontext mit, damit Nachfragen verstanden werden.
    const history = answered(msgs).slice(-12).map((m) => `${m.who === 'me' ? t.chat.you : t.title}: ${splitMarks(m.text).clean}`).join('\n').slice(-12000)
    // Gruß mit Vornamen nur, solange es in diesem Gespräch noch keine Antwort gibt
    const parts = [greetingLine(displayName, msgs.some((m) => m.who === 'ki' && !m.error)), `${t.records.role}: ${role || '-'}. ${t.records.page}: ${document.title}`, todayLine(), pagesText(pages), history ? `${t.chat.history}:\n${history}` : '']
    const extra: string[] = []
    // Nur der Bogen einer Person aus dem eigenen Team geht mit (der eigene Bogen hat keine memberId)
    const theirs = form?.memberId || ''
    const mine = !theirs || (!!user && (await kiInTeam(user, isHr, theirs).catch(() => false)))
    if (withForm) {
      // Stand aus dem Profil: was erledigt ist, was offen ist, was der nächste Schritt ist (wie Startseite und „Mein Team“)
      if (status.text) parts.push(status.text)
      if (form && mine) parts.push(`${t.records.form}:\n${form.context().slice(0, 20000)}`)
      // Wer fragt, und wer gehört zum Team? Mit den Rechten der angemeldeten Person gelesen. Ist in der Frage (oder kurz
      // davor) jemand aus dem Team genannt, gehen dessen Unterlagen aller Jahre mit.
      let teamHits = 0
      if (user && !theirs && (roles.includes('manager') || isHr)) try {
        const team = await kiTeam(user, isHr)
        if (team.length > 0) {
          const roster = rosterText(team, t.records.teamMore)
          parts.push(`${t.records.me}: ${displayName}`, `${t.records.team(team.length)}:\n${roster.text}`)
          const asked = [text, ...msgs.filter((m) => m.who === 'me').slice(-2).map((m) => m.text)].join(' ')
          const hits = mentionedMembers(asked, team)
          for (const m of hits) {
            const docs = await kiMemberDocs(user, isHr, m.id)
            parts.push(`${t.records.memberOf(m.name, m.position)}:\n${recordsText(docs, labels, 20000)}`)
            extra.push(...recordNames(docs))
          }
          teamHits = hits.length
        }
      } catch { parts.push(t.records.teamFailed) }
      // frühere Unterlagen: nur was diese Person selbst sehen darf (eigene, oder die der Person im geöffneten Bogen)
      if (user && mine) try {
        const docs = theirs ? await kiMemberDocs(user, isHr, theirs) : await kiRecords(user)
        parts.push(`${theirs ? t.records.member : t.records.own}:\n${recordsText(docs, labels, teamHits > 0 ? 12000 : 60000)}`)
        extra.push(...recordNames(docs))
      } catch { parts.push(t.records.failed) }
    }
    const context = parts.filter(Boolean).join('\n\n').slice(0, Math.max(0, KI_MAX.copilot - text.length - 50))
    // Die Antwort läuft mit: Mit dem ersten Stück entsteht die Nachricht, jedes weitere ergänzt sie.
    let at = 0
    const show = (soFar: string) => { if (ctrl.signal.aborted) return; if (at) patch(at, { text: soFar }); else at = add({ who: 'ki', text: soFar, pending: true }) }
    try { const sendNames = await namesFor(`${text}\n${context}`, [...names, ...seen, ...extra]); usePanel.setState((s) => ({ seen: ctrl.signal.aborted ? s.seen : [...new Set([...s.seen, ...sendNames])] })); const answer = await askKi({ mode: 'copilot', text, context, names: sendNames, lang }, show, ctrl.signal); show(answer.text); patch(at, { truncated: answer.truncated, pending: false }) }
    catch (err) {
      // „Anhalten“: Was schon dasteht, bleibt. „Neues Gespräch“ hat den Verlauf geleert; dann kommt nichts mehr dazu.
      if (ctrl.signal.aborted) { if (at) patch(at, { pending: false, stopped: true }); else if (usePanel.getState().abort === ctrl) add({ who: 'ki', text: '', stopped: true }); return }
      const fail = { error: true, pending: false, text: errorText(String((err as { code?: string }).code || ''), t.errors) }; if (at) patch(at, fail); else add({ who: 'ki', ...fail })
    } finally { setBusy(false); if (usePanel.getState().abort === ctrl) setAbort(null) }
  }
  // „Noch einmal versuchen“: dieselbe Frage neu stellen, ohne die Meldung und die alte Frage im Verlauf zu behalten
  const retry = (i: number) => { const q = msgs[i - 1]; if (busy || q?.who !== 'me') return; usePanel.getState().drop([msgs[i].id, q.id]); ask(q.text) }
  const answerNow = msgs.length > 0 && msgs[msgs.length - 1].who === 'ki' ? splitMarks(msgs[msgs.length - 1].text) : null
  // Anschlussfragen der KI; nennt sie keine und fragt auch nichts zurück, stehen zwei feste da
  const follow = !answerNow ? [] : answerNow.next.length > 0 ? answerNow.next : /\?$/.test(answerNow.clean) ? [] : t.copilot.followUps
  const lastAnswer = msgs.reduce((at, m, i) => (m.who === 'ki' && !m.error && m.text ? i : at), -1)
  return (
    <div data-testid="ki-copilot" className="flex min-h-0 flex-1 flex-col">
      <div ref={log} role="log" aria-live="polite" aria-label={t.chat.log} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48 }} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 py-3">
        {msgs.length === 0 && (
          <div>
            <p className="text-sm text-ink-60">{form ? t.leadForm : t.lead}</p>
            {!form && status.todo.length > 0 && (
              <div data-testid="ki-todo" className="mt-3 overflow-hidden rounded-lg border border-line bg-white">
                <div className="eyebrow px-3 pt-2.5">{t.status.todoTitle}</div>
                <ul className="mt-1 divide-y divide-line">
                  {status.todo.map((x) => (
                    <li key={x.key}>
                      <Link href={x.href} onClick={leaveGuard(x.href)} className="group flex items-center gap-2 px-3 py-2 transition-colors duration-150 hover:bg-nw-blue-06/60 max-sm:min-h-11">
                        <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-ink">{x.label}</span><span className="block truncate text-xs text-ink-60">{x.sub}</span></span>
                        <Icon name="chevron-right" size={14} className="shrink-0 text-ink-60 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <button type="button" data-testid="ki-ask-next" disabled={busy} onClick={() => ask(t.status.askNext)} className="flex w-full items-center gap-2 border-t border-line bg-nw-blue-06 px-3 py-2 text-left text-sm font-medium text-nw-blue transition-colors duration-150 hover:bg-nw-blue-12 max-sm:min-h-11">
                  <Icon name="sparkles" size={14} className="shrink-0" />{t.status.askNext}
                </button>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(form?.kind === 'self' ? t.copilot.examplesSelf : form ? t.copilot.examplesForm : status.lead ? t.copilot.examplesLead : t.copilot.examplesMe).map((q) => <button key={q} type="button" disabled={busy} onClick={() => ask(q)} className={CHIP}>{q}</button>)}
            </div>
            {(roles.includes('manager') || roles.includes('hr')) && (
              <button type="button" data-testid="ki-termin-hint" disabled={busy} onClick={() => { setQuestion(t.termin.example); input.current?.focus({ preventScroll: true }) }}
                className="mt-3 flex w-full items-start gap-2.5 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2.5 text-left transition-colors duration-150 hover:border-nw-blue max-sm:min-h-11">
                <Icon name="calendar" size={16} className="mt-0.5 shrink-0 text-nw-blue" />
                <span className="min-w-0"><span className="block text-sm font-medium text-nw-blue">{t.termin.hintTitle}</span><span className="block text-xs text-ink-60">{t.termin.hint}</span></span>
              </button>
            )}
          </div>
        )}
        {msgs.map((m, i) => m.who === 'me'
          ? <p key={m.id} data-testid="ki-chat-me" className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-lg bg-nw-blue px-3 py-2 text-sm text-white">{m.text}</p>
          : m.error || !m.text
            ? <div key={m.id} role={m.error ? 'alert' : 'status'} data-testid={m.error ? 'ki-error' : 'ki-stopped'} className="mr-8 rounded-lg border border-line bg-white px-3 py-2 text-sm">
                <p className={m.error ? 'text-danger' : 'text-ink-60'}>{m.error ? m.text : t.chat.stopped}</p>
                {!busy && i === msgs.length - 1 && <button type="button" data-testid="ki-retry" onClick={() => retry(i)} className="mt-1 inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-nw-blue underline-offset-2 hover:underline max-sm:min-h-11"><Icon name="refresh-cw" size={14} />{t.chat.retry}</button>}
              </div>
            : <Answer key={m.id} msg={m} last={i === lastAnswer} pages={allowedPages(splitMarks(m.text).pages, pages).filter((p) => p.href !== path)} />)}
        {!busy && lastAnswer === msgs.length - 1 && lastAnswer >= 0 && follow.length > 0 && (
          <div data-testid="ki-follow" className="mr-8 flex flex-wrap gap-1.5">
            {follow.map((q) => <button key={q} type="button" onClick={() => ask(q)} className={CHIP}>{q}</button>)}
          </div>
        )}
        {busy && !msgs[msgs.length - 1]?.pending && <Thinking testid="ki-chat-busy" className="mr-8 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2" />}
      </div>
      <div className="border-t border-line px-3 pb-3 pt-2">
        <Toggle className="mb-2" checked={withForm} onChange={setWithForm} label={form ? t.records.toggleForm : t.records.toggle} />
        <div className="flex items-end gap-2">
          <label htmlFor={id} className="sr-only">{t.copilot.label}</label>
          {/* wächst mit dem Text bis zu einer festen Höhe; ohne Unterstützung im Browser bleiben es zwei Zeilen */}
          <textarea ref={input} id={id} rows={2} maxLength={4000} value={question} placeholder={t.chat.placeholder} onChange={(e) => setQuestion(e.target.value)} data-ki-input
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(question) } }} className="dlg-input field-sizing-content max-h-40 min-h-15 min-w-0 flex-1 resize-none" />
          {busy ? (
            <button type="button" aria-label={t.chat.stop} title={t.chat.stop} onClick={() => usePanel.getState().abort?.abort()} data-testid="ki-chat-stop"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-nw-blue-25 bg-white text-nw-blue transition-colors duration-150 hover:bg-nw-blue-06 max-sm:h-11 max-sm:w-11">
              <Icon name="stop" size={16} />
            </button>
          ) : (
            <button type="button" aria-label={t.copilot.ask} title={t.copilot.ask} disabled={!question.trim()} onClick={() => ask(question)} data-testid="ki-chat-send"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-nw-blue text-white transition-[background-color,opacity] duration-150 hover:bg-nw-blue-90 disabled:cursor-not-allowed disabled:opacity-45 max-sm:h-11 max-sm:w-11">
              <Icon name="send" size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function CoachTab({ form }: { form: FormHooks }) {
  const t = useTexts().ki
  const { user, roles } = useAuth()
  const labels = useKiLabels()
  const [thin, setThin] = useState(false)
  const [loading, setLoading] = useState(false)
  const { busy, answer, error, run, stop } = useAsk('coach')
  const working = busy || loading
  const start = async () => {
    const text = form.coach?.() || ''
    if (working) return
    if (text.replace(/\s+/g, ' ').length < 200) { setThin(true); return }
    setThin(false); setLoading(true)
    // Selbstreflexion und frühere Unterlagen als Hintergrund; die Beurteilung dieses Jahres steht schon im Text. Lassen
    // sie sich nicht laden, entsteht der Leitfaden wie früher nur aus dem Entwurf.
    let docs: Awaited<ReturnType<typeof kiMemberDocs>> = []
    try { if (form.memberId && user) docs = (await kiMemberDocs(user, roles.includes('hr'), form.memberId)).filter((d) => /^(self|goal)/.test(String(d.type || '')) || String(kiDocYear(d)) !== form.year) } catch { docs = [] } finally { setLoading(false) }
    await run(text.slice(0, 30000), docs.length > 0 ? `${t.records.member}:\n${recordsText(docs, labels, 25000)}` : '', recordNames(docs))
  }
  return (
    <div data-testid="ki-coach" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
      {!answer && <p className="text-sm text-ink">{working ? t.coach.busy : t.coach.lead}</p>}
      {working && !answer && <Thinking className="mt-2" />}
      {thin && <p role="alert" data-testid="ki-coach-thin" className="mt-2 text-sm text-danger">{t.coach.empty}</p>}
      <Failure text={error} />
      {answer && <div aria-live="polite" aria-busy={busy || undefined}><Card label={t.coach.title} testid="ki-coach-answer"><KiText text={answer.text} />{!busy && <Note truncated={answer.truncated} />}{!busy && <Vote mode="coach" />}</Card></div>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {answer && !busy && <Button icon="copy" onClick={() => copyText(plain(answer.text), t.coach.copied, t.errors.failed)}>{t.coach.copy}</Button>}
        {busy && <Button icon="stop" onClick={stop} data-testid="ki-coach-stop">{t.chat.stop}</Button>}
        <Button variant={answer ? 'secondary' : 'primary'} loading={working} disabled={working} onClick={start} data-testid="ki-coach-start">{answer ? t.coach.again : t.coach.start}</Button>
      </div>
    </div>
  )
}

/**
 * Abgleich für die Führungskraft: der Entwurf der Beurteilung gegen die abgeschickte Selbstreflexion desselben Jahres.
 * Gelesen wird mit den Rechten der angemeldeten Person; eine Selbstreflexion im Entwurf bleibt verborgen.
 */
function CompareTab({ form }: { form: FormHooks }) {
  const t = useTexts().ki
  const { user, roles } = useAuth()
  const labels = useKiLabels()
  const [loading, setLoading] = useState(false)
  const { busy, answer, error, run, stop, fail, reset } = useAsk('compare')
  const start = async () => {
    if (busy || loading || !form.coach || !user) return
    reset(); setLoading(true)
    try {
      const self = (await kiMemberDocs(user, roles.includes('hr'), form.memberId)).filter((d) => /^self/.test(String(d.type || '')) && String(kiDocYear(d)) === form.year)
      if (self.length === 0) { fail(t.compare.noSelf); return }
      const draft = form.coach()
      if (draft.replace(/\s+/g, ' ').length < 200) { fail(t.coach.empty); return }
      await run(`${t.compare.review}:\n${draft}`.slice(0, 28000), `${t.compare.self}:\n${recordsText(self, labels, 28000)}`, recordNames(self))
    } catch { fail(t.records.failed) } finally { setLoading(false) }
  }
  const working = busy || loading
  return (
    <div data-testid="ki-compare" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
      {!answer && <p className="text-sm text-ink">{working ? t.compare.busy : t.compare.lead}</p>}
      {working && !answer && <Thinking className="mt-2" />}
      <Failure text={error} />
      {answer && <div aria-live="polite" aria-busy={busy || undefined}><Card label={t.compare.title} testid="ki-compare-answer"><KiText text={answer.text} />{!busy && <Note truncated={answer.truncated} />}{!busy && <Vote mode="compare" />}</Card></div>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {answer && !busy && <Button icon="copy" onClick={() => copyText(plain(answer.text), t.compare.copied, t.errors.failed)}>{t.coach.copy}</Button>}
        {busy && <Button icon="stop" onClick={stop} data-testid="ki-compare-stop">{t.chat.stop}</Button>}
        <Button variant={answer ? 'secondary' : 'primary'} loading={working} disabled={working} onClick={start} data-testid="ki-compare-start">{answer ? t.coach.again : t.compare.start}</Button>
      </div>
    </div>
  )
}

/** HR: Rückmeldungen zu den Antworten der KI als Zahlen. Erscheint erst, wenn es Rückmeldungen gibt. */
export function KiFeedbackCard() {
  const t = useTexts().ki
  const { user } = useAuth()
  const on = useKiAllowed(user?.uid)
  const [sum, setSum] = useState<KiFeedbackSummary | null>(null)
  useEffect(() => { if (!on) return; let alive = true; loadKiFeedback().then((s) => { if (alive) setSum(s) }).catch(() => { /* ohne Auswertung bleibt die Karte weg */ }); return () => { alive = false } }, [on])
  if (!on || !sum || sum.total === 0) return null
  const modes: [KiMode, string][] = [['copilot', t.tabs.ask], ['coach', t.tabs.coach], ['compare', t.tabs.compare], ['write', t.write.title]]
  return (
    <section data-testid="ki-feedback" aria-label={t.vote.hrTitle} className="mt-6 rounded-lg border border-line bg-white p-4">
      <h2 className="text-md font-semibold text-nw-blue">{t.vote.hrTitle}</h2>
      <p className="mt-1 text-sm text-ink-60">{t.vote.hrLead}</p>
      <p className="mt-3 text-sm text-ink" data-testid="ki-feedback-total">{t.vote.hrTotal(sum.up, sum.down)}</p>
      <ul className="mt-2 space-y-1 text-sm text-ink">
        {modes.filter(([m]) => sum.byMode[m]).map(([m, label]) => <li key={m}>{label}: {t.vote.hrTotal(sum.byMode[m].up, sum.byMode[m].down)}</li>)}
      </ul>
      {Object.keys(sum.reasons).length > 0 && <p className="mt-2 text-sm text-ink-60">{t.vote.why} {Object.entries(sum.reasons).map(([r, n]) => `${t.vote.reasons[r as KiReason] || r} ${n}`).join(', ')}</p>}
    </section>
  )
}

const POS_KEY = 'nw_web_ki_pos'
/** Großes Fenster gewünscht? Merkt sich nur dieser Browser („1“ oder kein Eintrag). */
const WIDE_KEY = 'nw_web_ki_wide'
const EDGE = 8
type Pos = { x: number; y: number }
const subscribePhone = (cb: () => void) => { const mq = window.matchMedia('(max-width: 639px)'); mq.addEventListener('change', cb); return () => mq.removeEventListener('change', cb) }
const usePhone = () => useSyncExternalStore(subscribePhone, () => window.matchMedia('(max-width: 639px)').matches, () => false)

/**
 * Verschieben mit Zeiger (Maus, Stift, Finger) oder Pfeiltasten. Das Fenster bleibt immer ganz im sichtbaren Bereich,
 * auch wenn das Browserfenster kleiner wird. Der Platz wird im Browser gemerkt (nur die zwei Zahlen).
 */
function useDrag(ref: RefObject<HTMLDivElement | null>, wide: boolean) {
  const [pos, setPos] = useState<Pos | null>(() => {
    try { const p = JSON.parse(window.localStorage.getItem(POS_KEY) || 'null'); return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: Math.max(EDGE, Math.min(p.x, window.innerWidth - 120)), y: Math.max(EDGE, Math.min(p.y, window.innerHeight - 120)) } : null } catch { return null }
  })
  const grip = useRef<{ dx: number; dy: number } | null>(null)
  const clamp = (x: number, y: number): Pos => {
    const el = ref.current, w = el?.offsetWidth || 440, h = el?.offsetHeight || 608
    return { x: Math.round(Math.min(Math.max(EDGE, x), Math.max(EDGE, window.innerWidth - w - EDGE))), y: Math.round(Math.min(Math.max(EDGE, y), Math.max(EDGE, window.innerHeight - h - EDGE))) }
  }
  const keep = (p: Pos) => { try { window.localStorage.setItem(POS_KEY, JSON.stringify(p)) } catch { /* ohne Speicher gilt der Platz bis zum Neuladen */ } }
  useEffect(() => {
    const onResize = () => setPos((p) => { if (!p) return p; const el = ref.current; if (!el || el.offsetWidth === 0) return p; const w = el.offsetWidth, h = el.offsetHeight; return { x: Math.min(Math.max(EDGE, p.x), Math.max(EDGE, window.innerWidth - w - EDGE)), y: Math.min(Math.max(EDGE, p.y), Math.max(EDGE, window.innerHeight - h - EDGE)) } })
    onResize() // auch nach dem Vergrößern bleibt ein verschobenes Fenster ganz sichtbar
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [ref, wide])
  const handle = {
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || (e.target as Element).closest('button, a, input, textarea')) return
      const el = ref.current
      if (!el) return
      const box = el.getBoundingClientRect()
      grip.current = { dx: e.clientX - box.left, dy: e.clientY - box.top }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => { if (grip.current) setPos(clamp(e.clientX - grip.current.dx, e.clientY - grip.current.dy)) },
    onPointerUp: () => { if (!grip.current) return; grip.current = null; const b = ref.current?.getBoundingClientRect(); if (b) keep({ x: Math.round(b.left), y: Math.round(b.top) }) },
    onPointerCancel: () => { grip.current = null },
  }
  const onMoveKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 64 : 16
    const d = e.key === 'ArrowLeft' ? [-step, 0] : e.key === 'ArrowRight' ? [step, 0] : e.key === 'ArrowUp' ? [0, -step] : e.key === 'ArrowDown' ? [0, step] : null
    const el = ref.current
    if (!d || !el) return
    e.preventDefault()
    const box = el.getBoundingClientRect(), next = clamp(box.left + d[0], box.top + d[1])
    setPos(next); keep(next)
  }
  return { pos, handle, onMoveKey }
}

/**
 * Das eine Fenster des Assistenten, einmal in der Hülle der App. Ein Chat-Fenster, das die Seite nicht sperrt:
 * Man füllt den Bogen weiter aus, verschiebt das Fenster an der Kopfzeile dorthin, wo es nicht stört, und blendet es
 * aus und wieder ein. Der Verlauf bleibt dabei stehen. Am Handy liegt es als Blatt am unteren Rand.
 */
export function KiPanel({ role = '', pages = [] }: { role?: string; pages?: KiPage[] }) {
  const { user } = useAuth()
  const on = useKiAllowed(user?.uid)
  const used = usePanel((s) => s.used)
  if (!on) return null
  return <><KiLauncher />{used && <KiWindow key={user?.uid} role={role} pages={pages} />}</>
}

/** Immer sichtbarer Einstieg unten rechts, solange das Fenster zu ist und noch kein Gespräch läuft (dann zeigt das
 *  Fenster selbst den runden Knopf zum Einblenden). Am Handy nur das Symbol, damit nichts verdeckt wird. */
function KiLauncher() {
  const t = useTexts().ki
  const { open, msgs, show } = usePanel()
  if (open || msgs.length > 0) return null
  return (
    <button type="button" data-testid="ki-launch" data-modal-inert aria-label={t.status.launch} title={t.status.launchHint} onClick={() => show('ask')}
      className="no-print animate-fade-in fixed bottom-24 right-4 z-30 inline-flex h-11 items-center gap-2 rounded-full border border-nw-blue-25 bg-white px-3 text-sm font-medium text-nw-blue shadow-float transition-[background-color,border-color] duration-150 hover:border-nw-blue hover:bg-nw-blue-06 sm:pr-4">
      <Icon name="sparkles" size={18} className="shrink-0" /><span className="max-sm:sr-only">{t.status.launch}</span>
    </button>
  )
}

function KiWindow({ role, pages }: { role: string; pages: KiPage[] }) {
  const t = useTexts().ki
  const { open, tab, form, msgs, show, hide, clear } = usePanel()
  const phone = usePhone()
  const box = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(() => { try { return window.localStorage.getItem(WIDE_KEY) === '1' } catch { return false } })
  const { pos, handle, onMoveKey } = useDrag(box, wide)
  const toggleWide = () => { const next = !wide; setWide(next); try { if (next) window.localStorage.setItem(WIDE_KEY, '1'); else window.localStorage.removeItem(WIDE_KEY) } catch { /* ohne Speicher gilt die Größe bis zum Neuladen */ } }
  // Ein neues Konto beginnt ohne den Verlauf des vorigen (KiWindow hängt am Konto).
  useEffect(() => () => usePanel.getState().clear(), [])
  useEffect(() => { if (open) box.current?.querySelector<HTMLElement>('[data-ki-input]')?.focus({ preventScroll: true }) }, [open])
  const canCompare = !!(form?.coach && form.memberId && form.year)
  const current: Tab = tab === 'coach' && form?.coach ? 'coach' : tab === 'compare' && canCompare ? 'compare' : 'ask'
  const iconBtn = 'grid h-7 w-7 shrink-0 place-items-center rounded-md text-ink-60 transition-colors duration-150 hover:bg-nw-blue-06 hover:text-ink max-sm:h-11 max-sm:w-11'
  return createPortal(
    <>
      {!open && msgs.length > 0 && (
        <button type="button" data-testid="ki-show" data-modal-inert aria-label={t.chat.show} title={t.chat.show} onClick={() => show(tab)}
          className="no-print animate-fade-in fixed bottom-24 right-4 z-30 grid h-11 w-11 place-items-center rounded-full bg-nw-blue text-white shadow-float transition-colors duration-150 hover:bg-nw-blue-90">
          <Icon name="sparkles" size={18} />
        </button>
      )}
      <div ref={box} role="dialog" aria-label={t.title} data-testid="ki-window" data-modal-inert
        onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); hide() } }}
        style={phone ? undefined : pos ? { left: pos.x, top: pos.y } : { right: 16, bottom: 96 }}
        className={`no-print fixed z-30 flex-col overflow-hidden border border-line bg-white shadow-float max-sm:inset-x-0 max-sm:bottom-0 max-sm:h-[75dvh] max-sm:rounded-t-xl sm:max-w-[calc(100vw-2rem)] sm:rounded-xl ${wide ? 'sm:h-[min(840px,calc(100dvh-7rem))] sm:w-[680px]' : 'sm:h-[min(640px,calc(100dvh-7rem))] sm:w-[440px]'} ${open ? 'animate-fade-in flex' : 'hidden'}`}>
        <div {...(phone ? {} : handle)} data-testid="ki-drag" className="flex touch-none select-none items-center gap-1 border-b border-line py-1.5 pl-3 pr-1.5 sm:cursor-grab sm:active:cursor-grabbing">
          <Icon name="sparkles" size={16} className="shrink-0 text-nw-blue" />
          <h3 className="min-w-0 flex-1 truncate pl-1 text-md font-semibold text-nw-blue">{t.title}</h3>
          <button type="button" aria-label={t.chat.move} title={t.chat.move} onKeyDown={onMoveKey} data-testid="ki-move" className={`${iconBtn} max-sm:hidden sm:cursor-grab`}><Icon name="chevrons-up-down" size={16} /></button>
          <button type="button" aria-label={wide ? t.chat.narrow : t.chat.wide} title={wide ? t.chat.narrow : t.chat.wide} aria-pressed={wide} onClick={toggleWide} data-testid="ki-wide" className={`${iconBtn} max-sm:hidden`}><Icon name="maximize" size={16} /></button>
          {msgs.length > 0 && <button type="button" aria-label={t.chat.fresh} title={t.chat.fresh} onClick={() => { clear(); box.current?.querySelector<HTMLElement>('[data-ki-input]')?.focus({ preventScroll: true }) }} data-testid="ki-fresh" className={iconBtn}><Icon name="pencil" size={16} /></button>}
          <button type="button" aria-label={t.chat.hide} title={t.chat.hide} onClick={hide} data-testid="ki-hide" className={iconBtn}><Icon name="minus" size={16} /></button>
        </div>
        {form?.coach && <div className="border-b border-line px-3 py-2"><Segmented size="sm" ariaLabel={t.tabs.label} value={current} onChange={(v) => show(v)} options={[{ value: 'ask', label: t.tabs.ask }, { value: 'coach', label: t.tabs.coach }, ...(canCompare ? [{ value: 'compare' as const, label: t.tabs.compare }] : [])]} /></div>}
        {/* beide Bereiche bleiben erhalten: Ein Wechsel oder das Ausblenden verwirft keine Antwort */}
        <div className={current === 'ask' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}><AskTab form={form} role={role} pages={pages} /></div>
        {form?.coach && <div className={current === 'coach' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}><CoachTab form={form} /></div>}
        {canCompare && form && <div className={current === 'compare' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}><CompareTab form={form} /></div>}
        {/* der Hinweis zum Datenschutz steht immer da, nicht nur beim ersten Öffnen */}
        <p data-testid="ki-privacy" className="border-t border-line px-3 py-2 text-xs text-ink-60 max-sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]">{t.privacy}</p>
      </div>
    </>,
    document.body,
  )
}
