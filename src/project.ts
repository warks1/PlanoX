export type ProjectShape = {
  id: number;
  type: 'line' | 'rect' | 'circle';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  layerId: string;
};

export type ProjectLayer = {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  color: string;
};

export type PlanoXProject = {
  version: 1;
  shapes: ProjectShape[];
  layers: ProjectLayer[];
  activeLayerId: string;
  material: string;
  thickness: string;
};

/** Valida un archivo de proyecto antes de sustituir el documento actual. */
export function isPlanoXProject(value: unknown): value is PlanoXProject {
  if (!value || typeof value !== 'object') return false;
  const project = value as Partial<PlanoXProject>;
  if (project.version !== 1 || !Array.isArray(project.shapes) || !Array.isArray(project.layers) || project.layers.length === 0) return false;
  if (typeof project.activeLayerId !== 'string' || typeof project.material !== 'string' ||
      typeof project.thickness !== 'string' || !Number.isFinite(Number(project.thickness)) || Number(project.thickness) <= 0) return false;

  const layerIds = new Set<string>();
  for (const layer of project.layers) {
    if (!layer || typeof layer.id !== 'string' || !/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(layer.id) || layerIds.has(layer.id) ||
        typeof layer.name !== 'string' || typeof layer.visible !== 'boolean' ||
        typeof layer.locked !== 'boolean' || typeof layer.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(layer.color)) return false;
    layerIds.add(layer.id);
  }
  if (!layerIds.has(project.activeLayerId)) return false;

  const shapeIds = new Set<number>();
  for (const shape of project.shapes) {
    if (!shape || !Number.isInteger(shape.id) || shape.id <= 0 || shapeIds.has(shape.id) ||
        !['line','rect','circle'].includes(shape.type) ||
        ![shape.x1,shape.y1,shape.x2,shape.y2].every(Number.isFinite) ||
        typeof shape.layerId !== 'string' || !layerIds.has(shape.layerId)) return false;
    shapeIds.add(shape.id);
  }
  return true;
}
