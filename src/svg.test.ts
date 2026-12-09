import { describe, expect, it } from 'vitest';
import { serializeSvg } from './svg';

const layers = [
  { id: 'cut', name: 'Corte & contorno', visible: true, locked: false, color: '#1458b8' },
  { id: 'hidden', name: 'Oculta', visible: false, locked: true, color: '#16866a' },
];

describe('exportación SVG', () => {
  it('serializa línea, rectángulo y círculo', () => {
    const svg = serializeSvg([
      { id: 1, type: 'line', x1: 1, y1: 2, x2: 3, y2: 4, layerId: 'cut' },
      { id: 2, type: 'rect', x1: 10, y1: 20, x2: 30, y2: 50, layerId: 'cut' },
      { id: 3, type: 'circle', x1: 5, y1: 6, x2: 8, y2: 10, layerId: 'cut' },
    ], layers);
    expect(svg).toContain('<line data-id="1" x1="1" y1="2" x2="3" y2="4" />');
    expect(svg).toContain('<rect data-id="2" x="10" y="20" width="20" height="30" />');
    expect(svg).toContain('<circle data-id="3" cx="5" cy="6" r="5" />');
  });

  it('conserva capas, colores, visibilidad y estado bloqueado', () => {
    const svg = serializeSvg([], layers);
    expect(svg).toContain('data-layer-name="Corte &amp; contorno"');
    expect(svg).toContain('stroke="#1458b8"');
    expect(svg).toContain('display="none"');
    expect(svg).toContain('data-locked="true"');
  });

  it('advierte que las coordenadas exportadas no son medidas físicas', () => {
    expect(serializeSvg([], layers)).toContain('not calibrated physical dimensions');
  });

  it('rechaza coordenadas no finitas', () => {
    expect(() => serializeSvg([
      { id: 7, type: 'line', x1: Number.NaN, y1: 0, x2: 1, y2: 1, layerId: 'cut' },
    ], layers)).toThrow('coordenadas no finitas');
  });

  it('rechaza colores no seguros en capas', () => {
    expect(() => serializeSvg([], [{ ...layers[0], color: 'url(javascript:alert(1))' }])).toThrow('color');
  });
});
