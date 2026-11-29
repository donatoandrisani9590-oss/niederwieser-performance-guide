import { Suspense } from 'react'
import type { Metadata } from 'next'
import { GuestSelfScreen } from '@/features/guest/GuestSelfScreen'

export const metadata: Metadata = { title: 'Selbstreflexion' }

export default function Page() {
  // Der Zugangscode steht in der Adresse; das geht erst im Browser
  return <Suspense fallback={null}><GuestSelfScreen /></Suspense>
}
