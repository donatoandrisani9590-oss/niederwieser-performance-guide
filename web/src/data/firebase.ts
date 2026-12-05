'use client'
// Verbindung zur Datenbank und Anmeldung. EINE Stelle für die ganze App.
//
// Sicherheit: Die neue App spricht nur dann mit den echten Daten, wenn das ausdrücklich eingeschaltet ist
// (NEXT_PUBLIC_NW_BACKEND=live). In jedem anderen Fall verbindet sie sich mit dem lokalen Emulator.
// So kann ein Entwicklungs- oder Teststand nie versehentlich echte Daten lesen oder schreiben.
import { deleteApp, initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app'
import { getAuth, connectAuthEmulator, initializeAuth, inMemoryPersistence, type Auth } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore'
import { getStorage, type FirebaseStorage } from 'firebase/storage'

// Öffentliche Web-Konfiguration des Projekts (dieselbe wie in der bisherigen App; kein Geheimnis)
const firebaseConfig = {
  apiKey: 'AIzaSyCxQ9qLHls7RAUWmOkOSAg1E9-wzfRIAYc',
  authDomain: 'performance-manager-b0967.firebaseapp.com',
  projectId: 'performance-manager-b0967',
  storageBucket: 'performance-manager-b0967.firebasestorage.app',
  messagingSenderId: '191493540566',
  appId: '1:191493540566:web:a64b78148c01a8fc089777',
}

export const IS_LIVE = process.env.NEXT_PUBLIC_NW_BACKEND === 'live'

// storage: der Dateispeicher für PDFs. Nur mit echten Daten; im Test- und Entwicklungsstand gibt es keinen
// (kleine Dateien liegen dann wie in der bisherigen App direkt in der Unterlage).
let cached: { app: FirebaseApp; auth: Auth; db: Firestore; storage: FirebaseStorage | null } | null = null

export function firebase() {
  if (cached) return cached
  const fresh = getApps().length === 0
  const app = fresh ? initializeApp(firebaseConfig) : getApp()
  const auth = getAuth(app)
  const db = getFirestore(app)
  if (fresh && !IS_LIVE) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  cached = { app, auth, db, storage: IS_LIVE ? getStorage(app) : null }
  return cached
}

/**
 * Getrennte Anmelde-Instanz ohne gespeicherte Sitzung (für „Konto anlegen“ durch HR): Die Anmeldung der HR-Person
 * bleibt unberührt. Nach Gebrauch `close()` aufrufen.
 */
export function secondaryAuth(): { auth: Auth; close: () => void } {
  const app = initializeApp(firebaseConfig, 'nw-hr-create-' + Date.now())
  const auth = initializeAuth(app, { persistence: inMemoryPersistence })
  if (!IS_LIVE) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  // Aufräumen ohne darauf zu warten: Das Schließen darf den Lauf nicht aufhalten
  return { auth, close: () => { deleteApp(app).catch((e) => console.warn('Zweite App-Instanz nicht geschlossen:', e)) } }
}
