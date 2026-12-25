import { Suspense } from 'react'
import type { Metadata } from 'next'
import { TeamSelfReader } from '@/features/reader/TeamSelfReader'

export const metadata: Metadata = { title: 'Selbstreflexion' }

export default function Page() {
  return <Suspense fallback={null}><TeamSelfReader /></Suspense>
}
