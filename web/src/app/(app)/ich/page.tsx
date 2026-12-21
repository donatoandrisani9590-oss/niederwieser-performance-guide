import { Suspense } from 'react'
import type { Metadata } from 'next'
import { MyAreaScreen } from '@/features/me/MyAreaScreen'

export const metadata: Metadata = { title: 'Mein Bereich' }

export default function Page() {
  // Die Seite liest einen freiwilligen Wert aus der Adresse; das geht erst im Browser
  return <Suspense fallback={null}><MyAreaScreen /></Suspense>
}
