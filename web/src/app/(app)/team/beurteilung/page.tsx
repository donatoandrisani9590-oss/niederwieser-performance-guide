import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ReviewFormScreen } from '@/features/forms/ReviewForm'

export const metadata: Metadata = { title: 'Beurteilung' }

export default function Page() {
  // Der Bogen liest Mitarbeiter und Jahr aus der Adresse; das geht erst im Browser
  return <Suspense fallback={null}><ReviewFormScreen /></Suspense>
}
