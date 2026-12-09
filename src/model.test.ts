import { describe, expect, it } from 'vitest';
import { calibrateShapes, cadShapeToProjectShape, validateCadDocument } from './model';
import type { ProjectShape } from './project';
import type { CadDocument } from './model';

const shapes: ProjectShape[] = [
  { id: 1, type: 'line', x1: 10, y1: 20, x2: 110, y2: 20, layerId: 'cut' },
  { id: 2, type: 'circle', x1: 60, y1: 70, x2: 70, y2: 70, layerId: 'cut' },
];

describe('modelo CAD físico en milímetros', () => {
  it('calibra una geometría a partir de una distancia conocida', () => {
    const doc = calibrateShapes(shapes, {
      sourceA: { x: 10, y: 20 }, sourceB: { x: 110, y: 20 }, knownDistance: 250,
    });
    expect(doc.units).toBe('mm');
    expect(doc.calibrated).toBe(true);
    expect(doc.shapes[0]).toMatchObject({ x1: 0, y1: 0, x2: 250, y2: 0 });
    expect(doc.shapes[1]).toMatchObject({ cx: 125, cy: 125, radius: 25 });
    expect(validateCadDocument(doc)).toEqual([]);
  });

  it('aplica escala uniforme sin rotar ni deformar la geometría', () => {
    const doc = calibrateShapes(shapes, {
      sourceA: { x: 10, y: 20 }, sourceB: { x: 10, y: 120 }, knownDistance: 100,
    });
    expect(doc.shapes[0]).toMatchObject({ x1: 0, y1: 0, x2: 100, y2: 0 });
  });

  it('rechaza referencias coincidentes, distancias inválidas y coordenadas no finitas', () => {
    expect(() => calibrateShapes(shapes, {
      sourceA: { x: 1, y: 1 }, sourceB: { x: 1, y: 1 }, knownDistance: 20,
    })).toThrow();
    expect(() => calibrateShapes(shapes, {
      sourceA: { x: 0, y: 0 }, sourceB: { x: 1, y: 0 }, knownDistance: 0,
    })).toThrow();
    expect(() => calibrateShapes([{ ...shapes[0], x1: Number.NaN }], {
      sourceA: { x: 0, y: 0 }, sourceB: { x: 1, y: 0 }, knownDistance: 1,
    })).toThrow();
  });

  it('convierte círculos al formato del lienzo sin alterar radio', () => {
    const doc = calibrateShapes(shapes, {
      sourceA: { x: 10, y: 20 }, sourceB: { x: 110, y: 20 }, knownDistance: 250,
    });
    const circle = cadShapeToProjectShape(doc.shapes[1]);
    expect(circle).toMatchObject({ type: 'circle', x1: 125, y1: 125, x2: 150, y2: 125 });
  });

  it('rechaza estructuras externas mal formadas sin lanzar excepciones', () => {
    expect(validateCadDocument(null as never)).not.toEqual([]);
    expect(validateCadDocument({ schemaVersion: 1, units: 'mm', calibrated: true, shapes: null } as never)).not.toEqual([]);
    const base = calibrateShapes(shapes, { sourceA: { x: 10, y: 20 }, sourceB: { x: 110, y: 20 }, knownDistance: 250 });
    const malformed = { ...base, shapes: [null, { id: 2, type: 'spline', layerId: 'cut' }] };
    expect(validateCadDocument(malformed as never)).not.toEqual([]);
  });

  it('detecta IDs duplicados, radios inválidos y documentos no calibrados', () => {
    const doc = calibrateShapes(shapes, {
      sourceA: { x: 10, y: 20 }, sourceB: { x: 110, y: 20 }, knownDistance: 250,
    });
    const invalid = {
      ...doc, calibrated: false,
      shapes: [doc.shapes[0], { ...doc.shapes[1], id: 1, radius: -2 }],
    };
    expect(validateCadDocument(invalid)).not.toEqual([]);
  });

  it('valida referencias y tipos de cotas asociativas importadas', () => {
    const doc = calibrateShapes(shapes, {
      sourceA: { x: 10, y: 20 }, sourceB: { x: 110, y: 20 }, knownDistance: 250,
    });
    const valid: CadDocument = { ...doc, dimensions: [{ id: 1, shapeId: 1, kind: 'line-length', precision: 2 }] };
    expect(validateCadDocument(valid)).toEqual([]);
    expect(validateCadDocument({ ...valid, dimensions: [{ ...valid.dimensions![0], shapeId: 999 }] })).not.toEqual([]);
    expect(validateCadDocument({ ...valid, dimensions: [{ ...valid.dimensions![0], kind: 'circle-diameter' }] })).not.toEqual([]);
    expect(validateCadDocument({ ...valid, dimensions: [{ ...valid.dimensions![0], precision: 8 }] })).not.toEqual([]);
  });

});
