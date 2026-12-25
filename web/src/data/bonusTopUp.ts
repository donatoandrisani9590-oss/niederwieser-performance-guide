'use client'
// Sonderaufstockung zum Bonus (Wunsch des Auftraggebers vom 07.12.2026), Schalter im Browser.
// NEXT_PUBLIC_NW_SONDERBONUS=on schaltet die EINGABE frei, im Teststand auch der Browser-Schlüssel nw_web_sonderbonus
// (nur ohne echte Daten). Standardmäßig aus. Eintragen darf auch mit Schalter nur die Führungskraft (Sonderaufstockung P2),
// über den Knopf „Sonderaufstockung hinzufügen“ (P3). Sonderaufstockung P7/P8: Mit Schalter sieht HR die Spalte in der
// Gehaltsrunde und den Knopf für die eigene CSV-Datei auch, wenn noch nichts gespeichert ist. Eine schon gespeicherte
// Aufstockung bleibt ohne Schalter überall nur lesend sichtbar (Bogen, Lese-Ansicht, „Mein Bereich“, Gehaltsrunde, CSV),
// damit kein Betrag unbemerkt in der Unterlage steht. Der Wert wird beim Bauen eingesetzt: Einschalten heißt neu veröffentlichen.
import { IS_LIVE } from './firebase'

const testFlag = () => { try { return typeof window !== 'undefined' && window.sessionStorage.getItem('nw_web_sonderbonus') === '1' } catch { return false } }
export const topUpInputOn = () => process.env.NEXT_PUBLIC_NW_SONDERBONUS === 'on' || (!IS_LIVE && testFlag())
