import { initials } from '@/domain/memberActions'

// Initialen-Kreis neben einem Namen (U06): derselbe Kreis wie in der Kontokarte der Seitenleiste, aus vorhandenen Tokens
// (NW-Blau, Weiß, rund). Nur Schmuck: aria-hidden, die Information trägt der Name daneben.
export function Initials({ name }: { name: string }) {
  return <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-nw-blue text-xs font-semibold tracking-[.04em] text-white">{initials(name)}</span>
}
