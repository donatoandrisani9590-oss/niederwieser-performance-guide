// Gesprächstermin für den Mitarbeiter (Januar-Paket, 24.12.2026, M7): Der Termin steht am Mitarbeiter-Eintrag, zu sehen
// war er nur für die Führungskraft. Gezeigt wird nur, was jemand mit „Termin planen“ eingetragen hat (scheduledSource
// „manual“). Das Datum aus dem Bogen („form“) ist kein vereinbarter Termin: Es ist oft nur der Tag, an dem der Bogen
// angelegt wurde, und trägt eine künstliche Uhrzeit. Nur Anzeige; gespeichert wird hier nichts.
import { currentCycleYear, memberStatus, type MemberDoc } from './placement.ts'

export interface MyMeeting { /** Zeitpunkt wie gespeichert */ at: string; /** wer ihn eingetragen hat ('' = unbekannt) */ by: string; /** der Tag ist vorbei, das Gespräch aber nicht als geführt vermerkt */ past: boolean }

/** Termin der angemeldeten Person im Beurteilungsjahr; null, wenn es keinen gibt oder das Gespräch schon geführt ist. */
export function myMeeting(members: MemberDoc[], year = currentCycleYear(), now = new Date()): MyMeeting | null {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const list = members.map((m) => ({ m, s: memberStatus(m, year, []) }))
    .filter(({ m, s }) => m.scheduledSource === 'manual' && !s.meetingDone && !!s.scheduledAt && !isNaN(Date.parse(s.scheduledAt)))
    .map(({ m, s }) => ({ at: s.scheduledAt!, by: String(m.scheduledByName || '').trim(), past: Date.parse(s.scheduledAt!) < today }))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  return list.find((x) => !x.past) || list.at(-1) || null
}
