import type { Metadata } from 'next'
import { ComingSoon } from '@/features/common/ComingSoon'

export const metadata: Metadata = { title: 'Mein Bereich' }

export default function Page() {
  return <ComingSoon area="me" stage={1} icon="user" />
}
