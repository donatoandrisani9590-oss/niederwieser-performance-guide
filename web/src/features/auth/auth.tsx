'use client'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { onAuthStateChanged, signOut as fbSignOut, type User } from 'firebase/auth'
import { collection, getCountFromServer, query, where } from 'firebase/firestore'
import { firebase } from '@/data/firebase'
import { isHrAdmin, type Role } from '@/domain/roles'

interface AuthState {
  /** undefined: wird noch geprüft · null: nicht angemeldet */
  user: User | null | undefined
  roles: Role[]
  displayName: string
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthState>({ user: undefined, roles: [], displayName: '', signOut: async () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [team, setTeam] = useState<{ uid: string; count: number } | null>(null)

  useEffect(() => onAuthStateChanged(firebase().auth, (u) => setUser(u && !u.isAnonymous ? u : null)), [])

  // Führungskraft ist, wer ein eigenes Team hat (wie in der bisherigen App). Nur zählen, keine Inhalte laden.
  useEffect(() => {
    let alive = true
    if (!user) return
    const uid = user.uid
    getCountFromServer(query(collection(firebase().db, 'teamMembers'), where('userId', '==', uid)))
      .then((snap) => { if (alive) setTeam({ uid, count: snap.data().count }) })
      .catch(() => { if (alive) setTeam({ uid, count: 0 }) })
    return () => { alive = false }
  }, [user])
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
    return { user, roles, displayName, signOut: () => fbSignOut(firebase().auth) }
  }, [user, teamSize])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
