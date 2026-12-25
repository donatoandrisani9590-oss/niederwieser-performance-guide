// Ziele-Nachtrag (Entscheidungen des Auftraggebers vom 08.12.2026, Antworten 3 und 4, Interview Runde 1 bis 3): HR legt
// eine Zielvereinbarung an, auch nachträglich. Reine Funktionen ohne Firebase. Gelesen wird in data/goalsBackfill.ts,
// der Schalter steht in data/goalsBackfillFlag.ts, angewandt wird beim Öffnen des Bogens (features/forms/useFormContext.ts).
// Besitzer Beurteilung B1: Die Besitzer-Regel (ownerForNewDoc) gilt auch für neue Beurteilungen, die HR anlegt.
// Ziele-Nachtrag Z2: keine doppelte digitale Zielvereinbarung (goalsFor, goalsServerCheck, goalsRaceCheck), nur bei kind 'goals'.
// Ziele-Nachtrag Z3: Einstieg „Nachträglich anlegen“ in der Akte (goalsBackfillEntry), nur HR, nur mit Schalter.
import { displayNameOf } from './documents.ts'
import { memberStatus, type AppraisalDoc, type MemberDoc } from './placement.ts'

/**
 * Ziele-Nachtrag Z1: Schalter NEXT_PUBLIC_NW_ZIELE_NACHTRAG. Mit echten Daten (live) nur mit genau „on“; im Teststand
 * ohne echte Daten zusätzlich über den Browser-Schlüssel (test). Standardmäßig aus, auch im Teststand.
 */
export function featureOn(o: { env?: string; live: boolean; test: boolean }): boolean {
  return o.env === 'on' || (!o.live && o.test)
}

export type OwnerKind = 'goals' | 'review'
/**
 * Ziele-Nachtrag Z1: Für diese Arten gehört eine NEUE Unterlage, die HR anlegt, der Führungskraft der Person
 * (teamMembers.userId). Besitzer Beurteilung B1: auch die Beurteilung, hinter demselben Schalter (Entscheidung des
 * Auftraggebers vom 08.12.2026, Antwort 1). Gleiche Regel, gleicher Name; ZV-Wege hängen nie an onBehalf allein.
 */
export const OWNER_FIX_KINDS: readonly OwnerKind[] = ['goals', 'review']
/** NEUE Unterlage von Mitbeurteilenden (member.sharedWith) nur bei Zielvereinbarungen (Interview Runde 1, Antwort 3); bei Beurteilungen bleibt es wie heute. */
export const CO_ASSESSOR_FIX_KINDS: readonly OwnerKind[] = ['goals']

export interface OwnerProfile { fullName?: unknown; name?: unknown; email?: unknown }
export interface OwnerMember { userId?: unknown; ownerEmail?: unknown; sharedWith?: unknown; [key: string]: unknown }
export interface OwnerInput {
  kind: OwnerKind
  /** Schalter (zieleNachtragOn) */
  on: boolean
  userUid: string
  isHr: boolean
  /** in member.sharedWith und nicht selbst Besitzer des Team-Eintrags (coAssessorOf) */
  isCoAssessor: boolean
  /** weder per Kennung noch für Person und Jahr gefunden */
  isNew: boolean
  member: OwnerMember
  /** Konto-Eintrag der Führungskraft (registeredUsers/<member.userId>), null, wenn nicht gelesen oder nicht vorhanden */
  profile: OwnerProfile | null
  /** Unterlagen der Person (für den Namen der Führungskraft) */
  docs: AppraisalDoc[]
  /** eigener Anzeigename (displayNameOf), heute der Name im Bogen */
  fallbackName: string
}
export interface Owner {
  managerId: string
  managerName: string
  /** im Namen der Führungskraft angelegt (Infozeile, KI-Namen); nur zur Laufzeit, wird nie gespeichert */
  onBehalf: boolean
  /** Altbestand ohne verknüpfte Führungskraft: Besitz bleibt beim Konto, Name leer, Hinweis im Bogen */
  noOwner: boolean
}

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** Steht das Konto in der Teilen-Liste des Team-Eintrags, ohne selbst dessen Besitzer zu sein? (wie managesMember in roles.ts) */
export function coAssessorOf(member: OwnerMember, user: { uid: string; email?: string | null }): boolean {
  const mail = String(user.email || '').trim().toLowerCase()
  if (!mail || String(member.userId || '') === user.uid || !Array.isArray(member.sharedWith)) return false
  return (member.sharedWith as unknown[]).some((x) => String(x).trim().toLowerCase() === mail)
}

/**
 * Ziele-Nachtrag Z1: Name der Führungskraft für eine Unterlage, die jemand anderes in ihrem Namen anlegt. Reihenfolge:
 * Profil (fullName, name), dann die jüngste Unterlage dieser Führungskraft (Feld „Führungskraft“, sonst managerName),
 * dann ein Name aus der Adresse (Profil, sonst ownerEmail am Team-Eintrag), sonst leer. Aus den Unterlagen zählen nur
 * Zielvereinbarungen und Beurteilungen (Art leer = alte Beurteilung), keine PDFs und keine Unterlagen, die die bisherige
 * App umgeschrieben hat (_autoRepairedAt/_autoRepairedBy: dort steht oft noch der Name von HR oder der früheren
 * Führungskraft). Ein Kandidat gleich dem eigenen Namen zählt nie (nie der HR-Name, nie der des Mitbeurteilenden).
 * Die Anzeige in der Akte (PersonFileScreen) bleibt davon unberührt.
 */
export function ownerNameOf(o: { owner: string; profile: OwnerProfile | null; member: OwnerMember; docs: AppraisalDoc[]; ownName: string }): string {
  const own = text(o.ownName).toLowerCase()
  const ok = (n: string) => !!n && n.toLowerCase() !== own
  const fromDocs = o.docs
    .filter((d) => d.managerId === o.owner && d._autoRepairedAt == null && d._autoRepairedBy == null && !d.isPdfUpload && ['goals', 'review', ''].includes(String(d.type || '')))
    .sort((x, y) => String(y.updatedAt || y.createdAt || '').localeCompare(String(x.updatedAt || x.createdAt || '')))
    .flatMap((d) => [text(((d.formData || {}) as Record<string, unknown>).manager), text(d.managerName)])
  const mail = text(o.profile?.email) || text(o.member.ownerEmail)
  return [text(o.profile?.fullName), text(o.profile?.name), ...fromDocs, displayNameOf({ email: mail })].find(ok) || ''
}

/**
 * Ziele-Nachtrag Z1: Wem eine Unterlage gehört, die gerade geöffnet wird, und welcher Name im Feld „Führungskraft“ steht.
 * Heute (und ohne Schalter, bei vorhandener Unterlage, für die Führungskraft selbst): das eigene Konto und der eigene
 * Name. Mit Schalter bei einer NEUEN Unterlage einer Art aus OWNER_FIX_KINDS, die HR (oder bei Zielvereinbarungen ein
 * Mitbeurteilender) anlegt: die heutige Führungskraft der Person (teamMembers.userId, auch für frühere Jahre), Name nach
 * ownerNameOf. Altbestand ohne verknüpfte Führungskraft: legt HR an, bleibt der Besitz wie heute, der Name bleibt leer
 * (HR trägt ihn selbst ein, Interview Runde 3, Antwort 11); legt ein Mitbeurteilender an, wie heute.
 */
export function ownerForNewDoc(o: OwnerInput): Owner {
  const today: Owner = { managerId: o.userUid, managerName: o.fallbackName, onBehalf: false, noOwner: false }
  if (!o.on || !o.isNew || !OWNER_FIX_KINDS.includes(o.kind)) return today
  const coAssessor = !o.isHr && o.isCoAssessor && CO_ASSESSOR_FIX_KINDS.includes(o.kind)
  if (!o.isHr && !coAssessor) return today
  const owner = String(o.member.userId ?? '').trim()
  if (owner === o.userUid) return today
  if (!owner) return o.isHr ? { managerId: o.userUid, managerName: '', onBehalf: true, noOwner: true } : today
  return { managerId: owner, managerName: ownerNameOf({ owner, profile: o.profile, member: o.member, docs: o.docs, ownName: o.fallbackName }), onBehalf: true, noOwner: false }
}

/**
 * Besitzer Beurteilung B1 (Nachbesserung nach Prüfung): Bleibt der Name der Führungskraft im Bogen bei einer VORHANDENEN
 * Unterlage leer? Die Builder speichern managerName = gespeicherter Name || Name im Bogen || Feld „Führungskraft“. Ist
 * der gespeicherte Name leer (Altbestand, leere Namenskette beim Anlegen) und öffnet HR oder ein Mitbeurteilender statt
 * der Führungskraft selbst, bleibt der Name im Bogen leer. Gespeichert wird dann der Text im Feld, nie der eigene Name.
 * Bei neuen Unterlagen (ownerForNewDoc), mit gespeichertem Namen und für die Führungskraft selbst wie bisher. Ändert nur
 * den Namen im Bogen, nie den Besitz. Seit 22.12.2026 (Fehlerbehebung, Auftrag des Auftraggebers) ohne Schalter und auch
 * für Mitbeurteilende bei Beurteilungen: Vorher trug das Speichern dort den eigenen Namen ein.
 */
export function keepEmptyManagerName(o: Pick<OwnerInput, 'kind' | 'userUid' | 'isHr' | 'isCoAssessor' | 'member'> & { existing: AppraisalDoc | null }): boolean {
  if (!o.existing || !OWNER_FIX_KINDS.includes(o.kind) || text(o.existing.managerName)) return false
  if (String(o.member.userId ?? '').trim() === o.userUid) return false
  return o.isHr || o.isCoAssessor
}

/**
 * Ziele-Nachtrag Z1: Namen, die die KI vor dem Aufruf ersetzt. Im Namen der Führungskraft zusätzlich der eigene Name.
 * Besitzer Beurteilung B1 (Nachbesserung): ebenso, wenn der Name der Führungskraft leer bleibt (keepEmptyManagerName);
 * dort stand bisher der eigene Name, er wird weiter ersetzt.
 */
export function kiNames(o: { employeeName: string; managerName: string; onBehalf?: boolean; ownName?: string }): string[] {
  return [o.employeeName, o.managerName, ...((o.onBehalf || !text(o.managerName)) && o.ownName ? [o.ownName] : [])]
}

/**
 * Ziele-Nachtrag Z2: Zielvereinbarung der Person für Jahr Y (period Y), getrennt nach digital und PDF. Der Platz kommt
 * unverändert aus memberStatus (Zyklus Y-1: goalsDigital, goalsPdf; bei mehreren abgeschlossen vor Entwurf, dann die
 * neueste), keine eigene Logik. ownId ist die eigene, noch nicht geschriebene Kennung und zählt nie.
 */
export function goalsFor(docs: AppraisalDoc[], member: MemberDoc, year: string, ownId?: string): { digital?: AppraisalDoc; pdf?: AppraisalDoc } {
  const s = memberStatus(member, String(Number(year) - 1), ownId ? docs.filter((d) => d.id !== ownId) : docs)
  return { digital: s.goalsDigital, pdf: s.goalsPdf }
}

/**
 * Ziele-Nachtrag Z2: Fragt der Zielvereinbarungsbogen ohne Kennung vor dem Anlegen den Server? Nur bei kind 'goals', nur
 * mit Schalter und nur, wenn eine neue Unterlage im Namen der Führungskraft entstünde (ownerForNewDoc: HR, bei der ZV
 * auch Mitbeurteilende; Altbestand ohne Führungskraft durch HR eingeschlossen). Der Weg der Führungskraft und jeder Weg
 * ohne Schalter bleiben unverändert, ohne zusätzliches Lesen. Im Beurteilungsbogen nie (onBehalf allein reicht nie).
 */
export function goalsServerCheck(o: Pick<OwnerInput, 'kind' | 'on' | 'userUid' | 'isHr' | 'isCoAssessor' | 'member'>): boolean {
  if (o.kind !== 'goals') return false
  return ownerForNewDoc({ ...o, isNew: true, profile: null, docs: [], fallbackName: '' }).onBehalf
}

/**
 * Ziele-Nachtrag Z2: Vor dem ersten Schreiben einer NEUEN Zielvereinbarung im Namen der Führungskraft noch einmal den
 * Server fragen (inzwischen angelegt?). Danach (ctx.existing gesetzt) und im Beurteilungsbogen nie.
 */
export function goalsRaceCheck(o: { kind: OwnerKind; existing: AppraisalDoc | null; onBehalf?: boolean }): boolean {
  return o.kind === 'goals' && !o.existing && o.onBehalf === true
}

/**
 * Ziele-Nachtrag Z3: Zeigt die Akte in der Zeile „Zielvereinbarung Y“ den Einstieg „Nachträglich anlegen“? Nur für HR,
 * nur mit Schalter, nicht in der Leseprobe, nur für ein Jahr bis zum laufenden Zyklusjahr (die Zielvereinbarung für das
 * kommende Jahr läuft weiter über „Beginnen“) und nur, wenn es für Y keine DIGITALE Zielvereinbarung gibt (digital =
 * memberStatus(member, Y).goalsForReview, auch ein Entwurf zählt; dann zeigt die Akte wie bisher „Öffnen“). Ein PDF
 * verhindert den Einstieg nicht (Interview Runde 1, Antwort 1). Der Bogen dahinter fragt vor dem Anlegen den Server (Z2).
 */
export function goalsBackfillEntry(o: { on: boolean; isHr: boolean; readOnly: boolean; year: string; current: string; digital?: AppraisalDoc | null }): boolean {
  if (!o.on || !o.isHr || o.readOnly || o.digital || !/^\d{4}$/.test(o.year) || !/^\d{4}$/.test(o.current)) return false
  return Number(o.year) <= Number(o.current)
}
