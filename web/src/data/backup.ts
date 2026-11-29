'use client'
// Vollständige Sicherung als Datei (nur HR, nur lesen). Dasselbe Dateiformat wie in der bisherigen App
// (formatVersion 2), damit eine Sicherung aus der einen App in der anderen geladen und verglichen werden kann.
import { collection, getDocs } from 'firebase/firestore'
import { firebase } from './firebase'

type Row = Record<string, unknown> & { id: string }
export interface BackupFile {
  exportedAt: string; exportedBy: string | null | undefined; version: string
  data: Record<string, Row[] | null>
  formatVersion: number; incomplete: string[]; notIncluded: string[]
}

export async function buildBackup(user: { email?: string | null }): Promise<BackupFile> {
  const { db } = firebase()
  const all = async (...path: [string, ...string[]]): Promise<Row[]> => (await getDocs(collection(db, ...path))).docs.map((d) => ({ id: d.id, ...d.data() }))
  // Ohne diese vier Bereiche gibt es keine Sicherung: ein Fehler hier bricht ab
  const data: Record<string, Row[] | null> = {
    teamAppraisals: await all('teamAppraisals'), teamMembers: await all('teamMembers'),
    salaryReviewData: await all('salaryReviewData'), salaryReviewAccess: await all('salaryReviewAccess'),
  }
  // Weitere Bereiche: Lässt sich einer nicht lesen, entsteht die Sicherung trotzdem und nennt ihn
  const incomplete: string[] = []
  for (const name of ['registeredUsers', 'salaryReviewHistory', 'auditLog', 'trash']) {
    try { data[name] = await all(name) } catch { data[name] = null; incomplete.push(name) }
  }
  for (const entry of data.trash || []) {
    try { entry.items = await all('trash', entry.id, 'items') } catch { entry.items = null; if (!incomplete.includes('trash/items')) incomplete.push('trash/items') }
  }
  return {
    exportedAt: new Date().toISOString(), exportedBy: user.email, version: 'v83', data, formatVersion: 2, incomplete,
    notIncluded: ['PDF-Dateien (Firebase Storage)', 'Passwörter und Anmeldedaten (Firebase Authentication)'],
  }
}

export function downloadJson(name: string, content: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
