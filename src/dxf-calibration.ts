import type { DxfParseResult } from './dxf';
import { dxfToUncalibratedShapes } from './dxf-physical';
import { calibrateShapes, type CadDocument } from './model';
import type { WorldPoint } from './geometry';

export type DxfCalibrationInput = {
  pointA: WorldPoint;
  pointB: WorldPoint;
  knownDistanceMm: number;
  firstId?: number;
  layerId?: string;
};

/**
 * Convierte un DXF sin INSUNITS fiable a geometría física calibrada.
 * Los puntos de referencia se expresan en las coordenadas originales DXF,
 * nunca en coordenadas SVG/pantalla.
 */
export function calibrateDxfToMillimeters(
  parsed: DxfParseResult,
  input: DxfCalibrationInput,
): CadDocument {
  const values = [input.pointA?.x, input.pointA?.y, input.pointB?.x, input.pointB?.y, input.knownDistanceMm];
  if (!values.every(Number.isFinite) || input.knownDistanceMm <= 0) {
    throw new Error('Introduce dos puntos DXF válidos y una distancia real positiva en milímetros.');
  }
  const shapes = dxfToUncalibratedShapes(parsed, input.firstId ?? 1, input.layerId ?? 'imported');
  if (!shapes.length) throw new Error('El DXF no contiene geometría compatible para calibrar.');
  return calibrateShapes(shapes, {
    sourceA: input.pointA,
    sourceB: input.pointB,
    knownDistance: input.knownDistanceMm,
  });
}
