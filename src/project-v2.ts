import type { CadDocument } from './model';
import { validateCadDocument } from './model';
import { isPlanoXProject, type PlanoXProject, type ProjectLayer, type ProjectShape } from './project';

/**
 * Versión 2 distingue explícitamente geometría física de documentos antiguos
 * cuyas coordenadas pertenecen al lienzo. No se asignan mm por suposición.
 */
export type PlanoXProjectV2 = {
  version: 2;
  geometry:
    | { space: 'legacy-canvas'; shapes: ProjectShape[] }
    | { space: 'mm'; document: CadDocument };
  layers: ProjectLayer[];
  activeLayerId: string;
  material: string;
  thickness: string;
};

function validLayers(layers: unknown, activeLayerId: unknown): layers is ProjectLayer[] {
  if (!Array.isArray(layers) || layers.length === 0 || typeof activeLayerId !== 'string') return false;
  const ids = new Set<string>();
  for (const layer of layers) {
    if (!layer || typeof layer.id !== 'string' || !/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(layer.id) || ids.has(layer.id) ||
        typeof layer.name !== 'string' || typeof layer.visible !== 'boolean' ||
        typeof layer.locked !== 'boolean' || typeof layer.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(layer.color)) return false;
    ids.add(layer.id);
  }
  return ids.has(activeLayerId);
}

function validShapes(shapes: unknown, layerIds: Set<string>): shapes is ProjectShape[] {
  if (!Array.isArray(shapes)) return false;
  const ids = new Set<number>();
  for (const shape of shapes) {
    if (!shape || !Number.isInteger(shape.id) || shape.id <= 0 || ids.has(shape.id) ||
        !['line','rect','circle'].includes(shape.type) ||
        ![shape.x1,shape.y1,shape.x2,shape.y2].every(Number.isFinite) ||
        typeof shape.layerId !== 'string' || !layerIds.has(shape.layerId)) return false;
    ids.add(shape.id);
  }
  return true;
}

function validMetadata(value: { material?: unknown; thickness?: unknown }): boolean {
  return typeof value.material === 'string' && typeof value.thickness === 'string' &&
    Number.isFinite(Number(value.thickness)) && Number(value.thickness) > 0;
}

/** Valida el esquema v2 sin aceptar unidades implícitas ni geometría física inválida. */
export function isPlanoXProjectV2(value: unknown): value is PlanoXProjectV2 {
  if (!value || typeof value !== 'object') return false;
  const project = value as Partial<PlanoXProjectV2>;
  if (project.version !== 2 || !project.layers || typeof project.activeLayerId !== 'string' ||
      !validLayers(project.layers, project.activeLayerId) || !validMetadata(project)) return false;
  const layerIds = new Set(project.layers.map(layer => layer.id));
  const geometry = project.geometry;
  if (!geometry || typeof geometry !== 'object') return false;
  if (geometry.space === 'legacy-canvas') {
    return validShapes(geometry.shapes, layerIds);
  }
  if (geometry.space === 'mm') {
    return !!geometry.document &&
      validateCadDocument(geometry.document).length === 0 &&
      geometry.document.shapes.every(shape => layerIds.has(shape.layerId));
  }
  return false;
}

/**
 * Migra un proyecto v1 sin alterar coordenadas: quedan etiquetadas como
 * legacy-canvas hasta que el usuario calibre una distancia conocida.
 */
export function migratePlanoXProjectV1(project: PlanoXProject): PlanoXProjectV2 {
  return {
    version: 2,
    geometry: { space: 'legacy-canvas', shapes: project.shapes.map(shape => ({ ...shape })) },
    layers: project.layers.map(layer => ({ ...layer })),
    activeLayerId: project.activeLayerId,
    material: project.material,
    thickness: project.thickness,
  };
}

/** Crea un proyecto v2 a partir de un documento CAD ya validado en mm. */
export function createPhysicalPlanoXProject(
  document: CadDocument,
  metadata: Pick<PlanoXProject, 'layers' | 'activeLayerId' | 'material' | 'thickness'>,
): PlanoXProjectV2 {
  const project: PlanoXProjectV2 = {
    version: 2,
    geometry: { space: 'mm', document },
    layers: metadata.layers.map(layer => ({ ...layer })),
    activeLayerId: metadata.activeLayerId,
    material: metadata.material,
    thickness: metadata.thickness,
  };
  if (!isPlanoXProjectV2(project)) throw new Error('No se puede crear un proyecto físico con geometría o metadatos inválidos.');
  return project;
}

/** Lee un archivo nativo v1 o v2 y devuelve siempre el esquema explícito v2. */
export function parsePlanoXProject(source: string): PlanoXProjectV2 {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    throw new Error('El archivo PlanoX no contiene JSON válido.');
  }
  if (isPlanoXProjectV2(value)) return value;
  if (isPlanoXProject(value)) return migratePlanoXProjectV1(value);
  throw new Error('El archivo PlanoX no tiene una estructura válida o pertenece a una versión incompatible.');
}

/** Serializa únicamente proyectos v2 validados. */
export function serializePlanoXProject(project: PlanoXProjectV2): string {
  if (!isPlanoXProjectV2(project)) throw new Error('No se puede guardar un proyecto PlanoX inválido.');
  return JSON.stringify(project, null, 2);
}
