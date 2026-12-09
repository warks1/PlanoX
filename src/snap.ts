import type { WorldPoint } from './geometry';

/** Ajusta coordenadas del mundo CAD a una rejilla expresada en milímetros. */
export function snapValueToGrid(valueMm: number, gridMm: number): number {
  if (!Number.isFinite(valueMm)) throw new Error('La coordenada debe ser finita.');
  if (!Number.isFinite(gridMm) || gridMm <= 0) throw new Error('El paso de rejilla debe ser mayor que cero.');
  const snapped = Math.round(valueMm / gridMm) * gridMm;
  return Object.is(snapped, -0) ? 0 : Number(snapped.toPrecision(14));
}

/** Con gridMm=null devuelve una copia exacta, sin redondear precisión. */
export function snapWorldPoint(point: WorldPoint, gridMm: number | null): WorldPoint {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) throw new Error('El punto debe tener coordenadas finitas.');
  if (gridMm === null) return { x: point.x, y: point.y };
  return { x: snapValueToGrid(point.x, gridMm), y: snapValueToGrid(point.y, gridMm) };
}
