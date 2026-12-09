import { describe, expect, it } from 'vitest';
import { addCadDimension, cadDimensionLabel, deleteCadDimension, getCadDimensionValue, setCadDimensionValue } from './dimensions';
import { deleteCadShape } from './model-edit';
import type { CadDocument } from './model';

const base: CadDocument = {
  schemaVersion: 1, units: 'mm', calibrated: true,
  shapes: [
    { id: 1, type: 'line', x1: 0, y1: 0, x2: 30, y2: 40, layerId: 'cut' },
    { id: 2, type: 'rect', x1: 10, y1: 20, x2: 60, y2: 90, layerId: 'cut' },
    { id: 3, type: 'circle', cx: 5, cy: 5, radius: 12, layerId: 'cut' },
  ],
};

describe('cotas asociativas en milímetros', () => {
  it('crea cotas vinculadas y calcula valores desde la geometría actual', () => {
    let doc = addCadDimension(base, 1, 'line-length');
    doc = addCadDimension(doc, 2, 'rect-width');
    doc = addCadDimension(doc, 2, 'rect-height');
    doc = addCadDimension(doc, 3, 'circle-diameter');
    expect(doc.dimensions).toHaveLength(4);
    expect(doc.dimensions!.map(d => getCadDimensionValue(doc, d))).toEqual([50, 50, 70, 24]);
  });

  it('cambia la geometría al editar una cota y mantiene la asociación', () => {
    const doc = addCadDimension(base, 1, 'line-length');
    const changed = setCadDimensionValue(doc, 1, 100);
    expect(getCadDimensionValue(changed, changed.dimensions![0])).toBeCloseTo(100);
    expect(changed.shapes[0]).toMatchObject({ x1: 0, y1: 0, x2: 60, y2: 80 });
    expect(cadDimensionLabel(changed, changed.dimensions![0])).toBe('100.00 mm');
  });

  it('actualiza automáticamente la medida cuando cambia la geometría por coordenadas', () => {
    const doc = addCadDimension(base, 2, 'rect-width');
    const dimension = doc.dimensions![0];
    const moved = { ...doc, shapes: doc.shapes.map(shape => shape.id === 2 && shape.type === 'rect' ? { ...shape, x2: 75 } : shape) };
    expect(getCadDimensionValue(moved, dimension)).toBe(65);
  });

  it('permite editar ancho, alto y diámetro con el valor objetivo exacto', () => {
    let doc = addCadDimension(base, 2, 'rect-width');
    doc = setCadDimensionValue(doc, 1, 120);
    expect(getCadDimensionValue(doc, doc.dimensions![0])).toBe(120);
    doc = addCadDimension(doc, 2, 'rect-height');
    doc = setCadDimensionValue(doc, 2, 45);
    expect(getCadDimensionValue(doc, doc.dimensions![1])).toBe(45);
    doc = addCadDimension(doc, 3, 'circle-diameter');
    doc = setCadDimensionValue(doc, 3, 32);
    expect((doc.shapes[2] as Extract<typeof doc.shapes[number], {type:'circle'}>).radius).toBe(16);
  });

  it('rechaza cotas incompatibles, duplicadas y valores inválidos', () => {
    expect(() => addCadDimension(base, 1, 'rect-width')).toThrow();
    expect(() => addCadDimension(addCadDimension(base, 1, 'line-length'), 1, 'line-length')).toThrow();
    const doc = addCadDimension(base, 1, 'line-length');
    expect(() => setCadDimensionValue(doc, 1, 0)).toThrow();
    expect(() => setCadDimensionValue(doc, 99, 10)).toThrow();
  });

  it('elimina cotas huérfanas al borrar la entidad', () => {
    const doc = addCadDimension(base, 1, 'line-length');
    const deleted = deleteCadShape(doc, 1);
    expect(deleted.dimensions).toEqual([]);
  });

  it('elimina una cota sin cambiar la geometría y rechaza IDs inexistentes', () => {
    const doc = addCadDimension(base, 1, 'line-length');
    const deleted = deleteCadDimension(doc, 1);
    expect(deleted.dimensions).toEqual([]);
    expect(deleted.shapes).toEqual(doc.shapes);
    expect(() => deleteCadDimension(doc, 99)).toThrow();
  });

});
