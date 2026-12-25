'use client'
import { cleanReason, reviewContentChanged, reviewStateFromVersion } from '@/domain/documents'
import { logHrChange } from '@/data/documents'
import { sharedTopUpStale, topUpMissingReason, topUpOf, withTopUpOf } from '@/domain/bonusTopUp'
import { isSupervisorOf } from '@/domain/roles'
import { isReleased, reviewChanges } from '@/domain/reviewChanges'
import { recompletion, type Recompletion, type ReleaseMode } from '@/domain/recompletion'
import { reshareOn } from '@/data/reshareFlag'
import { unratedOn } from '@/data/januaryFlags'
import { chooseLevel, isUnrated, newlyChosen, unratedCount } from '@/domain/ratedLevels'
import { topUpInputOn } from '@/data/bonusTopUp'
import { BonusTopUp } from './BonusTopUp'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { bonusPayout } from '@/domain/gps'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { goalRows, measureRows } from '@/domain/progress'
import { reviewOpenSteps } from '@/domain/flowOpen'
import { canWriteYear } from '@/domain/notes'
import { useClosedYears } from '@/data/notes'
import { InternalNote } from './InternalNote'
import { CommentMark, CommentsBar, CommentsDialog, type CommentAnchor } from './Comments'
import { useComments } from '@/data/comments'
import { FlowNumber } from '@/ui/components/FlowNumber'
import { ResultBand } from '@/ui/components/ResultBand'
import { CompetencyCard, type CardRow } from './CompetencyCard'
import { HintToggle, LastYear, useSectionHints, type HintKind } from './LastYear'
import { SelfPeek, type PeekRating } from './SelfPeek'
import { HintBar, type HintSwitch } from './HintBar'
import { matchSelfGoals, selfPercent } from '@/domain/selfGoals'
import { useAuth } from '@/features/auth/auth'
import { kiNames } from '@/domain/goalsBackfill'
import { formTexts } from '@/content/formTexts'
import { ChangedMeanwhile, DeletedMeanwhile, saveDocument } from '@/data/documents'
import { fetchMemberDocs } from '@/data/memberDocs'
import { leadsTeam } from '@/data/leads'
import {
  agreementGoalsAsRows, buildReviewDoc, completionCheck, displayNameOf, reviewScores, reviewStateFrom,
  type DevMeasure, type DocStatus, type FormContext, type Rated, type ReviewState,
} from '@/domain/documents'
import { cycleYear, docYear, memberStatus, type AppraisalDoc } from '@/domain/placement'
import { locale, useLang, useTexts } from '@/i18n'
import { Chip } from '@/ui/components/Badge'
import { Button } from '@/ui/components/Button'
import { Toggle } from '@/ui/components/Field'
import { Icon } from '@/ui/components/Icon'
import { PageHeader, Pane, PaneHeader, Skeleton } from '@/ui/components/Layout'
import { TableScroll } from '@/ui/components/TableScroll'
import { useUiStore } from '@/state/uiStore'
import { useTeamHref } from '@/state/teamNav'
import { DocReader } from '@/features/reader/DocReader'
import { PdfButton, AuthorNote, Confirm, Field, FormBar, FormNotice, GoalsEditor, WlbScale, ResultHint, FlowOutline, Section, StatusChip, gapTexts, leaveForm, useDirtyGuard, useFlow, useLeaveSave, StepFlow, ReadOnlyContext, revealField, sectionGaps, usePhone } from './parts'
import { useFormContext } from './useFormContext'
import { DeletedDialog } from './DeletedDialog'
import { ChangeDialog } from './ChangeDialog'
import { OwnerNote } from './OwnerNote'
import { KiOpen, KiProvider, useKiForm } from '@/features/ki/Ki'
import { isSelfSubmitted, selfReadable } from '@/domain/selfDoc'
import { wlbAnswer } from '@/domain/wlb'

// Abschnitte mit Hinweisen aus dem Vorjahr oder der Selbstreflexion (2 Ziele, 3 Kompetenzen, 4 Stärken, 5 Karriere,
// 6 Feedback). UX U5: In Abschnitt 6 gibt es nur die Selbstreflexion, keinen Knopf „Vorjahr“ (hasPrev kennt 6 nicht).
// UX U5: Keiner dieser Hinweise steht im Druck (no-print in LastYear, an self-goals, self-rating, self-wish und an den Hüllen).
const HINT_SECTIONS = [2, 3, 4, 5, 6]
// UX U5: Feedback-Fragen mit Freitext; dieselben formData-Schlüssel in Beurteilung und Selbstreflexion
const FEEDBACK_QS = ['feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6'] as const
// UX U3: Schritte, in denen das Ergebnis im geführten Ablauf unter 1024 px steht, jeweils unter dem Abschnitt. Wie in der
// Selbstreflexion nur am Ende (Feedback). Soll es auch in Schritt 2 und 3 stehen (offen beim Auftraggeber), genügt es,
// 2 und 3 hier zu ergänzen.
const RESULT_STEPS = [6]
import { changedKeys, contributors, nextAuthors, type FieldAuthors } from '@/domain/authors'
import { loadAuthors, saveAuthors } from '@/data/authors'
import { isReadOnly } from '@/data/write'
import { teamLeaveSave } from '@/domain/leaveSave'

// Beurteilung: Ziele mit Erreichung (WAS), Kompetenzen (WIE), Ergebnis, Stärken, Karriere, Feedback.
// Speichert in derselben Form wie die bisherige App (src/domain/documents.ts), mit Versionsverlauf.
const fmt = (n: number) => n.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }
const named = (doc: AppraisalDoc | undefined) => ((doc && Array.isArray(doc.goals) ? doc.goals : []) as { name?: unknown }[]).filter((g) => g && String(g.name || '').trim()).length

/** Begründung einer Änderung: von HR (wie bisher) oder beim erneuten Abschließen, dann mit oder ohne Freigabe (22.12.2026) */
interface Why { reason: string; hr: boolean; share?: ReleaseMode }
/** Begründung der Führungskraft an einer früheren Fassung (versionHistory.changeNote), sonst null */
const leadNote = (v: Record<string, unknown>): { reason: string; by?: string; byName?: string } | null => { const x = v.changeNote as { reason?: string } | undefined; return x && typeof x === 'object' && x.reason ? (x as { reason: string }) : null }

function Form({ ctx: initial }: { ctx: FormContext }) {
  const t = useTexts()
  const f = t.form, r = t.form.review
  const labels = formTexts(useLang())
  const router = useRouter()
  // Zurück in die Team-Liste mit dem zuletzt gewählten Jahr und Filter (U02)
  const teamHref = useTeamHref()
  const { user, roles } = useAuth()
  const [ctx, setCtx] = useState(initial)
  const [s, setS] = useState<ReviewState>(() => reviewStateFrom(initial, new Date(), unratedOn()))
  // Sonderaufstockung P2: eintragen und ändern darf nur die Führungskraft (Besitzer des Team-Eintrags, teamMembers.userId).
  // HR und Mitbeurteilende (sharedWith) sehen sie nur lesend; auch beim Speichern bleibt für sie das gespeicherte Paar.
  const supervisor = isSupervisorOf(ctx.employee, user?.uid)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState('')
  const [ask, setAsk] = useState<null | 'blocked' | 'topup' | 'complete' | 'reopen' | 'replace'>(null)
  // Sonderaufstockung: nach dem Versuch abzuschließen die fehlende Begründung deutlich zeigen
  const [topUpAsked, setTopUpAsked] = useState(false)
  const [paper, setPaper] = useState(false)
  // self: nur die abgeschickte Selbstreflexion (ein Entwurf bleibt verborgen); selfDraft: nur für den Hinweis, dass es einen Entwurf gibt
  const [linked, setLinked] = useState<{ agreement?: AppraisalDoc; self?: AppraisalDoc; selfDraft?: AppraisalDoc; prev?: AppraisalDoc } | null>(null)
  const [draftInfo, setDraftInfo] = useState(false)
  // Vorjahr und Selbstreflexion je Abschnitt ein- und ausblendbar, beim Öffnen aus (Wunsch des Auftraggebers vom 07.12.2026)
  const hints = useSectionHints(HINT_SECTIONS)
  const [peek, setPeek] = useState(false)
  const [taken, setTaken] = useState(false)
  const autoApplied = useRef(false)
  // Wer hat was eingetragen (nur für Führungskräfte und HR): Vermerke je Feld, verglichen mit dem Stand beim Öffnen
  const [authors, setAuthors] = useState<FieldAuthors>({})
  const opened = useRef<ReviewState>(s)
  useEffect(() => {
    if (!initial.existing) return
    let alive = true
    loadAuthors(initial.appraisalId).then((a) => { if (alive) setAuthors(a) })
    return () => { alive = false }
  }, [initial])
  useDirtyGuard(dirty)

  // Jahr der Beurteilung: bei einer bestehenden Unterlage ihr Beurteilungsjahr, sonst das Jahr aus der Adresse
  const year = initial.existing ? cycleYear(initial.existing) : docYear({ id: '', period: initial.period })
  const who = String(ctx.employee.name || s.formData.employee || '')

  // Verknüpfte Unterlagen desselben Jahres: Zielvereinbarung (Grundlage der Ziele) und Selbstreflexion (zum Vergleich)
  useEffect(() => {
    let alive = true
    fetchMemberDocs(initial.employee.id).then((docs) => {
      if (!alive) return
      const st = memberStatus(initial.employee, year, docs)
      const hideDraft = !!st.selfDigital && !selfReadable(st.selfDigital, roles.includes('hr'))
      setLinked({ agreement: st.goalsForReview, self: hideDraft ? undefined : st.selfDigital, selfDraft: hideDraft ? st.selfDigital : undefined, prev: [memberStatus(initial.employee, String(Number(year) - 1), docs).reviewDigital].find((d) => d?.status === 'completed') })
      // Ziele der Vereinbarung einmalig vorbelegen: bei einer neuen Beurteilung und bei einem Entwurf, in dem noch kein
      // einziges Ziel steht (zum Beispiel vor der Zielvereinbarung begonnen). Stehen schon Ziele im Bogen oder ist die
      // Beurteilung abgeschlossen, wird nichts verändert; dann bleibt der Knopf „Ziele übernehmen“.
      const ex = initial.existing, agreement = st.goalsForReview
      const emptyDraft = !!ex && ex.status !== 'completed' && !(Array.isArray(ex.goals) ? (ex.goals as { name?: unknown }[]) : []).some((g) => g && String(g.name || '').trim())
      if (!agreement || named(agreement) === 0 || autoApplied.current || (ex && !emptyDraft)) return
      autoApplied.current = true
      setS((old) => (old.goals.some((g) => String(g.name || '').trim()) ? old : { ...old, goals: agreementGoalsAsRows(agreement, old.goals) }))
      setTaken(true)
      if (ex) setDirty(true) // im vorhandenen Entwurf zählen die übernommenen Ziele als ungespeicherte Änderung
    }).catch(() => { if (alive) setLinked({}) })
    return () => { alive = false }
  }, [initial.employee, initial.existing, year, roles])

  // Abgeschlossen heißt zuerst: nur lesen. „Bearbeiten“ entsperrt den Bogen; gespeichert wird danach wie bisher.
  const [unlocked, setUnlocked] = useState(false)
  const readOnly = ctx.existing?.status === 'completed' && !unlocked && !dirty
  const change = (patch: Partial<ReviewState>) => { if (readOnly) return; setS((old) => ({ ...old, ...patch })); setDirty(true) }
  const unlock = () => setUnlocked(true)
  // Rückmeldung einer Führungskraft vom 21.12.2026: Wer im Lesemodus in ein Feld klickt oder tippt, bekommt gesagt, warum
  // nichts passiert, und kann gleich entsperren. Fenster (Kommentare) hängen im selben Baum, zählen aber nicht mit.
  const hintAt = useRef(0)
  const lockedHint = (e: { target: EventTarget; currentTarget: HTMLElement }) => {
    const el = e.target as HTMLElement
    if (!readOnly || locked || !e.currentTarget.contains(el) || !el.closest('input, textarea, select, [role="radio"]') || Date.now() - hintAt.current < 8000) return
    hintAt.current = Date.now()
    useUiStore.getState().showToast(f.read.blocked, 'info', { label: f.read.change, run: unlock })
  }
  // Hat die beurteilte Person ein Team, ist „Mit Führungsverantwortung“ in der neuen Beurteilung schon eingeschaltet
  // (bleibt abschaltbar). Eine gespeicherte Beurteilung wird nie still geändert: Dort steht nur ein Hinweis mit Knopf.
  const [leadsATeam, setLeadsATeam] = useState(false)
  const [leaderAuto, setLeaderAuto] = useState(false)
  const leaderTouched = useRef(false)
  const [leaderChosen, setLeaderChosen] = useState(false)
  const isNew = !initial.existing, empMail = String(initial.employee.email || '')
  useEffect(() => {
    if (!empMail) return
    let alive = true
    leadsTeam({ email: empMail }).then((yes) => {
      if (!alive || !yes) return
      setLeadsATeam(true)
      if (isNew && !leaderTouched.current) { setS((old) => ({ ...old, isLeader: true })); setLeaderAuto(true) }
    })
    return () => { alive = false }
  }, [isNew, empMail])
  const setLeader = (v: boolean) => { leaderTouched.current = true; setLeaderChosen(true); setLeaderAuto(false); change({ isLeader: v }) }
  // Kompetenz-Karte K6 (Nachbesserung, WCAG 2.4.3): „Einschalten“ im Hinweis nimmt Hinweis und Knopf weg. Danach steht der
  // Fokus auf dem Schalter, damit Tastatur und Vorlesen ihre Stelle behalten. Nur der Fokus, geschaltet wird mit setLeader.
  const leaderBlock = useRef<HTMLDivElement>(null)
  const leaderOnFromHint = () => { setLeader(true); requestAnimationFrame(() => leaderBlock.current?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus()) }
  const fd = (patch: Partial<ReviewState['formData']>) => change({ formData: { ...s.formData, ...patch } })
  const rate = (key: 'core' | 'lead', i: number, patch: Partial<Rated>) => change({ [key]: s[key].map((c, k) => (k === i ? { ...c, ...patch } : c)) } as Partial<ReviewState>)
  // „Noch nicht bewertet“ (24.12.2026): Ein Klick auf eine Stufe, auch auf die 3, merkt sich die Kompetenz als bewertet
  const pickLevel = (key: 'core' | 'lead', i: number, rating: number) => change({ [key]: s[key].map((c, k) => (k === i ? { ...c, rating } : c)), chosen: chooseLevel(s.chosen, key, s[key][i].id) } as Partial<ReviewState>)
  const measure = (i: number, patch: Partial<DevMeasure>) => change({ devPlan: s.devPlan.map((d, k) => (k === i ? { ...d, ...patch } : d)) })
  const scores = reviewScores(s)
  const unrated = unratedCount(s)
  const check = { ...completionCheck('review', s.goals, s.devPlan), unrated }
  const history = Array.isArray(ctx.existing?.versionHistory) ? ctx.existing.versionHistory.length : 0

  // Vorschlag der Zielerreichung aus dem letzten gemessenen Zwischenstand (nur messbare Ziele; nur solange der
  // Bogen einen anderen Wert trägt). Übernommen wird erst auf Knopfdruck.
  const suggestions = goalRows(linked?.agreement).filter((row) => row.measure && row.pct !== null && s.goals.some((g) => String(g.name || '').trim() === row.name && Number(g.achievement) !== row.pct))
    .map((row) => ({ name: row.name, pct: row.pct!, at: row.history.find((c) => c.value !== undefined)!.at }))
  const takeGoals = () => {
    setAsk(null)
    const rows = agreementGoalsAsRows(linked?.agreement, s.goals)
    change({ goals: rows })
    setTaken(true)
    useUiStore.getState().showToast(r.take.toast(rows.length), 'success')
  }

  // HR ändert eine abgeschlossene Beurteilung einer anderen Führungskraft: Bei inhaltlicher Änderung ist eine Begründung Pflicht
  // Abgeschlossenes Jahr: ansehen ja, ändern nur HR
  const locked = !canWriteYear(year, useClosedYears(user?.uid).years, roles.includes('hr'))
  // Sonderaufstockung: eintragen und ändern nur mit Schalter, nur die Führungskraft, nicht im gesperrten Jahr und nicht in
  // der Leseprobe (mehr beim Kasten unten). Wer das nicht darf, holt beim Zurückholen einer Fassung die Aufstockung nicht
  // mit und speichert immer das gespeicherte Paar: HR, Mitbeurteilende und ohne Schalter auch die Führungskraft (Rückfall:
  // gespeicherte Beträge bleiben nur lesend).
  const topUpOn = topUpInputOn()
  const topUpEditable = topUpOn && supervisor && !locked && !isReadOnly()
  const hrEdit = roles.includes('hr') && !!ctx.existing && ctx.existing.status === 'completed' && ctx.existing.userId !== user?.uid
  const [reasonFor, setReasonFor] = useState<DocStatus | null>(null)
  const [reason, setReason] = useState('')
  // Änderung begründen (22.12.2026): offenes Fenster beim erneuten Abschließen und der eingetippte Grund. Der Grund bleibt
  // nach „Abbrechen“ und nach einem fehlgeschlagenen Speichern stehen.
  const [changeAsk, setChangeAsk] = useState<Recompletion | null>(null)
  const [note, setNote] = useState('')
  const [conflict, setConflict] = useState<{ status: DocStatus; why?: Why; by: string; at: string } | null>(null)
  // Inzwischen gelöscht G2: Die geöffnete Unterlage war beim Speichern nicht mehr da (nichts gespeichert). Der Stand bleibt
  // für die Fußleiste, bis wieder gespeichert ist; open zeigt den Hinweis. why: die schon gegebene Begründung (HR), damit
  // „Erneut speichern“ nicht noch einmal danach fragt. Beim erneuten Speichern bleibt der Hinweis offen.
  // again (Nachbesserung nach der Gesamtprüfung): „Erneut speichern“ aus dem offenen Hinweis ging wieder nicht durch.
  const [deleted, setDeleted] = useState<{ status: DocStatus; why?: Why; open: boolean; again?: boolean } | null>(null)
  // Frühere Fassung zurückholen: erst in den Bogen, übernommen wird sie mit dem nächsten Speichern
  const [restoreAsk, setRestoreAsk] = useState<Record<string, unknown> | null>(null)
  const [restored, setRestored] = useState<string | null>(null)
  const restore = (v: Record<string, unknown>) => {
    setRestoreAsk(null)
    // Sonderaufstockung P2: Wer sie nicht ändern darf (topUpEditable), holt die Aufstockung der Fassung nicht zurück, es bleibt die aktuelle
    setS((old) => { const next = reviewStateFromVersion(ctx, old, v); return topUpEditable ? next : { ...next, formData: withTopUpOf(next.formData, old.formData) } })
    setDirty(true)
    setRestored(String(v.savedAt || ''))
    useUiStore.getState().showToast(f.versions.loaded(day(v.savedAt)), 'success')
  }
  // true nur, wenn die Unterlage gespeichert ist (U19: „Speichern und schließen“ wechselt erst dann die Seite).
  // leaving: nur Anzeige, das Fenster „Als Entwurf gespeichert“ entfällt beim Verlassen; gespeichert wird dasselbe.
  async function save(status: DocStatus, why?: Why, force = false, view: { leaving?: boolean } = {}): Promise<boolean> {
    if (locked) { useUiStore.getState().showToast(f.locked.blocked(year), 'error'); return false }
    if (!user) return false
    setAsk(null); setConflict(null); setChangeAsk(null)
    if (hrEdit && !why && reviewContentChanged(ctx.existing!, buildReviewDoc(ctx, s, status))) { setReason(''); setReasonFor(status); return false }
    setReasonFor(null)
    setSaving(true)
    try {
      // Wird eine abgeschlossene Beurteilung wieder Entwurf, bleibt ihr Stand immer im Verlauf (keep): Beim nächsten
      // Abschließen wird damit verglichen und nach dem Grund gefragt.
      const keep = reshareOn() && status === 'draft' && ctx.existing?.status === 'completed'
      const saved = await saveDocument(buildReviewDoc(ctx, s, status, new Date(), why ? { reason: why.reason, by: user.email || '', byName: displayNameOf(user) || '', role: why.hr ? 'hr' : 'manager' } : undefined, restored || undefined, keep), user,
        { opened: ctx.existing, force, hrReason: !!why?.hr, topUpFromStored: !topUpEditable, share: why?.share ? { mode: why.share, reason: why.reason, member: ctx.employee } : undefined })
      if (why?.hr) void logHrChange(user, saved, why.reason, ctx.existing)
      const keys = [...new Set([...changedKeys(opened.current, s), ...newlyChosen(opened.current.chosen, s.chosen)])]
      if (keys.length > 0) {
        const next = nextAuthors(authors, keys, { email: user.email, name: displayNameOf(user) })
        if (await saveAuthors(saved.id, String(ctx.employee.id || ''), next)) setAuthors(next)
      }
      // Sonderaufstockung P2: Ohne Eingaberecht zeigt der Bogen danach das gespeicherte Paar (z. B. nach „Trotzdem speichern“).
      // Die Vermerke oben vergleichen bewusst mit s: Wer nur gespeichert hat, wird nicht als Autor der Aufstockung vermerkt.
      const storedFd = saved.formData as Record<string, unknown> | undefined
      opened.current = topUpEditable ? s : { ...s, formData: withTopUpOf(s.formData, storedFd) }
      if (!topUpEditable) setS((old) => ({ ...old, formData: withTopUpOf(old.formData, storedFd) }))
      setDirty(false)
      setRestored(null)
      setDeleted(null)
      if (status === 'draft') {
        setCtx({ ...ctx, appraisalId: saved.id, existing: saved })
        const at = new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
        setSavedAt(at)
        useUiStore.getState().showToast(f.savedDraft(f.reviewName, who, at), 'success')
        if (!view.leaving) setDraftInfo(true)
      } else {
        const a = t.reshare.ask, released = !!why?.share && !!saved.sharedSnapshot
        useUiStore.getState().showToast(!why?.share ? f.completed(f.reviewName, who) : !released ? a.notShared(who) : why.share === 'inform' ? a.doneInform(who) : a.doneShare(who), why?.share && !released ? 'info' : 'success')
        router.push(teamHref)
      }
      return true
    } catch (err) {
      // Inzwischen gelöscht G2: Hinweis statt Meldung, die Eingaben bleiben (dirty und eine zurückgeholte Fassung bleiben)
      if (err instanceof DeletedMeanwhile) { setDeleted((d) => ({ status, why, open: true, again: !!d?.open })); return false }
      // Die Unterlage gibt es nachweislich (wieder): kein „Inzwischen gelöscht“ mehr in der Fußleiste
      if (err instanceof ChangedMeanwhile) { setDeleted(null); setConflict({ status, why, by: err.by, at: new Date(err.at).toLocaleString(locale(), { dateStyle: 'short', timeStyle: 'short' }) }); return false }
      const code = (err as { code?: string }).code
      // Andere Fehler: Hinweis zu, damit die Meldung zu sehen ist; der Stand in der Fußleiste bleibt
      setDeleted((d) => (d ? { ...d, open: false } : d))
      useUiStore.getState().showToast(code === 'permission-denied' ? f.denied : code === 'unavailable' || (typeof navigator !== 'undefined' && navigator.onLine === false) ? f.offline : f.notSaved, 'error')
      return false
    } finally { setSaving(false) }
  }

  // Abschließen: Wer eine schon einmal abgeschlossene Beurteilung geändert hat, nennt im selben Schritt den Grund
  // (22.12.2026, Schalter NEXT_PUBLIC_NW_NACHAENDERN). Ändert HR eine fremde abgeschlossene Beurteilung, bleibt es bei der
  // Begründung für HR (save). Sonst fragt die App wie bisher nur „Beurteilung abschließen?“.
  const empHasMail = !!String(ctx.employee.email || '').trim()
  const complete = () => {
    if (check.blockedTotal !== null) return setAsk('blocked')
    if (topUpBlocked) return setAsk('topup')
    const again = reshareOn() && !(hrEdit && !supervisor) && ctx.existing ? recompletion(savedDoc as AppraisalDoc, buildReviewDoc(ctx, s, 'completed'), { supervisor, email: empHasMail }) : null
    if (again) setChangeAsk(again)
    else setAsk('complete')
  }

  // „Speichern und schließen“ in der Rückfrage der Hülle (U19), nur im einfachen Entwurfsfall: nicht abgeschlossen (also
  // auch keine HR-Änderung mit Grund), Jahr offen, keine Leseprobe. Gespeichert wird mit demselben save('draft') wie
  // „Entwurf speichern“. Läuft schon ein Speichern, wartet useLeaveSave zuerst dessen Ergebnis ab (sonst gäbe es eine
  // Doppel-Unterlage, N2a). Bei Zeitablauf liefert es 'timeout'; die Meldung zeigt die Hülle, aber nur, solange die
  // Rückfrage noch auf diesen Lauf wartet und der Bogen offen ist (N3).
  const leave = useRef({ saving, save })
  useEffect(() => { leave.current = { saving, save } })
  useLeaveSave(teamLeaveSave({ locked, status: ctx.existing?.status, readOnly: isReadOnly() }),
    () => leave.current.saving, () => leave.current.save('draft', undefined, false, { leaving: true }))

  const me = String(user?.email || '').toLowerCase()
  /** Vermerk unter einem Feld: der jüngste Eintrag der genannten Schlüssel */
  const by = (...keys: string[]) => {
    const a = keys.map((k) => authors[k]).filter(Boolean).sort((x, y) => y.at.localeCompare(x.at))[0]
    return a ? <AuthorNote text={f.authors.by(a.by === me ? f.authors.you : a.name || a.by, day(a.at))} /> : null
  }
  const team = contributors(authors)
  // Kommentare (eigene Sammlung): erst am gespeicherten Bogen; lässt sich die Sammlung nicht lesen, bleibt alles unsichtbar
  const employeeId = String(ctx.employee.id || '')
  const comments = useComments(ctx.appraisalId, employeeId, !!ctx.existing)
  const [commentAt, setCommentAt] = useState<CommentAnchor | 'all' | null>(null)
  // Kompetenz-Karte K8: quiet = leise Marke in der Fußzeile der Kompetenz-Karte (U6)
  const cm = (key: string, label: string, value = '', scale = false, quiet = false) => (comments.state === 'ready' ? <CommentMark threads={comments.threads} anchor={{ key, label, value, scale }} onOpen={setCommentAt} quiet={quiet} /> : null)

  // UX U6: Fußzeile eines Ziels oder einer Stärke, Vermerk links und das leise „Kommentieren“ rechts, wie an den Kompetenzen
  const foot = (left: ReactNode, right: ReactNode) => (left || right ? <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><div className="min-w-0">{left}</div>{right}</div> : null)

  const selfScores = (key: 'selfCoreScores' | 'selfLeaderScores') => ((linked?.self?.[key] && typeof linked.self[key] === 'object' ? linked.self[key] : {}) as Record<string, unknown>)
  const selfComments = (key: 'selfCoreComments' | 'selfLeaderComments') => ((linked?.self?.[key] && typeof linked.self[key] === 'object' ? linked.self[key] : {}) as Record<string, unknown>)

  const bonus = bonusPayout(s.goals, s.formData.plannedBonus)
  const eur = (v: number) => `${Math.round(v).toLocaleString(locale())} €`
  // Sonderaufstockung: Eingabe nur mit Schalter. Ohne Schalter zeigt der Bogen einen gespeicherten Betrag nur lesend.
  // Abschließen sperrt nur, wenn man ergänzen kann.
  // Sonderaufstockung P2: nur für die Führungskraft, nicht im gesperrten Jahr und nicht in der Leseprobe. HR und
  // Mitbeurteilende sehen den Kasten lesend mit Hinweis (topUpLeadOnly) und dürfen trotz fehlender Begründung abschließen.
  // Sonderaufstockung P4: auch ohne geplanten Bonus oder Ziele (dann als Sonderbonus). hasCalc ist dieselbe Bedingung wie
  // die Bonus-Berechnung (bonus-calc); ohne sie zeigt der Kasten keine Auszahlung laut Zielen und keine Summe.
  // topUpOn und topUpEditable stehen weiter oben (Zurückholen und Speichern brauchen sie).
  const hasCalc = bonus.planned > 0 && s.goals.length > 0
  const topUpBlocked = topUpEditable && topUpMissingReason(s.formData)
  // Sonderaufstockung P5: Die beurteilte Person sieht die freigegebene Fassung (Stand vom Tag des Teilens). Weicht das Paar
  // im Bogen davon ab, sagt der Kasten das der Führungskraft, und nur ihr (sie teilt neu). Freigabe und Fassung ändern sich
  // nur über die Team-Liste; deshalb zählt der Stand beim Öffnen (initial.existing). ctx.existing trägt nach dem Speichern
  // die Freigabe-Felder nicht (buildReviewDoc schreibt sie nicht, merge lässt sie in der Unterlage stehen).
  const stale = supervisor ? sharedTopUpStale(initial.existing, s.formData) : null
  // Sonderaufstockung P5 (Nachbesserung): Neu freigeben geht erst, wenn die Beurteilung abgeschlossen ist (Team-Liste). Ist sie
  // ein Entwurf oder hat ungespeicherte Änderungen, nennt der Hinweis zuerst „speichern und abschließen“. Sonst würde die
  // Führungskraft die Freigabe zurücknehmen, die Person verlöre den Zugriff, und neu teilen ginge noch nicht.
  const staleReady = ctx.existing?.status === 'completed' && !dirty
  // Nachträgliche Änderung (21.12.2026, Schalter NEXT_PUBLIC_NW_NACHAENDERN): Weicht die gespeicherte Beurteilung von der
  // freigegebenen Fassung ab, sagt der Hinweis der Führungskraft, dass die Person noch die bisherige Fassung sieht.
  // Gezählt wird der gespeicherte Stand (Freigabe-Felder aus initial.existing, Inhalt aus ctx.existing nach dem Speichern).
  const savedDoc = { ...(initial.existing || {}), ...(ctx.existing || {}) } as Record<string, unknown>
  const resharePending = supervisor && reshareOn() && savedDoc.sharedWithEmployee === true && !!savedDoc.sharedSnapshot
    && typeof savedDoc.sharedSnapshot === 'object' && reviewChanges(savedDoc.sharedSnapshot as Record<string, unknown>, savedDoc).length > 0
  const selfWish = String(((linked?.self?.formData || {}) as Record<string, unknown>).wishesNextYear || '').trim()
  // Vorjahr: die Beurteilung des Jahres davor, nur zum Nachlesen neben den Feldern
  const prevYear = String(Number(year) - 1)
  const prevDoc = linked?.prev
  const prevAt = (n: number) => (hints.shown('prev', n) ? prevDoc : undefined)
  const selfAt = (n: number) => hints.shown('self', n)
  const prevFd = ((prevDoc?.formData || {}) as Record<string, unknown>)
  const map = (v: unknown) => ((v && typeof v === 'object' ? v : {}) as Record<string, unknown>)
  const prevTag = t.form.lastYear.tag(prevYear)
  const prevMeasures = prevDoc ? measureRows(prevDoc) : []
  const prevCareer = (Array.isArray(prevDoc?.careerChecks) ? (prevDoc.careerChecks as unknown[]) : []).map((on, i) => (on ? labels.careerOptions[i] : null)).filter((x): x is string => !!x)
  const agreedDev = ((linked?.agreement && Array.isArray(linked.agreement.devGoals) ? linked.agreement.devGoals : []) as Record<string, unknown>[]).filter((d) => d && String(d.name || '').trim())
  const selfFd = ((linked?.self?.formData || {}) as Record<string, unknown>)
  const selfWlb = wlbAnswer(selfFd.feedbackQ7, t.gps.wlbLevels)
  const selfGoals = ((linked?.self && Array.isArray(linked.self.goals) ? linked.self.goals : []) as Record<string, unknown>[]).filter((g) => g && String(g.name || '').trim())
  // UX U12: Selbsteinschätzung direkt am Ziel; nur Ziele ohne Gegenstück bleiben im Sammelkasten
  const noGoalsYet = !readOnly && !s.goals.some((g) => String(g.name || '').trim())
  const selfByGoal = matchSelfGoals(s.goals, selfGoals)
  // UX U16: was die Person bei der Karriere angekreuzt und erläutert hat, nur Anzeige
  const selfCareer = (Array.isArray(linked?.self?.careerChecks) ? (linked.self.careerChecks as unknown[]) : []).map(Boolean)
  const selfCareerNote = String(selfFd.careerComment ?? '').trim()
  const peekRatings: PeekRating[] = !linked?.self ? [] : ([['core', 'selfCoreScores', 'selfCoreComments', t.gps.coreNames], ['lead', 'selfLeaderScores', 'selfLeaderComments', t.gps.leadNames]] as const).flatMap(([key, sc, co, names]) =>
    s[key].map((c, i) => ({ name: names[i], rating: Number(selfScores(sc)[c.id]) || 0, comment: String(selfComments(co)[c.id] || '').trim(), anchor: labels.anchors[c.id as keyof typeof labels.anchors]?.[(Number(selfScores(sc)[c.id]) || 0) - 1] || '' })).filter((c) => c.rating > 0 && (key === 'core' || !!linked.self?.isManager || s.isLeader)))

  // Was es je Abschnitt zu zeigen gibt: Nur dort erscheint ein Knopf, und nur diese Abschnitte zählen für den Schalter oben
  const textOf = (v: unknown) => String(v ?? '').trim()
  // UX U4: Führungswerte des Vorjahres gelten nur, wenn das Vorjahr mit Führung beurteilt wurde. Beide Apps speichern
  // leaderScores auch ohne Führung (Standardwert 3); die Lese-Ansicht (DocReader) prüft es genauso.
  const prevLead = (d?: AppraisalDoc) => !!(d?.includeLeadership || d?.isManager)
  // Kompetenz-Karte K4: Die Vorjahresstufe steht an jeder Kompetenz immer da (Entscheidung des Auftraggebers vom 08.12.2026).
  // Auf- und zuklappen lassen sich nur die Begründungen: Kennungen der Kompetenzen, an denen es eine gibt (die Begründung
  // zählt nur mit Stufe, wie bisher). Nur sie zählen für den Knopf im Abschnitt und den Schalter oben.
  const scoreOf = (d: AppraisalDoc, key: 'core' | 'lead') => map(key === 'core' ? d.coreScores : d.leaderScores)
  const noteOf = (d: AppraisalDoc, key: 'core' | 'lead') => map(key === 'core' ? d.coreComments : d.leaderComments)
  const selfScoreOf = (key: 'core' | 'lead') => selfScores(key === 'core' ? 'selfCoreScores' : 'selfLeaderScores')
  const selfNoteOf = (key: 'core' | 'lead') => selfComments(key === 'core' ? 'selfCoreComments' : 'selfLeaderComments')
  // Vorjahr an den Kompetenzen: Führungswerte nur, wenn das Vorjahr mit Führung beurteilt wurde (UX U4)
  const prevFor = (key: 'core' | 'lead') => (prevDoc && (key === 'core' || prevLead(prevDoc)) ? prevDoc : undefined)
  const shownKeys = (['core', 'lead'] as const).filter((k) => k === 'core' || s.isLeader)
  const prevKeys = shownKeys.flatMap((key) => { const d = prevFor(key); return d ? s[key].filter((c) => Number(scoreOf(d, key)[c.id]) > 0 && !!textOf(noteOf(d, key)[c.id])).map((c) => `${key}:${c.id}`) : [] })
  const selfKeys = shownKeys.flatMap((key) => s[key].filter((c) => Number(selfScoreOf(key)[c.id]) > 0 && !!textOf(selfNoteOf(key)[c.id])).map((c) => `${key}:${c.id}`))
  const hintIds: Record<HintKind, Partial<Record<number, string[]>>> = { prev: { 3: prevKeys }, self: { 3: selfKeys } }
  const hasPrev: Record<number, boolean> = {
    3: prevKeys.length > 0,
    4: !!prevDoc && (!!textOf(prevFd.strengths1) || !!textOf(prevFd.strengths2) || prevMeasures.length > 0),
    5: !!prevDoc && (prevCareer.length > 0 || !!textOf(prevFd.careerComment) || !!textOf(prevFd.wishesNextYear)),
  }
  const wishOpen = !!selfWish && !readOnly && selfWish !== String(s.formData.wishesNextYear || '')
  const hasSelf: Record<number, boolean> = {
    2: selfGoals.length > 0,
    3: selfKeys.length > 0,
    4: [selfFd.strengths1, selfFd.strengths2, selfFd.development1, selfFd.development2].some((x) => !!textOf(x)),
    5: wishOpen || selfCareer.some(Boolean) || !!selfCareerNote,
    // UX U5: nur die Fragen, die auch die Beurteilung hat (das Feedback an die Führungskraft steht weiter in der Seitenleiste)
    6: FEEDBACK_QS.some((q) => !!textOf(selfFd[q])) || !!selfWlb,
  }
  const prevSections = HINT_SECTIONS.filter((n) => hasPrev[n])
  const selfSections = HINT_SECTIONS.filter((n) => hasSelf[n])
  const tools = (n: number, where: string) => (hasPrev[n] || hasSelf[n] ? (
    <>
      {/* Kompetenz-Karte K4: in Abschnitt 3 auch „teilweise“ (nur ein Teil der Kompetenzen aufgeklappt); ein Klick setzt den ganzen Abschnitt */}
      {hasPrev[n] && <HintToggle kind="prev" on={hints.state('prev', n, hintIds.prev[n])} onChange={(v) => hints.set('prev', n, v)} label={t.form.lastYear.section(prevYear)} where={where} title={t.form.lastYear.here} />}
      {/* Kompetenz-Karte K7 (U21): in Abschnitt 3 klappt der Knopf die Begründungen je Kompetenz auf und heißt deshalb so */}
      {hasSelf[n] && <HintToggle kind="self" on={hints.state('self', n, hintIds.self[n])} onChange={(v) => hints.set('self', n, v)} label={n === 3 ? t.form.selfPeek.sectionComps : t.form.selfPeek.section} where={where} title={t.form.lastYear.here} />}
    </>
  ) : undefined)

  // Schalter der Leiste oben. Kompetenz-Karte K4: an nur, wenn alle Abschnitte ganz offen sind (in Abschnitt 3 alle
  // Kompetenzen mit Begründung); UX U14: sind es nur manche, steht „(teilweise)“ dabei.
  const switches: HintSwitch[] = [
    ...(prevSections.length > 0 ? [{ key: 'prev', label: t.form.lastYear.toggle(prevYear), state: hints.overall('prev', prevSections, hintIds.prev), onChange: (v: boolean) => hints.setAll('prev', v) }] : []),
    ...(selfSections.length > 0 ? [{ key: 'self', label: t.form.selfPeek.toggleAll, state: hints.overall('self', selfSections, hintIds.self), onChange: (v: boolean) => hints.setAll('self', v) }] : []),
  ]
  const selfNote = !linked ? null : linked.selfDraft ? r.self.draft(day(linked.selfDraft.updatedAt || linked.selfDraft.createdAt)) : !linked.self ? r.self.none
    : !isSelfSubmitted(linked.self) ? r.self.draftHr(day(linked.self.updatedAt || linked.self.createdAt)) : r.self.has(day(linked.self.submittedAt || linked.self.updatedAt || linked.self.createdAt))
  // UX U13: ein Kasten „Aus der Selbstreflexion“ mit Personen-Symbol, überall zwischen Beschriftung und Feld, vor dem Vorjahr
  const fromSelf = (n: number, label: string, text: unknown, testid: string) => (selfAt(n) && !!textOf(text) ? <LastYear icon="user" label={label} text={text} testid={testid} /> : null)

  // Stand des Bogens als Text für Copilot und Coach. Ohne Bonus und ohne Kennungen; Namen ersetzt der Server.
  const kiDraft = () => {
    const p = t.ki.coach.parts, line = (label: string, v: unknown) => (String(v ?? '').trim() ? `${label}: ${String(v).trim()}` : '')
    const comps = (key: 'core' | 'lead', names: string[]) => s[key].map((c, i) => `- ${names[i]}: ${isUnrated(s.chosen, key, c) ? p.unrated : `${p.level} ${c.rating}`}${c.comment.trim() ? `. ${p.comment}: ${c.comment.trim()}` : ''}`)
    return [
      line(p.person, who), line(p.position, ctx.employee.position), line(p.year, year),
      `\n${p.goals}:`, ...s.goals.filter((g) => String(g.name || '').trim()).map((g) => `- ${String(g.name)}: ${p.achievement} ${String(g.achievement ?? '-')} %${String(g.comment || '').trim() ? `. ${p.comment}: ${String(g.comment).trim()}` : ''}`),
      `\n${p.comps}:`, ...comps('core', t.gps.coreNames), ...(s.isLeader ? comps('lead', t.gps.leadNames) : []),
      `\n${p.strengths}:`, s.formData.strengths1, s.formData.strengths2,
      `\n${p.measures}:`, ...s.devPlan.filter((d) => String(d.measure || '').trim()).map((d) => `- ${d.measure}`),
      line(`\n${p.career}`, s.formData.careerComment), line(p.wishes, s.formData.wishesNextYear),
      selfFd.strengths1 || selfFd.strengths2 ? `\n${p.self}: ${[selfFd.strengths1, selfFd.strengths2, selfFd.development1, selfFd.development2].map((x) => String(x || '').trim()).filter(Boolean).join(' | ')}` : '',
    ].filter((x) => String(x || '').trim()).join('\n')
  }

  useKiForm(kiDraft, true, String(ctx.employee.id || ''), String(year))

  // Kompetenz-Karte K4: je Kompetenz eine Karte. Vorjahresstufe und Selbsteinschätzung stehen immer an der Stufenwahl; die
  // Begründungen (Selbst vor Vorjahr) klappen je Kompetenz einzeln auf, der Knopf im Abschnitt und der Schalter oben alle.
  // Das eigene Feld „Begründung“, Vermerk und „Kommentieren“ bleiben, wie sie waren. Nur Anzeige, nichts wird gespeichert.
  const cc = t.form.compCard
  const competencies = (key: 'core' | 'lead', names: string[]) => (
    <ol className="grid gap-3" data-testid={`comp-${key}`}>
      {s[key].map((c, i) => {
        const id = `${key}:${c.id}`
        const self = Number(selfScoreOf(key)[c.id]) || 0
        const selfNote = textOf(selfNoteOf(key)[c.id])
        const d = prevFor(key)
        const last = d ? Number(scoreOf(d, key)[c.id]) || 0 : 0
        const lastNote = d ? textOf(noteOf(d, key)[c.id]) : ''
        // Noch keine Stufe gewählt: keine markiert und kein Hinweis auf eine Abweichung, es gibt noch nichts zu vergleichen
        const open = isUnrated(s.chosen, key, c)
        const dev = self > 0 && !open ? Math.abs(c.rating - self) : 0
        // Kompetenz-Karte K9 (U17): leere Begründung bei Stufe 3 ohne große Abweichung eingeklappt (ohne Selbsteinschätzung
        // keine Abweichung); eine andere Stufe öffnet sie, am Rechner wie am Handy. Wert, Speichern und Prüfungen bleiben.
        const fold = c.rating === 3 && dev < 2
        const rows: CardRow[] = []
        if (self > 0 && selfNote) rows.push({ kind: 'self', label: cc.rowSelf, open: hints.item('self', 3, id), onToggle: () => hints.toggleItem('self', 3, id, selfKeys),
          children: <LastYear icon="user" label={`${r.self.label}: ${t.form.lastYear.level(self)}`} text={selfNote} testid="self-rating" /> })
        if (last > 0 && lastNote) rows.push({ kind: 'prev', label: cc.rowPrev, open: hints.item('prev', 3, id), onToggle: () => hints.toggleItem('prev', 3, id, prevKeys),
          children: <LastYear label={`${prevTag}: ${t.form.lastYear.level(last)}`} text={lastNote} testid="last-comp" /> })
        return (
          <CompetencyCard key={c.id} group={key} compId={c.id} name={names[i]} anchors={labels.anchors[c.id as keyof typeof labels.anchors]}
            value={c.rating} unrated={open} onChange={(n) => pickLevel(key, i, n)} pickerLabel={r.rating(names[i])}
            self={self} selfLabel={t.form.levelGuide.self} last={last} lastLabel={cc.lastReview} rows={rows}
            alert={dev >= 2 ? <p className="mt-3 text-xs text-warn" data-testid="deviation">{f.deviation(dev)}</p> : null}
            field={<Field foldable fold={fold} context={names[i]} className="mt-1" label={r.comment} optional={f.fields.optional} rows={2} value={c.comment} onChange={(v) => rate(key, i, { comment: v })} />}
            note={by(id, `${key}Note:${c.id}`)}
            mark={cm(id, names[i], c.rating && !open ? f.comments.anchors.level(c.rating) : '', true, true)} />
        )
      })}
    </ol>
  )

  // UX U3: Unter 1024 px steht das Ergebnis ohne geführten Ablauf nach den Kompetenzen, im Druck immer dort. Im Ablauf nur
  // in den Schritten aus RESULT_STEPS: bis Schritt 3 an derselben Stelle (die Abschnitte dazwischen sind ausgeblendet, es
  // steht also unter dem Abschnitt), ab Schritt 4 nach dem letzten Abschnitt. Ab 1024 px steht es in der Seitenleiste.
  // Geprüft wird die gewählte Ansicht (wie bei den Abschnitten), nicht flow.stepping: Das gilt erst, wenn der Ablauf seine
  // Schritte gezählt hat, und ließe den Kasten beim Öffnen kurz aufblitzen.
  const flow = useFlow(), stepping = flow.mode === 'steps'
  const phone = usePhone()
  const editable = !(readOnly || locked || isReadOnly())
  const resultStep = stepping && RESULT_STEPS.includes(flow.current)
  const resultMid = !stepping || (resultStep && flow.current <= 3)
  const resultEnd = resultStep && flow.current > 3
  // Ergebnis erst zeigen, wenn ein Ziel oder eine Kompetenz eingeschätzt ist (vorher wäre es der Rechenwert leerer Felder)
  const comps = [...s.core, ...(s.isLeader ? s.lead : [])]
  const rated = s.goals.some((g) => String(g.name || '').trim() && Number(g.achievement) > 0) || comps.some((c) => Number(c.rating) !== 3 || String(c.comment || '').trim() !== '') || (!!s.chosen && unrated < comps.length)
  const result = (
    <Pane>
      <PaneHeader title={r.sections.result} />
      <div className="p-4" aria-live="polite">
        <div className="text-center">
          <div className="eyebrow">GPS</div>
          <div className="mt-1 text-[44px] font-semibold leading-none tracking-[-.02em] tnum text-nw-blue">{rated ? <FlowNumber value={scores.gps} testid="review-gps" /> : <span data-testid="review-gps-empty" aria-label={f.flow.resultEmpty}>–</span>}</div>
          {/* Einordnung des GPS nach der verbindlichen Note in die fünf Ergebnis-Bänder (wie in Wissen › Die fünf Stufen, U32); nur Anzeige */}
          {rated && <ResultBand gps={scores.gps} testid="review-gps-band" className="mt-2" />}
        </div>
        {rated && (<dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
          <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.gps.was}</dt><dd className="font-semibold tnum text-ink"><FlowNumber value={scores.was} testid="review-was" /></dd></div>
          <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.gps.wie}</dt><dd className="font-semibold tnum text-ink"><FlowNumber value={scores.wieCore} testid="review-wie" /></dd></div>
          {s.isLeader && <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.gps.wieLead}</dt><dd className="font-semibold tnum text-ink">{fmt(scores.wieLead)}</dd></div>}
        </dl>)}
        {rated && unrated > 0 && <p className="mt-3 text-xs font-medium text-ink" data-testid="result-unrated">{f.unrated.result(unrated)}</p>}
        <ResultHint empty={!rated} />
        <Link href="/wissen/gps" className="mt-2 inline-flex items-center gap-1 rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline">{t.knowledge.gps.title}<Icon name="arrow-right" size={14} /></Link>
        {history > 0 && (
          <details className="mt-3 border-t border-line pt-3 text-xs text-ink-60" data-testid="review-versions">
            <summary className="cursor-pointer">{r.versions(history)}</summary>
            <ol className="mt-2 space-y-1.5">
              {(ctx.existing!.versionHistory as Record<string, unknown>[]).map((v, i) => (
                <li key={i} data-testid="version-row">
                  <span className="flex items-center justify-between gap-2">
                    <span className="tnum text-ink">{f.versions.row(day(v.savedAt), fmt(Number(v.gpsScore) || 0))}</span>
                    {!locked && !readOnly && <button type="button" data-testid="version-restore" onClick={() => setRestoreAsk(v)} className="inline-flex min-h-6 items-center rounded-sm text-xs font-medium text-nw-blue underline-offset-2 hover:underline max-sm:min-h-11">{f.versions.restore}</button>}
                  </span>
                  {v.replacedByVersionOf ? <span className="block">{f.versions.replaced(day(v.replacedByVersionOf))}</span> : null}
                  {leadNote(v) && <span className="block text-ink" data-testid="version-note">{f.versions.byLead(leadNote(v)!.byName || leadNote(v)!.by || '', leadNote(v)!.reason)}</span>}
                  {v.changeReason ? <span className="block text-ink" data-testid="version-reason">{f.versions.byHr(String(v.changedBy || ''), String(v.changeReason))}</span> : null}
                </li>
              ))}
            </ol>
            {restored && <p className="mt-2 text-ink" role="status" data-testid="version-pending">{f.versions.pending(day(restored))}</p>}
          </details>
        )}
      </div>
    </Pane>
  )

  // Sonderaufstockung P6: Nur hier zeigt die Lese-/PDF-Ansicht Auszahlung laut Zielen, Aufstockung und Summe (showPayout)
  if (paper && ctx.existing) return <DocReader doc={ctx.existing} kind="review" year={year} title={`${f.reviewTitle(year)} · ${who}`} onBack={() => setPaper(false)} showPayout />

  return (
    <>
      <PageHeader title={f.reviewTitle(year)} meta={<><span className="font-medium text-ink">{who}</span>{ctx.employee.position && <><span aria-hidden>·</span><span>{ctx.employee.position}</span></>}</>} actions={<><PdfButton saved={!!ctx.existing} dirty={dirty} onOpen={() => setPaper(true)} /><KiOpen /><StatusChip status={ctx.existing?.status as string | undefined} /></>} />
      {locked && <div role="status" data-testid="year-locked" className="mb-4 flex items-start gap-2 rounded-lg border border-warn/30 bg-white px-3 py-2.5 text-sm text-ink"><Icon name="lock" size={16} className="mt-0.5 shrink-0" /><span><span className="font-semibold">{f.locked.title(year)}.</span> {f.locked.text}</span></div>}
      {/* Besitzer Beurteilung B2: wem die neue Beurteilung gehört (nur HR im Namen der Führungskraft, nur mit Schalter) */}
      <OwnerNote kind="review" ctx={ctx} />
      {readOnly && !locked && (
        <div data-testid="read-banner" className="no-print mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink shadow-card">
          <Icon name="lock" size={16} className="shrink-0" />
          <span className="min-w-0 flex-1 basis-60"><span className="font-semibold">{f.read.doneTitle}</span> {f.read.doneText}</span>
          <Button variant="primary" icon="pencil" className="max-sm:w-full max-sm:justify-center" data-testid="read-unlock" onClick={unlock}>{f.read.change}</Button>
        </div>
      )}
      {resharePending && <div role="status" data-testid="reshare-pending" className="no-print mb-4 flex items-start gap-2 rounded-lg border border-warn/30 bg-white px-3 py-2.5 text-sm text-ink"><Icon name="send" size={16} className="mt-0.5 shrink-0" /><span>{t.reshare.pending}</span></div>}

      {/* UX U14 und U20: Satz zur Selbstreflexion, ihr Knopf und die Schalter in einer Leiste. Ohne Inhalt keine Schalter. */}
      <HintBar note={selfNote} peek={linked?.self ? { label: t.form.selfPeek.open, on: peek, toggle: () => setPeek((v) => !v) } : undefined} switches={switches} />
      {team.length > 0 && (
        <div className="no-print mb-4 rounded-card border border-line bg-white px-3 py-2 text-sm shadow-card" data-testid="authors-bar">
          <span className="font-semibold text-nw-blue">{f.authors.title}:</span>{' '}
          <span className="text-ink">{team.map((c) => `${c.by === me ? displayNameOf(user!) || c.name : c.name} (${f.authors.count(c.fields)})`).join(' · ')}</span>
          <span className="mt-0.5 block text-xs text-ink-60">{f.authors.hint}</span>
        </div>
      )}
      {peek && linked?.self && <SelfPeek doc={linked.self} name={who} ratings={peekRatings} onClose={() => setPeek(false)} />}

      {comments.state === 'ready' && <CommentsBar threads={comments.threads} onOpen={() => setCommentAt('all')} />}
      <ReadOnlyContext.Provider value={readOnly}>
      {/* Kompetenz-Karte, Gesamtprüfung: Die rechte Spalte (Ergebnis und Inhalt) bleibt auch, wenn die Selbstreflexion
          daneben liegt (Plan 11). Die Karte misst sich selbst und steht dann in der schmalen Fassung. */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]" data-locked-form={readOnly || undefined} onClickCapture={lockedHint}
        onKeyDownCapture={(e) => { if ((e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) || e.key === 'Backspace' || e.key === 'Delete') lockedHint(e) }}>
        <div className="min-w-0">
          {/* „noch offen“ nur, solange sich der Bogen bearbeiten lässt: nicht im Lesemodus, (N2b) nicht im gesperrten Jahr und nicht in der Leseprobe */}
          <StepFlow steps={[f.sections.talk, f.sections.goals, r.sections.comps, r.sections.strengths, r.sections.career, r.sections.feedback]} open={editable ? reviewOpenSteps(check).map((v, i) => (i === 1 ? v || topUpBlocked : v)) : undefined}
            gaps={editable ? sectionGaps(check, f.check, 4, topUpBlocked ? f.bonusCalc.blockTitle : undefined) : undefined}>
          <Section n={1} title={f.sections.talk} testid="sec-talk">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label={f.fields.employee} value={s.formData.employee} onChange={(v) => fd({ employee: v })} />
              <Field label={f.fields.position} value={s.formData.position} onChange={(v) => fd({ position: v })} />
              <Field label={f.fields.manager} value={s.formData.manager} onChange={(v) => fd({ manager: v })} />
              <Field label={f.fields.date} type="date" value={s.formData.date} onChange={(v) => fd({ date: v })} />
              <Field label={f.fields.bonus} optional={f.fields.optional} inputMode="decimal" value={s.formData.plannedBonus} onChange={(v) => fd({ plannedBonus: v })} />
            </div>
          </Section>

          {/* UX U19: gelb nur, solange noch keine Ziele eingetragen sind und der Bogen sich bearbeiten lässt */}
          <Section n={2} title={f.sections.goals} hint={r.hints.goals} testid="sec-goals" tools={tools(2, f.sections.goals)}>
            {linked && (
              <div data-testid="take-goals" className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${linked.agreement ? 'border-nw-blue-25 bg-nw-blue-06' : noGoalsYet ? 'border-warn/30 bg-white' : 'border-line bg-white'}`}>
                <span className={`text-sm ${linked.agreement || noGoalsYet ? 'text-ink' : 'text-ink-60'}`}>
                  {!linked.agreement ? (noGoalsYet ? r.take.none(year) : r.take.noneQuiet(year)) : taken ? r.take.taken(docYear(linked.agreement)) : r.take.has(docYear(linked.agreement), named(linked.agreement))}
                </span>
                {linked.agreement && !taken && !readOnly && <Button size="sm" onClick={() => (s.goals.some((g) => String(g.name || '').trim()) ? setAsk('replace') : takeGoals())}>{r.take.button}</Button>}
              </div>
            )}
            <GoalsEditor goals={s.goals} onChange={(goals) => change({ goals })} withAchievement 
              hint={(_, i) => { const mine = selfAt(2) ? selfByGoal.matched[i] : undefined; return mine ? <p className="no-print mt-2 flex items-center gap-1.5 text-sm text-ink" data-testid="self-goal"><Icon name="user" size={14} className="shrink-0 text-nw-blue" /><span className="tnum">{t.form.selfPeek.goalInline(selfPercent(mine))}</span></p> : null }}
              note={(g) => foot(by('goal:' + String(g.id)), String(g.name || '').trim() ? cm('goal:' + String(g.id), f.comments.anchors.goal(String(g.name)), f.comments.anchors.percent(String(g.achievement ?? '-')), false, true) : null)} />
            {selfAt(2) && selfByGoal.rest.length > 0 && (
              <div className="no-print mt-3"><LastYear icon="user" label={selfByGoal.rest.length < selfGoals.length ? t.form.selfPeek.goalsRest : t.form.selfPeek.goalsInline} testid="self-goals">
                <ul className="mt-1 grid gap-1 text-ink">{selfByGoal.rest.map((g, i) => <li key={i}>{String(g.name)}: <span className="font-semibold tnum">{selfPercent(g)} %</span></li>)}</ul>
              </LastYear></div>
            )}
            {suggestions.length > 0 && !readOnly && (
              <ul className="mt-3 space-y-2" data-testid="goal-suggestions">
                {suggestions.map((x) => (
                  <li key={x.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2 text-sm text-ink">
                    <span><span className="font-medium">{x.name}:</span> {t.progress.suggest(x.pct, day(x.at))}</span>
                    <Button size="sm" aria-label={`${t.progress.suggestTake}: ${x.name}`} onClick={() => change({ goals: s.goals.map((g) => (String(g.name || '').trim() === x.name ? { ...g, achievement: x.pct } : g)) })}>{t.progress.suggestTake}</Button>
                  </li>
                ))}
              </ul>
            )}
            {hasCalc && (
              <div className="mt-4 rounded-lg border border-line p-3" data-testid="bonus-calc">
                <h3 className="mb-2 text-sm font-semibold text-nw-blue">{f.bonusCalc.title}</h3>
                <TableScroll>
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-line text-left text-xs text-ink-60"><th scope="col" className="py-1.5 pr-2 font-medium">{f.bonusCalc.goal}</th><th scope="col" className="px-2 py-1.5 text-right font-medium">{f.bonusCalc.weight}</th><th scope="col" className="px-2 py-1.5 text-right font-medium">{f.bonusCalc.share}</th><th scope="col" className="px-2 py-1.5 text-right font-medium">{f.bonusCalc.achieved}</th><th scope="col" className="py-1.5 pl-2 text-right font-medium">{f.bonusCalc.payout}</th></tr></thead>
                    <tbody>{bonus.rows.map((b, i) => <tr key={i} className="border-b border-line last:border-0"><th scope="row" className="py-1.5 pr-2 text-left font-normal text-ink">{b.name || f.goal.n(i + 1)}</th><td className="px-2 py-1.5 text-right tnum text-ink-60">{b.weight} %</td><td className="px-2 py-1.5 text-right tnum text-ink-60">{eur(b.share)}</td><td className="px-2 py-1.5 text-right tnum text-ink-60">{b.achievement} %</td><td className="py-1.5 pl-2 text-right font-semibold tnum text-ink">{eur(b.payout)}</td></tr>)}</tbody>
                  </table>
                </TableScroll>
                <p className="mt-2 flex flex-wrap justify-between gap-2 text-sm"><span className="text-ink-60">{f.bonusCalc.planned}: <span className="tnum">{eur(bonus.planned)}</span></span><span className="font-semibold text-nw-blue" data-testid="bonus-total">{f.bonusCalc.total}: <span className="tnum">{eur(bonus.total)} ({Math.round(bonus.percent)} %)</span></span></p>
                <p className="mt-1 text-xs text-ink-60">{f.bonusCalc.note}</p>
              </div>
            )}
            <BonusTopUp fd={s.formData as unknown as Record<string, unknown>} onChange={(patch) => fd(patch)} planned={bonus.planned} goalTotal={bonus.total} hasCalc={hasCalc}
              editable={topUpEditable} leadOnly={topUpOn && !supervisor} showMissing={topUpAsked} note={by('fd:bonusTopUp', 'fd:bonusTopUpReason')}
              stale={stale ? f.bonusCalc.topUpStale(stale.kind, eur(stale.shown), staleReady) : undefined} />
          </Section>

          <Section n={3} title={r.sections.comps} hint={r.hints.comps} testid="sec-comps" tools={tools(3, r.sections.comps)}>
            {/* Kompetenz-Karte K6 (UX U11): Führungsverantwortung mit Erklärung und Hinweisen am Anfang des Abschnitts. Die
                Führungskompetenzen kommen beim Einschalten unter den Kernkompetenzen dazu, darüber verschiebt sich nichts. */}
            <div ref={leaderBlock} className="mb-5 border-b border-line-2 pb-4" data-testid="leader-block">
              <Toggle checked={s.isLeader} disabled={readOnly} onChange={setLeader} label={t.gps.leader} />
              <p className="mt-1 text-xs text-ink-60">{t.gps.leaderHint}</p>
              {leaderAuto && s.isLeader && <p className="mt-1 text-xs text-ink-60" data-testid="leader-auto">{t.gps.leaderAuto(who)}</p>}
              {/* Kompetenz-Karte, Feinschliff: Das Symbol hängt am Text (steht nie allein in einer Zeile), nur der Knopf bricht um
                  und steht dann unter dem Text */}
              {leadsATeam && !s.isLeader && !leaderChosen && !readOnly && <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 pl-6 text-sm text-ink" data-testid="leader-off"><span className="relative min-w-0"><Icon name="info" size={16} className="absolute -left-6 top-px text-nw-blue" />{t.gps.leaderOff(who)}</span><Button size="sm" onClick={leaderOnFromHint}>{t.gps.leaderOn}</Button></p>}
            </div>
            {/* Kompetenz-Karte, Feinschliff: Gruppen als leise Zwischenzeile (Versalien, NW-Blau), damit der Name in der Karte führt:
                Abschnitt, Gruppe, Karte. Der Link steht nicht im Druck. */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-2xs font-semibold uppercase tracking-[.07em] text-nw-blue">{t.gps.core}</h3>
              <Link href="/wissen/kompetenzen" target="_blank" className="rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline print:hidden">{r.anchors}</Link>
            </div>
            {competencies('core', t.gps.coreNames)}
            {s.isLeader && <div className="mt-6"><h3 className="mb-3 text-2xs font-semibold uppercase tracking-[.07em] text-nw-blue">{t.gps.lead2}</h3>{competencies('lead', t.gps.leadNames)}</div>}
          </Section>

          {/* UX U3: im Druck wie bisher hier (max-lg: ein breit gedrucktes Blatt zeigt es wie bisher in der Seitenleiste) */}
          <div className={`mb-5 lg:hidden ${resultMid ? '' : 'hidden max-lg:print:block'}`}>{result}</div>

          <Section n={4} title={r.sections.strengths} testid="sec-strengths" tools={tools(4, r.sections.strengths)}>
            <div className="grid gap-3">
              {/* UX U13: überall Beschriftung, Selbstreflexion, Vorjahr, Feld, Vermerk, „Kommentieren“ */}
              {([['strengths1', labels.strengthsProfessional], ['strengths2', labels.strengthsPersonal]] as const).map(([k, label]) => (
                <div key={k} className="group/card">
                  <Field label={label} rows={3} value={s.formData[k]} onChange={(v) => fd({ [k]: v })}
                    hints={<>{fromSelf(4, t.form.selfPeek.strengthsInline, selfFd[k], 'self-strength')}{prevAt(4) && <LastYear label={prevTag} text={prevFd[k]} />}</>} />
                  {foot(by(`fd:${k}`), cm(`fd:${k}`, label, '', false, true))}
                </div>
              ))}
            </div>
            <h3 className="mb-1 mt-5 text-sm font-semibold text-nw-blue">{r.measure.title}</h3>
            <p className="mb-3 text-sm text-ink-60">{labels.devIntro}</p>
            {selfAt(4) && [String(selfFd.development1 || '').trim(), String(selfFd.development2 || '').trim()].filter(Boolean).length > 0 && (
              <div className="no-print mb-3"><LastYear icon="user" label={`${t.form.selfPeek.strengthsInline}: ${t.form.selfPeek.development}`} text={[String(selfFd.development1 || '').trim(), String(selfFd.development2 || '').trim()].filter(Boolean).join('\n')} testid="self-development" /></div>
            )}
            {agreedDev.length > 0 && (
              <div className="mb-3"><LastYear icon="file-text" label={t.form.lastYear.devGoals(year)} testid="agreed-dev" print>
                <ul className="mt-1 grid gap-1 text-ink">{agreedDev.map((d, i) => <li key={i}><span className="font-medium">{String(d.name)}</span>{String(d.target || '').trim() && <span className="text-ink-60"> · {String(d.target)}</span>}{day(d.deadline) && <span className="text-ink-60"> · {t.form.lastYear.until(day(d.deadline))}</span>}</li>)}</ul>
              </LastYear></div>
            )}
            {prevAt(4) && prevMeasures.length > 0 && (
              <div className="no-print mb-3"><LastYear label={`${prevTag}: ${t.form.lastYear.measures}`} testid="last-measures">
                <ul className="mt-1 grid gap-1 text-ink">{prevMeasures.map((m) => <li key={m.key} className="flex flex-wrap items-center gap-x-2 gap-y-0.5"><span className="font-medium">{m.measure}</span>{m.responsible && <span className="text-ink-60">· {m.responsible}</span>}{day(m.deadline) && <span className="text-ink-60">· {t.form.lastYear.until(day(m.deadline))}</span>}<Chip tone={m.info.state === 'done' ? 'ok' : m.info.state === 'dropped' ? 'neutral' : m.info.state === 'in_progress' ? 'brand' : 'warn'}>{t.progress.states[m.info.state]}</Chip></li>)}</ul>
              </LastYear></div>
            )}
            <ol className="space-y-3" data-testid="measures">
              {s.devPlan.map((d, i) => (
                <li key={d.id} className="rounded-lg border border-line p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="eyebrow">{r.measure.n(i + 1)}</span>
                    {!readOnly && <Button variant="ghost" size="sm" icon="trash" iconOnly aria-label={r.measure.remove(i + 1)} title={r.measure.remove(i + 1)} onClick={() => change({ devPlan: s.devPlan.filter((_, k) => k !== i) })} />}
                  </div>
                  <div className="grid gap-3 md:grid-cols-[minmax(0,320px)_170px_minmax(0,1fr)]">
                    <Field line="ki" context={r.measure.n(i + 1)} className="col-span-full" label={r.measure.measure} value={d.measure || ''} onChange={(v) => measure(i, { measure: v })} />
                    <Field label={r.measure.responsible} value={d.responsible || ''} onChange={(v) => measure(i, { responsible: v })} />
                    <Field label={r.measure.deadline} type="date" value={d.deadline || ''} onChange={(v) => measure(i, { deadline: v })} />
                  </div>
                </li>
              ))}
            </ol>
            {by('devPlan')}
            {!readOnly && <div className="mt-3"><Button icon="plus" onClick={() => change({ devPlan: [...s.devPlan, { id: Date.now(), measure: '', responsible: '', deadline: '' }] })}>{r.measure.add}</Button></div>}
          </Section>

          <Section n={5} title={r.sections.career} hint={labels.careerIntro} testid="sec-career" tools={tools(5, r.sections.career)}>
            <ul className="grid gap-2 sm:grid-cols-2">
              {labels.careerOptions.map((label, i) => (
                <li key={label}>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-sm text-ink transition-colors duration-150 hover:border-nw-blue-25">
                    <input type="checkbox" className="h-4 w-4 accent-[#232f89]" checked={!!s.careerChecks[i]} disabled={readOnly} onChange={(e) => change({ careerChecks: Array.from({ length: Math.max(s.careerChecks.length, i + 1) }, (_, k) => (k === i ? e.target.checked : !!s.careerChecks[k])) })} />
                    <span className="min-w-0 flex-1">{label}</span>
                    {/* UX U16: hat die Person selbst angekreuzt (mit dem Knopf „Selbstreflexion“, nur Anzeige, nicht im Druck) */}
                    {selfAt(5) && selfCareer[i] && <span className="no-print inline-flex shrink-0 items-center gap-1 text-xs font-medium text-ok" data-testid="self-career"><Icon name="user" size={12} />{t.form.selfPeek.section}</span>}
                  </label>
                </li>
              ))}
            </ul>
            <Field className="mt-3" label={labels.comments} rows={2} value={s.formData.careerComment} onChange={(v) => fd({ careerComment: v })}
              hints={<>
                {fromSelf(5, t.form.selfPeek.careerInline, selfCareerNote, 'self-career-note')}
                {prevAt(5) && (prevCareer.length > 0 || String(prevFd.careerComment || '').trim()) && (
                  <LastYear label={`${prevTag}: ${t.form.lastYear.career}`} text={prevFd.careerComment} testid="last-career">
                    {prevCareer.length > 0 && <ul className="mt-1 flex flex-wrap gap-1.5">{prevCareer.map((c) => <li key={c}><Chip tone="neutral">{c}</Chip></li>)}</ul>}
                  </LastYear>
                )}
              </>} />
            {by('career', 'fd:careerComment')}
            <Field className="mt-3" label={f.wishes.label} optional={f.fields.optional} rows={2} value={String(s.formData.wishesNextYear || '')} onChange={(v) => fd({ wishesNextYear: v })}
              hints={<>
                {wishOpen && selfAt(5) && (
                  <div className="no-print mt-1.5 flex flex-wrap items-start justify-between gap-2 rounded-lg border border-line-2 bg-panel/70 px-3 py-2 text-sm" data-testid="self-wish">
                    <span className="flex min-w-0 items-start gap-2 text-ink"><Icon name="user" size={14} className="mt-0.5 shrink-0 text-nw-blue" /><span className="min-w-0"><span className="block text-xs font-semibold text-nw-blue">{f.wishes.fromSelf}</span><span className="whitespace-pre-wrap">{selfWish}</span></span></span>
                    <Button size="sm" onClick={() => fd({ wishesNextYear: selfWish })}>{f.wishes.take}</Button>
                  </div>
                )}
                {prevAt(5) && <LastYear label={`${prevTag}: ${t.form.lastYear.wishes}`} text={prevFd.wishesNextYear} />}
              </>} />
            {by('fd:wishesNextYear')}
          </Section>

          <Section n={6} title={r.sections.feedback} hint={r.hints.feedback} testid="sec-feedback" tools={tools(6, r.sections.feedback)}>
            <div className="grid gap-3">
              {/* UX U5: bei jeder Frage die Antwort aus der Selbstreflexion, nur Anzeige (nichts wird übernommen), nicht im Druck (LastYear) */}
              {FEEDBACK_QS.map((q) => (
                <div key={q} data-q={q}>
                  <Field label={labels[q]} rows={2} value={String(s.formData[q] ?? '')} onChange={(v) => fd({ [q]: v })} hints={fromSelf(6, t.form.selfPeek.feedbackInline, selfFd[q], 'self-feedback')} />{by('fd:' + q)}
                </div>
              ))}
              <div data-q="feedbackQ7">
                <WlbScale label={labels.feedbackQ7} lead={r.hints.wlb} value={Number(s.formData.feedbackQ7) || 0} onChange={(n) => fd({ feedbackQ7: n })} hints={fromSelf(6, t.form.selfPeek.feedbackInline, selfWlb, 'self-wlb')} />
                {by('fd:feedbackQ7')}
              </div>
              {/* Feedback der Person an die Führungskraft aus der abgeschickten Selbstreflexion: immer sichtbar (nicht hinter dem
                  Schalter), damit es nicht übersehen wird. Nur Anzeige, nichts wird übernommen oder gespeichert, nicht im Druck. */}
              {!!textOf(selfFd.feedbackManager) && <LastYear label={t.form.selfPeek.feedbackToManager} text={selfFd.feedbackManager} testid="self-feedback-manager" icon="user" />}
            </div>
          </Section>
          {/* UX U3: im geführten Ablauf unter dem Abschnitt (Schritte ab 4, siehe RESULT_STEPS); gedruckt wird die Stelle oben */}
          {resultEnd && <div className="no-print mb-5 lg:hidden">{result}</div>}
          </StepFlow>
          {/* Kommentare schreiben geht auch im Lesemodus: Der Dialog hängt im Baum des gesperrten Bogens und erbte sonst
              dessen Sperre; der Stufen-Vorschlag ließ sich dann nicht wählen (Klick-Prüfung 19.12.2026). Der Bogen selbst
              bleibt gesperrt, Kommentare liegen in der eigenen Sammlung. */}
          {commentAt && <ReadOnlyContext.Provider value={false}><CommentsDialog threads={comments.threads} anchor={commentAt === 'all' ? null : commentAt} appraisalId={ctx.appraisalId} employeeId={employeeId} onClose={() => setCommentAt(null)} /></ReadOnlyContext.Provider>}
          <InternalNote appraisalId={ctx.appraisalId} employeeId={String(ctx.employee.id || '')} saved={!!ctx.existing} folding={phone && stepping} />
        </div>

        <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start">{result}<FlowOutline /></aside>
      </div>
      </ReadOnlyContext.Provider>

      <FormBar readOnly={readOnly ? { note: locked ? f.read.locked : f.read.note, onEdit: locked ? undefined : unlock } : undefined} dirty={dirty} saving={saving} stateText={deleted ? f.deleted.state : undefined} savedText={savedAt ? t.selfForm.savedDraft(savedAt) : undefined} onDraft={() => (ctx.existing?.status === 'completed' ? setAsk('reopen') : save('draft'))} onComplete={complete} onClose={() => leaveForm(dirty, teamHref, (h) => router.push(h))}
        extra={linked?.self ? [{ label: t.form.selfPeek.open, icon: 'panel-right', onSelect: () => setPeek(true) }] : undefined} />

      {ask === 'blocked' && <Confirm title={f.check.blockedTitle} text={f.check.blockedText(check.blockedTotal ?? 0)} note={f.check.blockedNote} okLabel={f.check.understood} cancelLabel={f.check.keep} onOk={() => setAsk(null)} onCancel={() => setAsk(null)} />}
      {ask === 'topup' && <Confirm title={f.bonusCalc.blockTitle} text={f.bonusCalc.blockText(eur(topUpOf(s.formData)))} note={f.bonusCalc.blockNote} okLabel={f.check.understood} cancelLabel={f.check.keep} onOk={() => { setAsk(null); setTopUpAsked(true); revealField(2, '[data-testid="bonus-topup-reason"]') }} onCancel={() => { setAsk(null); setTopUpAsked(true) }} />}
      {ask === 'complete' && (() => { const gaps = gapTexts(check, f.check); return <Confirm title={f.check.title(f.reviewName)} text={gaps.length ? f.check.open : undefined} items={gaps} okLabel={gaps.length ? f.check.anyway : f.complete} cancelLabel={f.check.keep} onOk={() => save('completed')} onCancel={() => setAsk(null)} /> })()}
      {ask === 'reopen' && <Confirm danger title={f.reopen.title} text={f.reopen.text} okLabel={f.reopen.ok} onOk={() => save('draft')} onCancel={() => setAsk(null)} />}
      {changeAsk && <ChangeDialog ask={changeAsk} name={who} noMail={supervisor && !changeAsk.shared && !empHasMail} gaps={gapTexts(check, f.check)} reason={note} onReason={setNote} onOk={(share) => save('completed', { reason: note.trim(), hr: false, share })} onCancel={() => setChangeAsk(null)} />}
      {reasonFor && (
        <Modal title={f.reason.title} onClose={() => setReasonFor(null)}>
          <p className="text-sm text-ink-60">{f.reason.text}</p>
          {reshareOn() && isReleased(savedDoc) && <p className="mt-2 text-sm text-ink">{t.reshare.ask.later(who)}</p>}
          <label htmlFor="change-reason" className="dlg-label mt-3">{f.reason.label}</label>
          <textarea id="change-reason" rows={3} className="dlg-input w-full" value={reason} onChange={(e) => setReason(e.target.value)} />
          <DialogButtons okLabel={f.reason.ok} okDisabled={!cleanReason(reason)} onOk={() => save(reasonFor, { reason: cleanReason(reason)!, hr: true })} onCancel={() => setReasonFor(null)} />
        </Modal>
      )}
      {conflict && <Confirm danger title={f.conflict.title} text={f.conflict.text(conflict.by, conflict.at)} okLabel={f.conflict.ok} cancelLabel={f.conflict.cancel} onOk={() => save(conflict.status, conflict.why, true)} onCancel={() => setConflict(null)} />}
      {/* Inzwischen gelöscht G2: „Erneut speichern“ ohne force und mit der schon gegebenen Begründung */}
      {deleted?.open && <DeletedDialog variant="team" hr={roles.includes('hr')} busy={saving} again={deleted.again} onRetry={() => void save(deleted.status, deleted.why)} onBack={() => setDeleted({ ...deleted, open: false })} />}
      {draftInfo && (
        <Modal title={f.draftInfo.title} onClose={() => setDraftInfo(false)}>
          <div data-testid="draft-info">
            <p className="text-sm text-ink">{f.draftInfo.review(who)}</p>
            <p className="mt-2 text-sm text-ink-60">{f.draftInfo.reviewHow}</p>
            <div className="mt-5 flex justify-end"><Button variant="primary" onClick={() => setDraftInfo(false)}>{f.draftInfo.ok}</Button></div>
          </div>
        </Modal>
      )}
      {restoreAsk && <Confirm title={f.versions.askTitle(day(restoreAsk.savedAt))} text={f.versions.askText} note={dirty ? f.versions.askUnsaved : undefined} okLabel={f.versions.ok} onOk={() => restore(restoreAsk)} onCancel={() => setRestoreAsk(null)} />}
      {ask === 'replace' && <Confirm title={r.take.replaceTitle} text={r.take.replaceText} okLabel={r.take.replaceOk} onOk={takeGoals} onCancel={() => setAsk(null)} />}
    </>
  )
}

export function ReviewFormScreen() {
  const load = useFormContext('review')
  const { user } = useAuth()
  if (load.status === 'loading') return <div aria-busy="true" className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>
  if (load.status !== 'ready') return <FormNotice kind={load.status} />
  // Besitzer Beurteilung B1: Im Namen der Führungskraft wird zusätzlich der eigene Name ersetzt (sonst wie bisher)
  const names = kiNames({ employeeName: String(load.ctx.employee.name || ''), managerName: load.ctx.managerName, onBehalf: load.ctx.onBehalf, ownName: displayNameOf(user) })
  return <KiProvider kind="review" copilot names={names}><Form key={load.stamp} ctx={load.ctx} /></KiProvider>
}
