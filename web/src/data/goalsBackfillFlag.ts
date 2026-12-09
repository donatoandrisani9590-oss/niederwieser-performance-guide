'use client'
// Ziele-Nachtrag Z1 (Entscheidungen des Auftraggebers vom 08.12.2026), Schalter beim Bauen. NEXT_PUBLIC_NW_ZIELE_NACHTRAG=on
// schaltet die ganze Reihe ein, zuerst die Besitzer-Korrektur: Legt HR oder ein Mitbeurteilender eine NEUE
// Zielvereinbarung an, gehört sie der Führungskraft der Person (domain/goalsBackfill.ts, ownerForNewDoc). Im Teststand
// ohne echte Daten auch über den Browser-Schlüssel nw_web_ziele_nachtrag = '1'. Standardmäßig aus: dann verhält sich die
// App genau wie vorher. Eingeschaltet wird erst nach der Platz-Prüfung gegen die Sicherung. Der Wert wird beim Bauen
// eingesetzt: Ein- und Ausschalten heißt neu veröffentlichen.
import { featureOn } from '@/domain/goalsBackfill'
import { IS_LIVE } from './firebase'

const testFlag = () => { try { return typeof window !== 'undefined' && window.sessionStorage.getItem('nw_web_ziele_nachtrag') === '1' } catch { return false } }
export const zieleNachtragOn = () => featureOn({ env: process.env.NEXT_PUBLIC_NW_ZIELE_NACHTRAG, live: IS_LIVE, test: !IS_LIVE && testFlag() })
