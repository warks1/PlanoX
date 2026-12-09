export type SvgShape = {
  id: number;
  type: 'line' | 'rect' | 'circle';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  layerId: string;
};

export type SvgLayer = {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  color: string;
};

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function assertFiniteShape(shape: SvgShape): void {
  if (![shape.x1, shape.y1, shape.x2, shape.y2].every(Number.isFinite)) {
    throw new Error(`La entidad ${shape.id} contiene coordenadas no finitas.`);
  }
}

/** Serializa geometría del lienzo a SVG; no convierte unidades internas a mm. */
export function serializeSvg(shapes: SvgShape[], layers: SvgLayer[]): string {
  const groups = layers.map(layer => {
    if (!/^#[0-9a-f]{6}$/i.test(layer.color)) throw new Error(`El color de la capa ${layer.id} no es válido.`);
    const layerShapes = shapes.filter(shape => shape.layerId === layer.id);
    const elements = layerShapes.map(shape => {
      assertFiniteShape(shape);
      if (shape.type === 'line') {
        return `<line data-id="${shape.id}" x1="${shape.x1}" y1="${shape.y1}" x2="${shape.x2}" y2="${shape.y2}" />`;
      }
      if (shape.type === 'rect') {
        return `<rect data-id="${shape.id}" x="${Math.min(shape.x1, shape.x2)}" y="${Math.min(shape.y1, shape.y2)}" width="${Math.abs(shape.x2 - shape.x1)}" height="${Math.abs(shape.y2 - shape.y1)}" />`;
      }
      const radius = Math.hypot(shape.x2 - shape.x1, shape.y2 - shape.y1);
      return `<circle data-id="${shape.id}" cx="${shape.x1}" cy="${shape.y1}" r="${radius}" />`;
    }).join('\n    ');
    const visibility = layer.visible ? '' : ' display="none"';
    const lock = layer.locked ? ' data-locked="true"' : '';
    return `<g id="${escapeXml(layer.id)}" data-layer-name="${escapeXml(layer.name)}" fill="none" stroke="${escapeXml(layer.color)}" stroke-width="1"${visibility}${lock}>\n    ${elements}\n  </g>`;
  }).join('\n  ');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">\n  <metadata>PlanoX export. Coordinates are canvas units, not calibrated physical dimensions.</metadata>\n  ${groups}\n</svg>`;
}
