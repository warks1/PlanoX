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
    const x = (code: number) => numberAt(data, code);
    const y = (code: number) => numberAt(data, code);

    if (entityType === 'LINE') {
      primitives.push({ type: 'line', x1: x(10), y1: y(20), x2: x(11), y2: y(21) });
    } else if (entityType === 'CIRCLE') {
      const cx = x(10), cy = y(20), radius = Math.abs(x(40));
      primitives.push({ type: 'circle', x1: cx, y1: cy, x2: cx + radius, y2: cy });
    } else if (entityType === 'ARC') {
      const cx = x(10), cy = y(20), radius = Math.abs(x(40));
      const start = x(50) * Math.PI / 180;
      let sweep = (x(51) - x(50)) * Math.PI / 180;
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
          const nextY = data.slice(j + 1).find(item => item.code === 20);
          if (nextY) vertices.push({ x: Number(data[j].value), y: Number(nextY.value) });
        }
      }
      const closed = (numberAt(data, 70) & 1) === 1;
      const count = closed ? vertices.length : vertices.length - 1;
      for (let j = 0; j < count; j++) {
        const a = vertices[j], b = vertices[(j + 1) % vertices.length];
        if (a && b) primitives.push({ type: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      }
      if (data.some(item => item.code === 42 && Number(item.value) !== 0)) unsupported.add('bulge en polilíneas (arcos)');
    } else if (!['SEQEND', 'VERTEX', 'ENDSEC'].includes(entityType)) {
      unsupported.add(entityType);
    }
    i = end;
  }

  return { primitives, unsupported: [...unsupported], unitsCode };
}
