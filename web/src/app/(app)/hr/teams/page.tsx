import { Suspense } from 'react'
import type { Metadata } from 'next'
import { TeamsScreen } from '@/features/hr/TeamsScreen'

export const metadata: Metadata = { title: 'Teams der Führungskräfte' }

export default function Page() {
  // Die Seite liest einen freiwilligen Wert aus der Adresse; das geht erst im Browser
  return <Suspense fallback={null}><TeamsScreen /></Suspense>
}
