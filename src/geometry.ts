/**
 * Geometría independiente de la pantalla.
 * La unidad canónica del modelo de fabricación es el milímetro.
 */

export type WorldPoint = { x: number; y: number };
export type WorldBounds = { minX: number; minY: number; maxX: number; maxY: number };
export type ViewportTransform = {
  /** Píxeles por milímetro. Debe ser mayor que cero. */
  scale: number;
  /** Desplazamiento en píxeles desde el origen del modelo. */
  offsetX: number;
  offsetY: number;
};

export type LinearUnit = 'mm' | 'cm' | 'm' | 'in' | 'ft';

const UNIT_TO_MM: Record<LinearUnit, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  in: 25.4,
  ft: 304.8,
};

/** Factor multiplicador para convertir una unidad a milímetros. */
export function unitToMillimeters(unit: LinearUnit): number {
  return UNIT_TO_MM[unit];
}

export function convertToMillimeters(value: number, unit: LinearUnit): number {
  if (!Number.isFinite(value)) throw new Error('La medida debe ser un número finito.');
  return value * unitToMillimeters(unit);
}

export function convertFromMillimeters(value: number, unit: LinearUnit): number {
  if (!Number.isFinite(value)) throw new Error('La medida debe ser un número finito.');
  return value / unitToMillimeters(unit);
}

/**
 * Conversión de coordenadas del modelo (Y positivo hacia arriba)
 * a coordenadas SVG (Y positivo hacia abajo).
 */
export function worldToScreen(point: WorldPoint, view: ViewportTransform): WorldPoint {
  assertViewport(view);
  return {
    x: view.offsetX + point.x * view.scale,
    y: view.offsetY - point.y * view.scale,
  };
}

export function screenToWorld(point: WorldPoint, view: ViewportTransform): WorldPoint {
  assertViewport(view);
  return {
    x: (point.x - view.offsetX) / view.scale,
    y: (view.offsetY - point.y) / view.scale,
  };
}

function assertViewport(view: ViewportTransform): void {
  if (!Number.isFinite(view.scale) || view.scale <= 0 ||
      !Number.isFinite(view.offsetX) || !Number.isFinite(view.offsetY)) {
    throw new Error('La transformación de vista no es válida.');
  }
}

export function boundsOfPoints(points: WorldPoint[]): WorldBounds | null {
  if (points.length === 0) return null;
  if (points.some(point => !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
    throw new Error('La geometría contiene coordenadas no finitas.');
  }
  return points.reduce<WorldBounds>((bounds, point) => ({
    minX: Math.min(bounds.minX, point.x),
    minY: Math.min(bounds.minY, point.y),
    maxX: Math.max(bounds.maxX, point.x),
    maxY: Math.max(bounds.maxY, point.y),
  }), {
    minX: points[0].x, minY: points[0].y,
    maxX: points[0].x, maxY: points[0].y,
  });
}

/** Factor de calibración a partir de una distancia dibujada y una medida conocida. */
export function calibrationFactor(measuredDrawingDistance: number, knownDistance: number, unit: LinearUnit): number {
  if (!Number.isFinite(measuredDrawingDistance) || measuredDrawingDistance <= 0) {
    throw new Error('La distancia seleccionada en el dibujo debe ser mayor que cero.');
  }
  if (!Number.isFinite(knownDistance) || knownDistance <= 0) {
    throw new Error('La distancia conocida debe ser mayor que cero.');
  }
  return convertToMillimeters(knownDistance, unit) / measuredDrawingDistance;
}

/** Convierte códigos comunes de $INSUNITS de DXF a la unidad canónica. */
export function dxfInsUnitsToMillimeters(code: number | null): number | null {
  const factors: Record<number, number> = {
    1: 25.4,       // inches
    2: 304.8,      // feet
    4: 1,          // millimeters
    5: 10,         // centimeters
    6: 1000,       // meters
    8: 0.000001,   // microinches
    9: 0.001,      // mils
    10: 1000000,   // kilometers
    14: 100,       // decimeters
    15: 10,        // decameters
    16: 1000,      // hectometers
    17: 1000000,   // gigameters
    18: 0.000000001, // micro meters
  };
  return code === null ? null : (factors[code] ?? null);
}
