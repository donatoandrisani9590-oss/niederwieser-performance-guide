'use client'
// Inzwischen gelöscht G1 (Entscheidung des Auftraggebers vom 08.12.2026, Antwort 2 „ja“), Schalter beim Bauen.
// NEXT_PUBLIC_NW_GELOESCHT=on: Speichern legt eine inzwischen gelöschte Beurteilung oder Zielvereinbarung nicht mehr
// still neu an (saveDocument in data/documents.ts); die Selbstreflexion zeigt statt einer Fehlermeldung den Hinweis
// „Inzwischen gelöscht“ (SelfForm.write, Inzwischen gelöscht G3). Standardmäßig aus, dann speichert die App wie bisher.
// Im Teststand ohne echte Daten immer an; einen Browser-Schlüssel gibt es nicht. Der Wert wird beim Bauen eingesetzt:
// Einschalten und Ausschalten heißt neu veröffentlichen. G1 bis G3 gelten zusammen (G1 allein zeigt nur die allgemeine
// Meldung „Es ist ein Fehler aufgetreten“ ohne Weg zurück). Mit G3 wird die Variable mit dem Ausrollen eingeschaltet
// (Entscheidung vom 08.12.2026, Antwort 8). Notaus: Variable löschen, neu veröffentlichen.
import { deletedCheckOn } from '@/domain/deletedMeanwhile'
import { IS_LIVE } from './firebase'

export const deletedNoticeOn = () => deletedCheckOn({ env: process.env.NEXT_PUBLIC_NW_GELOESCHT, live: IS_LIVE })
