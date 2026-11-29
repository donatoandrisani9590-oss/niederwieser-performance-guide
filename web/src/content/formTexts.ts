import form from './form.json'
import type { Lang } from '@/i18n'

// Beschriftungen und Kurz-Anker des Beurteilungsbogens im Wortlaut der bisherigen App
// (erzeugt von scripts/content-from-old-app.mjs).
export type FormTexts = (typeof form)['de']
export const formTexts = (lang: Lang): FormTexts => form[lang]
