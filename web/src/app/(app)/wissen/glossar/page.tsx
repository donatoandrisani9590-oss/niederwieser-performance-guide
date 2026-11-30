import type { Metadata } from 'next'
import { GlossaryScreen } from '@/features/wissen/GlossaryScreen'

export const metadata: Metadata = { title: 'Glossar' }

export default function Page() {
  return <GlossaryScreen />
}
