import { describe, expect, it } from 'vitest';
import { calibrateShapes } from './model';
import { createPhysicalPlanoXProject, isPlanoXProjectV2, migratePlanoXProjectV1 } from './project-v2';
import type { PlanoXProject } from './project';

const legacy: PlanoXProject = {
  version: 1,
  shapes: [{ id: 1, type: 'line', x1: 0, y1: 0, x2: 100, y2: 50, layerId: 'main' }],
  layers: [{ id: 'main', name: 'Geometría', visible: true, locked: false, color: '#1458b8' }],
  activeLayerId: 'main', material: 'Acero S235', thickness: '2.00',
};

describe('esquema PlanoX v2', () => {
  it('migra proyectos v1 preservando coordenadas y marcándolas como lienzo antiguo', () => {
    const migrated = migratePlanoXProjectV1(legacy);
    expect(isPlanoXProjectV2(migrated)).toBe(true);
    expect(migrated.geometry).toEqual({ space: 'legacy-canvas', shapes: legacy.shapes });
    expect(migrated.geometry.space).toBe('legacy-canvas');
  });

  it('crea un proyecto físico solo con un documento calibrado y válido', () => {
    const document = calibrateShapes(legacy.shapes, {
      sourceA: { x: 0, y: 0 }, sourceB: { x: 100, y: 0 }, knownDistance: 250,
    });
    const project = createPhysicalPlanoXProject(document, legacy);
    expect(isPlanoXProjectV2(project)).toBe(true);
    expect(project.geometry.space).toBe('mm');
  });

  it('rechaza geometría mm no calibrada y referencias a capas inexistentes', () => {
    const document = calibrateShapes(legacy.shapes, {
      sourceA: { x: 0, y: 0 }, sourceB: { x: 100, y: 0 }, knownDistance: 250,
    });
    const project = createPhysicalPlanoXProject(document, legacy);
    const invalidCalibration = {
      ...project,
      geometry: { space: 'mm' as const, document: { ...document, calibrated: false } },
    };
    const invalidLayer = {
      ...project,
      geometry: { space: 'mm' as const, document: { ...document, shapes: document.shapes.map(shape => ({ ...shape, layerId: 'missing' })) } },
    };
    expect(isPlanoXProjectV2(invalidCalibration)).toBe(false);
    expect(isPlanoXProjectV2(invalidLayer)).toBe(false);
  });

  it('rechaza esquemas ambiguos, capas duplicadas y metadatos incorrectos', () => {
    const migrated = migratePlanoXProjectV1(legacy);
    expect(isPlanoXProjectV2({ ...migrated, geometry: { space: 'mm', document: null } })).toBe(false);
    expect(isPlanoXProjectV2({ ...migrated, layers: [...legacy.layers, legacy.layers[0]] })).toBe(false);
    expect(isPlanoXProjectV2({ ...migrated, thickness: '0' })).toBe(false);
  });
});
