import { describe, expect, it } from 'vitest';
import { snapValueToGrid, snapWorldPoint } from './snap';

describe('snap físico a rejilla en mm', () => {
  it('ajusta coordenadas positivas y negativas al incremento más próximo', () => {
    expect(snapValueToGrid(12.4, 5)).toBe(10);
    expect(snapValueToGrid(12.6, 5)).toBe(15);
    expect(snapValueToGrid(-12.6, 5)).toBe(-15);
    expect(snapValueToGrid(-12.4, 5)).toBe(-10);
  });

  it('soporta incrementos decimales sin residuos binarios visibles', () => {
    expect(snapValueToGrid(1.26, 0.1)).toBe(1.3);
    expect(snapValueToGrid(-0.04, 0.1)).toBe(0);
  });

  it('devuelve coordenadas exactas cuando el ajuste está desactivado', () => {
    const point = { x: 1.23456789, y: -9.87654321 };
    expect(snapWorldPoint(point, null)).toEqual(point);
  });

  it('ajusta ambos ejes y rechaza valores o incrementos inválidos', () => {
    expect(snapWorldPoint({ x: 2.4, y: -3.6 }, 1)).toEqual({ x: 2, y: -4 });
    expect(() => snapValueToGrid(1, 0)).toThrow();
    expect(() => snapValueToGrid(Number.NaN, 1)).toThrow();
    expect(() => snapWorldPoint({ x: Infinity, y: 0 }, 1)).toThrow();
  });
});
