import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ProgressScreen } from '@/features/goals/ProgressScreen'

export const metadata: Metadata = { title: 'Zwischenstand' }

export default function Page() {
  // Die Seite liest den Mitarbeiter aus der Adresse; das geht erst im Browser
  return <Suspense fallback={null}><ProgressScreen /></Suspense>
}
