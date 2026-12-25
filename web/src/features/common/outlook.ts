'use client'
// Entwurf in Outlook öffnen (Entscheidung vom 30.11.2026: kein eigener Mail-Dienst; gesendet wird von der Person).
// Gibt false zurück, wenn der Browser das neue Fenster blockiert hat.
export function openOutlookDraft(to: string, subject: string, body: string): boolean {
  // Ohne „noopener“ im Aufruf: Damit liefert window.open immer null und ein blockiertes Fenster wäre nicht erkennbar.
  // Die Verbindung zum neuen Fenster wird stattdessen sofort gekappt.
  const win = window.open(`https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(to)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank')
  if (!win) return false
  try { win.opener = null } catch { /* fremde Seite: nicht erreichbar, dann ist auch nichts zu kappen */ }
  return true
}
