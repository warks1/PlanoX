import { describe, expect, it } from 'vitest';
import { constrainDrawingEnd } from './drawing-constraints';

describe('restricciones geométricas de dibujo', () => {
  it('mantiene líneas horizontales o verticales según el eje dominante', () => {
    expect(constrainDrawingEnd({x:0,y:0},{x:12,y:4},'line',true)).toEqual({x:12,y:0});
    expect(constrainDrawingEnd({x:0,y:0},{x:-3,y:9},'line',true)).toEqual({x:0,y:9});
  });
  it('convierte rectángulos en cuadrados conservando el sentido de cada eje', () => {
    expect(constrainDrawingEnd({x:2,y:3},{x:12,y:8},'rect',true)).toEqual({x:12,y:13});
    expect(constrainDrawingEnd({x:2,y:3},{x:-4,y:-2},'rect',true)).toEqual({x:-4,y:-3});
  });
  it('no altera el extremo cuando Shift está desactivado o la herramienta es círculo', () => {
    const end={x:7.25,y:-4.5};
    expect(constrainDrawingEnd({x:0,y:0},end,'line',false)).toEqual(end);
    expect(constrainDrawingEnd({x:0,y:0},end,'circle',true)).toEqual(end);
  });
});
