'use client'
// PDF-Unterlagen hochladen, ansehen, löschen. Ablauf wie in der bisherigen App: erst hochladen und die neue
// Unterlage schreiben, dann erst Ersetztes aufräumen. Scheitert das Hochladen, bleibt das bisherige PDF.
import { deleteDoc, setDoc, deleteObject, uploadBytes } from '@/data/write'
import { collection, doc, getDocs, query, where } from 'firebase/firestore'
import { getDownloadURL, ref } from 'firebase/storage'
import { firebase } from './firebase'
import { PDF_INLINE_MAX_BYTES, pdfDoc, pdfDocId, pdfSource, pdfStoragePath, pdfType, type PdfKind } from '@/domain/pdf'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'

type Who = { uid: string; email?: string | null }
const dataUrl = (file: File) => new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => reject(new Error('read')); r.readAsDataURL(file) })
const existing = (memberId: string, period: string, kind: PdfKind) => getDocs(query(collection(firebase().db, 'teamAppraisals'), where('employeeId', '==', memberId), where('period', '==', period), where('type', '==', pdfType(kind))))

/** Gibt 'too-large' zurück, wenn es keinen Dateispeicher gibt und die Datei nicht in die Unterlage passt. */
export async function uploadPdf(kind: PdfKind, member: MemberDoc, period: string, file: File, user: Who): Promise<'ok' | 'too-large'> {
  const { db, storage } = firebase()
  const before = await existing(member.id, period, kind)
  const id = pdfDocId(kind, member.id, period)
  let stored: { url: string; storagePath: string | null } | null = null
  if (storage) {
    try { const path = pdfStoragePath(user.uid, id); const up = await uploadBytes(ref(storage, path), file); stored = { url: await getDownloadURL(up.ref), storagePath: path } } catch { stored = null }
  }
  if (!stored) {
    if (file.size >= PDF_INLINE_MAX_BYTES) return 'too-large'
    stored = { url: await dataUrl(file), storagePath: null }
  }
  const next = pdfDoc(kind, member, period, file, stored, user)
  await setDoc(doc(db, 'teamAppraisals', id), next)
  for (const old of before.docs) {
    try {
      if (old.id !== id) await deleteDoc(old.ref)
      const path = old.data().storagePath
      if (storage && path && path !== next.storagePath) await deleteObject(ref(storage, path))
    } catch (err) { console.warn('Altes PDF nicht aufgeräumt:', err) }
  }
  return 'ok'
}

export async function deletePdf(kind: PdfKind, member: MemberDoc, period: string): Promise<number> {
  const { storage } = firebase()
  const found = await existing(member.id, period, kind)
  for (const d of found.docs) {
    const path = d.data().storagePath
    await deleteDoc(d.ref)
    if (storage && path) { try { await deleteObject(ref(storage, path)) } catch (err) { console.warn('Datei nicht gelöscht:', err) } }
  }
  return found.size
}

/** Adresse zum Ansehen: aus dem Dateispeicher, sonst die Datei aus der Unterlage als eigenes Fenster-Objekt. */
export async function pdfViewUrl(d: AppraisalDoc): Promise<string | null> {
  const { storage } = firebase()
  if (d.storagePath && storage) return getDownloadURL(ref(storage, String(d.storagePath)))
  // Nur eine PDF-Datei mit festem Dateityp oder eine https-Adresse wird geöffnet (siehe domain/pdf.ts: pdfSource).
  const src = pdfSource(d.pdfUrl || d.pdfData)
  if (!src) return null
  if (src.kind === 'url') return src.url
  const bytes = Uint8Array.from(atob(src.base64), (c) => c.charCodeAt(0))
  return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
}
