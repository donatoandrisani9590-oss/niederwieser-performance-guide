// Abgleich mit dem Personalsystem (Rollen-Durchgang H3, 21.12.2026): eine Personenliste (CSV) lesen und mit den
// Einträgen der App vergleichen. Reine Rechnung, kein Zugriff auf Daten, schreibt nichts.
// Grundsätze: Eine Person wird nur über ihre E-Mail-Adresse erkannt; ein gleicher Name ist ein Hinweis zum Prüfen, nie
// eine Zuordnung. Ist etwas nicht eindeutig, steht es unter „Bitte prüfen“ und lässt sich nicht übernehmen.
// Die Personalnummer dient nur dazu, innerhalb der Liste den Vorgesetzten zu finden. Sie wird nicht gespeichert.
import type { MemberDoc } from './placement.ts'
import { nameKey } from './myArea.ts'
import { isEmail, type Person } from './memberActions.ts'

export const LIST_FIELDS = ['company', 'personnelNo', 'name', 'firstName', 'email', 'managerEmail', 'managerNo', 'managerName'] as const
export type ListField = (typeof LIST_FIELDS)[number]
/** Spalte je Angabe (Nummer ab 0); -1 heißt „nicht in der Liste“. */
export type Columns = Record<ListField, number>
export interface ListRow { line: number; company: string; personnelNo: string; name: string; email: string; managerEmail: string; managerNo: string; managerName: string }

/** Text einer Datei: UTF-8 (mit oder ohne Kennung), UTF-16 (Excel „Unicode-Text“), sonst Windows-Zeichensatz (Excel „CSV“). */
export function decodeList(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes) } catch { return new TextDecoder('windows-1252').decode(bytes) }
}

/** Tabelle aus CSV-Text: Trennzeichen ; , oder Tabulator (das häufigste der ersten Zeile), Felder in "…" mit "" darin. Leere Zeilen fallen weg. */
export function parseList(text: string): { cells: string[]; line: number }[] {
  const src = text.replace(/^\ufeff/, '')
  const count: Record<string, number> = { ';': 0, ',': 0, '\t': 0 }
  for (let i = 0, quoted = false; i < src.length; i++) {
    const c = src[i]
    if (c === '"') quoted = !quoted
    else if (!quoted && (c === '\n' || c === '\r')) { if (src.slice(0, i).trim()) break } else if (!quoted && c in count) count[c]++
  }
  const sep = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0]
  const out: { cells: string[]; line: number }[] = []
  let cells: string[] = [], cell = '', quoted = false, line = 1, start = 1
  const endRow = () => { cells.push(cell.trim()); if (cells.some(Boolean)) out.push({ cells, line: start }); cells = []; cell = '' }
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') quoted = false
      else { if (c === '\n') line++; cell += c }
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = '' } else if (c === sep) { cells.push(cell.trim()); cell = '' } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      endRow(); line++; start = line
    } else cell += c
  }
  if (cell || cells.length) endRow()
  return out
}

const plain = (s: string) => ' ' + s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim() + ' '
const MANAGER = /vorgesetzt|fuhrungskraft|fuehrungskraft|responsabil|manager|supervisor|verantwortlich/
const MAIL = /mail/
const NUMBER = /nummer|matricola|codice| nr | no | number | id | code /
/** Spalten an ihren Überschriften erkennen (Deutsch, Italienisch, Englisch). Der Vorschlag lässt sich auf der Seite ändern. */
export function guessColumns(header: string[]): Columns {
  const cols = Object.fromEntries(LIST_FIELDS.map((f) => [f, -1])) as Columns
  const take = (f: ListField, i: number) => { if (cols[f] < 0) cols[f] = i }
  const heads = header.map(plain)
  heads.forEach((h, i) => {
    if (MANAGER.test(h)) return take(MAIL.test(h) ? 'managerEmail' : NUMBER.test(h) ? 'managerNo' : 'managerName', i)
    if (MAIL.test(h)) return take('email', i)
    if (/gesellschaft|azienda|societa|company|firma/.test(h)) return take('company', i)
    if (/personalnummer|mitarbeiternummer|matricola|(personnel|employee) (n|no|nr|number|id) | pers nr /.test(h)) return take('personnelNo', i)
    if (/vorname|first name|given name| nome $/.test(h) && !/cognome/.test(h)) return take('firstName', i)
    if (/nachname|cognome|last name|surname|nominativo|mitarbeiter|dipendente|employee| name /.test(h)) return take('name', i)
  })
  // „Nome“ ohne „Cognome“ ist der ganze Name
  if (cols.name < 0 && cols.firstName >= 0) { cols.name = cols.firstName; cols.firstName = -1 }
  return cols
}

/** Reicht die Zuordnung der Spalten? Gebraucht werden die E-Mail der Person und der Vorgesetzte (E-Mail oder Personalnummer). */
export const columnsReady = (c: Columns): boolean => c.email >= 0 && (c.managerEmail >= 0 || (c.managerNo >= 0 && c.personnelNo >= 0))

export function listRows(table: { cells: string[]; line: number }[], cols: Columns): ListRow[] {
  return table.slice(1).map(({ cells, line }) => {
    const at = (f: ListField) => (cols[f] >= 0 ? cells[cols[f]] || '' : '')
    return { line, company: at('company'), personnelNo: at('personnelNo'), name: [at('firstName'), at('name')].filter(Boolean).join(' '), email: at('email').toLowerCase(), managerEmail: at('managerEmail').toLowerCase(), managerNo: at('managerNo'), managerName: at('managerName') }
  }).filter((r) => r.name || r.email || r.personnelNo)
}

export type Problem = 'sameName' | 'sameNameMail' | 'twice' | 'double' | 'noManager' | 'managerUnknown' | 'managerNoAccount' | 'managerDouble' | 'ownManager'
export interface Change { member: MemberDoc; row: ListRow; to: Person }
/** `address`: Adresse aus der Liste, die HR beim Eintrag ergänzen kann (nur, wenn dort noch keine steht). */
export interface Check { member: MemberDoc | null; row: ListRow; problem: Problem; manager: string; address?: string }
export interface Comparison { changes: Change[]; checks: Check[]; same: MemberDoc[]; notInApp: ListRow[]; notInList: MemberDoc[] }

const low = (v: unknown) => String(v || '').trim().toLowerCase()
const group = <T,>(list: T[], key: (x: T) => string) => { const m = new Map<string, T[]>(); for (const x of list) { const k = key(x); if (k) m.set(k, [...(m.get(k) || []), x]) } return m }

/** Vergleich der Liste mit den Einträgen der App. `accounts`: nicht gesperrte Konten (nur sie können Führungskraft sein). */
export function compareList(rows: ListRow[], members: MemberDoc[], accounts: Person[]): Comparison {
  const out: Comparison = { changes: [], checks: [], same: [], notInApp: [], notInList: [] }
  const byMail = group(members, (m) => low(m.email)), byName = group(members, (m) => nameKey(m.name)), accountsByMail = group(accounts, (a) => low(a.email))
  const byNo = group(rows, (r) => low(r.personnelNo))
  const seen = new Set<string>() // Einträge der App, die in der Liste vorkommen

  // Vorgesetzter einer Zeile: die E-Mail, sonst über die Personalnummer (dieselbe Gesellschaft zuerst, dann nur eindeutig)
  const managerMail = (r: ListRow): string | Problem => {
    if (r.managerEmail) return isEmail(r.managerEmail) ? r.managerEmail : 'managerUnknown'
    if (!r.managerNo) return r.managerName ? 'managerUnknown' : 'noManager'
    const all = byNo.get(low(r.managerNo)) || [], own = all.filter((x) => low(x.company) === low(r.company))
    const mails = [...new Set((own.length ? own : all).map((x) => x.email))]
    return mails.length === 1 && isEmail(mails[0]) ? mails[0] : 'managerUnknown'
  }
  // Dieselbe Person mehrfach in der Liste (z. B. zwei Gesellschaften): eine Zeile reicht, wenn alle denselben Vorgesetzten nennen
  const persons = [...group(rows, (r) => r.email || `${low(r.company)}|${low(r.personnelNo)}|${nameKey(r.name)}`).values()]
  for (const same of persons) {
    const row = same[0], managers = [...new Set(same.map(managerMail))]
    const manager = row.managerName || row.managerEmail || row.managerNo
    const hits = row.email ? byMail.get(row.email) || [] : []
    if (hits.length === 0) {
      const named = (byName.get(nameKey(row.name)) || []).filter((m) => !m.email || !rows.some((r) => r.email === low(m.email)))
      if (named.length === 0) { out.notInApp.push(row); continue }
      named.forEach((m) => seen.add(m.id))
      const one = named.length === 1 ? named[0] : null
      const address = one && !one.email && isEmail(row.email) ? row.email : undefined
      out.checks.push({ member: one, row, problem: one?.email ? 'sameNameMail' : 'sameName', manager, address })
      continue
    }
    hits.forEach((m) => seen.add(m.id))
    if (hits.length > 1) { out.checks.push({ member: null, row, problem: 'double', manager }); continue }
    const member = hits[0]
    const check = (problem: Problem) => out.checks.push({ member, row, problem, manager })
    if (managers.length > 1) { check('twice'); continue }
    const mail = managers[0]
    if (!mail.includes('@')) { check(mail as Problem); continue }
    if (mail === row.email) { check('ownManager'); continue }
    const found = accountsByMail.get(mail) || []
    if (found.length !== 1) { check(found.length ? 'managerDouble' : 'managerNoAccount'); continue }
    if (found[0].uid === String(member.userId || '')) out.same.push(member)
    else out.changes.push({ member, row, to: found[0] })
  }
  out.notInList = members.filter((m) => !seen.has(m.id))
  const name = (x: { name?: unknown }) => String(x.name || '')
  const sort = <T,>(list: T[], key: (x: T) => string) => list.sort((a, b) => key(a).localeCompare(key(b), 'de'))
  sort(out.changes, (c) => name(c.member)); sort(out.checks, (c) => name(c.row)); sort(out.same, name); sort(out.notInApp, name); sort(out.notInList, name)
  return out
}
