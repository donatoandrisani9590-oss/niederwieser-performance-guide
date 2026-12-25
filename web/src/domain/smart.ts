// SMART-Hinweise für Ziele: dieselbe großzügige Prüfung wie in der bisherigen App (index.html: validateSMART).
// Die Wortlisten sind von dort übernommen; smart.test.ts vergleicht die Ergebnisse mit dem Original.
const SPECIFIC = ['erhöhen', 'reduzieren', 'verbessern', 'steigern', 'senken', 'erreichen', 'implementieren', 'einführen', 'abschließen', 'entwickeln', 'optimieren', 'umsetzen', 'sicherstellen', 'gewährleisten', 'aufbauen', 'erstellen', 'durchführen', 'ausbauen', 'etablieren', 'stärken', 'fördern', 'erweitern', 'reduzierung', 'steigerung', 'verbesserung', 'increase', 'reduce', 'improve', 'achieve', 'implement', 'complete', 'develop', 'optimize', 'ensure', 'build', 'create', 'execute', 'establish', 'enhance', 'strengthen', 'expand', 'deliver', 'launch', 'maintain', 'grow', 'decrease', 'aumentare', 'ridurre', 'migliorare', 'raggiungere', 'implementare', 'completare', 'sviluppare', 'ottimizzare', 'garantire', 'costruire', 'creare', 'eseguire', 'stabilire', 'rafforzare', 'espandere', 'consegnare', 'lanciare', 'mantenere']
const MEASURABLE = ['quote', 'rate', 'anzahl', 'stück', 'stunden', 'tage', 'menge', 'level', 'stufe', 'score', 'index', 'grad', 'punkte', 'kunden', 'kunde', 'projekt', 'aufträge', 'umsatz', 'kosten', 'budget', 'mitarbeiter', 'einheiten', 'prozess', 'fehler', 'reklamation', 'lieferung', 'bestellung', 'auftrag', 'termin', 'qualität', 'number', 'quantity', 'amount', 'points', 'customers', 'customer', 'project', 'orders', 'revenue', 'sales', 'cost', 'budget', 'employees', 'units', 'process', 'errors', 'complaints', 'delivery', 'order', 'deadline', 'quality', 'target', 'goal', 'kpi', 'metric', 'ratio', 'margin', 'profit', 'growth', 'numero', 'quantità', 'importo', 'punti', 'clienti', 'cliente', 'progetto', 'ordini', 'fatturato', 'vendite', 'costo', 'costi', 'dipendenti', 'unità', 'processo', 'errori', 'reclami', 'consegna', 'ordine', 'scadenza', 'qualità']
const TIME_WORDS = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember', 'quartal', 'halbjahr', 'jahresende', 'monatsende', 'ende', 'bis', 'ab', 'innerhalb', 'binnen', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'quarter', 'half-year', 'year-end', 'month-end', 'end of', 'by', 'until', 'within', 'deadline', 'eoy', 'eoq', 'eom', 'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre', 'trimestre', 'semestre', 'fine anno', 'fine mese', 'entro', 'fino a', 'scadenza']
const TIME_PATTERNS = [/20\d{2}/, /'\d{2}/, /q[1-4]/i, /h[1-2]/i, /\d{1,2}[.\-/]\d{1,2}/, /\d{1,2}\.\d{4}/]

export type SmartTip = 'specific' | 'measurable' | 'relevant' | 'timeBound'
/** Hinweise, wo ein Ziel noch genauer werden kann (leer: nichts zu ergänzen). „Erreichbar“ gibt bewusst keinen Hinweis. */
export function smartTips(goal: { name?: unknown; target?: unknown; weight?: unknown; deadline?: unknown }): SmartTip[] {
  const combined = String(goal.name || '').toLowerCase() + ' ' + String(goal.target || '').toLowerCase()
  const tips: SmartTip[] = []
  if (!(SPECIFIC.some((kw) => combined.includes(kw)) || combined.length > 15)) tips.push('specific')
  const measurable = /\d+/.test(combined) || /%|prozent|percent|percento|pro\s*cento/.test(combined) || /€|£|\$|eur|euro|chf|usd|\d+\s*(k|tsd|mio|mln|m|bn)/.test(combined) || MEASURABLE.some((term) => combined.includes(term))
  if (!measurable) tips.push('measurable')
  if (!((parseFloat(String(goal.weight)) || 0) > 0)) tips.push('relevant')
  if (!(TIME_PATTERNS.some((p) => p.test(combined)) || TIME_WORDS.some((w) => combined.includes(w)) || goal.deadline)) tips.push('timeBound')
  return tips
}
