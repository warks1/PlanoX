import type { DxfParseResult } from './dxf';
import { dxfInsUnitsToMillimeters } from './geometry';
import type { CadDocument, CadShape } from './model';
import type { ProjectShape } from './project';

/**
 * Convierte entidades DXF a geometría física. Solo acepta archivos con INSUNITS
 * reconocido; nunca escala automáticamente dibujos con unidades desconocidas.
 */
export function dxfToCadDocument(
  parsed: DxfParseResult,
  firstId = 1,
  layerId = 'imported',
): CadDocument {
  if (!Number.isInteger(firstId) || firstId <= 0) {
    throw new Error('El identificador inicial debe ser un entero positivo.');
  }
  if (!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(layerId)) {
    throw new Error('El identificador de capa no es válido.');
  }
  if (parsed.unitsCode === null || parsed.unitsCode === 0) {
    throw new Error('El DXF no declara INSUNITS. Debes calibrar el dibujo antes de convertirlo a milímetros.');
  }
  const factor = dxfInsUnitsToMillimeters(parsed.unitsCode);
  if (factor === null) {
    throw new Error('El código INSUNITS del DXF no está reconocido. No se aplicará una escala estimada.');
  }
  const shapes: CadShape[] = parsed.primitives.map((primitive, index) => {
    const id = firstId + index;
    if (primitive.type === 'circle') {
      const values = [primitive.x1, primitive.y1, primitive.x2, primitive.y2];
      if (!values.every(Number.isFinite)) throw new Error('El DXF contiene un círculo con coordenadas no válidas.');
      const radius = Math.hypot(primitive.x2 - primitive.x1, primitive.y2 - primitive.y1) * factor;
      if (!Number.isFinite(radius) || radius <= 0) throw new Error('El DXF contiene un círculo con radio inválido.');
      return { id, type: 'circle', cx: primitive.x1 * factor, cy: primitive.y1 * factor, radius, layerId };
    }
    const values = [primitive.x1, primitive.y1, primitive.x2, primitive.y2];
    if (!values.every(Number.isFinite)) throw new Error('El DXF contiene una línea con coordenadas no válidas.');
    const shape: CadShape = {
      id, type: 'line',
      x1: primitive.x1 * factor, y1: primitive.y1 * factor,
      x2: primitive.x2 * factor, y2: primitive.y2 * factor,
      layerId,
    };
    if (![shape.x1, shape.y1, shape.x2, shape.y2].every(Number.isFinite)) {
      throw new Error('La conversión del DXF excede el rango numérico permitido.');
    }
    return shape;
  });
  return { schemaVersion: 1, units: 'mm', calibrated: true, shapes };
}

/**
 * Extrae geometría DXF en sus coordenadas originales para calibrarla después.
 * Las coordenadas NO son mm ni coordenadas de pantalla. Se usa cuando INSUNITS
 * falta o no es fiable; el usuario debe aportar una distancia real conocida.
 */
export function dxfToUncalibratedShapes(
  parsed: DxfParseResult,
  firstId = 1,
  layerId = 'imported',
): ProjectShape[] {
  if (!Number.isSafeInteger(firstId) || firstId <= 0) {
    throw new Error('El identificador inicial debe ser un entero positivo y seguro.');
  }
  if (!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(layerId)) {
    throw new Error('El identificador de capa no es válido.');
  }
  return parsed.primitives.map((primitive, index) => {
    const id = firstId + index;
    if (!Number.isSafeInteger(id)) throw new Error('Los identificadores DXF exceden el rango seguro.');
    const values = [primitive.x1, primitive.y1, primitive.x2, primitive.y2];
    if (!values.every(Number.isFinite)) throw new Error('El DXF contiene coordenadas no válidas.');
    if (primitive.type === 'circle' && Math.hypot(primitive.x2 - primitive.x1, primitive.y2 - primitive.y1) <= 0) {
      throw new Error('El DXF contiene un círculo con radio inválido.');
    }
    return {
      id,
      type: primitive.type === 'circle' ? 'circle' : 'line',
      x1: primitive.x1, y1: primitive.y1,
      x2: primitive.x2, y2: primitive.y2,
      layerId,
    };
  });
}
