'use client'
import { cellState } from '@/domain/teamView'
import type { AppraisalDoc, MemberStatus } from '@/domain/placement'
import { locale } from '@/i18n'
import type { Texts } from '@/i18n/de'
import { Chip, type Tone } from '@/ui/components/Badge'
import type { IconName } from '@/ui/components/Icon'

// Plaketten für den Stand einer Unterlage und des Gesprächs, gleich unter Mein Team und in der HR-Liste „Alle Personen“.
const day = (iso: string) => { const d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) }

// Selbstreflexion (U26): Ein Entwurf des Mitarbeiters heißt für die Führungskraft „Begonnen“, nicht „Entwurf“ wie ihre
// eigenen Bögen. Ton und Symbol bleiben; Vorleser hören dazu „noch nicht abgeschickt“ (steht sonst nur im title).
export function DocChip({ doc, done, t, isSelf }: { doc: AppraisalDoc | undefined; done: string; t: Texts['team']; isSelf?: boolean }) {
  const state = cellState(doc)
  const look: Record<typeof state, { tone: Tone; icon?: IconName; label: string }> = {
    open: { tone: 'neutral', label: t.state.open },
    draft: { tone: 'warn', icon: 'pencil', label: isSelf ? t.state.selfDraft : t.state.draft },
    done: { tone: 'ok', icon: 'check', label: done },
    pdf: { tone: 'ok', icon: 'file-text', label: t.state.pdf },
  }
  const l = look[state]
  return <Chip tone={l.tone} icon={l.icon}>{l.label}{isSelf && state === 'draft' && <span className="sr-only">, {t.state.selfDraftSr}</span>}</Chip>
}

export function MeetingChip({ s, t }: { s: MemberStatus; t: Texts['team'] }) {
  if (s.meetingDone) return <Chip tone="ok" icon="check">{t.state.meetingDone}</Chip>
  const planned = s.scheduledAt ? day(s.scheduledAt) : ''
  return planned ? <Chip tone="brand" icon="calendar">{t.state.planned(planned)}</Chip> : <Chip tone="neutral">{t.state.open}</Chip>
}
