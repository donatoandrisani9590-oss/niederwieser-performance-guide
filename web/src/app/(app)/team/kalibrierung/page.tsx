import type { Metadata } from 'next'
import { CalibrationScreen } from '@/features/team/CalibrationScreen'

export const metadata: Metadata = { title: 'Kalibrierung' }

export default function Page() {
  return <CalibrationScreen />
}
