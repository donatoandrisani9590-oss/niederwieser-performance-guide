'use client'
// Nachträgliche Änderung freigegebener Beurteilungen (Wunsch der Führungskräfte, Entscheidungen des Auftraggebers vom
// 21.12.2026), Schalter beim Bauen. NEXT_PUBLIC_NW_NACHAENDERN=on zeigt der Führungskraft den Knopf „Änderung freigeben“.
// Im Teststand ohne echte Daten auch über den Browser-Schlüssel nw_web_nachaendern = '1'. Standardmäßig aus: dann verhält
// sich die App genau wie vorher. Schon gespeicherte Änderungen (sharedHistory) bleiben auch ohne Schalter für den
// Mitarbeiter sichtbar, damit nichts unbemerkt in der Unterlage steht. Ein- und Ausschalten heißt neu veröffentlichen.
import { featureOn } from '@/domain/goalsBackfill'
import { IS_LIVE } from './firebase'

const testFlag = () => { try { return typeof window !== 'undefined' && window.sessionStorage.getItem('nw_web_nachaendern') === '1' } catch { return false } }
export const reshareOn = () => featureOn({ env: process.env.NEXT_PUBLIC_NW_NACHAENDERN, live: IS_LIVE, test: !IS_LIVE && testFlag() })
