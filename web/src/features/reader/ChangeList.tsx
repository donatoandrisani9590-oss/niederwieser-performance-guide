'use client'
// Nachträgliche Änderung (Entscheidungen vom 21.12.2026): Liste der Unterschiede zwischen zwei freigegebenen Fassungen,
// je Eintrag alt und neu. Dieselbe Liste sieht die Führungskraft vor dem Freigeben und der Mitarbeiter danach.
// Eine Auszahlung kommt darin nie vor (R3), nur was auch in der Lese-Fassung steht.
import { formTexts } from '@/content/formTexts'
import { CORE_IDS, LEAD_IDS } from '@/domain/gps'
import { gpsText } from '@/domain/gpsText'
import type { ReviewChange } from '@/domain/reviewChanges'
import { wlbAnswer, wlbQuestion } from '@/domain/wlb'
import { locale, useLang, useTexts } from '@/i18n'

export function ChangeList({ changes, testid = 'change-list' }: { changes: ReviewChange[]; testid?: string }) {
  const t = useTexts()
  const c = t.reshare, f = t.form, r = t.reader
  const labels = formTexts(useLang())
  const eur = (v: string) => (v ? `${Number(v).toLocaleString(locale())} €` : '')
  // Gespeichert ist der GPS als „3.70“; gezeigt wird er in der Schreibweise der Sprache
  const gps = (v: string) => (v && Number.isFinite(Number(v)) ? gpsText(Number(v), locale()) : v)
  const textLabel = (k: string): string => {
    if (k === 'strengths1') return labels.strengthsProfessional
    if (k === 'strengths2') return labels.strengthsPersonal
    if (k === 'development1' || k === 'development2') return r.development
    if (k === 'careerComment') return labels.comments
    if (k === 'wishesNextYear') return t.selfForm.fields.wishes
    if (k === 'feedbackManager') return t.selfForm.fields.feedbackManager
    if (k === 'feedbackQ7') return wlbQuestion(labels.feedbackQ7)
    return String((labels as unknown as Record<string, unknown>)[k] || k)
  }
  const listLabel = (k: string) => (k === 'devPlan' ? f.review.measure.title : k === 'devGoals' ? f.sections.devGoals : k === 'careerChecks' ? r.checks : k)
  const compName = (area: 'core' | 'lead', id: string) => {
    const i = (area === 'core' ? CORE_IDS : LEAD_IDS).indexOf(id as never)
    return (area === 'core' ? t.gps.coreNames : t.gps.leadNames)[i] || id
  }
  const fieldLabel = (x: ReviewChange) => (x.field ? c.fields[x.field as keyof typeof c.fields] || x.field : '')
  const row = (x: ReviewChange): { title: string; from: string; to: string } | null => {
    switch (x.area) {
      case 'goal': return { title: `${c.areas.goal} „${x.key}“ · ${fieldLabel(x)}`, from: x.from, to: x.to }
      case 'gps': return { title: c.areas.gps, from: gps(x.from), to: gps(x.to) }
      case 'core': case 'lead': return { title: `${compName(x.area, x.key)} · ${fieldLabel(x)}`, from: x.from, to: x.to }
      case 'bonus': return { title: c.areas.bonus, from: eur(x.from), to: eur(x.to) }
      case 'topUp': return { title: c.areas.topUp, from: eur(x.from), to: eur(x.to) }
      case 'topUpReason': return { title: c.areas.topUpReason, from: x.from, to: x.to }
      case 'text': return x.key === 'feedbackQ7'
        ? { title: textLabel(x.key), from: x.from ? wlbAnswer(x.from, t.gps.wlbLevels) : '', to: x.to ? wlbAnswer(x.to, t.gps.wlbLevels) : '' }
        : { title: textLabel(x.key), from: x.from, to: x.to }
      case 'list': return { title: `${listLabel(x.key)} · ${c.changedList}`, from: '', to: '' }
      case 'other': return { title: c.areas.other, from: '', to: '' }
      default: return null
    }
  }
  const rows = changes.map(row).filter((x): x is NonNullable<typeof x> => !!x)
  return (
    <ul className="divide-y divide-line text-sm" data-testid={testid}>
      {rows.map((x, i) => (
        <li key={i} className="py-2 first:pt-0 last:pb-0">
          <div className="font-medium text-ink">{x.title}</div>
          {(x.from || x.to) && (
            <div className="mt-0.5 grid gap-x-3 gap-y-0.5 sm:grid-cols-[auto_1fr]">
              <span className="text-xs text-ink-60">{c.arrow}</span><span className="whitespace-pre-wrap break-words text-ink-60 tnum" data-testid="change-from">{x.from || c.empty}</span>
              <span className="text-xs text-ink-60">{c.now}</span><span className="whitespace-pre-wrap break-words font-medium text-nw-blue tnum" data-testid="change-to">{x.to || c.empty}</span>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
