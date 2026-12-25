import type { ReactNode } from 'react'
import Link from 'next/link'

// Name einer Person als echter Link in ihre Akte (vorhandene Route /team/akte?m=…). So geht auch Strg-Klick und
// „In neuem Tab öffnen“. Kein eigener Datenzugriff: Ob man die Akte sehen darf, prüft weiter die Akte selbst.
// Dieselben Klassen in Team, HR-Unterlagen und Berichtslinien; min-h-6 hält die Zielgröße von 24 px ein.
// className ergänzt nur an der Aufrufstelle (U29: größere Tippfläche in den Team-Karten), ohne sie fehlt nichts.
const personLinkCls = 'inline-flex min-h-6 items-center font-semibold text-ink underline-offset-2 transition-colors duration-150 hover:text-nw-blue hover:underline'

export function PersonLink({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return <Link href={`/team/akte?m=${encodeURIComponent(id)}`} data-testid="person-link" className={className ? `${personLinkCls} ${className}` : personLinkCls}>{children}</Link>
}
