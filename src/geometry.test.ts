import { describe, expect, it } from 'vitest';
import {
  boundsOfPoints,
  calibrationFactor,
  convertFromMillimeters,
  convertToMillimeters,
  dxfInsUnitsToMillimeters,
  screenToWorld,
  unitToMillimeters,
  worldToScreen,
} from './geometry';

describe('conversiones de unidades', () => {
  it('convierte pulgadas, centímetros y metros a milímetros', () => {
    expect(convertToMillimeters(1, 'in')).toBeCloseTo(25.4);
    expect(convertToMillimeters(10, 'cm')).toBeCloseTo(100);
    expect(convertToMillimeters(0.5, 'm')).toBeCloseTo(500);
  });

  it('convierte desde milímetros sin perder la relación', () => {
    expect(convertFromMillimeters(25.4, 'in')).toBeCloseTo(1);
    expect(unitToMillimeters('ft')).toBeCloseTo(304.8);
  });

  it('rechaza valores no finitos y desbordamientos', () => {
    expect(() => convertToMillimeters(Number.NaN, 'mm')).toThrow();
    expect(() => convertToMillimeters(Number.MAX_VALUE, 'km' as never)).toThrow();
  });
});

describe('transformación de vista', () => {
  const view = { scale: 4, offsetX: 120, offsetY: 300 };

  it('transforma mundo a pantalla e invierte el eje Y', () => {
    expect(worldToScreen({ x: 10, y: 20 }, view)).toEqual({ x: 160, y: 220 });
  });

  it('permite ida y vuelta sin cambiar las coordenadas del modelo', () => {
    const original = { x: 12.345, y: -67.89 };
    const screen = worldToScreen(original, view);
    const restored = screenToWorld(screen, view);
    expect(restored.x).toBeCloseTo(original.x, 10);
    expect(restored.y).toBeCloseTo(original.y, 10);
  });

  it('rechaza escala cero o negativa y coordenadas no finitas', () => {
    expect(() => worldToScreen({ x: 0, y: 0 }, { ...view, scale: 0 })).toThrow();
    expect(() => worldToScreen({ x: Number.NaN, y: 0 }, view)).toThrow();
  });
});

describe('geometría y calibración', () => {
  it('calcula límites de un conjunto de puntos', () => {
    expect(boundsOfPoints([{ x: 4, y: -2 }, { x: -1, y: 8 }])).toEqual({
      minX: -1, minY: -2, maxX: 4, maxY: 8,
    });
  });

  it('devuelve null si no hay puntos', () => {
    expect(boundsOfPoints([])).toBeNull();
  });

  it('calcula factor físico desde una longitud conocida', () => {
    expect(calibrationFactor(100, 25.4, 'in')).toBeCloseTo(6.4516);
  });

  it('rechaza distancias de calibración nulas', () => {
    expect(() => calibrationFactor(0, 100, 'mm')).toThrow();
  });
});

describe('unidades DXF', () => {
  it('reconoce códigos de unidades frecuentes', () => {
    expect(dxfInsUnitsToMillimeters(1)).toBeCloseTo(25.4);
    expect(dxfInsUnitsToMillimeters(4)).toBe(1);
    expect(dxfInsUnitsToMillimeters(5)).toBe(10);
    expect(dxfInsUnitsToMillimeters(6)).toBe(1000);
  });

  it('no inventa escala si la unidad es desconocida', () => {
    expect(dxfInsUnitsToMillimeters(null)).toBeNull();
    expect(dxfInsUnitsToMillimeters(999)).toBeNull();
  });
});
