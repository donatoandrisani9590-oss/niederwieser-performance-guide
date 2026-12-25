import type { Texts } from '@/i18n/de'
import type { Role } from '@/domain/roles'
import type { IconName } from '@/ui/components/Icon'

// Navigation als Daten: dieselben Einträge für Seitenleiste, Handy-Menü, Wegweiser und Startseite.
export interface NavEntry { href: string; label: string; icon: IconName; roles: Role[]; stage: number; text: string }

export function navEntries(t: Texts): NavEntry[] {
  const all: Role[] = ['hr', 'manager', 'employee']
  return [
    { href: '/', label: t.nav.start, icon: 'home', roles: all, stage: 0, text: '' },
    { href: '/ich', label: t.nav.me, icon: 'user', roles: all, stage: 0, text: t.areas.me.text },
    { href: '/team', label: t.nav.team, icon: 'users', roles: ['hr', 'manager'], stage: 0, text: t.areas.team.text },
    { href: '/hr', label: t.nav.hr, icon: 'building', roles: ['hr'], stage: 0, text: t.areas.hr.text },
    { href: '/gehalt', label: t.nav.salary, icon: 'table', roles: ['hr'], stage: 0, text: t.areas.salary.text },
    { href: '/ziele', label: t.nav.goals, icon: 'compare', roles: ['hr'], stage: 0, text: t.areas.goals.text },
    { href: '/wissen', label: t.nav.knowledge, icon: 'info', roles: all, stage: 0, text: t.areas.knowledge.text },
  ]
}

/** Eine Unterseite eines Bereichs: Adresse, Beschriftung der Werkzeug-Karte, Symbol. */
export interface SubPage { href: string; label: string; icon: IconName }
export interface SubPageGroup { group: string; items: SubPage[] }

/** HR-Unterseiten in drei Gruppen (auswerten, Personen, Daten): eine Quelle für die Werkzeug-Karten auf /hr und für
 *  die Unter-Navigation der Seitenleiste (U08). Der Knopf „Sicherung erstellen“ ist eine Aktion, keine Seite, und
 *  steht deshalb nur bei den Karten. `sync`: der Abgleich mit dem Personalsystem ist eingeschaltet (data/syncFlag);
 *  `handover`: die Seite „Übergabe“ ist eingeschaltet (data/handoverFlag); `people`: „Alle Personen“ (data/januaryFlags). */
export function hrPages(t: Texts, sync = false, handover = false, people = false): SubPageGroup[] {
  const h = t.hr
  return [
    { group: h.toolGroups.analyse, items: [{ href: '/hr/auswertungen', label: h.stats.open, icon: 'sliders' }, { href: '/hr/versionen', label: h.versions.open, icon: 'history' }, { href: '/hr/protokoll', label: h.audit.open, icon: 'shield-check' }] },
    { group: h.toolGroups.people, items: [...(people ? [{ href: '/hr/personen', label: h.people.open, icon: 'users' as const }] : []), { href: '/hr/benutzer', label: h.users.open, icon: 'users' }, { href: '/hr/zugaenge', label: h.access.open, icon: 'user-plus' }, { href: '/hr/zuordnung', label: h.lines.open, icon: 'network' }, { href: '/hr/teams', label: h.teams.open, icon: 'users' }, ...(sync ? [{ href: '/hr/abgleich', label: h.sync.open, icon: 'compare' as const }] : [])] },
    { group: h.toolGroups.data, items: [{ href: '/hr/sicherung', label: h.backupPage.open, icon: 'upload' }, { href: '/hr/papierkorb', label: h.trash.open, icon: 'trash' }, ...(handover ? [{ href: '/hr/uebergabe', label: h.handover.open, icon: 'send' as const }] : [])] },
  ]
}

/** Unter-Navigation „HR-Bereiche“: nur für HR und nur auf einer HR-Unterseite (auf /hr selbst stehen die Karten). */
export const showHrAreas = (roles: Role[], pathname: string): boolean => roles.includes('hr') && pathname.startsWith('/hr/')

/** Ist dieser Unterpunkt die aktuelle Seite (auch mit tieferem Pfad darunter)? */
export const isCurrent = (href: string, pathname: string): boolean => pathname === href || pathname.startsWith(href + '/')

/** Namen der Unterseiten für den Wegweiser (Hauptseiten kommen aus navEntries). */
export function pageTitles(t: Texts): Record<string, string> {
  return { '/wissen/gps': t.knowledge.gps.title, '/wissen/stufen': t.knowledge.levels.title, '/wissen/kompetenzen': t.knowledge.competencies.title, '/wissen/ablauf': t.knowledge.cycle.title, '/wissen/glossar': t.knowledge.glossary.title, '/ich/selbstreflexion': t.selfForm.name, '/hr/papierkorb': t.hr.trash.title, '/hr/protokoll': t.hr.audit.title, '/hr/zuordnung': t.hr.lines.title, '/hr/teams': t.hr.teams.title, '/hr/abgleich': t.hr.sync.title, '/hr/uebergabe': t.hr.handover.title, '/hr/personen': t.hr.people.title, '/hr/zugaenge': t.hr.access.title, '/hr/auswertungen': t.hr.stats.title, '/hr/sicherung': t.hr.backupPage.title, '/hr/versionen': t.hr.versions.title, '/hr/benutzer': t.hr.users.title, '/team/kalibrierung': t.cal.title, '/team/selbst': t.reader.kinds.self, '/team/ziele': t.form.goalsName, '/team/zwischenstand': t.progress.title, '/team/akte': t.file.title, '/team/beurteilung': t.form.reviewName }
}

/** Unterseiten, die diese Person ohne weitere Angabe in der Adresse öffnen kann: HR-Seiten nur für HR (Abgleich,
 *  Übergabe und Alle Personen nur mit eingeschaltetem Schalter), Team-Seiten nur mit Team-Bereich. Für Suche und KI-Assistent. */
export const openSubPages = (titles: Record<string, string>, may: { hr: boolean; team: boolean; sync: boolean; handover: boolean; people?: boolean }): string[] =>
  Object.keys(titles).filter((href) => !/^\/team\/(selbst|ziele|beurteilung|zwischenstand|akte)$/.test(href) && href !== '/ich/selbstreflexion')
    .filter((href) => (href === '/hr/abgleich' ? may.hr && may.sync : href === '/hr/uebergabe' ? may.hr && may.handover : href === '/hr/personen' ? may.hr && !!may.people : href.startsWith('/hr/') ? may.hr : href.startsWith('/team/') ? may.team : true))

/** Der Menüpunkt, zu dem eine Adresse gehört (auch für Unterseiten). */
export function activeEntry(entries: NavEntry[], pathname: string): NavEntry | undefined {
  return entries.filter((e) => e.href !== '/').find((e) => pathname === e.href || pathname.startsWith(e.href + '/')) || entries.find((e) => e.href === '/' && pathname === '/')
}

/** aria-current eines Hauptpunkts (U24): „page“ nur, wenn die Adresse genau sein Ziel ist. Auf einer Unterseite seines
 *  Bereichs (z. B. /hr/benutzer, /team/akte) markiert er nur den Ort („true“); die Seite selbst tragen der Unterpunkt
 *  und der Wegweiser. Gehört die Adresse nicht zu ihm: nichts. */
export const entryCurrent = (on: boolean, href: string, pathname: string): 'page' | 'true' | undefined => (on ? (pathname === href ? 'page' : 'true') : undefined)

/** Wegweiser: ab der zweiten Ebene. */
export function crumbs(entries: NavEntry[], titles: Record<string, string>, pathname: string): { href?: string; label: string }[] {
  const top = activeEntry(entries, pathname)
  if (!top || pathname === top.href) return []
  return [{ href: top.href, label: top.label }, { label: titles[pathname] || pathname.split('/').pop() || '' }]
}

/** Menüpunkte für ein Konto: nach Rolle; Gehaltsrunde und Ziel-Dashboard auch für Eingeladene. */
export const entriesFor = (t: Texts, roles: Role[], invited: { salary: boolean; goals: boolean }): NavEntry[] =>
  navEntries(t).filter((e) => e.roles.some((r) => roles.includes(r)) || (e.href === '/gehalt' && invited.salary) || (e.href === '/ziele' && invited.goals))

/** Seitenleiste (U08b): Um wie viele Pixel ihr Rollbereich rollen muss, damit der aktuelle Eintrag ganz zu sehen ist
 *  (negativ: nach oben). 0, solange er schon ganz zu sehen ist: kein Springen. Sonst steht er danach mit `gap` Abstand
 *  am näheren Rand; ist er höher als der Bereich, zählt sein Anfang. Lagen wie aus getBoundingClientRect. */
export function revealDelta(item: { top: number; bottom: number }, view: { top: number; bottom: number }, gap = 0): number {
  if (item.top >= view.top && item.bottom <= view.bottom) return 0
  const up = item.top - view.top - gap
  if (item.top < view.top) return up
  return Math.min(item.bottom - view.bottom + gap, up)
}
