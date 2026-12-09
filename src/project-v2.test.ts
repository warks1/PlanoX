import { describe, expect, it } from 'vitest';
import { calibrateShapes } from './model';
import { addCadDimension } from './dimensions';
import { createPhysicalPlanoXProject, isPlanoXProjectV2, migratePlanoXProjectV1, parsePlanoXProject, serializePlanoXProject } from './project-v2';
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

  it('lee archivos v1 y v2 devolviendo siempre el esquema v2', () => {
    expect(parsePlanoXProject(JSON.stringify(legacy)).geometry.space).toBe('legacy-canvas');
    const v2 = migratePlanoXProjectV1(legacy);
    expect(parsePlanoXProject(serializePlanoXProject(v2))).toEqual(v2);
  });

  it('rechaza JSON inválido y proyectos que no cumplen el esquema', () => {
    expect(() => parsePlanoXProject('{')).toThrow('JSON válido');
    expect(() => parsePlanoXProject(JSON.stringify({ version: 99 }))).toThrow('estructura válida');
    expect(() => serializePlanoXProject({ version: 2 } as never)).toThrow('inválido');
  });

  it('rechaza esquemas ambiguos, capas duplicadas y metadatos incorrectos', () => {
    const migrated = migratePlanoXProjectV1(legacy);
    expect(isPlanoXProjectV2({ ...migrated, geometry: { space: 'mm', document: null } })).toBe(false);
    expect(isPlanoXProjectV2({ ...migrated, layers: [...legacy.layers, legacy.layers[0]] })).toBe(false);
    expect(isPlanoXProjectV2({ ...migrated, thickness: '0' })).toBe(false);
  });

  it('conserva las cotas asociativas al serializar y volver a abrir un proyecto físico', () => {
    const calibrated = calibrateShapes(legacy.shapes, {
      sourceA: { x: 0, y: 0 }, sourceB: { x: 100, y: 0 }, knownDistance: 250,
    });
    const document = addCadDimension(calibrated, 1, 'line-length');
    const project = createPhysicalPlanoXProject(document, legacy);
    const reopened = parsePlanoXProject(serializePlanoXProject(project));
    expect(reopened.geometry.space).toBe('mm');
    if (reopened.geometry.space === 'mm') {
      expect(reopened.geometry.document.dimensions).toEqual([{ id: 1, shapeId: 1, kind: 'line-length', precision: 2 }]);
    }
  });

});
