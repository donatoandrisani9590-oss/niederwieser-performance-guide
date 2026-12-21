'use client'
import { isEmail, mailName } from '@/domain/memberActions'
import { CompetencyCard, type CardRow } from './CompetencyCard'
import { FlowNumber } from '@/ui/components/FlowNumber'
import { ResultBand } from '@/ui/components/ResultBand'
import { HintToggle, LastYear, useSectionHints } from './LastYear'
import { HintBar } from './HintBar'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { User } from 'firebase/auth'
import { useAuth } from '@/features/auth/auth'
import { formTexts } from '@/content/formTexts'
import { loadSelfContext, saveSelf, selfDocState, type SelfContext } from '@/data/selfDoc'
import { deletedNoticeOn } from '@/data/deletedFlag'
import { selfCheckNeeded } from '@/domain/deletedMeanwhile'
import { DeletedDialog } from './DeletedDialog'
import { leadsTeam } from '@/data/leads'
import { useClosedYears } from '@/data/notes'
import type { DevMeasure } from '@/domain/documents'
import { isCompanyEmail } from '@/domain/roles'
import { currentCycleYear } from '@/domain/placement'
import { gpsText } from '@/domain/gpsText'
import { selfOpenSteps } from '@/domain/flowOpen'
import {
  buildSelfDoc, foreignGoals, isSelfSubmitted, nextSelfHistory, otherSelfVersions, selfMissingRequired, selfOpenPoints, selfScores, selfStateFrom, selfStateFromVersion, takeAgreedGoals, type SelfVersion,
  type CompetencyNames, type SelfRated, type SelfState,
} from '@/domain/selfDoc'
import { locale, useLang, useTexts } from '@/i18n'
import { de } from '@/i18n/de'
import { en } from '@/i18n/en'
import { it } from '@/i18n/it'
import { Button } from '@/ui/components/Button'
import { Toggle } from '@/ui/components/Field'
import { Icon } from '@/ui/components/Icon'
import { PageHeader, Pane, PaneHeader, Skeleton } from '@/ui/components/Layout'
import { DialogButtons, Modal } from '@/ui/components/Modal'
import { useUiStore } from '@/state/uiStore'
import { KiProvider, useKiForm, useKiLabels } from '@/features/ki/Ki'
import { docText } from '@/domain/kiText'
import { DocReader } from '@/features/reader/DocReader'
import type { AppraisalDoc } from '@/domain/placement'
import { isReadOnly } from '@/data/write'
import { selfLeaveSave } from '@/domain/leaveSave'
import { PdfButton, Confirm, Field, FormBar, FormNotice, GoalsEditor, WlbScale, ResultHint, FlowOutline, Section, StatusChip, leaveForm, useDirtyGuard, useFlow, useLeaveSave, usePhone, StepFlow } from './parts'

// Abschnitte mit Hinweisen aus der eigenen Selbstreflexion des Vorjahres (2 Ziele, 3 Kompetenzen, 4 Stärken, 5 Karriere, 6 Feedback)
const HINT_SECTIONS = [2, 3, 4, 5, 6]

// Selbstreflexion in „Mein Bereich“. Speichert in derselben Form wie die bisherige App (src/domain/selfDoc.ts).
// Entwürfe werden zusätzlich automatisch gespeichert; abgeschickt wird nur ausdrücklich.
const AUTOSAVE_MS = 30_000
const clock = () => new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
const day = (raw: unknown) => { const d = new Date(String(raw || '')); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }

export function SelfReflectionForm({ ctx, user, guest }: { ctx: SelfContext; user: User; guest?: boolean }) {
  const t = useTexts()
  const f = t.form, sf = t.selfForm
  const lang = useLang()
  const labels = formTexts(lang)
  const router = useRouter()
  const texts = { de, it, en }[lang]
  const names: CompetencyNames = {
    core: texts.gps.coreNames.map((name, i) => ({ name, nameIt: it.gps.coreNames[i], nameEn: en.gps.coreNames[i] })),
    lead: texts.gps.leadNames.map((name, i) => ({ name, nameIt: it.gps.leadNames[i], nameEn: en.gps.leadNames[i] })),
  }
  // Neuer Bogen: Was die App schon weiß, trägt sie ein (Name aus dem Konto, Führungskraft aus der Zielvereinbarung)
  const [s, setS] = useState<SelfState>(() => {
    const st = selfStateFrom(ctx.existing, ctx.member, names)
    if (ctx.existing) return st
    // Vereinbarte Ziele stehen gleich im Bogen; einzuschätzen bleibt nur die Erreichung
    const goals = ctx.agreed.length > 0 ? takeAgreedGoals([], ctx.agreed, false) : st.goals
    return { ...st, goals, formData: { ...st.formData, employee: st.formData.employee || (guest ? '' : String(user.displayName || '').trim()), manager: st.formData.manager || ctx.managerName || '' } }
  })
  const [docId, setDocId] = useState<string | null>(ctx.existing?.id || null)
  const [status, setStatus] = useState<string | undefined>(ctx.existing?.status as string | undefined)
  const [submittedAt, setSubmittedAt] = useState<string | null>(isSelfSubmitted(ctx.existing) ? String(ctx.existing?.submittedAt || ctx.existing?.updatedAt || '') : null)
  const [dirty, setDirty] = useState(false)
  // Frühere Fassungen: Stände, die ausdrücklich gespeichert oder abgeschickt wurden (nicht das automatische Speichern)
  const [history, setHistory] = useState<unknown>(ctx.existing?.versionHistory)
  const [restoreAsk, setRestoreAsk] = useState<SelfVersion | null>(null)
  const [saving, setSaving] = useState(false)
  const [autoAt, setAutoAt] = useState<string | null>(null)
  const [ask, setAsk] = useState<null | 'submit' | 'take' | 'noGoals'>(null)
  const [paper, setPaper] = useState(false)
  const [savedDoc, setSavedDoc] = useState<AppraisalDoc | null>(ctx.existing || null)
  const [thanks, setThanks] = useState(false)
  useDirtyGuard(dirty)

  const year = currentCycleYear()
  const owner = { mode: ctx.mode, member: ctx.member, user }
  // Abgeschlossenes Jahr: ansehen ja, ändern nein. Über den Link ohne Konto ist die Sperre nicht lesbar; dort gilt sie nicht.
  const locked = useClosedYears(guest ? undefined : user.uid).years.includes(year)
  const lockedRef = useRef(locked)
  useEffect(() => { lockedRef.current = locked })
  const submitted = submittedAt !== null
  const scores = selfScores(s)
  const change = (patch: Partial<SelfState>) => { setS((old) => ({ ...old, ...patch })); setDirty(true) }
  // Wer ein Team hat, bekommt „Mit Führungsverantwortung“ im neuen Bogen schon eingeschaltet (bleibt abschaltbar).
  // Ein gespeicherter Bogen wird nie still geändert: Dort steht nur ein Hinweis mit Knopf.
  const [leadsATeam, setLeadsATeam] = useState(false)
  const [leaderAuto, setLeaderAuto] = useState(false)
  const leaderTouched = useRef(false)
  const [leaderChosen, setLeaderChosen] = useState(false)
  const isNew = !ctx.existing
  useEffect(() => {
    if (guest) return
    let alive = true
    leadsTeam({ uid: user.uid, email: user.email }).then((yes) => {
      if (!alive || !yes) return
      setLeadsATeam(true)
      if (isNew && !leaderTouched.current) { setS((old) => ({ ...old, isLeader: true })); setLeaderAuto(true) }
    })
    return () => { alive = false }
  }, [guest, isNew, user.uid, user.email])
  const setLeader = (v: boolean) => { leaderTouched.current = true; setLeaderChosen(true); setLeaderAuto(false); change({ isLeader: v }) }
  // Kompetenz-Karte K6 (Nachbesserung, WCAG 2.4.3): „Einschalten“ im Hinweis nimmt Hinweis und Knopf weg. Danach steht der
  // Fokus auf dem Schalter, damit Tastatur und Vorlesen ihre Stelle behalten. Nur der Fokus, geschaltet wird mit setLeader.
  const leaderBlock = useRef<HTMLDivElement>(null)
  const leaderOnFromHint = () => { setLeader(true); requestAnimationFrame(() => leaderBlock.current?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus()) }
  const fd = (patch: Partial<SelfState['formData']>) => change({ formData: { ...s.formData, ...patch } })
  const rate = (key: 'core' | 'lead', i: number, patch: Partial<SelfRated>) => change({ [key]: s[key].map((c, k) => (k === i ? { ...c, ...patch } : c)) } as Partial<SelfState>)
  const measure = (i: number, patch: Partial<DevMeasure>) => change({ devPlan: s.devPlan.map((d, k) => (k === i ? { ...d, ...patch } : d)) })
  const toast = (msg: string, kind: 'success' | 'error' = 'success') => useUiStore.getState().showToast(msg, kind)

  // Inzwischen gelöscht G3: Die Selbstreflexion war beim Speichern nicht mehr da (nichts gespeichert, nichts angelegt).
  // variant 'replaced': für das Jahr gibt es inzwischen eine andere. status: der Weg, den „Erneut speichern“ wiederholt.
  // Der Stand bleibt für die Fußleiste, bis wieder gespeichert ist; open zeigt den Hinweis (nie aus dem Zeitgeber).
  // again (Nachbesserung nach der Gesamtprüfung): „Erneut speichern“ aus dem offenen Hinweis ging wieder nicht durch.
  const [deleted, setDeleted] = useState<{ variant: 'self' | 'replaced'; status: 'draft' | 'completed'; open: boolean; again?: boolean } | null>(null)
  // Inzwischen gelöscht G3 (Nachbesserung): Läuft gerade das automatische Speichern, bleibt ein offener Hinweis bedienbar.
  // Sonst wären „Zurück zum Bogen“ und „Drucken“ alle 30 s kurz gesperrt, und der Fokus fiele aus dem Hinweis.
  const [autoRun, setAutoRun] = useState(false)
  // Immer den neuesten Stand speichern, auch aus dem Zeitgeber heraus
  const latest = useRef({ s, docId, dirty, saving, submitted, history, deleted })
  useEffect(() => { latest.current = { s, docId, dirty, saving, submitted, history, deleted } })

  async function write(next: 'draft' | 'completed', auto = false): Promise<boolean> {
    if (lockedRef.current) { if (!auto) toast(f.locked.blocked(year), 'error'); return false }
    const cur = latest.current
    if (cur.saving) return false
    setSaving(true); setAutoRun(auto); latest.current.saving = true
    try {
      const data = buildSelfDoc(owner, cur.s, next, ctx.existing?.period)
      if (auto) data.isAutoSave = true
      else data.versionHistory = nextSelfHistory(cur.history, ctx.existing, data)
      const id = await saveSelf(cur.docId, data)
      setDocId(id); setStatus(next); setDirty(false); setSavedDoc({ ...(data as Record<string, unknown>), id } as AppraisalDoc)
      // Inzwischen gelöscht G3: gespeichert (auch automatisch, z. B. nach dem Zurückholen). Die Unterlage ist da, Hinweis und
      // Stand „gelöscht“ sind erledigt. Nachbesserung nach der Gesamtprüfung: Vorher blieben sie stehen, wenn der Hinweis
      // zum Abschicken gehörte, und meldeten „gelöscht, nichts gespeichert“ bei vorhandener Unterlage. Jetzt immer abräumen.
      // War der Hinweis zum Abschicken offen, kommt statt seiner die bekannte Frage „Selbstreflexion abschicken?“, damit die
      // gewollte Abgabe nicht still liegen bleibt. Kein Dialog aus dem Tippen: Es war schon einer offen.
      const wanted = latest.current.deleted
      setDeleted(null); latest.current.deleted = null
      if (auto && wanted?.status === 'completed' && wanted.open) setAsk('submit')
      if (!auto) setHistory(data.versionHistory)
      if (next === 'completed') setSubmittedAt(String(data.submittedAt))
      return true
    } catch (err) {
      const code = (err as { code?: string }).code
      // Inzwischen gelöscht G3: Schlägt das Schreiben einer vorhandenen Selbstreflexion so fehl, beim Server nachsehen (nur
      // lesen). Gelöscht: Hinweis statt Meldung; aus dem automatischen Speichern einmal eine Meldung, nie ein Dialog, danach
      // still (der Zeitgeber läuft unverändert weiter). saving bleibt bis finally gesetzt. Angelegt wird nie etwas.
      // Nachbesserung nach der Gesamtprüfung: Die Bedingung (Schalter, Kennung, Code) ist rein und getestet (selfCheckNeeded).
      const probe = { on: deletedNoticeOn(), docId: cur.docId, code }
      if (selfCheckNeeded(probe)) {
        if (auto && latest.current.deleted) return false
        const verdict = await selfDocState(probe.docId, { ctx, user })
        if (verdict === 'gone' || verdict === 'replaced') {
          const first = !latest.current.deleted
          const found = { variant: verdict === 'gone' ? 'self' : 'replaced', status: next, open: !auto, again: !auto && !!latest.current.deleted?.open } as const
          setDeleted(found); latest.current.deleted = found
          // Nachbesserung nach der Gesamtprüfung: Die Meldung führt mit „Was kann ich tun?“ zum Hinweis mit dem Weg. Den öffnet
          // nur die Person selbst (kein Dialog aus dem Zeitgeber); mit Knopf steht die Meldung 8 s.
          if (auto && first) useUiStore.getState().showToast(f.deleted.autoToast, 'error', { label: f.deleted.what, run: () => setDeleted((d) => (d ? { ...d, open: true } : d)) })
          return false
        }
        // vorhanden (z. B. ohne Rechte): kein „Inzwischen gelöscht“ mehr, die bisherige Meldung stimmt dann
        if (verdict === 'there') { setDeleted(null); latest.current.deleted = null }
      }
      // Andere Fälle: Hinweis zu, damit die Meldung zu sehen ist; der Stand in der Fußleiste bleibt (wie in G2)
      setDeleted((d) => (d ? { ...d, open: false } : d))
      toast(auto ? sf.autoFailed : code === 'permission-denied' ? f.denied : code === 'unavailable' || (typeof navigator !== 'undefined' && navigator.onLine === false) ? f.offline : f.notSaved, 'error')
      return false
    } finally { setSaving(false); latest.current.saving = false }
  }

  // Automatisch speichern: nur Entwürfe, nie eine abgeschickte Selbstreflexion
  useEffect(() => {
    const timer = setInterval(() => {
      const cur = latest.current
      if (cur.dirty && !cur.saving && !cur.submitted) write('draft', true).then((ok) => { if (ok) setAutoAt(clock()) })
    }, AUTOSAVE_MS)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- der Zeitgeber liest den Stand über latest
  }, [])

  const [draftInfo, setDraftInfo] = useState(false)
  // PDF nach dem Tippen (Entscheidung vom 20.12.2026): erst als Entwurf speichern, dann das PDF. Nur für Entwürfe; eine
  // abgeschickte Selbstreflexion wird so nie zum Entwurf zurückgestuft (wie beim automatischen Speichern).
  const pdfSave = async () => {
    if (!(await write('draft'))) return false
    toast(sf.savedDraft(clock()))
    return true
  }
  // leaving (U19): nur Anzeige, beim Verlassen entfällt das Fenster „Als Entwurf gespeichert“; gespeichert wird dasselbe
  const saveDraft = async (view: { leaving?: boolean } = {}) => {
    if (!(await write('draft'))) return false
    toast(sf.savedDraft(clock()))
    if (!view.leaving) setDraftInfo(true)
    return true
  }
  // „Speichern und schließen“ in der Rückfrage der Hülle (U19): nicht über den Link, nicht nach dem Abschicken, nicht im
  // gesperrten Jahr, keine Leseprobe. Läuft gerade das automatische Speichern, wird gewartet, bis es fertig und sein
  // Stand übernommen ist (sonst würde write ohne die neue Kennung eine zweite Unterlage anlegen); dann write('draft').
  // Das Warten übernimmt useLeaveSave (N2a). Bei Zeitablauf liefert es 'timeout'; die Meldung zeigt die Hülle, aber nur,
  // solange die Rückfrage noch auf diesen Lauf wartet und der Bogen offen ist (N3).
  const leave = useRef({ saving, saveDraft })
  useEffect(() => { leave.current = { saving, saveDraft } })
  useLeaveSave(selfLeaveSave({ guest: !!guest, submitted, locked, readOnly: isReadOnly() }),
    () => latest.current.saving || leave.current.saving, () => leave.current.saveDraft({ leaving: true }))
  // Stand des offenen Bogens für den KI-Assistenten, in derselben Form wie gespeicherte Unterlagen (ohne Bonus, Adressen
  // und Kennungen). Er geht nur mit einer eigenen Frage hinaus und nur, solange der Schalter im Fenster an ist.
  const kiLabels = useKiLabels()
  useKiForm(() => {
    const map = (list: SelfRated[], key: 'rating' | 'comment') => Object.fromEntries(list.map((c) => [c.id, c[key]]))
    return docText({ id: '', type: 'self_assessment', status: submitted ? 'completed' : 'draft', period: year, goals: s.noGoals ? [] : s.goals, formData: { ...s.formData }, devPlan: s.devPlan,
      selfCoreScores: map(s.core, 'rating'), selfCoreComments: map(s.core, 'comment'), ...(s.isLeader ? { selfLeaderScores: map(s.lead, 'rating'), selfLeaderComments: map(s.lead, 'comment') } : {}) } as unknown as AppraisalDoc, kiLabels)
  }, false, '', year)
  const flow = useFlow()
  // Pflichtangaben (Name; ohne Mitarbeiter-Eintrag die Adresse der Führungskraft): eine Prüfung für das Abschicken und
  // die Markierung „noch offen“ am Abschnitt Angaben (N2b)
  const required = selfMissingRequired(s.formData, ctx.mode === 'standalone')
  const trySubmit = () => {
    // Fehlt eine Pflichtangabe, springt der geführte Ablauf zum ersten Schritt: dort steht das Feld
    const back = () => { if (flow.stepping && flow.current !== 1) flow.go(1) }
    if (required) { back(); return toast(required === 'name' ? sf.nameMissing : sf.managerMissing, 'error') }
    setAsk('submit')
  }
  const submit = async () => {
    setAsk(null)
    if (!(await write('completed'))) return
    const mail = String(s.formData.managerEmail || '').trim().toLowerCase()
    toast(ctx.mode === 'standalone' && mail ? sf.sentTo(mail) : sf.sent)
    if (guest) setThanks(true); else router.push('/ich')
  }
  // Frühere Fassung zurückholen: erst in den Bogen; übernommen wird sie mit dem nächsten Speichern oder Abschicken
  const versions = otherSelfVersions(history, buildSelfDoc(owner, s, 'draft', ctx.existing?.period))
  const restore = (v: SelfVersion) => {
    setRestoreAsk(null)
    change(selfStateFromVersion(v, ctx.member, names))
    toast(f.versions.loaded(day(v.savedAt)))
  }
  const take = (keepOwn: boolean) => {
    setAsk(null)
    change({ noGoals: false, goals: takeAgreedGoals(s.noGoals ? [] : s.goals, ctx.agreed, keepOwn) })
    toast(sf.take.toast(ctx.agreed.length))
  }
  const foreign = foreignGoals(s.noGoals ? [] : s.goals, ctx.agreed)
  // Der Hinweis „Ziele übernehmen“ erscheint nur, solange vereinbarte Ziele im Bogen fehlen
  const low = (v: unknown) => String(v || '').trim().toLowerCase()
  const inForm = new Set((s.noGoals ? [] : s.goals).map((g) => low(g.name)))
  const agreedMissing = ctx.agreed.some((g) => !inForm.has(low(g.name)))
  const open = selfOpenPoints(s)
  // Vorbelegte Ziele, bei denen noch keine Erreichung eingetragen ist, zählen als offen (sonst ginge 0 % unbemerkt mit)
  const named = s.goals.filter((g) => String(g.name || '').trim())
  const goalsUnrated = !s.noGoals && named.length > 0 && named.every((g) => !(Number(g.achievement) > 0))
  // Ergebnis: erst zeigen, wenn ein Ziel oder eine Kompetenz eingeschätzt ist (vorher wäre es der Rechenwert leerer Felder)
  const rated = named.some((g) => Number(g.achievement) > 0) || [...s.core, ...(s.isLeader ? s.lead : [])].some((c) => Number(c.rating) !== 3 || String(c.comment || '').trim() !== '')
  const phone = usePhone()
  // Am Handy im geführten Ablauf steht das Ergebnis erst am Ende, nicht unter jedem Schritt
  const resultAway = phone && flow.stepping && !flow.last
  // U16: Markierung „noch offen“ je Abschnitt, nur aus den Prüfungen oben und den Pflichtangaben wie in trySubmit
  const openSteps = selfOpenSteps(open, { aboutMissing: required !== null, goalsUnrated })
  // UX U15: dieselben Sätze wie im Dialog beim Abschicken, je Abschnitt. Nach dem Abschicken stehen sie nicht mehr da.
  const gapLine = (...parts: (string | false)[]) => { const has = parts.filter(Boolean); return has.length ? `${sf.check.empty} ${has.join(', ')}` : null }
  const openGaps = [
    required === null ? null : required === 'name' ? sf.nameMissing : sf.managerMissing,
    gapLine((open.goals || goalsUnrated) && (goalsUnrated && !open.goals ? f.achievement : sf.check.goals)),
    gapLine(open.noComment > 0 && sf.check.noComment(open.noComment, s.core.length)),
    gapLine(open.strengths && sf.check.strengths, open.development && sf.check.development, open.measures && sf.check.measures),
    gapLine(open.wishes && sf.check.wishes),
    gapLine(open.feedback && sf.check.feedback),
  ]
  const openList = [(open.goals || goalsUnrated) && sf.check.goals, open.noComment > 0 && sf.check.noComment(open.noComment, s.core.length), open.strengths && sf.check.strengths, open.development && sf.check.development,
    open.measures && sf.check.measures, open.wishes && sf.check.wishes, open.feedback && sf.check.feedback].filter((x): x is string => !!x)

  // Vorjahr: die eigene Selbstreflexion des Jahres davor, nur zum Nachlesen
  // Je Abschnitt ein- und ausblendbar, beim Öffnen aus (Wunsch des Auftraggebers vom 07.12.2026)
  const hints = useSectionHints(HINT_SECTIONS)
  const prevYear = String(Number(year) - 1)
  const prevDoc = ctx.previous || null
  const prevAt = (n: number) => (hints.shown('prev', n) ? prevDoc : null)
  const prevFd = ((prevDoc?.formData || {}) as Record<string, unknown>)
  const prevMap = (v: unknown) => ((v && typeof v === 'object' ? v : {}) as Record<string, unknown>)
  const prevTag = `${t.reader.kinds.self} ${prevYear}`
  const prevGoals = (Array.isArray(prevDoc?.goals) ? (prevDoc!.goals as Record<string, unknown>[]) : []).filter((g) => String(g.name || '').trim())
  const prevCareer = (Array.isArray(prevDoc?.careerChecks) ? (prevDoc!.careerChecks as unknown[]) : []).map((on, i) => (on ? labels.careerOptions[i] : '')).filter(Boolean)
  // Was es je Abschnitt aus dem Vorjahr zu zeigen gibt: Nur dort erscheint ein Knopf, nur diese zählen für den Schalter oben
  const textOf = (v: unknown) => String(v ?? '').trim()
  // Kompetenz-Karte K5: An jeder Kompetenz steht immer die eigene Stufe aus dem Vorjahr; aufklappen lässt sich nur der eigene
  // Kommentar vom letzten Mal. Gelesen wird nur die eigene Selbstreflexion des Vorjahres (selfCore…/selfLeader…), nie eine
  // Beurteilung. Werte unter anderen Schlüsseln (z. B. c1 bis c5 aus dem Link der bisherigen App) zeigt der Bogen nicht.
  // Entscheidung E3: eigene Führungswerte nur, wenn das Vorjahr mit Führung ausgefüllt wurde (isManager); fehlt die Angabe in
  // einer alten Unterlage ganz, stehen die vorhandenen Werte da (leere zeigen nichts). Nur Anzeige.
  const prevLeadSelf = (d: AppraisalDoc) => (d.isManager === undefined || d.isManager === null ? true : !!d.isManager)
  const prevFor = (key: 'core' | 'lead') => (prevDoc && (key === 'core' || prevLeadSelf(prevDoc)) ? prevDoc : null)
  const prevScore = (key: 'core' | 'lead') => { const d = prevFor(key); return prevMap(key === 'core' ? d?.selfCoreScores : d?.selfLeaderScores) }
  const prevNote = (key: 'core' | 'lead') => { const d = prevFor(key); return prevMap(key === 'core' ? d?.selfCoreComments : d?.selfLeaderComments) }
  // Kennungen der Kompetenzen mit eigenem Kommentar: nur sie zählen für den Knopf im Abschnitt und den Schalter oben
  // (ein Kommentar ohne Stufe zählt auch)
  const prevKeys = (['core', 'lead'] as const).filter((k) => k === 'core' || s.isLeader)
    .flatMap((key) => s[key].filter((c) => !!textOf(prevNote(key)[c.id])).map((c) => `${key}:${c.id}`))
  const hasPrev: Record<number, boolean> = !prevDoc ? {} : {
    2: prevGoals.length > 0,
    3: prevKeys.length > 0,
    4: [prevFd.strengths1, prevFd.strengths2, prevFd.development1, prevFd.development2].some((x) => !!textOf(x)),
    5: prevCareer.length > 0 || !!textOf(prevFd.careerComment) || !!textOf(prevFd.wishesNextYear),
    6: ['feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6', 'feedbackManager'].some((q) => !!textOf(prevFd[q])),
  }
  const prevSections = HINT_SECTIONS.filter((n) => hasPrev[n])
  // Kompetenz-Karte K5: in Abschnitt 3 auch „teilweise“ (nur ein Teil der Kommentare aufgeklappt); ein Klick setzt den ganzen Abschnitt
  const hintIds: Partial<Record<number, string[]>> = { 3: prevKeys }
  const tools = (n: number, where: string) => (hasPrev[n] ? <HintToggle kind="prev" on={hints.state('prev', n, hintIds[n])} onChange={(v) => hints.set('prev', n, v)} label={f.lastYear.section(prevYear)} where={where} title={f.lastYear.here} /> : undefined)
  // Kompetenz-Karte K5: dieselbe Karte wie in der Beurteilung, aber nur mit dem Eigenen: Stufe und Kommentar aus der eigenen
  // Selbstreflexion des Vorjahres. Keine Selbsteinschätzung, keine Abweichung, kein Vermerk, kein „Kommentieren“. Das Feld
  // „Kommentar“ bleibt das Eingabefeld der Person. Nur Anzeige, nichts wird gespeichert.
  const competencies = (key: 'core' | 'lead', display: string[]) => (
    <ol className="grid gap-3" data-testid={`self-${key}`}>
      {s[key].map((c, i) => {
        const id = `${key}:${c.id}`, name = display[i] || c.name
        const last = Number(prevScore(key)[c.id]) || 0
        const note = textOf(prevNote(key)[c.id])
        const rows: CardRow[] = !note ? [] : [{ kind: 'prev', label: f.compCard.rowPrevSelf, open: hints.item('prev', 3, id), onToggle: () => hints.toggleItem('prev', 3, id, prevKeys),
          children: <LastYear label={last ? `${prevTag}: ${f.lastYear.level(last)}` : prevTag} text={note} testid="last-comp" /> }]
        return (
          <CompetencyCard key={c.id} group={key} compId={c.id} name={name} anchors={labels.anchors[c.id as keyof typeof labels.anchors]}
            value={c.rating} onChange={(n) => rate(key, i, { rating: n })} pickerLabel={sf.fields.rating(name)}
            last={last} lastLabel={f.compCard.lastSelf} rows={rows}
            field={<Field foldable className="mt-1" label={sf.fields.comment} optional={f.fields.optional} rows={2} value={c.comment || ''} onChange={(v) => rate(key, i, { comment: v })} />} />
        )
      })}
    </ol>
  )

  // Über den Link, nach dem Abschicken: Dank und der Weg zurück in den Bogen
  if (guest && thanks) {
    return (
      <Pane>
        <div className="p-6 text-center" data-testid="self-thanks">
          <Icon name="check-circle" size={28} className="mx-auto text-ok" />
          <h1 className="mt-2 text-xl font-semibold text-nw-blue">{sf.thanksTitle}</h1>
          <p className="mx-auto mt-1 max-w-[52ch] text-sm text-ink-60">{sf.thanksText}</p>
          <div className="mt-4"><Button onClick={() => setThanks(false)}>{sf.edit}</Button></div>
        </div>
      </Pane>
    )
  }

  const noGoalsToggle = <Toggle checked={s.noGoals} onChange={(v) => (v && s.goals.some((g) => String(g.name || '').trim() || Number(g.achievement) > 0) ? setAsk('noGoals') : change(v ? { noGoals: true, goals: [] } : { noGoals: false, goals: [{ id: Date.now(), name: '', weight: 60, achievement: 0 }, { id: Date.now() + 1, name: '', weight: 40, achievement: 0 }] }))} label={sf.noGoals} />

  // Wer bekommt die Selbstreflexion: die Führungskraft des Eintrags und alle, mit denen der Eintrag geteilt ist
  const ownerMail = String(ctx.member?.ownerEmail || '').trim() || String(ctx.managerName || '').trim()
  const typedMail = String(s.formData.managerEmail || '').trim().toLowerCase()
  const mainReceiver = ctx.mode === 'standalone' ? (isCompanyEmail(typedMail) ? typedMail : sf.who.typed) : ownerMail || sf.who.generic
  const otherReceivers = (Array.isArray(ctx.member?.sharedWith) ? (ctx.member!.sharedWith as unknown[]) : []).map(String).filter((x) => x && x.toLowerCase() !== ownerMail.toLowerCase())
  // Anzeige: Namen statt Adressen (die Adresse bleibt als Tooltip am Absatz)
  const shown = (x: string) => (isEmail(x) ? mailName(x) : x)
  const receivers = sf.who.to(shown(mainReceiver), otherReceivers.map(shown))
  const receiverMails = [mainReceiver, ...otherReceivers].filter(isEmail).join(', ')
  const whoRule = `${submitted ? sf.who.sentRule : `${sf.who.draftRule} ${sf.who.draftSeen}`} ${sf.who.hr}`

  if (paper && savedDoc) return <DocReader doc={savedDoc} kind="self" year={year} title={sf.title(year)} onBack={() => setPaper(false)} />

  return (
    <>
      <PageHeader title={sf.title(year)} meta={<span className="max-sm:hidden">{sf.lead}</span>} actions={<><PdfButton saved={!!savedDoc} dirty={dirty} onOpen={() => setPaper(true)} onSave={submitted ? undefined : pdfSave} /><StatusChip status={status} /></>} />
      {locked && <div role="status" data-testid="year-locked" className="mb-4 flex items-start gap-2 rounded-lg border border-warn/30 bg-white px-3 py-2.5 text-sm text-ink"><Icon name="lock" size={16} className="mt-0.5 shrink-0" /><span><span className="font-semibold">{f.locked.title(year)}.</span> {f.locked.text}</span></div>}
      <div data-testid="self-who" className={`no-print mb-5 rounded-card border px-4 py-3.5 text-sm ${submitted ? 'border-nw-blue-25 bg-nw-blue-06' : 'border-line bg-white shadow-card'}`}>
        {/* Nach dem Abschicken ein Kasten statt zwei fast gleicher (Rollen-Durchgang M2, 21.12.2026) */}
        <div role={submitted ? 'status' : undefined} data-testid={submitted ? 'self-submitted' : undefined} className="flex items-center gap-2 font-semibold text-nw-blue"><Icon name={submitted ? 'check-circle' : 'pencil'} size={16} />{submitted ? sf.who.sentTitle(day(submittedAt)) : sf.who.draftTitle}</div>
        <p className="mt-1.5 text-ink" data-testid="self-receivers" title={receiverMails || undefined}>{receivers}</p>
        <p className="mt-1 hidden text-ink-60 sm:block">{whoRule}</p>
        <details className="mt-1 text-ink-60 sm:hidden"><summary className="cursor-pointer text-sm font-medium text-nw-blue">{sf.who.more}</summary><p className="mt-1">{whoRule}</p></details>
      </div>

      {/* UX U14: dieselbe Leiste wie in der Beurteilung */}
      <HintBar switches={prevSections.length > 0 ? [{ key: 'prev', label: f.lastYear.toggle(prevYear), state: hints.overall('prev', prevSections, hintIds), onChange: (v) => hints.setAll('prev', v) }] : []} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          {/* „noch offen“ nur, solange sich der Bogen bearbeiten lässt (N2b): nicht im gesperrten Jahr, nicht in der Leseprobe.
              Eine abgeschickte Selbstreflexion lässt sich ändern und erneut abschicken, dort bleibt die Markierung. */}
          <StepFlow steps={[sf.sections.about, sf.sections.goals, sf.sections.comps, sf.sections.strengths, sf.sections.career, sf.sections.feedback]} open={locked || isReadOnly() ? undefined : openSteps} gaps={locked || isReadOnly() || submitted ? undefined : openGaps}>
          <Section n={1} title={sf.sections.about} testid="sec-about">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label={f.fields.employee} value={s.formData.employee} onChange={(v) => fd({ employee: v })} />
              <Field label={f.fields.position} value={s.formData.position} onChange={(v) => fd({ position: v })} />
              <Field label={f.fields.manager} value={s.formData.manager} onChange={(v) => fd({ manager: v })} />
              <Field label={f.fields.date} type="date" value={s.formData.date} onChange={(v) => fd({ date: v })} />
              {ctx.mode === 'standalone' && (
                <div className="md:col-span-2">
                  <Field label={sf.managerEmail} value={s.formData.managerEmail || ''} onChange={(v) => fd({ managerEmail: v })} />
                  <p className="mt-1 text-xs text-ink-60">{sf.managerEmailHint}</p>
                </div>
              )}
            </div>
          </Section>

          <Section n={2} title={sf.sections.goals} hint={sf.hints.goals} testid="sec-goals" tools={tools(2, sf.sections.goals)}>
            {ctx.agreed.length > 0 && agreedMissing && (
              <div data-testid="take-goals" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-nw-blue-25 bg-nw-blue-06 px-3 py-2.5">
                <span className="text-sm text-ink">{sf.take.has(ctx.agreed.length)}</span>
                <Button size="sm" onClick={() => (foreign.length > 0 ? setAsk('take') : take(false))}>{sf.take.button}</Button>
              </div>
            )}
            {ctx.agreed.length === 0 && <div className="mb-4">{noGoalsToggle}</div>}
            {prevAt(2) && prevGoals.length > 0 && (
              <div className="no-print mb-3"><LastYear label={`${prevTag}: ${f.selfPeek.goals}`} testid="last-goals">
                <ul className="mt-1 grid gap-1 text-ink">{prevGoals.map((g, i) => <li key={i}><span className="font-medium">{String(g.name)}</span><span className="text-ink-60 tnum"> · {f.selfPeek.achieved} {Number(g.achievement) || 0} %</span></li>)}</ul>
              </LastYear></div>
            )}
            {!s.noGoals && <GoalsEditor goals={s.goals} onChange={(goals) => change({ goals })} withAchievement />}
            {/* UX U10: Gibt es vereinbarte Ziele, steht der Sonderfall leise unter der Liste statt direkt unter „enthält 2 Ziele“ */}
            {ctx.agreed.length > 0 && <div className={`text-ink-60 ${s.noGoals ? '' : 'mt-4 border-t border-line-2 pt-3'}`}>{noGoalsToggle}</div>}
          </Section>

          <Section n={3} title={sf.sections.comps} hint={sf.hints.comps} testid="sec-comps" tools={tools(3, sf.sections.comps)}>
            {/* Kompetenz-Karte K6 (UX U11): Führungsverantwortung mit Hinweisen am Anfang des Abschnitts. Die Führungskompetenzen
                kommen beim Einschalten unter den Kernkompetenzen dazu, darüber verschiebt sich nichts. */}
            <div ref={leaderBlock} className="mb-5 border-b border-line-2 pb-4" data-testid="leader-block">
              <Toggle checked={s.isLeader} onChange={setLeader} label={t.gps.leader} />
              {leaderAuto && s.isLeader && <p className="mt-1 text-xs text-ink-60" data-testid="leader-auto">{t.gps.leaderAutoSelf}</p>}
              {/* Kompetenz-Karte, Feinschliff: Das Symbol hängt am Text (steht nie allein in einer Zeile), nur der Knopf bricht um
                  und steht dann unter dem Text */}
              {leadsATeam && !s.isLeader && !leaderChosen && !submitted && <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 pl-6 text-sm text-ink" data-testid="leader-off"><span className="relative min-w-0"><Icon name="info" size={16} className="absolute -left-6 top-px text-nw-blue" />{t.gps.leaderOffSelf}</span><Button size="sm" onClick={leaderOnFromHint}>{t.gps.leaderOn}</Button></p>}
            </div>
            {/* Kompetenz-Karte, Feinschliff: Gruppen als leise Zwischenzeile (Versalien, NW-Blau), der Name in der Karte führt */}
            <h3 className="mb-3 text-2xs font-semibold uppercase tracking-[.07em] text-nw-blue">{t.gps.core}</h3>
            {competencies('core', t.gps.coreNames)}
            {s.isLeader && <div className="mt-6"><h3 className="mb-3 text-2xs font-semibold uppercase tracking-[.07em] text-nw-blue">{t.gps.lead2}</h3>{competencies('lead', t.gps.leadNames)}</div>}
          </Section>

          <Section n={4} title={sf.sections.strengths} testid="sec-strengths" tools={tools(4, sf.sections.strengths)}>
            <div className="grid gap-3">
              {/* UX U13: überall Beschriftung, Vorjahr, Feld (wie in der Beurteilung) */}
              <Field label={labels.strengthsProfessional} rows={3} value={s.formData.strengths1} onChange={(v) => fd({ strengths1: v })} hints={prevAt(4) && <LastYear label={prevTag} text={prevFd.strengths1} />} />
              <Field label={labels.strengthsPersonal} rows={3} value={s.formData.strengths2} onChange={(v) => fd({ strengths2: v })} hints={prevAt(4) && <LastYear label={prevTag} text={prevFd.strengths2} />} />
              {(ctx.devGoals || []).length > 0 && (
                <LastYear icon="file-text" label={f.lastYear.devGoals(year)} testid="agreed-dev" print>
                  <ul className="mt-1 grid gap-1 text-ink">{(ctx.devGoals || []).map((d, i) => <li key={i}><span className="font-medium">{d.name}</span>{d.target && <span className="text-ink-60"> · {d.target}</span>}</li>)}</ul>
                </LastYear>
              )}
              <Field label={sf.fields.development1} rows={2} value={s.formData.development1} onChange={(v) => fd({ development1: v })} hints={prevAt(4) && <LastYear label={prevTag} text={[String(prevFd.development1 || '').trim(), String(prevFd.development2 || '').trim()].filter(Boolean).join('\n')} />} />
              <Field label={sf.fields.development2} rows={2} value={s.formData.development2} onChange={(v) => fd({ development2: v })} />
            </div>
            <h3 className="mb-3 mt-5 text-sm font-semibold text-nw-blue">{f.review.measure.title}</h3>
            <ol className="space-y-3" data-testid="measures">
              {s.devPlan.map((d, i) => (
                <li key={d.id} className="rounded-lg border border-line p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="eyebrow">{f.review.measure.n(i + 1)}</span>
                    <Button variant="ghost" size="sm" icon="trash" iconOnly aria-label={f.review.measure.remove(i + 1)} title={f.review.measure.remove(i + 1)} onClick={() => change({ devPlan: s.devPlan.filter((_, k) => k !== i) })} />
                  </div>
                  <div className="grid gap-3 md:grid-cols-[minmax(0,320px)_170px_minmax(0,1fr)]">
                    <Field line="ki" context={f.review.measure.n(i + 1)} className="col-span-full" label={f.review.measure.measure} value={d.measure || ''} onChange={(v) => measure(i, { measure: v })} />
                    <Field label={f.review.measure.responsible} value={d.responsible || ''} onChange={(v) => measure(i, { responsible: v })} />
                    <Field label={f.review.measure.deadline} type="date" value={d.deadline || ''} onChange={(v) => measure(i, { deadline: v })} />
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-3"><Button icon="plus" onClick={() => change({ devPlan: [...s.devPlan, { id: Date.now(), measure: '', responsible: '', deadline: '' }] })}>{f.review.measure.add}</Button></div>
          </Section>

          <Section n={5} title={sf.sections.career} hint={sf.hints.career} testid="sec-career" tools={tools(5, sf.sections.career)}>
            <ul className="grid gap-2 sm:grid-cols-2">
              {labels.careerOptions.map((label, i) => (
                <li key={label}>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-sm text-ink transition-colors duration-150 hover:border-nw-blue-25">
                    <input type="checkbox" className="h-4 w-4 accent-[#232f89]" checked={!!s.careerChecks[i]} onChange={(e) => change({ careerChecks: Array.from({ length: Math.max(s.careerChecks.length, i + 1) }, (_, k) => (k === i ? e.target.checked : !!s.careerChecks[k])) })} />
                    {label}
                  </label>
                </li>
              ))}
            </ul>
            {prevAt(5) && prevCareer.length > 0 && (
              <LastYear label={`${prevTag}: ${f.lastYear.career}`} testid="last-career-checks">
                <ul className="mt-1 grid gap-1 text-ink">{prevCareer.map((c) => <li key={c}>{c}</li>)}</ul>
              </LastYear>
            )}
            <Field className="mt-3" label={labels.comments} rows={2} value={s.formData.careerComment} onChange={(v) => fd({ careerComment: v })} hints={prevAt(5) && <LastYear label={prevTag} text={prevFd.careerComment} testid="last-career" />} />
            <Field className="mt-3" label={sf.fields.wishes} rows={3} value={s.formData.wishesNextYear} onChange={(v) => fd({ wishesNextYear: v })} hints={prevAt(5) && <LastYear label={prevTag} text={prevFd.wishesNextYear} />} />
          </Section>

          <Section n={6} title={sf.sections.feedback} hint={labels.feedbackIntro} testid="sec-feedback" tools={tools(6, sf.sections.feedback)}>
            <div className="grid gap-3">
              {(['feedbackQ1', 'feedbackQ2', 'feedbackQ3', 'feedbackQ4', 'feedbackQ5', 'feedbackQ6'] as const).map((q) => (
                <Field key={q} label={labels[q]} rows={2} value={String(s.formData[q] ?? '')} onChange={(v) => fd({ [q]: v })} hints={prevAt(6) && <LastYear label={prevTag} text={prevFd[q]} testid="last-feedback" />} />
              ))}
              <div>
                <WlbScale label={labels.feedbackQ7} value={Number(s.formData.feedbackQ7) || 0} onChange={(n) => fd({ feedbackQ7: n })} />
              </div>
              <Field label={sf.fields.feedbackManager} rows={3} value={s.formData.feedbackManager} onChange={(v) => fd({ feedbackManager: v })} hints={prevAt(6) && <LastYear label={prevTag} text={prevFd.feedbackManager} testid="last-feedback" />} />
            </div>
          </Section>
          </StepFlow>
        </div>

        <aside className={`lg:sticky lg:top-6 lg:self-start ${resultAway ? 'hidden print:block' : ''}`} data-testid="self-result">
          <Pane>
            <PaneHeader title={f.review.sections.result} />
            <div className="p-4" aria-live="polite">
              <div className="text-center">
                <div className="eyebrow">GPS</div>
                <div className="mt-1 text-[44px] font-semibold leading-none tracking-[-.02em] tnum text-nw-blue">{rated ? <FlowNumber value={scores.gps} testid="self-gps" /> : <span data-testid="self-gps-empty" aria-label={f.flow.resultEmpty}>–</span>}</div>
                {/* Einordnung des GPS nach der verbindlichen Note in die fünf Ergebnis-Bänder (wie in Wissen › Die fünf Stufen, U32); nur Anzeige */}
                {rated && <ResultBand gps={scores.gps} testid="self-gps-band" className="mt-2" />}
              </div>
              {rated && (
                <dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
                  <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.gps.was}</dt><dd className="font-semibold tnum text-ink"><FlowNumber value={scores.was} /></dd></div>
                  <div className="flex items-baseline justify-between gap-3"><dt className="text-ink-60">{t.gps.wie}</dt><dd className="font-semibold tnum text-ink"><FlowNumber value={scores.wieCore} /></dd></div>
                </dl>
              )}
              <ResultHint empty={!rated} />
              <Link href="/wissen/gps" className="mt-2 inline-flex min-h-6 items-center gap-1 rounded-sm text-sm font-medium text-nw-blue underline-offset-2 hover:underline max-sm:min-h-11">{t.knowledge.gps.title}<Icon name="arrow-right" size={14} /></Link>
              {versions.length > 0 && (
                <details className="mt-3 border-t border-line pt-3 text-xs text-ink-60" data-testid="self-versions">
                  <summary className="cursor-pointer">{f.versions.title(versions.length)}</summary>
                  <p className="mt-2">{f.versions.selfHint}</p>
                  <ol className="mt-2 space-y-1.5">
                    {versions.map((v) => (
                      <li key={v.savedAt} data-testid="version-row" className="flex items-center justify-between gap-2">
                        <span className="tnum text-ink">{f.versions.selfRow(day(v.savedAt), v.savedStatus === 'completed', gpsText(v.finalGPS, locale()))}</span>
                        {!locked && <button type="button" data-testid="version-restore" onClick={() => setRestoreAsk(v)} className="inline-flex min-h-6 items-center rounded-sm text-xs font-medium text-nw-blue underline-offset-2 hover:underline max-sm:min-h-11">{f.versions.restore}</button>}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
          </Pane>
          <FlowOutline />
        </aside>
      </div>

      <FormBar dirty={dirty} saving={saving} stateId="self-state" stateText={deleted ? f.deleted.state : dirty ? f.unsaved : autoAt ? sf.autosaved(autoAt) : ''} completeLabel={submitted ? sf.resubmit : sf.submit}
        onDraft={submitted ? undefined : () => { void saveDraft() }} onComplete={trySubmit} onClose={guest ? undefined : () => leaveForm(dirty, '/ich', (h) => router.push(h))} />

      {draftInfo && (
        <Modal title={f.draftInfo.title} onClose={() => setDraftInfo(false)}>
          <div data-testid="draft-info">
            <p className="text-sm text-ink">{f.draftInfo.self}</p>
            <p className="mt-2 text-sm text-ink-60">{f.draftInfo.selfHow}</p>
            <p className="mt-2 text-sm text-ink-60">{receivers}</p>
            <div className="mt-5 flex justify-end"><Button variant="primary" onClick={() => setDraftInfo(false)}>{f.draftInfo.ok}</Button></div>
          </div>
        </Modal>
      )}
      {ask === 'submit' && <Confirm title={sf.check.title} text={openList.length ? sf.check.empty : sf.check.visible} items={openList} note={receivers} okLabel={sf.check.ok} cancelLabel={sf.check.keep} busy={saving} onOk={submit} onCancel={() => setAsk(null)} />}
      {restoreAsk && <Confirm title={f.versions.askTitle(day(restoreAsk.savedAt))} text={f.versions.askText} note={dirty ? f.versions.askUnsaved : undefined} okLabel={f.versions.ok} onOk={() => restore(restoreAsk)} onCancel={() => setRestoreAsk(null)} />}
      {/* Inzwischen gelöscht G3: „Erneut speichern“ wiederholt den gewählten Weg (Entwurf oder Abschicken), ohne Papierkorb-Link;
          gesperrt nur, solange ausdrücklich gespeichert wird, nicht während des automatischen Speicherns */}
      {deleted?.open && <DeletedDialog variant={deleted.variant} hr={false} busy={saving && !autoRun} again={deleted.again} onRetry={() => (deleted.status === 'completed' ? void submit() : void saveDraft())} onBack={() => setDeleted({ ...deleted, open: false })} />}
      {ask === 'noGoals' && <Confirm danger title={sf.noGoalsAsk.title} text={sf.noGoalsAsk.text} okLabel={sf.noGoalsAsk.ok} cancelLabel={sf.noGoalsAsk.cancel} onOk={() => { setAsk(null); change({ noGoals: true, goals: [] }) }} onCancel={() => setAsk(null)} />}
      {ask === 'take' && (
        <Modal title={sf.take.askTitle} onClose={() => setAsk(null)}>
          <p className="text-sm text-ink">{sf.take.askText(foreign.length)}</p>
          <DialogButtons okLabel={sf.take.replace} okDisabled={false} onOk={() => take(false)} onCancel={() => setAsk(null)} extra={<Button onClick={() => take(true)}>{sf.take.add}</Button>} />
        </Modal>
      )}
    </>
  )
}

export function SelfFormScreen() {
  const { user } = useAuth()
  const [state, setState] = useState<{ uid: string; ctx: SelfContext | null; error: boolean; stamp: number }>({ uid: '', ctx: null, error: false, stamp: 0 })
  useEffect(() => {
    if (!user) return
    let alive = true
    loadSelfContext(user).then((ctx) => { if (alive) setState({ uid: user.uid, ctx, error: false, stamp: Date.now() }) }).catch(() => { if (alive) setState({ uid: user.uid, ctx: null, error: true, stamp: 0 }) })
    // Beim Verlassen den geladenen Stand verwerfen: Die Seite bleibt im Hintergrund erhalten und würde beim
    // Zurückkommen kurz den alten Bogen zeigen, in den man schon tippen könnte.
    return () => { alive = false; setState({ uid: '', ctx: null, error: false, stamp: 0 }) }
  }, [user])
  const mine = user && state.uid === user.uid ? state : null
  // Ohne geladenen Stand wird nichts angeboten: Ein Speichern würde sonst eine zweite Unterlage anlegen
  if (mine?.error) return <FormNotice kind="error" self />
  if (!user || !mine?.ctx) return <div aria-busy="true" className="space-y-3"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>
  return <KiProvider kind="self" names={[String(mine.ctx.member?.name || ''), user.displayName, mine.ctx.managerName]}><SelfReflectionForm key={mine.stamp} ctx={mine.ctx} user={user} /></KiProvider>
}
