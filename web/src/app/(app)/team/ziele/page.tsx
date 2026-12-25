import { Suspense } from 'react'
import type { Metadata } from 'next'
import { GoalsFormScreen } from '@/features/forms/GoalsForm'

export const metadata: Metadata = { title: 'Zielvereinbarung' }

export default function Page() {
  // Der Bogen liest Mitarbeiter und Jahr aus der Adresse; das geht erst im Browser
  return <Suspense fallback={null}><GoalsFormScreen /></Suspense>
}
