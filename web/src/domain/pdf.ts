// PDF-Unterlagen (eingescannte Bögen): dieselbe Unterlage wie in der bisherigen App
// (index.html: handlePdfUpload, handleDeletePdf). Kennung, Jahr und Felder bleiben gleich.
import type { MemberDoc, MemberStatus } from './placement.ts'

export type PdfKind = 'self' | 'review' | 'goals'
export const PDF_MAX_BYTES = 5 * 1024 * 1024
/** Ohne Dateispeicher passt eine Datei nur bis zu dieser Größe direkt in die Unterlage. */
export const PDF_INLINE_MAX_BYTES = 500 * 1024

/** Jahr, unter dem das PDF steht: das Jahr des angezeigten PDFs, sonst Beurteilungsjahr bzw. Zieljahr (Folgejahr). */
export function pdfPeriod(status: MemberStatus, kind: PdfKind, teamYear: string): string {
  const shown = status[`${kind}Pdf` as 'selfPdf' | 'reviewPdf' | 'goalsPdf']
  return shown && shown.period != null && shown.period !== '' ? String(shown.period) : kind === 'goals' ? String(Number(teamYear) + 1) : teamYear
}
export const pdfType = (kind: PdfKind) => `${kind}_pdf`
export const pdfDocId = (kind: PdfKind, memberId: string, period: string) => `${pdfType(kind)}_${memberId}_${period}`
export const pdfStoragePath = (uid: string, docId: string, now = Date.now()) => `pdfs/${uid}/${docId}_${now}.pdf`
export type PdfCheck = 'ok' | 'type' | 'size'
export const checkPdfFile = (file: { type: string; size: number }): PdfCheck => (file.type !== 'application/pdf' ? 'type' : file.size > PDF_MAX_BYTES ? 'size' : 'ok')

export function pdfDoc(kind: PdfKind, member: MemberDoc, period: string, file: { name: string; size: number }, stored: { url: string; storagePath: string | null }, user: { uid: string; email?: string | null }, now = new Date()) {
  const id = pdfDocId(kind, member.id, period), iso = now.toISOString()
  return {
    id, type: pdfType(kind), isPdfUpload: true, pdfFileName: file.name, pdfUrl: stored.url, storagePath: stored.storagePath, pdfSize: file.size,
    storageMethod: stored.storagePath ? 'firebase_storage' : 'base64_firestore',
    employeeId: member.id, employeeName: member.name, position: member.position || '', department: member.department || '',
    userId: user.uid, period, status: 'pdf_uploaded', uploadedBy: user.email || 'Führungskraft', uploadedAt: iso, createdAt: iso,
  }
}
