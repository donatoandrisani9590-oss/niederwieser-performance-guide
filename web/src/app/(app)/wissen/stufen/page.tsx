import type { Metadata } from 'next'
import { LevelsScreen } from '@/features/wissen/LevelsScreen'

export const metadata: Metadata = { title: 'Die fünf Stufen' }

export default function Page() {
  return <LevelsScreen />
}
