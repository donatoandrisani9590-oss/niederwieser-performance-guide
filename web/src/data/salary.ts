'use client'
// Gehaltsrunde: salaryReviewData/current (Budget und Zeilen, als Ganzes gespeichert), salaryReviewAccess (Zugriffe),
// salaryReviewHistory (Verlauf, nur lesen). Dieselben Unterlagen und Felder wie die bisherige App.
import { deleteDoc, setDoc } from '@/data/write'
import { useEffect, useState } from 'react'
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { firebase } from './firebase'
import { accessEntry, accessKey, buildSalaryDoc, type SalaryAccessDoc, type SalaryDoc, type SalaryRow } from '@/domain/salary'

const current = () => doc(firebase().db, 'salaryReviewData', 'current')

/** Alle Zugriffe (lesen darf jedes Konto, vergeben nur HR). `undefined`, solange geladen wird. */
export function useSalaryAccess(uid: string | undefined): { list: SalaryAccessDoc[] | undefined; error: boolean } {
  const [state, setState] = useState<{ uid: string; list?: SalaryAccessDoc[]; error?: boolean }>({ uid: '' })
  useEffect(() => {
    if (!uid) return
    return onSnapshot(collection(firebase().db, 'salaryReviewAccess'), (s) => setState({ uid, list: s.docs.map((d) => ({ ...(d.data() as SalaryAccessDoc), id: d.id })) }), () => setState({ uid, list: [], error: true }))
  }, [uid])
  const cur = uid && state.uid === uid ? state : { uid: '' }
  return { list: cur.list, error: !!cur.error }
}

export interface HistoryEntry { id: string; employeeName?: string; field?: string; oldValue?: unknown; newValue?: unknown; changedBy?: string; changedAt?: string }
/** Verlauf früherer Änderungen (nur lesen, die jüngsten zuerst). */
export function useSalaryHistory(enabled: boolean): HistoryEntry[] {
  const [rows, setRows] = useState<HistoryEntry[]>([])
  useEffect(() => {
    if (!enabled) return
    return onSnapshot(query(collection(firebase().db, 'salaryReviewHistory'), orderBy('changedAt', 'desc'), limit(500)), (s) => setRows(s.docs.map((d) => ({ ...(d.data() as HistoryEntry), id: d.id }))), () => setRows([]))
  }, [enabled])
  return enabled ? rows : []
}

export interface Loaded { budget: number; rows: SalaryRow[]; stamp: string }
/** Einmal laden (kein Mithören: das würde Eingaben überschreiben). Der Stempel sagt, auf welchem Stand gearbeitet wird. */
export async function loadSalary(): Promise<Loaded> {
  const snap = await getDoc(current())
  const data = (snap.exists() ? snap.data() : {}) as SalaryDoc
  return { budget: data.budget !== undefined ? Number(data.budget) : 100000, rows: Array.isArray(data.employees) ? data.employees : [], stamp: snap.exists() ? data.lastModifiedAt || '' : '' }
}

export type SaveResult =
  | { kind: 'saved'; stamp: string }
  | { kind: 'conflict'; by: string; at: string; current: Loaded }
  | { kind: 'empty'; count: number; current: Loaded }
/**
 * Speichern mit Prüfung des Stands: Hat inzwischen jemand anderes gespeichert (`conflict`) oder würde eine leere Liste
 * vorhandene Zeilen ersetzen (`empty`), wird NICHT geschrieben; die Oberfläche fragt nach und ruft mit `force` erneut.
 */
export async function saveSalary(budget: number, rows: SalaryRow[], stamp: string, by: string, force: { conflict?: boolean; empty?: boolean } = {}): Promise<SaveResult> {
  const snap = await getDoc(current())
  const data = (snap.exists() ? snap.data() : {}) as SalaryDoc
  const now: Loaded = { budget: data.budget !== undefined ? Number(data.budget) : budget, rows: Array.isArray(data.employees) ? data.employees : [], stamp: data.lastModifiedAt || '' }
  if (now.stamp !== stamp && !force.conflict) return { kind: 'conflict', by: data.lastModifiedBy || '', at: now.stamp, current: now }
  if (rows.length === 0 && now.rows.length > 0 && !force.empty) return { kind: 'empty', count: now.rows.length, current: now }
  const next = buildSalaryDoc(budget, rows, by)
  await setDoc(current(), next)
  return { kind: 'saved', stamp: next.lastModifiedAt }
}

export const grantAccess = (email: string, role: 'manager' | 'executive', teamMemberIds: unknown[], flags: { accessSalary: boolean; accessGoals: boolean }, by: string) =>
  setDoc(doc(firebase().db, 'salaryReviewAccess', accessKey(email)), accessEntry(email, role, teamMemberIds, flags, by))
export const revokeAccess = (email: string) => deleteDoc(doc(firebase().db, 'salaryReviewAccess', accessKey(email)))
