import type { Metadata } from 'next'
import { GoalsBoardScreen } from '@/features/goals/GoalsBoardScreen'

export const metadata: Metadata = { title: 'Ziel-Dashboard' }

export default function Page() {
  return <GoalsBoardScreen />
}
