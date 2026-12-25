import type { ReactNode } from 'react'
import { AppShell } from '@/features/shell/AppShell'

// Alle Seiten hinter der Anmeldung teilen sich die Hülle (Menü, Wegweiser, Konto).
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>
}
