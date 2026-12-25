'use client'
// Januar-Paket (24.12.2026, docs/konzept/JANUAR-PAKET.md): drei Schalter beim Bauen, jeder für sich, standardmäßig aus.
// - NEXT_PUBLIC_NW_NICHT_BEWERTET=on: Neue Beurteilungen zeigen „Noch nicht bewertet“, bis eine Stufe gewählt ist.
// - NEXT_PUBLIC_NW_GESPRAECHSTERMIN=on: Der Mitarbeiter sieht den für ihn eingetragenen Gesprächstermin.
// - NEXT_PUBLIC_NW_ALLE_PERSONEN=on: HR bekommt die Seite /hr/personen mit dem Stand aller Personen.
// Im Teststand ohne echte Daten wirkt auch der Browser-Schlüssel mit dem Wert '1' (wie bei data/handoverFlag).
import { featureOn } from '@/domain/goalsBackfill'
import { IS_LIVE } from './firebase'

const testFlag = (key: string) => { try { return !IS_LIVE && typeof window !== 'undefined' && window.sessionStorage.getItem(key) === '1' } catch { return false } }

export const unratedOn = () => featureOn({ env: process.env.NEXT_PUBLIC_NW_NICHT_BEWERTET, live: IS_LIVE, test: testFlag('nw_web_nicht_bewertet') })
export const meetingDateOn = () => featureOn({ env: process.env.NEXT_PUBLIC_NW_GESPRAECHSTERMIN, live: IS_LIVE, test: testFlag('nw_web_gespraechstermin') })
export const peopleOn = () => featureOn({ env: process.env.NEXT_PUBLIC_NW_ALLE_PERSONEN, live: IS_LIVE, test: testFlag('nw_web_alle_personen') })
