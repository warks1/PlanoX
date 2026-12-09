import { describe, expect, it } from 'vitest';
import { addCadShape, deleteCadShape, moveCadShape, setCadCoordinate } from './model-edit';
import type { CadDocument } from './model';

const doc: CadDocument = {
  schemaVersion: 1, units: 'mm', calibrated: true,
  shapes: [
    { id: 1, type: 'line', x1: 0, y1: 0, x2: 100, y2: 50, layerId: 'cut' },
    { id: 2, type: 'circle', cx: 20, cy: 30, radius: 5, layerId: 'cut' },
  ],
};

describe('edición del modelo físico en mm', () => {
  it('desplaza entidades sin cambiar las unidades ni mutar el original', () => {
    const moved = moveCadShape(doc, 1, 2.5, -4);
    expect(moved.shapes[0]).toMatchObject({ x1: 2.5, y1: -4, x2: 102.5, y2: 46 });
    expect(doc.shapes[0]).toMatchObject({ x1: 0, y1: 0, x2: 100, y2: 50 });
    expect(moved.units).toBe('mm');
  });

  it('desplaza círculos conservando su radio', () => {
    const moved = moveCadShape(doc, 2, -10, 7);
    expect(moved.shapes[1]).toMatchObject({ cx: 10, cy: 37, radius: 5 });
  });

  it('edita coordenadas numéricas y rechaza campos incompatibles', () => {
    expect(setCadCoordinate(doc, 1, 'x2', 125).shapes[0]).toMatchObject({ x2: 125 });
    expect(() => setCadCoordinate(doc, 2, 'x1', 1)).toThrow(/no corresponde/);
    expect(() => setCadCoordinate(doc, 2, 'radius', 0)).toThrow();
  });

  it('añade y elimina entidades manteniendo IDs únicos', () => {
    const added = addCadShape(doc, { id: 3, type: 'rect', x1: 0, y1: 0, x2: 10, y2: 20, layerId: 'cut' });
    expect(added.shapes).toHaveLength(3);
    expect(() => addCadShape(doc, { id: 1, type: 'line', x1: 0, y1: 0, x2: 1, y2: 1, layerId: 'cut' })).toThrow(/identificador/);
    expect(deleteCadShape(added, 2).shapes.map(shape => shape.id)).toEqual([1, 3]);
  });

  it('rechaza desplazamientos no finitos y entidades inexistentes', () => {
    expect(() => moveCadShape(doc, 1, Number.NaN, 0)).toThrow();
    expect(() => moveCadShape(doc, 99, 1, 1)).toThrow();
  });
});
