import type { Metadata } from 'next'
import { GpsExplainer } from '@/features/wissen/GpsExplainer'

export const metadata: Metadata = { title: 'So entsteht dein GPS' }

export default function Page() {
  return <GpsExplainer />
}
