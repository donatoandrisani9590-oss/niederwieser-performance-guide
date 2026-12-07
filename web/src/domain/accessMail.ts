// Fertiger Mail-Text, mit dem HR einer Person ihr Startpasswort mitteilt (Auftrag vom 07.12.2026). Die Sprache wählt HR
// im Dialog, unabhängig von der eigenen Oberflächensprache. Der Text wird nur angezeigt und kopiert, nie gespeichert.
export type MailLang = 'de' | 'it' | 'en'

export interface AccessMailInput { name: string; email: string; password: string; url: string; created: boolean }

/** Vorname aus „Vorname Nachname“ oder „Nachname, Vorname“; leer, wenn kein Name da ist. */
export function firstName(name: string): string {
  const n = name.trim()
  if (!n) return ''
  if (n.includes(',')) return n.split(',')[1].trim().split(/\s+/)[0] || ''
  return n.split(/\s+/)[0]
}

const T = {
  de: {
    subject: 'Dein Zugang zum Performance Manager',
    hello: (n: string) => (n ? `Hallo ${n},` : 'Hallo,'),
    created: 'für dich wurde ein Zugang zum Performance Manager eingerichtet.',
    reset: 'für dich wurde ein neues Startpasswort für den Performance Manager festgelegt.',
    address: 'Adresse', email: 'E-Mail', password: 'Startpasswort',
    change: 'Bei der ersten Anmeldung legst du sofort ein eigenes Passwort fest.',
    old: 'Dein bisheriges Passwort gilt nicht mehr.',
    bye: 'Viele Grüße',
  },
  it: {
    subject: 'Il tuo accesso al Performance Manager',
    hello: (n: string) => (n ? `Ciao ${n},` : 'Ciao,'),
    created: 'è stato creato il tuo accesso al Performance Manager.',
    reset: 'ti è stata assegnata una nuova password iniziale per il Performance Manager.',
    address: 'Indirizzo', email: 'E-mail', password: 'Password iniziale',
    change: 'Al primo accesso imposterai subito una password personale.',
    old: 'La password precedente non è più valida.',
    bye: 'Cordiali saluti',
  },
  en: {
    subject: 'Your access to the Performance Manager',
    hello: (n: string) => (n ? `Hello ${n},` : 'Hello,'),
    created: 'an account for the Performance Manager has been set up for you.',
    reset: 'a new initial password for the Performance Manager has been set for you.',
    address: 'Address', email: 'Email', password: 'Initial password',
    change: 'When you first sign in, you will set your own password right away.',
    old: 'Your previous password no longer works.',
    bye: 'Kind regards',
  },
} satisfies Record<MailLang, unknown>

export function accessMailText(lang: MailLang, x: AccessMailInput): { subject: string; body: string } {
  const t = T[lang] || T.de
  const lines = [
    t.hello(firstName(x.name)), '',
    x.created ? t.created : t.reset, '',
    `${t.address}: ${x.url}`, `${t.email}: ${x.email}`, `${t.password}: ${x.password}`, '',
    x.created ? t.change : `${t.change} ${t.old}`, '',
    t.bye,
  ]
  return { subject: t.subject, body: lines.join('\n') }
}
