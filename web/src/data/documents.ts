'use client'
// Unterlagen lesen und speichern. Geschrieben wird wie in der bisherigen App: bestehende Unterlagen mit „merge“
// (Felder, die dieser Bogen nicht kennt, bleiben stehen), der Eigentümer bleibt, das Gesprächsdatum wird als
// Termin am Mitarbeiter-Eintrag nachgezogen.
import { ReadOnlyError, addDoc, isReadOnly, setDoc, updateDoc, writeBatch } from '@/data/write'
import { collection, doc, getDoc, getDocFromServer } from 'firebase/firestore'
import { firebase } from './firebase'
import { deletedNoticeOn } from './deletedFlag'
import { saveMode } from '@/domain/deletedMeanwhile'
import { displayNameOf, scheduleFromForm, topUpSource, withSaveMeta, withStoredTopUp } from '@/domain/documents'
import type { AppraisalDoc, MemberDoc } from '@/domain/placement'
import { topUpChange } from '@/domain/bonusTopUp'
import { isReleased } from '@/domain/reviewChanges'
import { releaseUpdate, type ReleaseMode } from '@/domain/recompletion'

export async function fetchMember(id: string): Promise<MemberDoc | null> {
  const snap = await getDoc(doc(firebase().db, 'teamMembers', id))
  return snap.exists() ? ({ ...snap.data(), id: snap.id } as MemberDoc) : null
}

export async function fetchDocument(id: string): Promise<AppraisalDoc | null> {
  const snap = await getDoc(doc(firebase().db, 'teamAppraisals', id))
  return snap.exists() ? ({ ...snap.data(), id: snap.id } as AppraisalDoc) : null
}

/** Die Unterlage wurde seit dem Öffnen von jemand anderem geändert (zweites Fenster, zweite Person). */
export class ChangedMeanwhile extends Error {
  code = 'nw/changed'
  constructor(public by: string, public at: string) { super('Unterlage inzwischen geändert') }
}
/** Inzwischen gelöscht G1: Die geöffnete Unterlage gibt es nicht mehr (Papierkorb oder endgültig gelöscht). Es wurde nichts gespeichert. */
export class DeletedMeanwhile extends Error {
  code = 'nw/deleted'
  constructor(public id: string) { super('Unterlage inzwischen gelöscht') }
}
const audit = async (user: { uid: string; email?: string | null }, entry: Record<string, unknown>) => {
  try { await addDoc(collection(firebase().db, 'auditLog'), { at: new Date().toISOString(), by: user.email || '', byUid: user.uid, ...entry }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}

/**
 * Speichert eine Unterlage. `opened` ist der Stand, den der Bogen beim Öffnen geladen hat (null bei einer neuen
 * Unterlage): Hat sich die gespeicherte Unterlage seither geändert, wird nicht überschrieben, sondern
 * `ChangedMeanwhile` gemeldet; erst mit `force` wird trotzdem gespeichert. Ohne `opened` gilt das alte Verhalten.
 * Sonderaufstockung P2: `topUpFromStored` (Beurteilung, Konto ohne Eingaberecht) übernimmt das Aufstockungs-Paar
 * aus dem gespeicherten Stand, auch nach „Trotzdem speichern“. Der zurückgegebene Stand trägt dann genau dieses Paar.
 * Inzwischen gelöscht G1: Mit dem Schalter NEXT_PUBLIC_NW_GELOESCHT (data/deletedFlag.ts) wird eine geöffnete, inzwischen
 * gelöschte Unterlage nicht mehr neu angelegt: Es wird nichts geschrieben (auch mit `force`), sondern `DeletedMeanwhile`
 * gemeldet; in der Leseprobe bleibt es bei `ReadOnlyError`. Ohne Schalter wird sie wie bisher mit derselben ID neu
 * angelegt, das Aufstockungs-Paar kommt dann aus `opened` (topUpSource).
 * Änderung begründen (22.12.2026): Mit `share` gehen die Freigabe-Felder zusammen mit der Beurteilung in einem Vorgang in
 * die Datenbank (alles oder nichts). Sie werden aus dem Stand auf dem Server berechnet (releaseUpdate); der zurückgegebene
 * Stand trägt sie nur, wenn wirklich freigegeben wurde.
 */
export async function saveDocument(built: AppraisalDoc, user: { uid: string; email?: string | null; displayName?: string | null }, opts: { opened?: AppraisalDoc | null; force?: boolean; hrReason?: boolean; topUpFromStored?: boolean; share?: { mode: ReleaseMode; reason: string; member: MemberDoc } } = {}): Promise<AppraisalDoc> {
  const { db } = firebase()
  const ref = doc(db, 'teamAppraisals', built.id)
  const snap = await getDoc(ref)
  let stored = snap.exists() ? ({ ...snap.data(), id: snap.id } as AppraisalDoc) : null
  // Inzwischen gelöscht G1: Fehlt die geöffnete Unterlage (oder kommt ihr Stand ohne Netz nur aus dem Zwischenspeicher),
  // erst beim Server nachfragen. Fehlt sie dort, wird nichts geschrieben: kein Neuanlegen, kein Protokoll, kein Termin.
  // Ohne Netz schlägt die Nachfrage mit 'unavailable' fehl (Meldung „keine Verbindung“).
  if (saveMode({ stored: !!stored, cached: snap.metadata.fromCache, openedId: opts.opened?.id, builtId: built.id, check: deletedNoticeOn() }) === 'check') {
    const fresh = await getDocFromServer(ref)
    if (!fresh.exists()) {
      if (isReadOnly()) throw new ReadOnlyError()
      throw new DeletedMeanwhile(built.id)
    }
    stored = { ...fresh.data(), id: fresh.id } as AppraisalDoc
  }
  if (stored && opts.opened !== undefined && !opts.force) {
    const then = String(opts.opened?.lastEditedAt || ''), now = String(stored.lastEditedAt || '')
    if (now && now !== then) throw new ChangedMeanwhile(String(stored.lastEditedBy || ''), now)
  }
  const source = topUpSource(stored, opts.opened, !!opts.topUpFromStored)
  const saved = withSaveMeta(opts.topUpFromStored ? withStoredTopUp(built, source) : built, stored, user)
  // Eigener Schritt mit update: Die Lese-Fassung wird ersetzt, „merge“ ließe gelöschte Angaben der alten darin stehen
  const share = stored && opts.share ? releaseUpdate(stored, saved, opts.share.mode, opts.share.member, { email: user.email || '', name: displayNameOf(user) || '' }, opts.share.reason) : null
  if (share) {
    const batch = writeBatch(db)
    batch.set(ref, saved, { merge: true })
    batch.update(ref, share)
    await batch.commit()
  } else if (stored) await setDoc(ref, saved, { merge: true })
  else await setDoc(ref, saved)

  // Protokoll (neue Einträge, ändert keine Unterlage): Abschluss, zurück auf Entwurf, Änderung nach Abschluss
  const was = stored?.status === 'completed', is = saved.status === 'completed'
  const action = is && !was ? 'appraisal_completed' : was && !is ? 'appraisal_reopened' : was && is && !opts.hrReason ? 'appraisal_changed_after_completion' : ''
  if (action) void audit(user, { action, target: saved.id, employeeId: saved.employeeId || '', employeeName: String(saved.employeeName || (saved.formData as Record<string, unknown> | undefined)?.employee || ''), docType: saved.type || 'review', year: String(saved.period || '') })
  if (share) {
    const last = (share.sharedHistory as { changes?: unknown[] }[]).at(-1)
    void audit(user, { action: isReleased(stored) ? 'review_reshared' : 'share_with_employee', target: saved.id, employeeId: saved.employeeId || '', docType: 'review', reason: opts.share!.reason.trim(), changes: last?.changes?.length ?? 0 })
  }
  // Sonderaufstockung geändert: verglichen wird mit dem Stand direkt vor dem Schreiben (auch nach „Trotzdem speichern“)
  // und mit dem, was nach dem merge in der Unterlage steht. Eigener Eintrag, weil eine reine Änderung der Aufstockung
  // keinen Eintrag im Versionsverlauf erzeugt. Legt ein Konto ohne Eingaberecht eine inzwischen gelöschte Unterlage neu an
  // (nur noch ohne Schalter NEXT_PUBLIC_NW_GELOESCHT, Inzwischen gelöscht G1), zählt wie beim Paar selbst der Stand beim
  // Öffnen (topUpSource): Es hat an der Aufstockung nichts geändert.
  if (saved.type === 'review') {
    const before = source?.formData as Record<string, unknown> | undefined
    const tc = topUpChange(before, { ...(before || {}), ...((saved.formData as Record<string, unknown> | undefined) || {}) })
    if (tc) void logTopUpChange(user, saved, tc)
  }

  // Termin nachziehen: Ein Fehler hier macht das Speichern der Unterlage nicht ungeschehen
  if (saved.employeeId) {
    try {
      const member = await fetchMember(saved.employeeId)
      const scheduledAt = scheduleFromForm(saved, stored, member || undefined)
      if (scheduledAt) await updateDoc(doc(db, 'teamMembers', saved.employeeId), { scheduledAt, scheduledSource: 'form', scheduledByName: displayNameOf(user) || '' })
    } catch (err) { console.warn('Termin konnte nicht übernommen werden:', err) }
  }
  return share ? { ...saved, ...share } : saved
}

/** „Gelesen und besprochen“: Die beurteilte Person bestätigt ihre freigegebene Beurteilung (Felder wie in der bisherigen App). */
export async function acknowledgeReview(id: string, email: string): Promise<string> {
  const at = new Date().toISOString()
  await updateDoc(doc(firebase().db, 'teamAppraisals', id), { employeeAcknowledgedAt: at, employeeAcknowledgedBy: email })
  return at
}

/**
 * Protokoll: Sonderaufstockung eingetragen, geändert oder entfernt (neue Aktion bonus_topup_changed, 07.12.2026).
 * Aufgerufen von saveDocument. Eine reine Änderung der Aufstockung erzeugt keinen Eintrag im Versionsverlauf (dessen
 * Regeln bleiben wie in der bisherigen App); nachvollziehbar wird sie über diesen Eintrag. Lesen dürfen nur HR.
 * Fehler stören das Speichern nicht.
 */
async function logTopUpChange(user: { uid: string; email?: string | null }, saved: AppraisalDoc, change: { from: number; to: number; reason: string }) {
  await audit(user, { action: 'bonus_topup_changed', target: saved.id, employeeId: saved.employeeId || '', employeeName: String(saved.employeeName || (saved.formData as Record<string, unknown> | undefined)?.employee || ''), docType: 'review', year: String(saved.period || ''), from: `${change.from} €`, to: `${change.to} €`, reason: change.reason })
}

/** Protokoll: HR hat eine abgeschlossene Beurteilung mit Begründung geändert (wie in der bisherigen App). Fehler stören nicht. */
export async function logHrChange(user: { uid: string; email?: string | null }, saved: AppraisalDoc, reason: string, before: AppraisalDoc | null) {
  try { await addDoc(collection(firebase().db, 'auditLog'), { at: new Date().toISOString(), by: user.email || '', byUid: user.uid, action: 'review_changed_by_hr', target: saved.id, employeeId: saved.employeeId || '', reason, gpsBefore: before?.gpsScore ?? null, gpsAfter: saved.gpsScore ?? null }) } catch (err) { console.warn('Protokoll nicht gespeichert:', err) }
}
