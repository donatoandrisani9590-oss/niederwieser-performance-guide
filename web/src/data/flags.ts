'use client'
import { useSyncExternalStore } from 'react'
import { IS_LIVE } from './firebase'

// Schalter für neue Funktionen. Standard: aus. Mit echten Daten entscheidet allein die Einstellung bei Vercel;
// im Teststand lässt sich ein Schalter zusätzlich für Prüfungen einschalten (nur einschalten, wie bei der Leseprobe).
const testFlag = (key: string) => { try { return window.sessionStorage.getItem(key) === '1' } catch { return false } }
const MASTER = process.env.NEXT_PUBLIC_NW_STAMMDATEN === 'on'
/** HR-Stammdaten: Sammel-Zuordnung, Datei, Zurücknehmen, Stammdaten ändern, „zuletzt gesendet“. */
export const useMasterData = () => useSyncExternalStore(() => () => {}, () => MASTER || (!IS_LIVE && testFlag('nw_web_stammdaten')), () => MASTER)
