// U19: „Speichern und schließen“ in der Rückfrage beim Verlassen eines Bogens. Reine Entscheidungen ohne DOM und ohne
// Speicherlogik: Gespeichert wird weiter nur über den vorhandenen Speicher-Handler des Bogens („Entwurf speichern“).

/**
 * Beurteilung und Zielvereinbarung bieten den Knopf nur im einfachen Entwurfsfall an: Jahr offen, Bogen nicht
 * abgeschlossen (dort gehört „wieder öffnen?“ bzw. die HR-Änderung mit Grund dazu), keine Leseprobe.
 */
export function teamLeaveSave(o: { locked: boolean; status: unknown; readOnly: boolean }): boolean {
  return !o.locked && o.status !== 'completed' && !o.readOnly
}

/** Selbstreflexion: nicht über den Link ohne Konto, nicht nach dem Abschicken, nicht im gesperrten Jahr, keine Leseprobe. */
export function selfLeaveSave(o: { guest: boolean; submitted: boolean; locked: boolean; readOnly: boolean }): boolean {
  return !o.guest && !o.submitted && !o.locked && !o.readOnly
}

/** Die Rückfrage der Hülle zeigt den Knopf nur, wenn ein Bogen eine Speicherfunktion angemeldet hat und Netz und Schreibrecht da sind. */
export function showLeaveSave(o: { registered: boolean; offline: boolean; readOnly: boolean }): boolean {
  return o.registered && !o.offline && !o.readOnly
}

/**
 * Wartet, bis ein laufendes Speichern fertig ist (z. B. das automatische Speichern der Selbstreflexion), höchstens `ms`.
 * true: frei, jetzt darf gespeichert werden. false: Die Zeit ist abgelaufen; dann wird nicht gespeichert.
 */
export async function whenIdle(busy: () => boolean, ms = 10_000, step = 50): Promise<boolean> {
  const end = Date.now() + ms
  while (busy()) {
    if (Date.now() >= end) return false
    await new Promise((done) => setTimeout(done, step))
  }
  return true
}

/**
 * „Speichern und schließen“: erst warten (whenIdle), dann mit dem Speicher-Handler des Bogens speichern. Läuft die Zeit ab,
 * wird nicht gespeichert und `onTimeout` meldet es einmal (N2a: sonst schlösse die Rückfrage ohne jedes Wort). Schlägt
 * das Speichern selbst fehl (Fehler, Konflikt, Sperre), meldet das der Speicher-Handler wie bisher; hier kommt nichts dazu.
 */
export async function saveWhenIdle(busy: () => boolean, save: () => Promise<boolean>, onTimeout: () => void, ms = 10_000, step = 50): Promise<boolean> {
  if (!(await whenIdle(busy, ms, step))) {
    onTimeout()
    return false
  }
  return save()
}
