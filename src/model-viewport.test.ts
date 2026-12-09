import { describe, expect, it } from 'vitest';
import { fitCadDocumentToViewport, cadShapeToViewportShape } from './model-viewport';
import type { CadDocument } from './model';

const document: CadDocument = {
  schemaVersion: 1, units: 'mm', calibrated: true,
  shapes: [
    { id: 1, type: 'line', x1: 0, y1: 0, x2: 100, y2: 0, layerId: 'cut' },
    { id: 2, type: 'circle', cx: 50, cy: 25, radius: 10, layerId: 'cut' },
  ],
};

describe('transformación del modelo físico a la vista', () => {
  it('ajusta el documento al lienzo con escala uniforme y conserva el modelo', () => {
    const original = structuredClone(document);
    const fitted = fitCadDocumentToViewport(document, { width: 800, height: 500, padding: 20 });
    expect(fitted.transform.scale).toBe(7.6);
    expect(fitted.shapes).toHaveLength(2);
    expect(document).toEqual(original);
  });

  it('invierte el eje Y y transforma el radio con la misma escala', () => {
    const shape = cadShapeToViewportShape(document.shapes[1], { scale: 2, offsetX: 10, offsetY: 100 });
    expect(shape).toMatchObject({ type: 'circle', x1: 110, y1: 50, x2: 130, y2: 50 });
  });

  it('centra entidades puntuales y documentos vacíos sin divisiones por cero', () => {
    const pointDoc: CadDocument = { ...document, shapes: [{ id: 1, type: 'line', x1: 5, y1: 7, x2: 5, y2: 7, layerId: 'cut' }] };
    const point = fitCadDocumentToViewport(pointDoc, { width: 800, height: 500 });
    expect(point.shapes[0].x1).toBe(400);
    expect(point.shapes[0].y1).toBe(250);
    expect(fitCadDocumentToViewport({ ...document, shapes: [] }, { width: 800, height: 500 }).shapes).toEqual([]);
  });

  it('rechaza radios negativos y coordenadas no finitas antes de proyectar', () => {
    const invalidCircle: CadDocument = { ...document, shapes: [{ id: 1, type: 'circle', cx: 0, cy: 0, radius: -3, layerId: 'cut' }] };
    const invalidLine: CadDocument = { ...document, shapes: [{ id: 1, type: 'line', x1: Number.NaN, y1: 0, x2: 1, y2: 1, layerId: 'cut' }] };
    expect(() => fitCadDocumentToViewport(invalidCircle, { width: 800, height: 500 })).toThrow();
    expect(() => fitCadDocumentToViewport(invalidLine, { width: 800, height: 500 })).toThrow();
  });

  it('rechaza tamaños y márgenes inválidos', () => {
    expect(() => fitCadDocumentToViewport(document, { width: 0, height: 500 })).toThrow();
    expect(() => fitCadDocumentToViewport(document, { width: 100, height: 100, padding: 50 })).toThrow();
  });
});
