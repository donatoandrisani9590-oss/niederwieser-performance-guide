'use client'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { onAuthStateChanged, signOut as fbSignOut, type User } from 'firebase/auth'
import { collection, doc, getCountFromServer, getDoc, query, where } from 'firebase/firestore'
import { firebase } from '@/data/firebase'
import { verifyRequired, watchLocked, watchMustChange } from '@/data/users'
import { isHrAdmin, type Role } from '@/domain/roles'
import { accessFor, accessKey, type SalaryAccessDoc } from '@/domain/salary'

interface AuthState {
  /** undefined: wird noch geprüft · null: nicht angemeldet */
  user: User | null | undefined
  roles: Role[]
  /** Zugriff auf die Gehaltsrunde: HR oder eingeladen (salaryReviewAccess) */
  salary: boolean
  /** Zugriff auf das Ziel-Dashboard: HR oder eingeladen */
  goalsBoard: boolean
  /** 'verify': Das Konto muss erst seine E-Mail-Adresse bestätigen · 'checking': wird geprüft */
  gate: 'verify' | 'password' | 'checking' | null
  lockedOut: boolean
  displayName: string
  /** Nach einer Änderung am eigenen Konto (Name): Anzeige neu lesen */
  refresh: () => void
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthState>({ user: undefined, roles: [], salary: false, goalsBoard: false, gate: null, lockedOut: false, displayName: '', refresh: () => {}, signOut: async () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [team, setTeam] = useState<{ uid: string; count: number } | null>(null)
  const [tick, setTick] = useState(0)

  // Von HR gesperrt und deshalb abgemeldet: Die Anmeldeseite sagt, warum (bis zur nächsten Anmeldung)
  const [lockedOut, setLockedOut] = useState(false)
  useEffect(() => onAuthStateChanged(firebase().auth, (u) => { if (u && !u.isAnonymous) setLockedOut(false); setUser(u && !u.isAnonymous ? u : null) }), [])

  // Von HR gesperrt: abmelden (HR selbst ist ausgenommen, damit sich niemand aus der Verwaltung aussperrt)
  useEffect(() => {
    if (!user || isHrAdmin(user.email)) return
    return watchLocked(user.uid, () => { setLockedOut(true); void fbSignOut(firebase().auth) })
  }, [user])

  // Unbestätigte Adresse: neue Konten (und alle, sobald HR es verlangt) bestätigen erst, wie in der bisherigen App
  const [verify, setVerify] = useState<{ uid: string; required: boolean } | null>(null)
  useEffect(() => {
    let alive = true
    if (!user || user.emailVerified) return
    const uid = user.uid
    verifyRequired(uid).then((required) => { if (alive) setVerify({ uid, required }) })
    return () => { alive = false }
  }, [user])
  // Initialpasswort von HR: erst ein eigenes Passwort festlegen (neues Feld mustChangePassword im Konto-Eintrag)
  const [mustChange, setMustChange] = useState<{ uid: string; must: boolean } | null>(null)
  useEffect(() => {
    if (!user) return
    const uid = user.uid
    return watchMustChange(uid, (must) => setMustChange({ uid, must }))
  }, [user])
  const verifyGate: AuthState['gate'] = !user || user.emailVerified ? null : verify && verify.uid === user.uid ? (verify.required ? 'verify' : null) : 'checking'
  const gate: AuthState['gate'] = verifyGate || (user && mustChange && mustChange.uid === user.uid && mustChange.must ? 'password' : null)

  // Führungskraft ist, wer ein eigenes Team hat (wie in der bisherigen App). Nur zählen, keine Inhalte laden.
  useEffect(() => {
    let alive = true
    if (!user) return
    const uid = user.uid
    const members = collection(firebase().db, 'teamMembers')
    const count = (q: Parameters<typeof getCountFromServer>[0]) => getCountFromServer(q).then((snap) => snap.data().count).catch(() => 0)
    const mail = (user.email || '').toLowerCase()
    // eigene Mitarbeiter und solche, die eine andere Führungskraft mit mir geteilt hat
    Promise.all([count(query(members, where('userId', '==', uid))), mail ? count(query(members, where('sharedWith', 'array-contains', mail))) : 0])
      .then(([own, shared]) => { if (alive) setTeam({ uid, count: own + shared }) })
    return () => { alive = false }
  }, [user])
  // Gehaltsrunde: HR immer, sonst nur mit eigenem Eintrag in salaryReviewAccess (wie in der bisherigen App)
  const [invited, setInvited] = useState<{ uid: string; salary: boolean; goals: boolean } | null>(null)
  useEffect(() => {
    let alive = true
    if (!user || !user.email || isHrAdmin(user.email)) return
    const uid = user.uid, email = user.email
    getDoc(doc(firebase().db, 'salaryReviewAccess', accessKey(email)))
      .then((snap) => { const a = snap.exists() ? accessFor(email, [snap.data() as SalaryAccessDoc], false) : null; if (alive) setInvited({ uid, salary: !!a?.accessSalary, goals: !!a?.accessGoals }) })
      .catch(() => { if (alive) setInvited({ uid, salary: false, goals: false }) })
    return () => { alive = false }
  }, [user])
  const mine = user && invited && invited.uid === user.uid ? invited : null
  const salary = !!user && (isHrAdmin(user.email) || !!mine?.salary)
  const goalsBoard = !!user && (isHrAdmin(user.email) || !!mine?.goals)
  // Das Ergebnis gilt nur für das Konto, für das es geladen wurde
  const teamSize = user && team && team.uid === user.uid ? team.count : 0

  const value = useMemo<AuthState>(() => {
    const roles: Role[] = []
    if (user) {
      if (isHrAdmin(user.email)) roles.push('hr')
      if (teamSize > 0) roles.push('manager')
      roles.push('employee')
    }
    const displayName = user ? (user.displayName || (user.email || '').split('@')[0]) : ''
    return { user, roles, salary, goalsBoard, gate, lockedOut, displayName, refresh: () => setTick((n) => n + 1), signOut: () => fbSignOut(firebase().auth) }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `tick`: der Name steht am selben Konto-Objekt
  }, [user, teamSize, salary, goalsBoard, gate, lockedOut, tick])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
