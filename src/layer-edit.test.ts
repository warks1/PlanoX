import { describe, expect, it } from 'vitest';
import { createProjectLayer, deleteEmptyProjectLayer, updateProjectLayer } from './layer-edit';
import type { ProjectLayer } from './project';

const layers: ProjectLayer[] = [
  { id: 'base', name: 'Contorno', visible: true, locked: false, color: '#1769d2' },
  { id: 'holes', name: 'Taladros', visible: true, locked: false, color: '#d34a4a' },
];

describe('edición segura de capas', () => {
  it('renombra y cambia visibilidad, bloqueo y color sin mutar el original', () => {
    const changed = updateProjectLayer(layers, 'base', { name: 'Exterior', visible: false, locked: true, color: '#abcdef' });
    expect(changed[0]).toMatchObject({ name: 'Exterior', visible: false, locked: true, color: '#abcdef' });
    expect(layers[0].name).toBe('Contorno');
  });

  it('rechaza nombres vacíos, colores inválidos e IDs inexistentes', () => {
    expect(() => updateProjectLayer(layers, 'base', { name: '  ' })).toThrow(/nombre/);
    expect(() => updateProjectLayer(layers, 'base', { name: ' taladros ' })).toThrow(/Ya existe/);
    expect(() => updateProjectLayer(layers, 'base', { color: 'red' })).toThrow(/hexadecimal/);
    expect(() => updateProjectLayer(layers, 'missing', { visible: false })).toThrow(/No existe/);
  });

  it('crea capas con ID único y evita nombres duplicados', () => {
    const created = createProjectLayer(layers, 'Marcado');
    expect(created.layer).toMatchObject({ id: 'layer-3', name: 'Marcado', visible: true, locked: false });
    expect(created.layers).toHaveLength(3);
    expect(() => createProjectLayer(layers, ' taladros ')).toThrow(/Ya existe/);
    expect(() => createProjectLayer(layers, '  ')).toThrow(/nombre/);
  });

  it('solo elimina capas vacías y conserva siempre una capa', () => {
    expect(deleteEmptyProjectLayer(layers, 'holes', [])).toHaveLength(1);
    expect(() => deleteEmptyProjectLayer(layers, 'base', ['base'])).toThrow(/contiene entidades/);
    expect(() => deleteEmptyProjectLayer(layers.slice(0, 1), 'base', [])).toThrow(/al menos una/);
  });
});
