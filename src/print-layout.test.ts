import { describe, expect, it } from 'vitest';
import { planA4Print } from './print-layout';
import type { CadDocument } from './model';

function doc(width: number, height: number): CadDocument {
  return {
    schemaVersion: 1, units: 'mm', calibrated: true,
    shapes: [{ id: 1, type: 'rect', x1: 0, y1: 0, x2: width, y2: height, layerId: 'cut' }],
  };
}

describe('planificador de impresión A4 a escala 1:1', () => {
  it('coloca una pieza que cabe en una sola hoja', () => {
    const layout = planA4Print(doc(100, 150));
    expect(layout.tiles).toHaveLength(1);
    expect(layout.scale).toBe(1);
    expect(layout.requiresTiling).toBe(false);
  });

  it('selecciona orientación apaisada si reduce hojas', () => {
    const layout = planA4Print(doc(270, 180));
    expect(layout.orientation).toBe('landscape');
    expect(layout.tiles).toHaveLength(1);
  });

  it('divide una pieza grande en mosaico sin cambiar escala', () => {
    const layout = planA4Print(doc(500, 700));
    expect(layout.requiresTiling).toBe(true);
    expect(layout.tiles.length).toBe(layout.rows * layout.columns);
    expect(layout.scale).toBe(1);
    expect(layout.overlapMm).toBe(10);
  });

  it('incluye toda la extensión de la pieza en la unión de hojas', () => {
    const layout = planA4Print(doc(520, 730));
    const minX = Math.min(...layout.tiles.map(tile => tile.boundsMm.minX));
    const maxX = Math.max(...layout.tiles.map(tile => tile.boundsMm.maxX));
    const minY = Math.min(...layout.tiles.map(tile => tile.boundsMm.minY));
    const maxY = Math.max(...layout.tiles.map(tile => tile.boundsMm.maxY));
    expect(minX).toBeLessThanOrEqual(0);
    expect(maxX).toBeGreaterThanOrEqual(520);
    expect(minY).toBeLessThanOrEqual(0);
    expect(maxY).toBeGreaterThanOrEqual(730);
  });

  it('usa límites físicos de círculos y no solo sus centros', () => {
    const circle: CadDocument = {
      schemaVersion: 1, units: 'mm', calibrated: true,
      shapes: [{ id: 1, type: 'circle', cx: 0, cy: 0, radius: 140, layerId: 'cut' }],
    };
    const layout = planA4Print(circle);
    expect(layout.modelBoundsMm).toEqual({ minX: -140, minY: -140, maxX: 140, maxY: 140 });
    expect(layout.tiles.length).toBeGreaterThan(1);
  });

  it('rechaza documentos sin calibrar y geometría vacía', () => {
    expect(() => planA4Print({ ...doc(20, 20), calibrated: false })).toThrow(/calibrado/);
    expect(() => planA4Print({ ...doc(20, 20), shapes: [] })).toThrow(/No hay geometría/);
  });

  it('rechaza márgenes y solapes no válidos', () => {
    expect(() => planA4Print(doc(20, 20), { marginMm: -1 })).toThrow(/margen/);
    expect(() => planA4Print(doc(20, 20), { overlapMm: -1 })).toThrow(/solape/);
  });

  it('permite fijar orientación y solape explícitos', () => {
    const layout = planA4Print(doc(400, 100), { orientation: 'portrait', marginMm: 5, overlapMm: 15 });
    expect(layout.orientation).toBe('portrait');
    expect(layout.overlapMm).toBe(15);
    expect(layout.columns).toBeGreaterThan(1);
  });
});
