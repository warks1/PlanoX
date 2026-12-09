import type { ProjectShape } from './project';
import type { CadDocument, CadShape } from './model';
import { worldToScreen, type ViewportTransform } from './geometry';

export type ViewportSize = { width: number; height: number; padding?: number };
export type FittedCadView = { transform: ViewportTransform; shapes: ProjectShape[] };

/** Calcula una vista uniforme en píxeles por mm; nunca modifica el documento físico. */
export function fitCadDocumentToViewport(document: CadDocument, size: ViewportSize): FittedCadView {
  if (!Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) {
    throw new Error('El tamaño del lienzo debe ser positivo y finito.');
  }
  const padding = size.padding ?? 24;
  if (!Number.isFinite(padding) || padding < 0 || padding * 2 >= Math.min(size.width, size.height)) {
    throw new Error('El margen del lienzo no es válido.');
  }
  if (!document.shapes.length) {
    return { transform: { scale: 1, offsetX: size.width / 2, offsetY: size.height / 2 }, shapes: [] };
  }
  const xs: number[] = [], ys: number[] = [];
  for (const shape of document.shapes) {
    if (shape.type === 'circle') {
      if (!Number.isFinite(shape.radius) || shape.radius <= 0 || !Number.isFinite(shape.cx) || !Number.isFinite(shape.cy)) {
        throw new Error('El círculo contiene un centro o radio no válido.');
      }
      xs.push(shape.cx - shape.radius, shape.cx + shape.radius);
      ys.push(shape.cy - shape.radius, shape.cy + shape.radius);
    } else {
      if (![shape.x1, shape.y1, shape.x2, shape.y2].every(Number.isFinite)) {
        throw new Error('La entidad contiene coordenadas no finitas.');
      }
      xs.push(shape.x1, shape.x2);
      ys.push(shape.y1, shape.y2);
    }
  }
  if (![...xs, ...ys].every(Number.isFinite)) throw new Error('La geometría física contiene valores no finitos.');
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = maxX - minX, spanY = maxY - minY;
  const availableWidth = size.width - padding * 2;
  const availableHeight = size.height - padding * 2;
  const scale = Math.min(
    spanX > 0 ? availableWidth / spanX : Number.POSITIVE_INFINITY,
    spanY > 0 ? availableHeight / spanY : Number.POSITIVE_INFINITY,
  );
  if (spanX < 0 || spanY < 0 || !Number.isFinite(spanX) || !Number.isFinite(spanY)) {
    throw new Error('Las dimensiones físicas exceden el rango de visualización.');
  }
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const offsetX = (size.width - (minX + maxX) * safeScale) / 2;
  const offsetY = (size.height + (minY + maxY) * safeScale) / 2;
  const transform = { scale: safeScale, offsetX, offsetY };
  return { transform, shapes: document.shapes.map(shape => cadShapeToViewportShape(shape, transform)) };
}

/** Convierte una entidad en mm a coordenadas SVG, invirtiendo Y y escalando radios. */
export function cadShapeToViewportShape(shape: CadShape, transform: ViewportTransform): ProjectShape {
  if (shape.type === 'circle') {
    const center = worldToScreen({ x: shape.cx, y: shape.cy }, transform);
    const radius = shape.radius * transform.scale;
    return { id: shape.id, type: 'circle', x1: center.x, y1: center.y, x2: center.x + radius, y2: center.y, layerId: shape.layerId };
  }
  const a = worldToScreen({ x: shape.x1, y: shape.y1 }, transform);
  const b = worldToScreen({ x: shape.x2, y: shape.y2 }, transform);
  return { id: shape.id, type: shape.type, x1: a.x, y1: a.y, x2: b.x, y2: b.y, layerId: shape.layerId };
}

