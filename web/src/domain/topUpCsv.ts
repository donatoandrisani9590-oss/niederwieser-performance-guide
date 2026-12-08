// Sonderaufstockung P1: eigene CSV-Datei „Sonderaufstockungen“ für HR (Festlegung R1 vom 07.12.2026). Der bestehende
// HR-Export (hrCsv.ts, HR_Dashboard_Export, 26 Spalten) bleibt Zeichen für Zeichen, wie er ist; von dort kommt nur die
// Zell-Absicherung csvCell: Dezimalkomma (Englisch: Punkt) auf zwei Stellen, Hochkomma vor = + - @, Anführungszeichen
// bei Semikolon. Datei wie dort: BOM, Semikolon, Zeilen mit \n.
//
// Beträge wie im Bogen: geplanter Bonus und Auszahlung laut Zielen aus bonusPayout (gps.ts, unverändert, auch sein
// parseFloat), mit der ungefilterten Zielliste der Unterlage. Eine Bonus-Berechnung gibt es nur mit geplantem Bonus und
// Zielen (wie „bonus-calc“ im Bogen); sonst bleibt „Auszahlung laut Zielen“ leer. Die Auszahlung inkl.
// Sonderaufstockung steht dann nur beim reinen Sonderbonus (kein geplanter Bonus, Aufstockung über 0) und ist die
// Aufstockung allein. Bei geplantem Bonus ohne Ziele bleibt sie leer, wie die Summe im Bogen: sonst läse man die
// Aufstockung als ganze Auszahlung. Die Begründung steht nur bei einem Betrag über 0.
import { bonusPayout } from './gps.ts'
import { csvCell } from './hrCsv.ts'
import { topUpOf, topUpReasonOf } from './bonusTopUp.ts'
import { cycleYear, type AppraisalDoc } from './placement.ts'

/** Mitarbeiter; Position; Führungskraft; Geschäftsjahr; Status; Geplanter Bonus €; Auszahlung laut Zielen €;
 *  Sonderaufstockung €; Auszahlung inkl. Sonderaufstockung €; Begründung; Zuletzt geändert */
export const TOPUP_CSV_COLUMNS = 11
export interface TopUpCsvLabels { headers: string[]; done: string; draft: string }
/** Eine Zeile der HR-Liste (docRows in hrView.ts passt) oder nur die Unterlage. */
export interface TopUpCsvInput { doc: AppraisalDoc; employee?: string; manager?: string; year?: string }

type Rec = Record<string, unknown>
const rec = (v: unknown): Rec => (v && typeof v === 'object' ? (v as Rec) : {})
const flat = (v: unknown) => String(v || '').replace(/[\n\r]+/g, ' ')
const day = (v: unknown) => (v ? new Date(String(v)).toLocaleDateString('de-DE') : '')

export function topUpCsvRow(r: TopUpCsvInput, l: TopUpCsvLabels): unknown[] {
  const a = r.doc, fd = rec(a.formData)
  const goals = Array.isArray(a.goals) ? (a.goals as Rec[]) : []
  const bonus = bonusPayout(goals, fd.plannedBonus)
  const hasCalc = bonus.planned > 0 && goals.length > 0
  const topUp = topUpOf(fd)
  // Sonderaufstockung P1: geplanter Bonus ohne Berechnung hat keine Summe (wie im Bogen)
  const total = hasCalc ? bonus.total + topUp : bonus.planned > 0 ? '' : topUp > 0 ? topUp : ''
  return [
    r.employee || a.employeeName || fd.employee || '', fd.position || a.position || '', r.manager || fd.manager || a.managerName || '',
    r.year || cycleYear(a), a.status === 'completed' ? l.done : l.draft,
    bonus.planned > 0 ? bonus.planned : '', hasCalc ? bonus.total : '', topUp > 0 ? topUp : '', total,
    topUp > 0 ? flat(topUpReasonOf(fd)) : '', day(a.updatedAt),
  ]
}

export const topUpCsv = (rows: TopUpCsvInput[], l: TopUpCsvLabels, english: boolean) =>
  '﻿' + l.headers.map((h) => csvCell(h, english)).join(';') + '\n' + rows.map((r) => topUpCsvRow(r, l).map((c) => csvCell(c, english)).join(';')).join('\n')

// Sonderaufstockung P8: Welche Zeilen der HR-Liste in die Datei kommen. Digitale Beurteilungen (Typ review oder ohne
// Typ, wie überall in der App für ältere Beurteilungen; kein hochgeladenes PDF, keine andere Art) mit geplantem Bonus
// oder Aufstockung über 0. Der geplante Bonus zählt wie in der Zeile (bonusPayout, auch sein parseFloat).
const digitalReview = (a: AppraisalDoc) => (a.type === 'review' || !a.type) && !a.isPdfUpload

/** Zeilen der Datei, in der Reihenfolge der übergebenen Liste; die Zeilen selbst bleiben unverändert. */
export function topUpCsvRows<T extends TopUpCsvInput>(rows: T[]): T[] {
  return rows.filter((r) => {
    if (!digitalReview(r.doc)) return false
    const fd = rec(r.doc.formData)
    return bonusPayout([], fd.plannedBonus).planned > 0 || topUpOf(fd) > 0
  })
}

/** Steht in einer digitalen Beurteilung dieser Liste eine Aufstockung über 0? Dann zeigt HR den Knopf auch ohne Schalter. */
export const topUpStored = (rows: TopUpCsvInput[]) => rows.some((r) => digitalReview(r.doc) && topUpOf(rec(r.doc.formData)) > 0)
