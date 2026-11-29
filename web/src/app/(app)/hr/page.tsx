import type { Metadata } from 'next'
import { ComingSoon } from '@/features/common/ComingSoon'

export const metadata: Metadata = { title: 'HR' }

export default function Page() {
  return <ComingSoon area="hr" stage={3} icon="building" />
}
