import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPdfFile, pdfDoc, pdfDocId, pdfPeriod, pdfSource, pdfStoragePath } from './pdf.ts'
import type { MemberStatus } from './placement.ts'

test('Jahr, Kennung und Ablageort wie in der bisherigen App', () => {
  const none = {} as MemberStatus
  assert.deepEqual([pdfPeriod(none, 'self', '2026'), pdfPeriod(none, 'review', '2026'), pdfPeriod(none, 'goals', '2026')], ['2026', '2026', '2027'])
  assert.equal(pdfPeriod({ reviewPdf: { id: 'x', period: '2024' } } as unknown as MemberStatus, 'review', '2026'), '2024')
  assert.equal(pdfDocId('goals', 'm1', '2027'), 'goals_pdf_m1_2027')
  assert.equal(pdfStoragePath('u1', 'self_pdf_m1_2026', 123), 'pdfs/u1/self_pdf_m1_2026_123.pdf')
  assert.deepEqual([checkPdfFile({ type: 'application/pdf', size: 10 }), checkPdfFile({ type: 'image/png', size: 10 }), checkPdfFile({ type: 'application/pdf', size: 5 * 1024 * 1024 + 1 })], ['ok', 'type', 'size'])
})

test('Unterlage: dieselben Felder', () => {
  const now = new Date('2026-11-30T10:00:00.000Z'), iso = now.toISOString()
  const m = { id: 'm1', name: 'Clara Beispiel', position: 'Einkauf' }
  assert.deepEqual(pdfDoc('review', m, '2026', { name: 'bogen.pdf', size: 1000 }, { url: 'data:application/pdf;base64,AAA', storagePath: null }, { uid: 'u1', email: 'a@x' }, now), {
    id: 'review_pdf_m1_2026', type: 'review_pdf', isPdfUpload: true, pdfFileName: 'bogen.pdf', pdfUrl: 'data:application/pdf;base64,AAA', storagePath: null, pdfSize: 1000, storageMethod: 'base64_firestore',
    employeeId: 'm1', employeeName: 'Clara Beispiel', position: 'Einkauf', department: '', userId: 'u1', period: '2026', status: 'pdf_uploaded', uploadedBy: 'a@x', uploadedAt: iso, createdAt: iso,
  })
  assert.equal(pdfDoc('self', m, '2026', { name: 'a.pdf', size: 1 }, { url: 'https://x', storagePath: 'pdfs/u1/a.pdf' }, { uid: 'u1' }, now).storageMethod, 'firebase_storage')
})

test('Ansehen: nur PDF aus der Unterlage oder https, nie Skript oder fremder Dateityp', () => {
  assert.deepEqual(pdfSource('data:application/pdf;base64,AAAA'), { kind: 'inline', base64: 'AAAA' })
  assert.deepEqual(pdfSource('data:application/pdf;name=a.pdf;base64,AA\nAA'), { kind: 'inline', base64: 'AAAA' })
  assert.deepEqual(pdfSource('https://firebasestorage.googleapis.com/v0/b/x/o/a.pdf?alt=media'), { kind: 'url', url: 'https://firebasestorage.googleapis.com/v0/b/x/o/a.pdf?alt=media' })
  for (const bad of ['data:text/html,<script>alert(1)</script>', 'data:text/html;base64,PHNjcmlwdD4=', 'javascript:alert(1)', ' JavaScript:alert(1)', 'http://x/a.pdf', 'blob:https://x/1', 'data:application/pdf,<script>', '', null, undefined])
    assert.equal(pdfSource(bad), null, String(bad))
})
