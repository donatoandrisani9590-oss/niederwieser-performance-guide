'use client'
import { resultBand } from '@/domain/resultBand'
import { useTexts } from '@/i18n'

// Einordnung eines GPS in die fünf Ergebnis-Bänder (U25), z. B. „Stufe 3 · Erfüllt die Erwartungen“. Ein Baustein für
// Beurteilung, Selbstreflexion und Lese-Ansicht (N3), damit die Zeile überall gleich aussieht. Nur am Bildschirm: Die
// Druckfassung bleibt, wie sie war. Ohne Bewertung (kein GPS über 0) steht nichts da.
export function ResultBand({ gps, testid, className = '' }: { gps: number; testid: string; className?: string }) {
  const t = useTexts().levels
  const band = resultBand(gps)
  if (!band) return null
  return <p className={`${className} text-sm text-ink-60 print:hidden`.trim()} data-testid={testid}>{t.band(band.level, t.resultNames[band.level - 1])}</p>
}
