import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Seite nicht gefunden' }

// Unbekannte Adresse: kurzer Hinweis in der Sprache der App und ein Weg zurück (statt der englischen Standardseite).
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="max-w-md text-center" data-testid="not-found">
        <h1 className="text-xl font-semibold text-nw-blue">Diese Seite gibt es nicht</h1>
        <p className="mt-2 text-sm text-ink-60">Die Adresse ist falsch geschrieben oder die Seite wurde verschoben. Deine Daten sind davon nicht betroffen.</p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-nw-blue underline-offset-2 hover:underline">Zur Startseite</Link>
      </div>
    </main>
  )
}
