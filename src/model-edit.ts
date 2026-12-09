import type { CadDocument, CadShape } from './model';
import { validateCadDocument } from './model';

/** Operaciones de edición inmutables sobre el modelo maestro en milímetros. */
export type CadCoordinate = 'x1' | 'y1' | 'x2' | 'y2' | 'cx' | 'cy' | 'radius';

function assertDocument(document: CadDocument): void {
  const errors = validateCadDocument(document);
  if (errors.length) throw new Error(errors.join(' '));
}

export function moveCadShapes(document: CadDocument, ids: number[], dxMm: number, dyMm: number): CadDocument {
  assertDocument(document);
  if (![dxMm, dyMm].every(Number.isFinite)) throw new Error('El desplazamiento debe expresarse en milímetros finitos.');
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) throw new Error('Selecciona al menos una entidad para desplazar.');
  const existing = new Set(document.shapes.map(shape => shape.id));
  if (uniqueIds.some(id => !existing.has(id))) throw new Error('La selección contiene una entidad inexistente.');
  const selected = new Set(uniqueIds);
  const shapes = document.shapes.map(shape => {
    if (!selected.has(shape.id)) return { ...shape };
    return shape.type === 'circle'
      ? { ...shape, cx: shape.cx + dxMm, cy: shape.cy + dyMm }
      : { ...shape, x1: shape.x1 + dxMm, y1: shape.y1 + dyMm, x2: shape.x2 + dxMm, y2: shape.y2 + dyMm };
  }) as CadShape[];
  const result = { ...document, shapes };
  assertDocument(result);
  return result;
}

export function moveCadShape(document: CadDocument, id: number, dxMm: number, dyMm: number): CadDocument {
  return moveCadShapes(document, [id], dxMm, dyMm);
}
export function setCadCoordinate(document: CadDocument, id: number, coordinate: CadCoordinate, valueMm: number): CadDocument {
  assertDocument(document);
  if (!Number.isFinite(valueMm)) throw new Error('La coordenada debe ser un valor finito en milímetros.');
  const target = document.shapes.find(shape => shape.id === id);
  if (!target) throw new Error('No existe la entidad que se quiere editar.');
  const valid = target.type === 'circle'
    ? ['cx', 'cy', 'radius'].includes(coordinate)
    : ['x1', 'y1', 'x2', 'y2'].includes(coordinate);
  if (!valid) throw new Error('La coordenada no corresponde al tipo de entidad.');
  const shapes = document.shapes.map(shape => shape.id === id ? { ...shape, [coordinate]: valueMm } as CadShape : { ...shape });
  const result = { ...document, shapes };
  assertDocument(result);
  return result;
}

export function addCadShape(document: CadDocument, shape: CadShape): CadDocument {
  assertDocument(document);
  if (document.shapes.some(item => item.id === shape.id)) throw new Error('El identificador de entidad ya existe.');
  const result = { ...document, shapes: [...document.shapes.map(item => ({ ...item })), { ...shape }] };
  assertDocument(result);
  return result;
}

export function deleteCadShape(document: CadDocument, id: number): CadDocument {
  assertDocument(document);
  if (!document.shapes.some(shape => shape.id === id)) throw new Error('No existe la entidad que se quiere eliminar.');
  return {
    ...document,
    shapes: document.shapes.filter(shape => shape.id !== id).map(shape => ({ ...shape })),
    ...(document.dimensions ? { dimensions: document.dimensions.filter(dimension => dimension.shapeId !== id).map(dimension => ({ ...dimension })) } : {}),
  };
}
