'use client'
import { create } from 'zustand'
import { de, type Texts } from './de'
import { it } from './it'
import { en } from './en'

// Eine Stelle für alle Texte und die Sprachwahl. Die Wahl merkt sich der Browser (eigener Schlüssel der neuen App).
export type Lang = 'de' | 'it' | 'en'
export const LANGS: Lang[] = ['de', 'it', 'en']
const KEY = 'nw_web_lang'
const all: Record<Lang, Texts> = { de, it, en }

const store = create<{ lang: Lang }>(() => ({ lang: 'de' }))

export function setLang(lang: Lang) {
  store.setState({ lang })
  document.documentElement.lang = lang
  try { localStorage.setItem(KEY, lang) } catch { /* ohne Speicher gilt die Wahl bis zum Schließen */ }
}

/** Beim Start im Browser: die gemerkte Sprache übernehmen. Der Server liefert immer Deutsch aus. */
export function restoreLang() {
  let saved: string | null = null
  try { saved = localStorage.getItem(KEY) } catch { /* kein Speicher: Deutsch */ }
  if ((saved === 'it' || saved === 'en') && saved !== store.getState().lang) setLang(saved)
}

export const useLang = () => store((s) => s.lang)
export const useTexts = (): Texts => all[store((s) => s.lang)]
/** Zahlen- und Datumsformat der gewählten Sprache (für Helfer außerhalb von Komponenten; beim Rendern aufrufen). */
export const locale = () => all[store.getState().lang].locale
