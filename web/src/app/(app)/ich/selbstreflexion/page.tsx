import type { Metadata } from 'next'
import { SelfFormScreen } from '@/features/forms/SelfForm'

export const metadata: Metadata = { title: 'Selbstreflexion' }

export default function Page() {
  return <SelfFormScreen />
}
