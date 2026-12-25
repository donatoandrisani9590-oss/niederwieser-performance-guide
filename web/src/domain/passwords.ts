// Passwort, das HR selbst festlegt (Auftrag des Auftraggebers vom 07.12.2026). Reine Prüfung: dieselbe Regel gilt
// in der Oberfläche (Hinweis beim Tippen) und auf dem Server (verbindlich). Die Person muss das Passwort bei der
// nächsten Anmeldung ohnehin durch ein eigenes ersetzen; die Mindestlänge entspricht der Sperrseite (8 Zeichen).

export type PasswordProblem = 'short' | 'long' | 'mix' | 'space' | 'email'
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

/** Null heißt: in Ordnung. Sonst der erste Grund, warum das Passwort nicht taugt. */
export function chosenPasswordProblem(pw: string, email: string): PasswordProblem | null {
  if (pw.length < PASSWORD_MIN) return 'short'
  if (pw.length > PASSWORD_MAX) return 'long'
  if (pw.trim() !== pw) return 'space'
  if (!/\p{L}/u.test(pw) || !/\d/.test(pw)) return 'mix'
  const mail = email.trim().toLowerCase(), low = pw.toLowerCase()
  if (mail && (low === mail || low === mail.split('@')[0])) return 'email'
  return null
}
