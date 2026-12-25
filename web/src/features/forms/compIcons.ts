import type { CORE_IDS, LEAD_IDS } from '@/domain/gps'
import type { IconName } from '@/ui/components/Icon'

// Kompetenz-Karte K2: Symbol je Kompetenz für die Kachel der Karte (nur Darstellung). Schlüssel sind die gespeicherten
// Kennungen aus gps.ts; unbekannte Kennungen bekommen ein neutrales Dokument-Symbol.
type CompId = (typeof CORE_IDS)[number] | (typeof LEAD_IDS)[number]

export const COMP_ICONS: Record<CompId, IconName> = {
  fach: 'layers',
  komm: 'users',
  prob: 'puzzle',
  adapt: 'refresh-cw',
  orga: 'list-checks',
  lead: 'sprout',
  strat: 'compass',
  decide: 'signpost',
  exec: 'gauge',
  stake: 'heart-handshake',
}

export const compIcon = (id: string): IconName => COMP_ICONS[id as CompId] ?? 'file-text'
