'use client'
// Übergabe an das Personalsystem vorbereiten (docs/konzept/UEBERGABE.md, 22.12.2026), Schalter beim Bauen.
// NEXT_PUBLIC_NW_UEBERGABE=on zeigt HR die Seite /hr/uebergabe. Im Teststand ohne echte Daten auch über den
// Browser-Schlüssel nw_web_uebergabe = '1'. Standardmäßig aus: dann gibt es keinen Verweis dorthin, und die Seite sagt nur,
// dass sie nicht freigeschaltet ist.
import { featureOn } from '@/domain/goalsBackfill'
import { IS_LIVE } from './firebase'

const testFlag = () => { try { return typeof window !== 'undefined' && window.sessionStorage.getItem('nw_web_uebergabe') === '1' } catch { return false } }
export const handoverOn = () => featureOn({ env: process.env.NEXT_PUBLIC_NW_UEBERGABE, live: IS_LIVE, test: !IS_LIVE && testFlag() })
