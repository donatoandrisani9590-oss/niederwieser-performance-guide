import type { Metadata } from 'next'
import { ComingSoon } from '@/features/common/ComingSoon'

export const metadata: Metadata = { title: 'Gehaltsrunde' }

export default function Page() {
  return <ComingSoon area="salary" stage={3} icon="table" />
}
