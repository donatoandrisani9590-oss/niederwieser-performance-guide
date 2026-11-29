import type { Metadata } from 'next'
import { TeamScreen } from '@/features/team/TeamScreen'

export const metadata: Metadata = { title: 'Mein Team' }

export default function Page() {
  return <TeamScreen />
}
