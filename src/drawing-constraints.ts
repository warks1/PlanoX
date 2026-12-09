import type { WorldPoint } from './geometry';

export type DrawingConstraintTool = 'line' | 'rect' | 'circle';

export function constrainDrawingEnd(
  start: WorldPoint,
  end: WorldPoint,
  tool: DrawingConstraintTool,
  enabled: boolean,
): WorldPoint {
  if (!enabled || tool === 'circle') return { x: end.x, y: end.y };
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (tool === 'line') {
    return Math.abs(dx) >= Math.abs(dy)
      ? { x: end.x, y: start.y }
      : { x: start.x, y: end.y };
  }
  const side = Math.max(Math.abs(dx), Math.abs(dy));
  return {
    x: start.x + Math.sign(dx || 1) * side,
    y: start.y + Math.sign(dy || 1) * side,
  };
}
