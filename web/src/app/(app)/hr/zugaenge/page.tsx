import type { Metadata } from 'next'
import { AccessScreen } from '@/features/hr/AccessScreen'

export const metadata: Metadata = { title: 'Zugänge vorbereiten' }

export default function Page() {
  return <AccessScreen />
}
