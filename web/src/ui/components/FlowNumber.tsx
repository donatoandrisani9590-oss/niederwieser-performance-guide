'use client'
import NumberFlow from '@number-flow/react'
import { locale } from '@/i18n'

// Zahl, die beim Ändern Ziffer für Ziffer weiterrollt (NumberFlow). Für Screenreader und Tests steht der Wert als
// schlichter Text daneben; die bewegte Darstellung ist rein dekorativ und hält sich an „Bewegung reduzieren“.
export function FlowNumber({ value, digits = 2, testid }: { value: number; digits?: number; testid?: string }) {
  const text = value.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
  return (
    <>
      <span className="sr-only" data-testid={testid}>{text}</span>
      <span aria-hidden><NumberFlow value={value} locales={locale()} format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }} /></span>
    </>
  )
}
