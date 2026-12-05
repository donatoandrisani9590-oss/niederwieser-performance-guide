import { Suspense } from 'react'
import type { Metadata } from 'next'
import { PersonFileScreen } from '@/features/team/PersonFileScreen'

export const metadata: Metadata = { title: 'Akte' }

export default function Page() {
  // Die Seite liest den Mitarbeiter aus der Adresse; das geht erst im Browser
  return <Suspense fallback={null}><PersonFileScreen /></Suspense>
}
