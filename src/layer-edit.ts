import type { ProjectLayer } from './project';

export type ProjectLayerPatch = Partial<Pick<ProjectLayer, 'name' | 'visible' | 'locked' | 'color'>>;

export function updateProjectLayer(layers: ProjectLayer[], id: string, patch: ProjectLayerPatch): ProjectLayer[] {
  if (!layers.some(layer => layer.id === id)) throw new Error('No existe la capa que se quiere modificar.');
  if (patch.name !== undefined && !patch.name.trim()) throw new Error('El nombre de la capa no puede estar vacío.');
  if (patch.name !== undefined && layers.some(layer => layer.id !== id && layer.name.toLocaleLowerCase() === patch.name!.trim().toLocaleLowerCase())) {
    throw new Error('Ya existe otra capa con ese nombre.');
  }
  if (patch.color !== undefined && !/^#[0-9a-f]{6}$/i.test(patch.color)) throw new Error('El color debe ser hexadecimal #RRGGBB.');
  return layers.map(layer => layer.id === id ? { ...layer, ...patch, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}) } : { ...layer });
}

export function createProjectLayer(layers: ProjectLayer[], name: string): { layers: ProjectLayer[]; layer: ProjectLayer } {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Escribe un nombre para la nueva capa.');
  if (layers.some(layer => layer.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase())) {
    throw new Error('Ya existe una capa con ese nombre.');
  }
  let suffix = layers.length + 1;
  let id = 'layer-' + suffix;
  while (layers.some(layer => layer.id === id)) id = 'layer-' + (++suffix);
  const layer: ProjectLayer = { id, name: cleanName, visible: true, locked: false, color: '#1769d2' };
  return { layers: [...layers.map(item => ({ ...item })), layer], layer };
}

/** Solo permite borrar capas vacías y conserva siempre al menos una capa. */
export function deleteEmptyProjectLayer(layers: ProjectLayer[], id: string, shapeLayerIds: string[]): ProjectLayer[] {
  if (layers.length <= 1) throw new Error('El proyecto debe conservar al menos una capa.');
  if (!layers.some(layer => layer.id === id)) throw new Error('No existe la capa que se quiere eliminar.');
  if (shapeLayerIds.includes(id)) throw new Error('La capa contiene entidades. Mueve o elimina sus entidades antes de borrarla.');
  return layers.filter(layer => layer.id !== id).map(layer => ({ ...layer }));
}
