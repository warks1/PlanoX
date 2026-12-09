import { describe, expect, it } from 'vitest';
import { parseDxf } from './dxf';
import { calibrateDxfToMillimeters } from './dxf-calibration';
import { createPhysicalPlanoXProject, parsePlanoXProject, serializePlanoXProject } from './project-v2';

const dxf = `0
SECTION
2
ENTITIES
0
LINE
10
10
20
20
11
110
21
20
0
CIRCLE
10
60
20
20
40
10
0
ENDSEC
0
EOF
`;

describe('calibración DXF con referencia conocida', () => {
  it('convierte coordenadas DXF originales a mm usando dos puntos y una distancia', () => {
    const document = calibrateDxfToMillimeters(parseDxf(dxf), {
      pointA: { x: 10, y: 20 },
      pointB: { x: 110, y: 20 },
      knownDistanceMm: 250,
    });
    expect(document.calibrated).toBe(true);
    expect(document.units).toBe('mm');
    expect(document.shapes[0]).toMatchObject({ type: 'line', x1: 0, y1: 0, x2: 250, y2: 0 });
    expect(document.shapes[1]).toMatchObject({ type: 'circle', cx: 125, cy: 0, radius: 25 });
  });

  it('no requiere INSUNITS si se proporciona una calibración real', () => {
    expect(() => calibrateDxfToMillimeters(parseDxf(dxf), {
      pointA: { x: 0, y: 0 }, pointB: { x: 10, y: 0 }, knownDistanceMm: 50,
    })).not.toThrow();
  });

  it('rechaza puntos coincidentes, distancias inválidas y coordenadas no finitas', () => {
    const parsed = parseDxf(dxf);
    expect(() => calibrateDxfToMillimeters(parsed, {
      pointA: { x: 1, y: 1 }, pointB: { x: 1, y: 1 }, knownDistanceMm: 20,
    })).toThrow(/distintos/);
    expect(() => calibrateDxfToMillimeters(parsed, {
      pointA: { x: 0, y: 0 }, pointB: { x: 1, y: 0 }, knownDistanceMm: 0,
    })).toThrow(/positiva/);
    expect(() => calibrateDxfToMillimeters(parsed, {
      pointA: { x: Number.NaN, y: 0 }, pointB: { x: 1, y: 0 }, knownDistanceMm: 20,
    })).toThrow(/válidos/);
  });

  it('conserva la geometría calibrada al guardar y volver a leer un proyecto v2', () => {
    const document = calibrateDxfToMillimeters(parseDxf(dxf), {
      pointA: { x: 10, y: 20 }, pointB: { x: 110, y: 20 }, knownDistanceMm: 250,
    });
    const project = createPhysicalPlanoXProject(document, {
      layers: [{ id: 'imported', name: 'Importados', visible: true, locked: false, color: '#16866a' }],
      activeLayerId: 'imported',
      material: 'Acero S235',
      thickness: '2.00',
    });
    const reopened = parsePlanoXProject(serializePlanoXProject(project));
    expect(reopened.geometry.space).toBe('mm');
    if (reopened.geometry.space === 'mm') {
      expect(reopened.geometry.document.shapes[0]).toMatchObject({ x1: 0, x2: 250, y1: 0, y2: 0 });
    }
  });

  it('rechaza un DXF sin entidades compatibles', () => {
    expect(() => calibrateDxfToMillimeters({ primitives: [], unsupported: [], unitsCode: null }, {
      pointA: { x: 0, y: 0 }, pointB: { x: 10, y: 0 }, knownDistanceMm: 20,
    })).toThrow(/geometría compatible/);
  });
});
