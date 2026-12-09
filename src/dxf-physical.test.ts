import { describe, expect, it } from 'vitest';
import { dxfToCadDocument, dxfToUncalibratedShapes } from './dxf-physical';
import { calibrateShapes } from './model';
import type { DxfParseResult } from './dxf';

const parsed = (unitsCode: number | null, primitives: DxfParseResult['primitives'] = [
  { type: 'line', x1: 1, y1: 2, x2: 11, y2: 2 },
  { type: 'circle', x1: 5, y1: 7, x2: 8, y2: 7 },
]): DxfParseResult => ({ unitsCode, primitives, unsupported: [] });

describe('conversión física DXF a milímetros', () => {
  it('conserva magnitudes cuando INSUNITS son milímetros', () => {
    const doc = dxfToCadDocument(parsed(4));
    expect(doc).toMatchObject({
      units: 'mm', calibrated: true,
      shapes: [
        { id: 1, type: 'line', x1: 1, y1: 2, x2: 11, y2: 2 },
        { id: 2, type: 'circle', cx: 5, cy: 7, radius: 3 },
      ],
    });
  });

  it('convierte pulgadas a milímetros', () => {
    const doc = dxfToCadDocument(parsed(1));
    expect(doc.shapes[0]).toMatchObject({ x1: 25.4, y1: 50.8, x2: 279.4, y2: 50.8 });
    expect(doc.shapes[1].type).toBe('circle');
    if (doc.shapes[1].type === 'circle') expect(doc.shapes[1].radius).toBeCloseTo(76.2, 10);
  });

  it('preserva coordenadas de origen para calibrar DXF sin INSUNITS', () => {
    const source = dxfToUncalibratedShapes(parsed(null));
    expect(source[0]).toMatchObject({ x1: 1, y1: 2, x2: 11, y2: 2 });
    expect(source[1]).toMatchObject({ x1: 5, y1: 7, x2: 8, y2: 7 });
    const calibrated = calibrateShapes(source, {
      sourceA: { x: 1, y: 2 }, sourceB: { x: 11, y: 2 }, knownDistance: 250,
    });
    expect(calibrated.shapes[0]).toMatchObject({ x1: 0, y1: 0, x2: 250, y2: 0 });
    expect(calibrated.shapes[1]).toMatchObject({ cx: 100, cy: 125, radius: 75 });
  });

  it('rechaza coordenadas e IDs no seguros en la geometría DXF sin calibrar', () => {
    expect(() => dxfToUncalibratedShapes(parsed(null), Number.MAX_SAFE_INTEGER + 1)).toThrow();
    expect(() => dxfToUncalibratedShapes(parsed(null, [{ type: 'line', x1: Number.NaN, y1: 0, x2: 1, y2: 1 }]))).toThrow();
  });

  it('rechaza archivos sin unidad o con unidad desconocida', () => {
    expect(() => dxfToCadDocument(parsed(null))).toThrow(/no declara INSUNITS/);
    expect(() => dxfToCadDocument(parsed(0))).toThrow(/no declara INSUNITS/);
    expect(() => dxfToCadDocument(parsed(999))).toThrow(/no está reconocido/);
  });

  it('rechaza IDs iniciales y capas inválidos', () => {
    expect(() => dxfToCadDocument(parsed(4), 0)).toThrow(/entero positivo/);
    expect(() => dxfToCadDocument(parsed(4), 1, 'capa no válida')).toThrow(/capa/);
  });

  it('rechaza coordenadas y radios no válidos', () => {
    expect(() => dxfToCadDocument(parsed(4, [{ type: 'line', x1: Number.NaN, y1: 0, x2: 1, y2: 1 }]))).toThrow();
    expect(() => dxfToCadDocument(parsed(4, [{ type: 'circle', x1: 0, y1: 0, x2: 0, y2: 0 }]))).toThrow();
  });
});
