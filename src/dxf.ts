export type DxfPrimitive =
  | { type: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { type: 'circle'; x1: number; y1: number; x2: number; y2: number };

type Pair = { code: number; value: string };

export type DxfParseResult = {
  primitives: DxfPrimitive[];
  unsupported: string[];
  unitsCode: number | null;
};

function pairsFromText(source: string): Pair[] {
  const lines = source.replace(/\r/g, '').split('\n');
  const pairs: Pair[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i].trim());
    if (Number.isFinite(code)) pairs.push({ code, value: lines[i + 1].trim() });
  }
  return pairs;
}

function numberAt(pairs: Pair[], code: number, fallback = 0): number {
  const pair = pairs.find(item => item.code === code);
  if (!pair) return fallback;
  const value = Number(pair.value);
  return Number.isFinite(value) ? value : fallback;
}

function requiredNumbers(pairs: Pair[], codes: number[]): number[] | null {
  const values: number[] = [];
  for (const code of codes) {
    const pair = pairs.find(item => item.code === code);
    if (!pair || pair.value.trim() === '') return null;
    const value = Number(pair.value);
    if (!Number.isFinite(value)) return null;
    values.push(value);
  }
  return values;
}

export function parseDxf(source: string): DxfParseResult {
  const pairs = pairsFromText(source);
  const primitives: DxfPrimitive[] = [];
  const unsupported = new Set<string>();
  let unitsCode: number | null = null;

  for (let i = 0; i < pairs.length - 1; i++) {
    if (pairs[i].code === 9 && pairs[i].value === '$INSUNITS') {
      const next = pairs.slice(i + 1).find(item => item.code === 70);
      if (next) unitsCode = Number(next.value);
      break;
    }
  }

  let inEntities = false;
  for (let i = 0; i < pairs.length;) {
    const pair = pairs[i];
    if (pair.code === 0 && pair.value === 'SECTION') {
      inEntities = pairs[i + 1]?.code === 2 && pairs[i + 1]?.value === 'ENTITIES';
      i += 1;
      continue;
    }
    if (pair.code === 0 && pair.value === 'ENDSEC') {
      inEntities = false;
      i += 1;
      continue;
    }
    if (!inEntities || pair.code !== 0) {
      i += 1;
      continue;
    }

    const entityType = pair.value;
    let end = i + 1;
    while (end < pairs.length && pairs[end].code !== 0) end++;
    const data = pairs.slice(i + 1, end);

    if (entityType === 'LINE') {
      const values = requiredNumbers(data, [10, 20, 11, 21]);
      if (values) primitives.push({ type: 'line', x1: values[0], y1: values[1], x2: values[2], y2: values[3] });
      else unsupported.add('LINE (datos incompletos)');
    } else if (entityType === 'CIRCLE') {
      const values = requiredNumbers(data, [10, 20, 40]);
      if (!values || values[2] <= 0) unsupported.add('CIRCLE (datos incompletos o radio inválido)');
      else {
        const [cx, cy, radius] = values;
        primitives.push({ type: 'circle', x1: cx, y1: cy, x2: cx + radius, y2: cy });
      }
    } else if (entityType === 'ARC') {
      const values = requiredNumbers(data, [10, 20, 40, 50, 51]);
      if (!values || values[2] <= 0) {
        unsupported.add('ARC (datos incompletos o radio inválido)');
        i = end;
        continue;
      }
      const [cx, cy, radius, startDegrees, endDegrees] = values;
      const start = startDegrees * Math.PI / 180;
      let sweep = (endDegrees - startDegrees) * Math.PI / 180;
      if (sweep <= 0) sweep += Math.PI * 2;
      const segments = Math.max(8, Math.ceil(sweep / (Math.PI / 24)));
      for (let n = 0; n < segments; n++) {
        const a = start + sweep * n / segments;
        const b = start + sweep * (n + 1) / segments;
        primitives.push({
          type: 'line',
          x1: cx + radius * Math.cos(a), y1: cy + radius * Math.sin(a),
          x2: cx + radius * Math.cos(b), y2: cy + radius * Math.sin(b),
        });
      }
    } else if (entityType === 'LWPOLYLINE') {
      const vertices: Array<{ x: number; y: number }> = [];
      for (let j = 0; j < data.length; j++) {
        if (data[j].code === 10) {
          const nextXIndex = data.findIndex((item, index) => index > j && item.code === 10);
          const nextYIndex = data.findIndex((item, index) => index > j && item.code === 20 && (nextXIndex === -1 || index < nextXIndex));
          const vx = Number(data[j].value);
          const vy = nextYIndex === -1 ? Number.NaN : Number(data[nextYIndex].value);
          if (data[j].value.trim() !== '' && nextYIndex !== -1 && data[nextYIndex].value.trim() !== '' && Number.isFinite(vx) && Number.isFinite(vy)) vertices.push({ x: vx, y: vy });
        }
      }
      const sourceVertexCount = data.filter(item => item.code === 10).length;
      if (vertices.length !== sourceVertexCount || vertices.length < 2) {
        unsupported.add('LWPOLYLINE (vértices incompletos)');
      } else {
        const closed = (numberAt(data, 70) & 1) === 1;
        const count = closed ? vertices.length : vertices.length - 1;
        for (let j = 0; j < count; j++) {
          const a = vertices[j], b = vertices[(j + 1) % vertices.length];
          primitives.push({ type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y });
        }
      }
      if (data.some(item => item.code === 42 && Number(item.value) !== 0)) unsupported.add('bulge en polilíneas (arcos)');
    } else if (!['SEQEND', 'VERTEX', 'ENDSEC'].includes(entityType)) {
      unsupported.add(entityType);
    }
    i = end;
  }

  return { primitives, unsupported: [...unsupported], unitsCode };
}
