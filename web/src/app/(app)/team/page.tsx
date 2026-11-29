import type { Metadata } from 'next'
import { ComingSoon } from '@/features/common/ComingSoon'

export const metadata: Metadata = { title: 'Mein Team' }

export default function Page() {
  return <ComingSoon area="team" stage={1} icon="users" />
}
