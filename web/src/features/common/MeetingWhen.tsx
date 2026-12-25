'use client'
import type { MyMeeting } from '@/domain/myMeeting'
import { locale, useTexts } from '@/i18n'

// Eigener Gesprächstermin (Januar-Paket, 24.12.2026), gleich in „Mein Bereich“ und auf der Startseite: Tag mit Wochentag,
// Uhrzeit und wer ihn eingetragen hat. Ist der Tag vorbei und das Gespräch nicht vermerkt, steht er in der Vergangenheit.
export function MeetingWhen({ m }: { m: MyMeeting }) {
  const t = useTexts().me.meeting
  const at = new Date(m.at)
  const day = at.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), time = at.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
  return (
    <>
      <span className="text-ink">{m.past ? t.past(day, time) : t.at(day, time)}</span>
      {m.by && <span className="block text-xs text-ink-60">{t.by(m.by)}</span>}
    </>
  )
}
