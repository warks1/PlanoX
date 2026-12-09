import type { CadDocument } from './model';
import { validateCadDocument } from './model';

export type A4Orientation = 'portrait' | 'landscape' | 'auto';
export type PrintTile = {
  /** Índices desde 1; la primera fila es la superior. */
  row: number;
  column: number;
  /** Ventana física que debe imprimirse en esta hoja, en mm del modelo. */
  boundsMm: { minX: number; minY: number; maxX: number; maxY: number };
};
export type A4PrintLayout = {
  paper: 'A4';
  orientation: Exclude<A4Orientation, 'auto'>;
  pageWidthMm: number;
  pageHeightMm: number;
  printableWidthMm: number;
  printableHeightMm: number;
  overlapMm: number;
  scale: 1;
  modelBoundsMm: { minX: number; minY: number; maxX: number; maxY: number };
  columns: number;
  rows: number;
  requiresTiling: boolean;
  tiles: PrintTile[];
};

export type A4PrintOptions = {
  orientation?: A4Orientation;
  marginMm?: number;
  overlapMm?: number;
};

const A4_SHORT_MM = 210;
const A4_LONG_MM = 297;

function getModelBounds(document: CadDocument) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const shape of document.shapes) {
    if (shape.type === 'circle') {
      xs.push(shape.cx - shape.radius, shape.cx + shape.radius);
      ys.push(shape.cy - shape.radius, shape.cy + shape.radius);
    } else {
      xs.push(shape.x1, shape.x2);
      ys.push(shape.y1, shape.y2);
    }
  }
  return {
    minX: Math.min(...xs), minY: Math.min(...ys),
    maxX: Math.max(...xs), maxY: Math.max(...ys),
  };
}

function axisWindows(min: number, max: number, usable: number, overlap: number): Array<[number, number]> {
  const span = max - min;
  if (span <= usable) return [[min, min + usable]];
  const stride = usable - overlap;
  const count = Math.ceil((span - overlap) / stride);
  const starts = Array.from({ length: count }, (_, index) => min + index * stride);
  // Ajusta la última hoja al borde final para no dejar una franja sin imprimir.
  starts[count - 1] = max - usable;
  return starts.map(start => [start, start + usable]);
}

function buildLayout(
  bounds: ReturnType<typeof getModelBounds>,
  orientation: Exclude<A4Orientation, 'auto'>,
  marginMm: number,
  overlapMm: number,
): A4PrintLayout {
  const pageWidthMm = orientation === 'portrait' ? A4_SHORT_MM : A4_LONG_MM;
  const pageHeightMm = orientation === 'portrait' ? A4_LONG_MM : A4_SHORT_MM;
  const printableWidthMm = pageWidthMm - marginMm * 2;
  const printableHeightMm = pageHeightMm - marginMm * 2;
  const xWindows = axisWindows(bounds.minX, bounds.maxX, printableWidthMm, overlapMm);
  const yWindows = axisWindows(bounds.minY, bounds.maxY, printableHeightMm, overlapMm);
  const tiles: PrintTile[] = [];
  // Orden de lectura: arriba-abajo y, dentro de cada fila, izquierda-derecha.
  for (let rowIndex = yWindows.length - 1; rowIndex >= 0; rowIndex--) {
    for (let columnIndex = 0; columnIndex < xWindows.length; columnIndex++) {
      const [minX, maxX] = xWindows[columnIndex];
      const [minY, maxY] = yWindows[rowIndex];
      tiles.push({
        row: yWindows.length - rowIndex,
        column: columnIndex + 1,
        boundsMm: { minX, minY, maxX, maxY },
      });
    }
  }
  return {
    paper: 'A4', orientation, pageWidthMm, pageHeightMm,
    printableWidthMm, printableHeightMm, overlapMm, scale: 1,
    modelBoundsMm: bounds,
    columns: xWindows.length, rows: yWindows.length,
    requiresTiling: tiles.length > 1, tiles,
  };
}

/**
 * Calcula una plantilla A4 a escala física 1:1. Solo acepta documentos
 * calibrados y validados; no genera ni reescala geometría.
 */
export function planA4Print(document: CadDocument, options: A4PrintOptions = {}): A4PrintLayout {
  const errors = validateCadDocument(document);
  if (errors.length) throw new Error('No se puede imprimir a escala 1:1: ' + errors.join(' '));
  if (!document.shapes.length) throw new Error('No hay geometría para imprimir.');

  const marginMm = options.marginMm ?? 10;
  const overlapMm = options.overlapMm ?? 10;
  if (!Number.isFinite(marginMm) || marginMm < 0 || marginMm >= A4_SHORT_MM / 2) {
    throw new Error('El margen A4 debe ser finito, no negativo y dejar área imprimible.');
  }
  if (!Number.isFinite(overlapMm) || overlapMm < 0) {
    throw new Error('El solape entre hojas debe ser finito y no negativo.');
  }
  const orientation = options.orientation ?? 'auto';
  const bounds = getModelBounds(document);
  const candidates = orientation === 'auto'
    ? (['portrait', 'landscape'] as const).map(value => buildLayout(bounds, value, marginMm, overlapMm))
    : [buildLayout(bounds, orientation, marginMm, overlapMm)];
  const selected = candidates.sort((a, b) =>
    a.tiles.length - b.tiles.length ||
    (a.printableWidthMm * a.printableHeightMm - b.printableWidthMm * b.printableHeightMm)
  )[0];
  if (overlapMm >= Math.min(selected.printableWidthMm, selected.printableHeightMm)) {
    throw new Error('El solape debe ser menor que el área imprimible de la hoja.');
  }
  return selected;
}
