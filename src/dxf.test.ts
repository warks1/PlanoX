import { describe, expect, it } from 'vitest';
import { parseDxf } from './dxf';

const header = '0\nSECTION\n2\nENTITIES\n';
const footer = '0\nENDSEC\n0\nEOF\n';

describe('lector DXF ASCII', () => {
  it('lee una línea con sus dos extremos', () => {
    const source = header + '0\nLINE\n10\n10\n20\n20\n11\n40\n21\n50\n' + footer;
    expect(parseDxf(source).primitives).toEqual([
      { type: 'line', x1: 10, y1: 20, x2: 40, y2: 50 },
    ]);
  });

  it('lee un círculo como centro y radio representado por punto auxiliar', () => {
    const source = header + '0\nCIRCLE\n10\n5\n20\n7\n40\n3\n' + footer;
    expect(parseDxf(source).primitives).toEqual([
      { type: 'circle', x1: 5, y1: 7, x2: 8, y2: 7 },
    ]);
  });

  it('aproxima un arco DXF mediante segmentos rectos', () => {
    const source = header + '0\nARC\n10\n0\n20\n0\n40\n10\n50\n0\n51\n90\n' + footer;
    const result = parseDxf(source);
    expect(result.primitives.length).toBe(12);
    expect(result.primitives[0].type).toBe('line');
  });

  it('cierra una LWPOLYLINE cuando el bit cerrado está activado', () => {
    const source = header + '0\nLWPOLYLINE\n70\n1\n10\n0\n20\n0\n10\n10\n20\n0\n10\n10\n20\n10\n' + footer;
    const result = parseDxf(source);
    expect(result.primitives).toHaveLength(3);
  });

  it('detecta entidades que todavía no convierte', () => {
    const source = header + '0\nSPLINE\n' + footer;
    expect(parseDxf(source).unsupported).toContain('SPLINE');
  });

  it('lee el código de unidad INSUNITS', () => {
    const source = '9\n$INSUNITS\n70\n4\n' + header + '0\nLINE\n10\n0\n20\n0\n11\n1\n21\n1\n' + footer;
    expect(parseDxf(source).unitsCode).toBe(4);
  });
});


describe('validación de entidades DXF', () => {
  it('no inventa coordenadas cero cuando una línea está incompleta', () => {
    const source = header + '0\nLINE\n10\n10\n20\n20\n11\n40\n' + footer;
    const result = parseDxf(source);
    expect(result.primitives).toHaveLength(0);
    expect(result.unsupported).toContain('LINE (datos incompletos)');
  });

  it('omite una polilínea con vértices incompletos', () => {
    const source = header + '0\nLWPOLYLINE\n10\n0\n20\n0\n10\n10\n' + footer;
    const result = parseDxf(source);
    expect(result.primitives).toHaveLength(0);
    expect(result.unsupported).toContain('LWPOLYLINE (vértices incompletos)');
  });
});


describe('casos DXF adicionales', () => {
  it('rechaza un radio nulo y valores de coordenadas vacíos', () => {
    const zeroCircle = header + '0\nCIRCLE\n10\n0\n20\n0\n40\n0\n' + footer;
    const blankLine = header + '0\nLINE\n10\n\n20\n0\n11\n10\n21\n10\n' + footer;
    const blankPolyline = header + '0\nLWPOLYLINE\n10\n\n20\n0\n10\n10\n20\n10\n' + footer;
    expect(parseDxf(zeroCircle).primitives).toHaveLength(0);
    expect(parseDxf(blankLine).primitives).toHaveLength(0);
    expect(parseDxf(blankPolyline).primitives).toHaveLength(0);
  });
});
