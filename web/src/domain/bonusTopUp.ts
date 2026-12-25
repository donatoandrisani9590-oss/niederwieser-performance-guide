// Sonderaufstockung zum Bonus (Wunsch des Auftraggebers vom 07.12.2026): ein freiwilliger Zusatzbetrag in ganzen Euro
// für besonderes Engagement, mit Begründung und ohne Verbindung zu den Zielen. Er kommt zur Auszahlung laut Zielen
// (bonusPayout in gps.ts, unverändert) hinzu und berührt weder Zielerreichung noch GPS: reviewScores liest formData nie.
//
// Gespeichert in der Beurteilung (teamAppraisals, type 'review') als zwei neue, optionale Schlüssel in formData:
//   formData.bonusTopUp        Ziffern als Text, ganze Euro (dasselbe Format wie plannedBonus in der bisherigen App)
//   formData.bonusTopUpReason  Text
// Der Gesamtbetrag wird nie gespeichert, nur angezeigt (sonst stimmte er nicht mehr, sobald sich Ziele ändern).
// Beide Namen enthalten „bonus“: Die KI-Hilfe lässt solche Schlüssel draußen (kiText.ts, HIDDEN).

export const TOPUP_KEYS = ['bonusTopUp', 'bonusTopUpReason'] as const
/** Höchstens sechs Stellen (bis 999.999 €): fängt Tippfehler ab, ist aber keine fachliche Obergrenze. */
export const TOPUP_MAX_DIGITS = 6
/** Weicher Hinweis, sobald die Aufstockung höher ist als dieser Anteil des geplanten Bonus (keine Sperre). */
export const TOPUP_WARN_SHARE = 1
/** Mindestlänge der Begründung, wie bei Begründungen für HR-Änderungen (cleanReason in documents.ts). */
export const TOPUP_REASON_MIN = 10

type Fd = Record<string, unknown> | null | undefined

// Alle Ziffern der Eingabe ohne Cent-Teil, Punkte und führende Nullen, noch ohne Kürzung auf sechs Stellen
const allDigits = (v: unknown) => String(v ?? '').replace(/,\d{0,2}$/, '').replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '')

/**
 * Nur ganze Euro als Ziffern, wie nwBonusDigits der bisherigen App: Ein Cent-Teil nach dem Komma („1500,50“) fällt weg,
 * Punkte und andere Zeichen auch („1.500“ ergibt 1500). Führende Nullen fallen weg, höchstens sechs Stellen.
 */
export function topUpDigits(v: unknown): string {
  return allDigits(v).slice(0, TOPUP_MAX_DIGITS)
}

/**
 * Sonderaufstockung P4 (R5): Hat die Eingabe mehr als TOPUP_MAX_DIGITS Stellen (gezählt wie in topUpDigits)? Dann
 * übernimmt der Bogen sie nicht und zeigt einen Hinweis, statt still zu kürzen („1.200.000“ ergäbe sonst 120000).
 * Die Grenze fängt nur Tippfehler ab; topUpDigits kürzt weiter beim Lesen gespeicherter Werte.
 */
export function topUpTooLong(v: unknown): boolean {
  return allDigits(v).length > TOPUP_MAX_DIGITS
}

/** Betrag in ganzen Euro; fehlt der Schlüssel oder ist er leer, ist es 0. */
export function topUpOf(fd: Fd): number {
  return parseInt(topUpDigits(fd?.bonusTopUp), 10) || 0
}

export const topUpReasonOf = (fd: Fd): string => (typeof fd?.bonusTopUpReason === 'string' ? fd.bonusTopUpReason : '')

const reasonOk = (s: string) => s.trim().replace(/\s+/g, ' ').length >= TOPUP_REASON_MIN

/** Auszahlung laut Zielen plus Aufstockung. goalBased bleibt der unveränderte Wert aus bonusPayout. */
export function withTopUp(base: { total: number }, fd: Fd) {
  const topUp = topUpOf(fd)
  return { goalBased: base.total, topUp, total: base.total + topUp }
}

/** Aufstockung ohne ausreichende Begründung: sperrt das Abschließen (der Entwurf lässt sich immer speichern). */
export function topUpMissingReason(fd: Fd): boolean {
  return topUpOf(fd) > 0 && !reasonOk(topUpReasonOf(fd))
}

/** Liegt die Aufstockung über dem geplanten Bonus? Nur ein Hinweis zum Prüfen, keine Sperre. */
export function topUpHigh(fd: Fd, planned: number): boolean {
  return planned > 0 && topUpOf(fd) > planned * TOPUP_WARN_SHARE
}

/**
 * Beim Zurückholen einer früheren Fassung. Betrag und Begründung gehören zusammen:
 * - Trägt die Fassung keinen der beiden Schlüssel (sie ist älter), bleibt der aktuelle Stand. Die Aufstockung hängt
 *   nicht an den Zielen; so verschwindet ein gespeicherter Betrag nie still aus dem Bogen, während er in der Datenbank
 *   stehen bliebe (gespeichert wird mit merge).
 * - Trägt sie einen davon, kommt das Paar der Fassung zurück. Fehlt dort der andere Schlüssel (z. B. ein Entwurf mit
 *   Betrag, aber noch ohne Begründung), wird er geleert statt aus dem aktuellen Stand übernommen; sonst entstünde ein
 *   Paar aus altem Betrag und neuerer Begründung, das es so nie gab. Geleert heißt '' (merge lässt fehlende Schlüssel stehen).
 */
export function keepTopUp(versionFd: Fd, currentFd: Fd): Record<string, unknown> {
  const v = versionFd || {}, c = currentFd || {}
  const carries = TOPUP_KEYS.some((k) => v[k] !== undefined)
  const out: Record<string, unknown> = {}
  for (const k of TOPUP_KEYS) if (v[k] === undefined && c[k] !== undefined) out[k] = carries ? '' : c[k]
  return out
}

/** Sonderaufstockung P1: genau die vorhandenen Aufstockungs-Schlüssel, so wie gespeichert. Fehlende (auch undefined) bleiben weg. */
export function topUpPair(fd: Fd): Partial<Record<(typeof TOPUP_KEYS)[number], unknown>> {
  const out: Partial<Record<(typeof TOPUP_KEYS)[number], unknown>> = {}
  if (fd) for (const k of TOPUP_KEYS) if (fd[k] !== undefined) out[k] = fd[k]
  return out
}

/**
 * Sonderaufstockung P1: target ohne seine Aufstockungs-Schlüssel, dafür das Paar aus source (topUpPair). Was in source
 * fehlt, fehlt auch im Ergebnis; so bekommt eine alte Unterlage keine neuen Schlüssel. Alles andere bleibt aus target.
 * Für Konten, die nicht aufstocken dürfen: Die Aufstockung kommt dann immer aus dem gespeicherten Stand.
 */
export function withTopUpOf<T extends Record<string, unknown>>(target: T, source: Fd): T {
  const out: Record<string, unknown> = { ...target }
  for (const k of TOPUP_KEYS) delete out[k]
  return { ...out, ...topUpPair(source) } as T
}

/**
 * Tasten-Schutz wie nwBonusKeyGuard der bisherigen App: Ein getipptes Komma wird nicht angenommen, die bis zu zwei
 * Cent-Ziffern danach auch nicht (sonst hingen sie als weitere Stellen am Euro-Betrag). Jede andere Taste beendet den
 * Cent-Teil. Liefert true, wenn die Taste verworfen wird; skip ist der Zähler, den der Aufrufer zwischen Tasten hält.
 */
export function topUpKeyGuard(key: string, skip: { n: number }): boolean {
  if (key === ',') { skip.n = 2; return true }
  if (skip.n > 0 && /^\d$/.test(key)) { skip.n--; return true }
  skip.n = 0
  return false
}

/**
 * Für das Protokoll: Hat sich die Aufstockung zwischen dem gespeicherten und dem neuen Stand geändert (Betrag oder
 * Begründung)? Liefert vorher/nachher in ganzen Euro und die neue Begründung, sonst null.
 */
export function topUpChange(before: Fd, after: Fd): { from: number; to: number; reason: string } | null {
  const from = topUpOf(before), to = topUpOf(after)
  const rb = topUpReasonOf(before).trim().replace(/\s+/g, ' '), ra = topUpReasonOf(after).trim().replace(/\s+/g, ' ')
  if (from === to && (to === 0 || rb === ra)) return null
  return { from, to, reason: to > 0 ? ra : '' }
}

/**
 * Sonderaufstockung P5: Die beurteilte Person sieht ihre Beurteilung nur in der freigegebenen Fassung (sharedSnapshot,
 * Stand vom Tag des Teilens; data/myArea.ts zeigt sie nur, wenn freigegeben und abgeschlossen). Zeigt diese Fassung eine
 * andere Aufstockung als der Bogen, liefert die Funktion, was die Person sieht: kind 'none' (keine Aufstockung), 'amount'
 * (ein anderer Betrag, shown in ganzen Euro) oder 'reason' (gleicher Betrag, andere Begründung). Sonst null. Verglichen
 * wird wie im Protokoll (topUpChange): ohne Betrag zählt die Begründung nicht, die Lese-Ansicht zeigt sie dann auch nicht.
 */
export function sharedTopUpStale(doc: Fd, currentFd: Fd): { kind: 'none' | 'amount' | 'reason'; shown: number } | null {
  if (!doc || doc.sharedWithEmployee !== true) return null
  const snap = doc.sharedSnapshot
  if (!snap || typeof snap !== 'object' || (snap as { status?: unknown }).status !== 'completed') return null
  const sfd = (snap as { formData?: unknown }).formData
  const tc = topUpChange(sfd && typeof sfd === 'object' ? (sfd as Record<string, unknown>) : {}, currentFd)
  if (!tc) return null
  return { kind: tc.from === 0 ? 'none' : tc.from !== tc.to ? 'amount' : 'reason', shown: tc.from }
}
