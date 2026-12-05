// Kantenhinweis an seitlich rollenden Tabellen (U18b): Ist links bzw. rechts etwas weggerollt? Reine Rechnung mit den
// Werten des Rollbereichs (scrollLeft, scrollWidth, clientWidth), damit sie ohne Browser prüfbar bleibt.
// Toleranz 1 px: Bei Zoom oder krummen Pixelwerten bleibt am Ende oft ein Bruchteil übrig; das gilt noch als „am Rand“.
// Schreibrichtung links nach rechts (de, it, en).
export const EDGE_TOLERANCE = 1

export function scrollEdges(scrollLeft: number, scrollWidth: number, clientWidth: number, tolerance = EDGE_TOLERANCE): { start: boolean; end: boolean } {
  return {
    start: scrollLeft > tolerance,
    end: scrollWidth - clientWidth - scrollLeft > tolerance,
  }
}
