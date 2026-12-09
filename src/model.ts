import type { ProjectShape } from './project';
import type { WorldPoint } from './geometry';

/** Geometría física del documento. Todas las coordenadas y radios están en mm. */
export type CadShape =
  | { id: number; type: 'line' | 'rect'; x1: number; y1: number; x2: number; y2: number; layerId: string }
  | { id: number; type: 'circle'; cx: number; cy: number; radius: number; layerId: string };

export type CadDimensionKind = 'line-length' | 'rect-width' | 'rect-height' | 'circle-diameter';

/** Cota asociativa: referencia una entidad y deriva su valor de la geometría. */
export type CadDimension = {
  id: number;
  shapeId: number;
  kind: CadDimensionKind;
  precision: number;
};

export type CadDocument = {
  schemaVersion: 1;
  units: 'mm';
  calibrated: boolean;
  shapes: CadShape[];
  /** Opcional para mantener compatibilidad con documentos v2 ya guardados. */
  dimensions?: CadDimension[];
};

export type CalibrationReference = {
  sourceA: WorldPoint;
  sourceB: WorldPoint;
  knownDistance: number;
};

/**
 * Convierte geometría de un sistema de coordenadas de origen desconocido a mm.
 * sourceA se convierte en el origen; los ejes y la orientación se conservan.
 */
export function calibrateShapes(
  shapes: ProjectShape[],
  reference: CalibrationReference,
): CadDocument {
  const { sourceA, sourceB, knownDistance } = reference;
  const values = [sourceA.x, sourceA.y, sourceB.x, sourceB.y, knownDistance];
  if (!values.every(Number.isFinite) || knownDistance <= 0) {
    throw new Error('La referencia de calibración contiene valores no válidos.');
  }
  const dx = sourceB.x - sourceA.x;
  const dy = sourceB.y - sourceA.y;
  const sourceDistance = Math.hypot(dx, dy);
  if (!Number.isFinite(sourceDistance) || sourceDistance <= 0) {
    throw new Error('Selecciona dos puntos distintos para calibrar.');
  }
  const scale = knownDistance / sourceDistance;
  if (!Number.isFinite(scale) || scale <= 0) {
    throw new Error('El factor de calibración no es válido.');
  }

  const mapX = (x: number) => (x - sourceA.x) * scale;
  const mapY = (y: number) => (y - sourceA.y) * scale;
  const converted = shapes.map(shape => {
    if (![shape.x1, shape.y1, shape.x2, shape.y2].every(Number.isFinite)) {
      throw new Error('La geometría contiene coordenadas no finitas.');
    }
    if (shape.type === 'circle') {
      return {
        id: shape.id, type: 'circle' as const,
        cx: mapX(shape.x1), cy: mapY(shape.y1),
        radius: Math.hypot(shape.x2 - shape.x1, shape.y2 - shape.y1) * scale,
        layerId: shape.layerId,
      };
    }
    return {
      id: shape.id, type: shape.type,
      x1: mapX(shape.x1), y1: mapY(shape.y1),
      x2: mapX(shape.x2), y2: mapY(shape.y2),
      layerId: shape.layerId,
    };
  });

  if (converted.some(shape => Object.values(shape).some(value => typeof value === 'number' && !Number.isFinite(value)))) {
    throw new Error('La calibración produce medidas fuera del rango permitido.');
  }
  return { schemaVersion: 1, units: 'mm', calibrated: true, shapes: converted };
}

/** Convierte un documento físico a la representación antigua del lienzo. */
export function cadShapeToProjectShape(shape: CadShape): ProjectShape {
  if (shape.type === 'circle') {
    return {
      id: shape.id, type: 'circle',
      x1: shape.cx, y1: shape.cy,
      x2: shape.cx + shape.radius, y2: shape.cy,
      layerId: shape.layerId,
    };
  }
  return { ...shape };
}

/** Valida un documento físico, incluyendo datos externos aún no tipados. */
export function validateCadDocument(document: CadDocument): string[] {
  const errors: string[] = [];
  if (!document || typeof document !== 'object' || Array.isArray(document)) {
    return ['El documento CAD no tiene una estructura válida.'];
  }
  if (document.schemaVersion !== 1) errors.push('Versión de documento no compatible.');
  if (document.units !== 'mm') errors.push('La unidad maestra debe ser milímetros.');
  if (document.calibrated !== true) errors.push('El documento todavía no está calibrado.');
  if (!Array.isArray(document.shapes)) {
    errors.push('La lista de entidades del documento no es válida.');
    return [...new Set(errors)];
  }

  const ids = new Set<number>();
  for (const candidate of document.shapes as unknown[]) {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      errors.push('Hay una entidad con estructura inválida.');
      continue;
    }
    const shape = candidate as Record<string, unknown>;
    if (shape.type !== 'line' && shape.type !== 'rect' && shape.type !== 'circle') {
      errors.push('Hay una entidad de tipo no compatible.');
      continue;
    }
    if (!Number.isInteger(shape.id) || (shape.id as number) <= 0 || ids.has(shape.id as number)) {
      errors.push('Hay identificadores de entidad inválidos o duplicados.');
    }
    if (Number.isInteger(shape.id)) ids.add(shape.id as number);

    const dimensions = shape.type === 'circle'
      ? [shape.cx, shape.cy, shape.radius]
      : [shape.x1, shape.y1, shape.x2, shape.y2];
    if (!dimensions.every(value => typeof value === 'number' && Number.isFinite(value))) {
      errors.push('Hay coordenadas o dimensiones no finitas.');
    }
    if (shape.type === 'circle' && typeof shape.radius === 'number' && shape.radius <= 0) {
      errors.push('Hay círculos con radio nulo o negativo.');
    }
    if (typeof shape.layerId !== 'string' || !shape.layerId.trim()) {
      errors.push('Hay entidades sin capa asignada.');
    }
  }
  if (document.dimensions !== undefined) {
    if (!Array.isArray(document.dimensions)) {
      errors.push('La lista de cotas asociativas no es válida.');
    } else {
      const dimensionIds = new Set<number>();
      for (const candidate of document.dimensions as unknown[]) {
        if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
          errors.push('Hay una cota con estructura inválida.');
          continue;
        }
        const dimension = candidate as Record<string, unknown>;
        if (!Number.isInteger(dimension.id) || (dimension.id as number) <= 0 || dimensionIds.has(dimension.id as number)) {
          errors.push('Hay identificadores de cota inválidos o duplicados.');
        }
        if (Number.isInteger(dimension.id)) dimensionIds.add(dimension.id as number);
        const target = document.shapes.find(shape => shape.id === dimension.shapeId);
        if (!target) errors.push('Hay una cota que referencia una entidad inexistente.');
        const compatible = target && (
          (dimension.kind === 'line-length' && target.type === 'line') ||
          ((dimension.kind === 'rect-width' || dimension.kind === 'rect-height') && target.type === 'rect') ||
          (dimension.kind === 'circle-diameter' && target.type === 'circle')
        );
        if (!compatible) errors.push('Hay una cota incompatible con el tipo de entidad.');
        if (!Number.isInteger(dimension.precision) || (dimension.precision as number) < 0 || (dimension.precision as number) > 4) {
          errors.push('La precisión de una cota debe estar entre 0 y 4 decimales.');
        }
      }
    }
  }
  return [...new Set(errors)];
}
