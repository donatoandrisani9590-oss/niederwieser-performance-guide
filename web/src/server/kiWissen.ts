// KI-Assistent: das Handbuch, das der Assistent bei jeder Frage vor sich hat. Es entsteht aus den Texten der App
// selbst (Ablauf, Stufen, GPS, Rundgänge je Seite, Glossar, Kompetenzen mit Verhaltensankern) und bleibt dadurch
// von allein auf dem Stand der Oberfläche. Liegt nur auf dem Server und enthält keine Daten von Personen.
import compDe from '@/content/competencies.de.json'
import compEn from '@/content/competencies.en.json'
import compIt from '@/content/competencies.it.json'
import glossary from '@/content/glossary.json'
import { RESULT_BANDS } from '@/domain/gps'
import { de } from '@/i18n/de'
import { en } from '@/i18n/en'
import { it } from '@/i18n/it'
import type { KiLang } from './ki'

type Comp = { category: string; title: string; definition: string; levels: { level: number; text: string }[] }
const TEXTS = { de, en, it }
const COMPS = { de: compDe, en: compEn, it: compIt } as Record<KiLang, { standard: Comp[]; production: Comp[] }>
const GLOSSARY = glossary as Record<KiLang, { title: string; text: string }[]>

/** Rollen und Grenzen: bewusst von Hand geschrieben, weil es in der App über viele Seiten verteilt steht. */
const ROLES = [
  '## Rollen und was sie in der App können',
  '- Mitarbeiter: sieht „Start“, „Mein Bereich“ und „Wissen“. In „Mein Bereich“ stehen je Geschäftsjahr die eigenen Ziele, die eigene Selbstreflexion und die eigene Beurteilung. Die Beurteilung erscheint erst, wenn die Führungskraft sie abgeschlossen und freigegeben hat. Vereinbarte Ziele und freigegebene Beurteilungen erscheinen nur mit bestätigter E-Mail-Adresse. Die Selbstreflexion füllt die Person selbst aus: „Entwurf speichern“ zeigt der Führungskraft nur, dass es einen Entwurf gibt; erst „Abschicken“ sendet den Inhalt. Wer einen persönlichen Link bekommen hat, kann die Selbstreflexion auch ohne Konto ausfüllen.',
  '- Führungskraft: zusätzlich „Mein Team“. Dort je Person der Stand von Selbstreflexion, Beurteilung und Zielvereinbarung, der nächste Schritt, der Zwischenstand unter dem Jahr, die Akte mit allen Jahren und die Kalibrierung. Die Führungskraft erstellt Zielvereinbarung und Beurteilung („Entwurf speichern“ sichert, „Abschließen“ macht fertig), führt das Gespräch und gibt die Beurteilung danach für die Person frei. Sie kann zur Selbstreflexion einladen, Mitarbeiter hinzufügen und eine Person mit weiteren Führungskräften teilen.',
  '- HR: sieht alles und hat zusätzlich den Bereich „HR“: Stand je Führungskraft, alle Unterlagen, Benutzer, Zugänge, Berichtslinien, Versionen, Protokoll, Auswertungen, Sicherung, Papierkorb, Jahr abschließen und Sammel-Freigabe. „Gehaltsrunde“ und „Ziel-Dashboard“ sieht HR und wer von HR dafür eingeladen wurde.',
  '- Der KI-Assistent: beantwortet Fragen, formuliert und bereitet vor. Er klickt nichts an, speichert nichts und setzt keine Stufe. Er sieht nur, was mit der Frage mitgesendet wird: den geöffneten Bogen und die Unterlagen, die die fragende Person selbst sehen darf.',
].join('\n')

const cache = new Map<KiLang, string>()
/** Das Handbuch in der Sprache der Anfrage (einmal je Sprache gebaut). */
export function kiHandbook(lang: KiLang): string {
  const hit = cache.get(lang)
  if (hit) return hit
  const t = TEXTS[lang], out: string[] = ['# Handbuch Performance Manager']
  out.push(`## ${t.cycle.title}`, t.cycle.lead, ...t.cycle.steps.map((s) => `- ${s.title} (${s.when}): ${s.text} ${t.cycle.cols.you}: ${s.you} ${t.cycle.cols.lead}: ${s.lead}`), `${t.cycle.yearTitle} ${t.cycle.yearText}`)
  out.push(`## ${t.levels.title}`, t.levels.lead, ...t.levels.names.map((n, i) => `- ${i + 1} ${n}: ${t.levels.texts[i]}`), `${t.levels.compTitle}: ${t.levels.compText}`, `${t.levels.rulesTitle}:`, ...t.levels.rules.map((r) => `- ${r.title}: ${r.text}`))
  out.push(`${t.levels.goalTitle}: ${t.levels.goalText}`, ...t.gps.ranges.map((r, i) => `- ${r}: ${t.gps.level} ${i + 1} (${t.gps.levelNames[i]})`))
  out.push(`${t.levels.resultTitle}: ${t.levels.resultText}`, ...[...RESULT_BANDS].reverse().map((b) => `- ${b.min.toFixed(2)} – ${b.max.toFixed(2)}: ${t.levels.resultNames[b.level - 1]}`))
  out.push(`## ${t.gps.title}`, t.gps.lead, `${t.gps.step1}: ${t.gps.step1Text}`, `${t.gps.step2}: ${t.gps.step2Text}`, `${t.gps.leader}: ${t.gps.leaderHint}`, `${t.gps.core}: ${t.gps.coreNames.join(', ')}`, `${t.gps.lead2}: ${t.gps.leadNames.join(', ')}`)
  out.push(`## ${t.knowledge.glossary.title}`, ...(GLOSSARY[lang] || GLOSSARY.de).map((g) => `- ${g.title}: ${g.text}`))
  out.push(ROLES)
  out.push('## Seiten der App', ...Object.values(t.areas).map((a) => `- ${a.title}: ${a.text}`))
  for (const page of Object.values(t.tour.pages) as { intro: string[]; byRole?: Record<string, string>; steps: string[][] }[]) {
    out.push(`### ${page.intro[0]}`, page.intro[1], ...Object.entries(page.byRole || {}).map(([role, text]) => `(${role}) ${text}`), ...page.steps.map(([title, text]) => `- ${title}: ${text}`))
  }
  out.push(`${t.search.title} (${t.search.shortcut}): ${t.search.tip}`)
  for (const set of ['standard', 'production'] as const) {
    out.push(`## ${t.comp.title} – ${t.comp.set}: ${t.comp.sets[set]}`, t.comp.lead)
    for (const c of COMPS[lang][set]) out.push(`### ${c.title} (${c.category === 'core' ? t.comp.groups.core : t.comp.groups.leadership})`, c.definition, ...c.levels.map((l) => `${t.comp.level(l.level)}: ${l.text}`))
  }
  const text = out.join('\n')
  cache.set(lang, text)
  return text
}
