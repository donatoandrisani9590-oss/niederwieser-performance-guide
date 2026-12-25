import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PeopleScreen } from '@/features/hr/PeopleScreen'

export const metadata: Metadata = { title: 'Alle Personen' }

export default function Page() {
  return <Suspense fallback={null}><PeopleScreen /></Suspense>
}
