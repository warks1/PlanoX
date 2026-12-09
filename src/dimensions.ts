import type { CadDimension, CadDimensionKind, CadDocument, CadShape } from './model';
import { validateCadDocument } from './model';

function assertDocument(document: CadDocument): void {
  const errors = validateCadDocument(document);
  if (errors.length) throw new Error(errors.join(' '));
}

export function getCadDimensionValue(document: CadDocument, dimension: CadDimension): number {
  const shape = document.shapes.find(item => item.id === dimension.shapeId);
  if (!shape) throw new Error('La cota no tiene una entidad asociada.');
  switch (dimension.kind) {
    case 'line-length':
      if (shape.type !== 'line') throw new Error('La cota de longitud requiere una línea.');
      return Math.hypot(shape.x2 - shape.x1, shape.y2 - shape.y1);
    case 'rect-width':
      if (shape.type !== 'rect') throw new Error('La cota de ancho requiere un rectángulo.');
      return Math.abs(shape.x2 - shape.x1);
    case 'rect-height':
      if (shape.type !== 'rect') throw new Error('La cota de alto requiere un rectángulo.');
      return Math.abs(shape.y2 - shape.y1);
    case 'circle-diameter':
      if (shape.type !== 'circle') throw new Error('La cota de diámetro requiere un círculo.');
      return shape.radius * 2;
  }
}

export function addCadDimension(
  document: CadDocument,
  shapeId: number,
  kind: CadDimensionKind,
  precision = 2,
): CadDocument {
  assertDocument(document);
  const shape = document.shapes.find(item => item.id === shapeId);
  if (!shape) throw new Error('No existe la entidad que se quiere acotar.');
  const compatible = (kind === 'line-length' && shape.type === 'line') ||
    ((kind === 'rect-width' || kind === 'rect-height') && shape.type === 'rect') ||
    (kind === 'circle-diameter' && shape.type === 'circle');
  if (!compatible) throw new Error('El tipo de cota no corresponde a la entidad.');
  if (!Number.isInteger(precision) || precision < 0 || precision > 4) throw new Error('La precisión debe estar entre 0 y 4 decimales.');
  const dimensions = document.dimensions ?? [];
  if (dimensions.some(item => item.shapeId === shapeId && item.kind === kind)) {
    throw new Error('Esta entidad ya tiene una cota asociativa de ese tipo.');
  }
  const id = Math.max(0, ...dimensions.map(item => item.id)) + 1;
  const next = { ...document, dimensions: [...dimensions.map(item => ({ ...item })), { id, shapeId, kind, precision }] };
  assertDocument(next);
  return next;
}

export function setCadDimensionValue(document: CadDocument, dimensionId: number, targetMm: number): CadDocument {
  assertDocument(document);
  if (!Number.isFinite(targetMm) || targetMm <= 0) throw new Error('La cota debe ser una medida positiva y finita en milímetros.');
  const dimension = document.dimensions?.find(item => item.id === dimensionId);
  if (!dimension) throw new Error('No existe la cota que se quiere modificar.');
  const current = document.shapes.find(shape => shape.id === dimension.shapeId);
  if (!current) throw new Error('La entidad asociada a la cota ya no existe.');
  let updated: CadShape;
  switch (dimension.kind) {
    case 'line-length': {
      if (current.type !== 'line') throw new Error('La cota de longitud requiere una línea.');
      const dx = current.x2 - current.x1, dy = current.y2 - current.y1;
      const length = Math.hypot(dx, dy);
      if (length <= 0) throw new Error('No se puede acotar una línea de longitud cero.');
      updated = { ...current, x2: current.x1 + dx / length * targetMm, y2: current.y1 + dy / length * targetMm };
      break;
    }
    case 'rect-width':
      if (current.type !== 'rect') throw new Error('La cota de ancho requiere un rectángulo.');
      updated = { ...current, x2: current.x1 + Math.sign(current.x2 - current.x1 || 1) * targetMm };
      break;
    case 'rect-height':
      if (current.type !== 'rect') throw new Error('La cota de alto requiere un rectángulo.');
      updated = { ...current, y2: current.y1 + Math.sign(current.y2 - current.y1 || 1) * targetMm };
      break;
    case 'circle-diameter':
      if (current.type !== 'circle') throw new Error('La cota de diámetro requiere un círculo.');
      updated = { ...current, radius: targetMm / 2 };
      break;
  }
  const next = { ...document, shapes: document.shapes.map(shape => shape.id === updated.id ? updated : { ...shape }) };
  assertDocument(next);
  return next;
}

export function cadDimensionLabel(document: CadDocument, dimension: CadDimension): string {
  return getCadDimensionValue(document, dimension).toFixed(dimension.precision) + ' mm';
}

/** Elimina una cota sin modificar la geometría asociada. */
export function deleteCadDimension(document: CadDocument, dimensionId: number): CadDocument {
  assertDocument(document);
  if (!document.dimensions?.some(item => item.id === dimensionId)) throw new Error('No existe la cota que se quiere eliminar.');
  const next = { ...document, dimensions: document.dimensions.filter(item => item.id !== dimensionId).map(item => ({ ...item })) };
  assertDocument(next);
  return next;
}
