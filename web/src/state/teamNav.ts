// Rückkehr in die Team-Liste (U14): Wer aus einer Zeile einen Bogen, die Akte oder den Zwischenstand öffnet, findet
// diese Person beim Zurückkommen wieder im Blick. Gemerkt wird nur die Mitglieds-ID, und zwar ausschließlich im
// Arbeitsspeicher (Modul-Variable): kein localStorage, kein sessionStorage, kein Cookie. Nach dem Neuladen ist der
// Wert weg. Die Team-Liste liest ihn genau einmal beim Aufbau, deshalb ohne zustand-Abo.
let remembered: string | null = null

/** Merkt die Person, deren Zeile gerade verlassen wird (ein späterer Aufruf ersetzt den früheren). */
export function rememberMember(id: string): void {
  remembered = id || null
}

/** Liefert die gemerkte Person und vergisst sie zugleich: Die Rückkehr wirkt nur einmal. */
export function takeRememberedMember(): string | null {
  const id = remembered
  remembered = null
  return id
}
