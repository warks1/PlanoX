import { describe, expect, it } from 'vitest';
import { isPlanoXProject, type PlanoXProject } from './project';

const validProject: PlanoXProject = {
  version: 1,
  shapes: [{ id: 1, type: 'line', x1: 0, y1: 0, x2: 100, y2: 50, layerId: 'main' }],
  layers: [{ id: 'main', name: 'Geometría', visible: true, locked: false, color: '#1458b8' }],
  activeLayerId: 'main',
  material: 'Acero S235',
  thickness: '2.00',
};

describe('validación del archivo PlanoX', () => {
  it('acepta un proyecto completo válido', () => {
    expect(isPlanoXProject(validProject)).toBe(true);
  });

  it('rechaza versiones desconocidas y objetos vacíos', () => {
    expect(isPlanoXProject({ ...validProject, version: 2 })).toBe(false);
    expect(isPlanoXProject({})).toBe(false);
    expect(isPlanoXProject(null)).toBe(false);
  });

  it('rechaza entidades con coordenadas no finitas', () => {
    const invalid = { ...validProject, shapes: [{ ...validProject.shapes[0], x2: Number.NaN }] };
    expect(isPlanoXProject(invalid)).toBe(false);
  });

  it('rechaza entidades que apuntan a capas inexistentes', () => {
    const invalid = { ...validProject, shapes: [{ ...validProject.shapes[0], layerId: 'missing' }] };
    expect(isPlanoXProject(invalid)).toBe(false);
  });

  it('rechaza identificadores duplicados', () => {
    const invalid = { ...validProject, shapes: [...validProject.shapes, { ...validProject.shapes[0] }] };
    expect(isPlanoXProject(invalid)).toBe(false);
  });

  it('rechaza espesor vacío o no positivo', () => {
    expect(isPlanoXProject({ ...validProject, thickness: '' })).toBe(false);
    expect(isPlanoXProject({ ...validProject, thickness: '0' })).toBe(false);
  });

  it('rechaza colores de capa que no sean hexadecimal seguro', () => {
    const invalid = { ...validProject, layers: [{ ...validProject.layers[0], color: 'url(javascript:alert(1))' }] };
    expect(isPlanoXProject(invalid)).toBe(false);
  });

  it('rechaza identificadores de capa no válidos', () => {
    const invalid = { ...validProject, layers: [{ ...validProject.layers[0], id: 'bad id' }], activeLayerId: 'bad id', shapes: [{ ...validProject.shapes[0], layerId: 'bad id' }] };
    expect(isPlanoXProject(invalid)).toBe(false);
  });
});
