import { Suspense } from 'react'
import type { Metadata } from 'next'
import { GlossaryScreen } from '@/features/wissen/GlossaryScreen'

export const metadata: Metadata = { title: 'Glossar' }

export default function Page() {
  // Das Suchfeld lässt sich über die Adresse vorbelegen; das geht erst im Browser
  return <Suspense fallback={null}><GlossaryScreen /></Suspense>
}
