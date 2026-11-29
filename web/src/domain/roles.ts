// Rollen (wie in der bisherigen App): HR über eine feste Liste, Führungskraft über ein eigenes Team.
export const HR_ADMIN_EMAILS = ['d.andrisani@niederwiesergroup.com']
export const ALLOWED_EMAIL_DOMAINS = ['niederwiesergroup.com']

export const isHrAdmin = (email: string | null | undefined) => !!email && HR_ADMIN_EMAILS.includes(email.toLowerCase())
export const isCompanyEmail = (email: string | null | undefined) =>
  ALLOWED_EMAIL_DOMAINS.includes((String(email || '').trim().toLowerCase().split('@')[1] || ''))

export type Role = 'hr' | 'manager' | 'employee'
