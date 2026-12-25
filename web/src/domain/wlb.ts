// Work-Life-Balance (Feld feedbackQ7): gespeichert bleibt die Zahl 1 bis 5, nur die Anzeige ist ausführlicher.
/** Frage ohne den alten Skalenzusatz „(1=sehr schlecht, 5=sehr gut)“: Die Stufen stehen jetzt ausgeschrieben darunter. */
export const wlbQuestion = (label: string) => label.replace(/\s*\(\s*1\s*=[^)]*\)\s*$/, '')
/** Gespeichert bleibt die Zahl 1 bis 5; angezeigt wird sie mit ihrer Beschreibung. */
export const wlbAnswer = (n: unknown, levels: readonly string[]) => { const v = Number(n); return v >= 1 && v <= 5 ? `${v} – ${levels[v - 1]}` : '' }
