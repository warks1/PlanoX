import { useMemo, useRef, useState } from 'react';
import type React from 'react';
import type { CadDocument, CadShape } from './model';
import type { ProjectLayer } from './project';
import { createProjectLayer, deleteEmptyProjectLayer, updateProjectLayer } from './layer-edit';
import { fitCadDocumentToViewport } from './model-viewport';
import { screenToWorld } from './geometry';
import { addCadShape, deleteCadShape, moveCadShapes, setCadCoordinate, type CadCoordinate } from './model-edit';
import { createPhysicalPlanoXProject, serializePlanoXProject } from './project-v2';
import { snapWorldPoint } from './snap';
import { constrainDrawingEnd } from './drawing-constraints';
import { addCadDimension, cadDimensionLabel, deleteCadDimension, getCadDimensionValue, setCadDimensionValue } from './dimensions';
import type { CadDimensionKind } from './model';

type Tool = 'select' | 'line' | 'rect' | 'circle';
type Props = {
  initialDocument: CadDocument;
  layers: ProjectLayer[];
  initialActiveLayerId: string;
  material: string;
  thickness: string;
  onExit: () => void;
  onDocumentChange: (document: CadDocument) => void;
};

const VIEW = { width: 800, height: 500 };

function coordinateValue(shape: CadShape, coordinate: CadCoordinate): number {
  if (shape.type === 'circle') {
    if (coordinate === 'cx' || coordinate === 'cy' || coordinate === 'radius') return shape[coordinate];
    throw new Error('Coordenada incompatible con círculo.');
  }
  if (coordinate === 'x1' || coordinate === 'y1' || coordinate === 'x2' || coordinate === 'y2') return shape[coordinate];
  throw new Error('Coordenada incompatible con entidad lineal.');
}

export default function PhysicalCadEditor(props: Props) {
  const [document, setDocument] = useState(props.initialDocument);
  const [tool, setTool] = useState<Tool>('select');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [layers, setLayers] = useState<ProjectLayer[]>(props.layers.map(layer => ({ ...layer })));
  const [activeLayerId, setActiveLayerId] = useState(props.initialActiveLayerId);
  const [newLayerName, setNewLayerName] = useState('');
  const [zoom, setZoom] = useState(1);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [gridStepMm, setGridStepMm] = useState(1);
  const [draft, setDraft] = useState<{ startX: number; startY: number; endX: number; endY: number } | null>(null);
  const [undoItems, setUndoItems] = useState<CadDocument[]>([]);
  const [redoItems, setRedoItems] = useState<CadDocument[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ ids: number[]; startX: number; startY: number; original: CadDocument } | null>(null);
  const nextId = useRef(Math.max(0, ...props.initialDocument.shapes.map(shape => shape.id)) + 1);
  const fitted = useMemo(() => fitCadDocumentToViewport(props.initialDocument, { ...VIEW, padding: 48 }), []);
  const transform = {
    scale: fitted.transform.scale * zoom,
    offsetX: VIEW.width / 2 + (fitted.transform.offsetX - VIEW.width / 2) * zoom,
    offsetY: VIEW.height / 2 + (fitted.transform.offsetY - VIEW.height / 2) * zoom,
  };

  function commit(next: CadDocument) {
    setUndoItems(items => [...items.slice(-99), document]);
    setRedoItems([]);
    setDocument(next);
    props.onDocumentChange(next);
  }

  function undo() {
    const previous = undoItems[undoItems.length - 1];
    if (!previous) return;
    setRedoItems(items => [...items, document]);
    setUndoItems(items => items.slice(0, -1));
    setDocument(previous);
    props.onDocumentChange(previous);
    setSelectedId(null);
    setSelectedIds([]);
  }

  function redo() {
    const next = redoItems[redoItems.length - 1];
    if (!next) return;
    setUndoItems(items => [...items, document]);
    setRedoItems(items => items.slice(0, -1));
    setDocument(next);
    props.onDocumentChange(next);
    setSelectedId(null);
    setSelectedIds([]);
  }

  function worldPoint(event: React.PointerEvent<SVGSVGElement>) {
    const svg = event.currentTarget;
    const matrix = svg.getScreenCTM();
    let x: number, y: number;
    if (matrix) {
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      const local = point.matrixTransform(matrix.inverse());
      x = local.x; y = local.y;
    } else {
      const rect = svg.getBoundingClientRect();
      x = (event.clientX - rect.left) * VIEW.width / rect.width;
      y = (event.clientY - rect.top) * VIEW.height / rect.height;
    }
    const world = screenToWorld({ x, y }, transform);
    return snapWorldPoint(world, snapEnabled ? gridStepMm : null);
  }

  function onPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    const point = worldPoint(event);
    if (tool === 'select') {
      const node = (event.target as SVGElement).closest('[data-cad-id]');
      const id = node ? Number(node.getAttribute('data-cad-id')) : null;
      if (id === null) {
        if (!event.shiftKey) { setSelectedId(null); setSelectedIds([]); }
        return;
      }
      const alreadySelected = selectedIds.includes(id);
      const nextIds = event.shiftKey
        ? (alreadySelected ? selectedIds.filter(item => item !== id) : [...selectedIds, id])
        : (alreadySelected ? selectedIds : [id]);
      setSelectedIds(nextIds);
      const primary = nextIds.includes(id) ? id : (nextIds[nextIds.length - 1] ?? null);
      setSelectedId(primary);
      if (!nextIds.includes(id)) return;
      const movableIds = nextIds.filter(selected => {
        const shape = document.shapes.find(item => item.id === selected);
        return shape && !layers.find(item => item.id === shape.layerId)?.locked;
      });
      if (!movableIds.includes(id) || movableIds.length === 0) return;
      dragRef.current = { ids: movableIds, startX: point.x, startY: point.y, original: document };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    if (layers.find(layer => layer.id === activeLayerId)?.locked) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraft({ startX: point.x, startY: point.y, endX: point.x, endY: point.y });
  }

  function onPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (drag) {
      const point = worldPoint(event);
      try {
        const next = moveCadShapes(drag.original, drag.ids, point.x - drag.startX, point.y - drag.startY);
        setDocument(next);
        props.onDocumentChange(next);
      } catch { /* No se aplica una transformación fuera del rango válido. */ }
      return;
    }
    if (draft) {
      const point = worldPoint(event);
      const end = tool === 'select' ? point : constrainDrawingEnd({ x: draft.startX, y: draft.startY }, point, tool, event.shiftKey);
      setDraft(current => current ? { ...current, endX: end.x, endY: end.y } : null);
    }
  }

  function onPointerUp(event: React.PointerEvent<SVGSVGElement>) {
    if (dragRef.current) {
      const drag = dragRef.current;
      dragRef.current = null;
      if (document !== drag.original) {
        setUndoItems(items => [...items.slice(-99), drag.original]);
        setRedoItems([]);
      }
      return;
    }
    if (!draft) return;
    if (tool === 'select') { setDraft(null); return; }
    const point = worldPoint(event);
    const end = constrainDrawingEnd({ x: draft.startX, y: draft.startY }, point, tool, event.shiftKey);
    const dx = end.x - draft.startX, dy = end.y - draft.startY;
    try {
      let shape: CadShape;
      if (tool === 'circle') {
        const radius = Math.hypot(dx, dy);
        if (radius < 0.01) { setDraft(null); return; }
        shape = { id: nextId.current++, type: 'circle', cx: draft.startX, cy: draft.startY, radius, layerId: activeLayerId };
      } else {
        if (Math.hypot(dx, dy) < 0.01 || (tool === 'rect' && (Math.abs(dx) < 0.01 || Math.abs(dy) < 0.01))) { setDraft(null); return; }
        shape = { id: nextId.current++, type: tool, x1: draft.startX, y1: draft.startY, x2: end.x, y2: end.y, layerId: activeLayerId };
      }
      commit(addCadShape(document, shape));
      setSelectedId(shape.id);
    } catch { /* El validador del modelo impide introducir geometría inválida. */ }
    setDraft(null);
  }

  function editCoordinate(coordinate: CadCoordinate, value: string) {
    if (selectedId === null || value.trim() === '') return;
    const number = Number(value);
    if (!Number.isFinite(number)) return;
    try { commit(setCadCoordinate(document, selectedId, coordinate, number)); }
    catch (error) { window.alert(error instanceof Error ? error.message : 'Medida no válida.'); }
  }

  function addDimension(kind: CadDimensionKind) {
    if (selectedId === null) return;
    try { commit(addCadDimension(document, selectedId, kind)); }
    catch (error) { window.alert(error instanceof Error ? error.message : 'No se pudo crear la cota.'); }
  }

  function editDimension(dimensionId: number, value: string) {
    if (value.trim() === '') return;
    const number = Number(value);
    if (!Number.isFinite(number)) return;
    try { commit(setCadDimensionValue(document, dimensionId, number)); }
    catch (error) { window.alert(error instanceof Error ? error.message : 'Medida no válida.'); }
  }

  function patchLayer(id: string, patch: Parameters<typeof updateProjectLayer>[2]) {
    try { setLayers(current => updateProjectLayer(current, id, patch)); }
    catch (error) { window.alert(error instanceof Error ? error.message : 'No se pudo modificar la capa.'); }
  }

  function addLayer() {
    try {
      const result = createProjectLayer(layers, newLayerName);
      setLayers(result.layers);
      setActiveLayerId(result.layer.id);
      setNewLayerName('');
    } catch (error) { window.alert(error instanceof Error ? error.message : 'No se pudo crear la capa.'); }
  }

  function removeLayer(id: string) {
    try {
      const next = deleteEmptyProjectLayer(layers, id, document.shapes.map(shape => shape.layerId));
      setLayers(next);
      if (activeLayerId === id) setActiveLayerId(next[0].id);
    } catch (error) { window.alert(error instanceof Error ? error.message : 'No se pudo eliminar la capa.'); }
  }

  function saveFile() {
    const project = createPhysicalPlanoXProject(document, {
      layers, activeLayerId, material: props.material, thickness: props.thickness,
    });
    const serialized = serializePlanoXProject(project);
    try { window.localStorage.setItem('planox-project-v2', serialized); }
    catch { window.alert('El proyecto se exportará, pero no se pudo guardar en el almacenamiento local del navegador.'); }
    const blob = new Blob([serialized], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement('a');
    anchor.href = url; anchor.download = 'PlanoX-proyecto-fisico.planox'; anchor.click();
    URL.revokeObjectURL(url);
  }

  function renderShape(shape: CadShape) {
    const layer = layers.find(item => item.id === shape.layerId);
    if (layer?.visible === false) return null;
    const selected = selectedIds.includes(shape.id);
    const stroke = selected ? '#e28a19' : layer?.color || '#1458b8';
    const common = { stroke, strokeWidth: selected ? 3.5 : 2.2, fill: 'none' as const, vectorEffect: 'non-scaling-stroke' as const, 'data-cad-id': shape.id };
    const hit = { stroke: 'transparent', strokeWidth: 42 / zoom, fill: 'none' as const, pointerEvents: 'stroke' as const, 'data-cad-id': shape.id };
    if (shape.type === 'circle') {
      const x = transform.offsetX + shape.cx * transform.scale;
      const y = transform.offsetY - shape.cy * transform.scale;
      return <g key={shape.id}><circle cx={x} cy={y} r={shape.radius * transform.scale} {...common}/><circle cx={x} cy={y} r={shape.radius * transform.scale} {...hit}/></g>;
    }
    const x1 = transform.offsetX + shape.x1 * transform.scale;
    const y1 = transform.offsetY - shape.y1 * transform.scale;
    const x2 = transform.offsetX + shape.x2 * transform.scale;
    const y2 = transform.offsetY - shape.y2 * transform.scale;
    if (shape.type === 'line') return <g key={shape.id}><line x1={x1} y1={y1} x2={x2} y2={y2} {...common}/><line x1={x1} y1={y1} x2={x2} y2={y2} {...hit}/></g>;
    return <g key={shape.id}><rect x={Math.min(x1,x2)} y={Math.min(y1,y2)} width={Math.abs(x2-x1)} height={Math.abs(y2-y1)} {...common}/><rect x={Math.min(x1,x2)} y={Math.min(y1,y2)} width={Math.abs(x2-x1)} height={Math.abs(y2-y1)} {...hit}/></g>;
  }

  const selected = document.shapes.find(shape => shape.id === selectedId);
  const draftShape = draft ? (tool === 'circle'
    ? <circle cx={transform.offsetX + draft.startX * transform.scale} cy={transform.offsetY - draft.startY * transform.scale} r={Math.hypot(draft.endX-draft.startX,draft.endY-draft.startY) * transform.scale} fill="none" stroke="#1d70ed" strokeDasharray="5 4"/>
    : <line x1={transform.offsetX + draft.startX * transform.scale} y1={transform.offsetY - draft.startY * transform.scale} x2={transform.offsetX + draft.endX * transform.scale} y2={transform.offsetY - draft.endY * transform.scale} stroke="#1d70ed" strokeDasharray="5 4"/>) : null;

  return <main style={{minHeight:'100vh',background:'#f4f7fb',color:'#18253a',padding:20,fontFamily:'Inter,system-ui,sans-serif'}}>
    <header style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap',marginBottom:16}}>
      <div style={{fontWeight:800,fontSize:22,marginRight:'auto'}}>Plano<span style={{color:'#1769d2'}}>X</span> <span style={{fontSize:13,fontWeight:500,color:'#16866a'}}>EDITOR FÍSICO · mm</span></div>
      <button onClick={undo} disabled={!undoItems.length}>Deshacer</button><button onClick={redo} disabled={!redoItems.length}>Rehacer</button>
      <button onClick={saveFile}>Guardar y exportar .planox</button><button onClick={props.onExit}>Volver al editor anterior</button>
    </header>
    <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) 280px',gap:16}}>
      <section style={{background:'#fff',border:'1px solid #dce5f0',borderRadius:14,padding:12,minWidth:0}}>
        <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:10}}>
          {(['select','line','rect','circle'] as Tool[]).map(item => <button key={item} onClick={() => setTool(item)} aria-pressed={tool===item} style={{padding:'8px 12px',borderRadius:8,border:'1px solid #cbd7e6',background:tool===item?'#e7f0ff':'#fff'}}>{({select:'Seleccionar',line:'Línea',rect:'Rectángulo',circle:'Círculo'} as Record<Tool,string>)[item]}</button>)}
          <label style={{display:'inline-flex',alignItems:'center',gap:5,fontSize:12}}><input type="checkbox" checked={snapEnabled} onChange={event => setSnapEnabled(event.target.checked)}/> Ajuste mm</label>
          <label style={{display:'inline-flex',alignItems:'center',gap:4,fontSize:12}}>Paso <input aria-label="Paso de rejilla en milímetros" type="number" min="0.001" step="0.1" value={gridStepMm} onChange={event => { const value=Number(event.target.value); if (Number.isFinite(value) && value>0) setGridStepMm(value); }} style={{width:64,padding:5}}/> mm</label>
          <span style={{fontSize:12,color:'#60718a'}}>{selectedIds.length} seleccionada(s) · Shift+clic para añadir/quitar</span><span style={{marginLeft:'auto',fontVariantNumeric:'tabular-nums'}}>Zoom {Math.round(zoom*100)}%</span>
          <button onClick={() => setZoom(value => Math.max(.1, value/1.2))}>−</button><button onClick={() => setZoom(value => Math.min(20, value*1.2))}>+</button>
        </div>
        <svg ref={svgRef} viewBox="0 0 800 500" style={{width:'100%',height:'min(65vh,620px)',minHeight:320,background:'#fbfdff',border:'1px solid #e4ebf4',touchAction:'none',borderRadius:8,cursor:tool==='select'?'move':'crosshair'}} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { const drag=dragRef.current; dragRef.current=null; if (drag) { setDocument(drag.original); props.onDocumentChange(drag.original); } setDraft(null); }}>
          <defs><pattern id="physical-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#e8eef8" strokeWidth="1"/></pattern></defs>
          <rect width="800" height="500" fill="url(#physical-grid)"/>
          {document.shapes.map(renderShape)}
          <defs>
            <marker id="cad-dimension-arrow" markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
              <path d="M0 0L7 3.5L0 7Z" fill="#c05b13"/>
            </marker>
          </defs>
          {(document.dimensions ?? []).map(dimension => {
            const shape = document.shapes.find(item => item.id === dimension.shapeId);
            if (!shape || layers.find(layer => layer.id === shape.layerId)?.visible === false) return null;
            const sx = (x: number) => transform.offsetX + x * transform.scale;
            const sy = (y: number) => transform.offsetY - y * transform.scale;
            let x1 = 0, y1 = 0, x2 = 0, y2 = 0, tx = 0, ty = 0;
            let extensions: React.ReactNode = null;
            if (shape.type === 'circle') {
              const cx = sx(shape.cx), cy = sy(shape.cy), radius = shape.radius * transform.scale;
              x1 = cx - radius; x2 = cx + radius; y1 = y2 = cy;
              tx = cx; ty = cy - radius - 12;
              extensions = <line x1={cx} y1={cy - radius} x2={cx} y2={cy - radius - 8} stroke="#c05b13" strokeWidth={1} pointerEvents="none"/>;
            } else if (dimension.kind === 'line-length') {
              const ax = sx(shape.x1), ay = sy(shape.y1), bx = sx(shape.x2), by = sy(shape.y2);
              const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy);
              if (length < 0.001) return null;
              const nx = -dy / length, ny = dx / length, offset = 22;
              x1 = ax + nx * offset; y1 = ay + ny * offset;
              x2 = bx + nx * offset; y2 = by + ny * offset;
              tx = (x1 + x2) / 2 + nx * 13; ty = (y1 + y2) / 2 + ny * 13;
              extensions = <g stroke="#c05b13" strokeWidth={1} pointerEvents="none"><line x1={ax} y1={ay} x2={x1 + nx * 5} y2={y1 + ny * 5}/><line x1={bx} y1={by} x2={x2 + nx * 5} y2={y2 + ny * 5}/></g>;
            } else if (dimension.kind === 'rect-width') {
              const left = sx(Math.min(shape.x1, shape.x2)), right = sx(Math.max(shape.x1, shape.x2));
              const top = sy(Math.max(shape.y1, shape.y2));
              x1 = left; x2 = right; y1 = y2 = top - 22;
              tx = (left + right) / 2; ty = top - 30;
              extensions = <g stroke="#c05b13" strokeWidth={1} pointerEvents="none"><line x1={left} y1={top} x2={left} y2={y1 - 5}/><line x1={right} y1={top} x2={right} y2={y2 - 5}/></g>;
            } else {
              const top = sy(Math.max(shape.y1, shape.y2)), bottom = sy(Math.min(shape.y1, shape.y2));
              const right = sx(Math.max(shape.x1, shape.x2));
              x1 = x2 = right + 22; y1 = top; y2 = bottom;
              tx = right + 34; ty = (top + bottom) / 2;
              extensions = <g stroke="#c05b13" strokeWidth={1} pointerEvents="none"><line x1={right} y1={top} x2={x1 + 5} y2={top}/><line x1={right} y1={bottom} x2={x2 + 5} y2={bottom}/></g>;
            }
            return <g key={'dim-'+dimension.id} pointerEvents="none">
              {extensions}
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#c05b13" strokeWidth={1.4} markerStart="url(#cad-dimension-arrow)" markerEnd="url(#cad-dimension-arrow)"/>
              <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" fontSize={12} fontWeight={700} fill="#a94c0d" stroke="#fff" strokeWidth={3} paintOrder="stroke">{cadDimensionLabel(document, dimension)}</text>
            </g>;
          })}
          {draftShape}
        </svg>
        <div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap',fontSize:12,color:'#60718a',paddingTop:8}}>
          <span>{document.shapes.length} entidades · Documento calibrado</span><span>{snapEnabled ? 'Snap activo: '+gridStepMm+' mm' : 'Snap desactivado'} · Shift: línea ortogonal / cuadrado</span>
        </div>
      </section>
      <aside style={{background:'#fff',border:'1px solid #dce5f0',borderRadius:14,padding:16}}>
        <h3 style={{marginTop:0}}>Propiedades físicas</h3>
        <p style={{fontSize:13,color:'#60718a'}}>Todas las coordenadas y radios están expresados en mm.</p>
        <label style={{display:'block',fontSize:13,marginBottom:12}}>Capa activa<select value={activeLayerId} onChange={event => setActiveLayerId(event.target.value)} style={{display:'block',width:'100%',padding:8,marginTop:4}}>{layers.map(layer => <option key={layer.id} value={layer.id} disabled={layer.locked}>{layer.name}</option>)}</select></label>
        <div style={{marginTop:16,paddingTop:12,borderTop:'1px solid #e4ebf4'}}>
          <b style={{fontSize:13}}>Gestión de capas</b>
          <div style={{display:'grid',gap:10,marginTop:8}}>
            {layers.map(layer => <div key={layer.id} style={{border:'1px solid #e4ebf4',borderRadius:8,padding:8,display:'grid',gap:6}}>
              <input aria-label={'Nombre de capa '+layer.name} defaultValue={layer.name} key={layer.id+'-'+layer.name} onBlur={event => { if (event.target.value.trim() !== layer.name) patchLayer(layer.id,{name:event.target.value}); }} style={{width:'100%',boxSizing:'border-box',padding:6,fontWeight:600}}/>
              <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap',fontSize:12}}>
                <label style={{display:'inline-flex',gap:4,alignItems:'center'}}><input type="color" aria-label={'Color de capa '+layer.name} value={layer.color} onChange={event => patchLayer(layer.id,{color:event.target.value})}/> Color</label>
                <label><input type="checkbox" checked={layer.visible} onChange={event => patchLayer(layer.id,{visible:event.target.checked})}/> Visible</label>
                <label><input type="checkbox" checked={layer.locked} onChange={event => patchLayer(layer.id,{locked:event.target.checked})}/> Bloqueada</label>
              </div>
              <button type="button" disabled={layers.length<=1 || document.shapes.some(shape=>shape.layerId===layer.id)} onClick={() => removeLayer(layer.id)}>Eliminar capa vacía</button>
            </div>)}
          </div>
          <div style={{display:'flex',gap:6,marginTop:8}}>
            <input aria-label="Nombre de nueva capa" value={newLayerName} onChange={event=>setNewLayerName(event.target.value)} placeholder="Nueva capa" style={{minWidth:0,flex:1,padding:7}}/>
            <button type="button" onClick={addLayer}>Añadir</button>
          </div>
          <p style={{fontSize:11,color:'#60718a',lineHeight:1.4}}>Las capas con entidades no se pueden borrar para evitar perder asignaciones. Los cambios se guardan al exportar el proyecto.</p>
        </div>
        {selected ? <div>
          <b>Entidad #{selected.id} · {selected.type}</b>
          <div style={{fontSize:12,color:'#52657f',marginTop:8}}>
            {selected.type === 'circle'
              ? <>Diámetro: {(selected.radius * 2).toFixed(2)} mm · Radio: {selected.radius.toFixed(2)} mm</>
              : selected.type === 'line'
                ? <>Longitud: {Math.hypot(selected.x2-selected.x1,selected.y2-selected.y1).toFixed(2)} mm</>
                : <>Ancho: {Math.abs(selected.x2-selected.x1).toFixed(2)} mm · Alto: {Math.abs(selected.y2-selected.y1).toFixed(2)} mm</>}
          </div>
          {selected.type === 'circle' ? <div style={{display:'grid',gap:8,marginTop:10}}>
            {(['cx','cy','radius'] as CadCoordinate[]).map(key => <label key={key} style={{fontSize:12}}>{key.toUpperCase()} (mm)<input type="number" step="any" defaultValue={coordinateValue(selected,key)} key={selected.id+'-'+key+'-'+coordinateValue(selected,key)} onBlur={event => editCoordinate(key,event.target.value)} style={{display:'block',width:'100%',padding:7,boxSizing:'border-box'}}/></label>)}
          </div> : <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:10}}>
            {(['x1','y1','x2','y2'] as CadCoordinate[]).map(key => <label key={key} style={{fontSize:12}}>{key.toUpperCase()} (mm)<input type="number" step="0.01" defaultValue={coordinateValue(selected,key).toFixed(2)} key={selected.id+'-'+key+'-'+coordinateValue(selected,key)} onBlur={event => editCoordinate(key,event.target.value)} style={{display:'block',width:'100%',padding:7,boxSizing:'border-box'}}/></label>)}
          </div>}
          <div style={{marginTop:14,paddingTop:12,borderTop:'1px solid #e4ebf4'}}>
            <b style={{fontSize:13}}>Cotas asociativas</b>
            <div style={{display:'grid',gap:8,marginTop:8}}>
              {(document.dimensions ?? []).filter(dimension => dimension.shapeId === selected.id).map(dimension => <label key={dimension.id} style={{fontSize:12}}>{({ 'line-length':'Longitud', 'rect-width':'Ancho', 'rect-height':'Alto', 'circle-diameter':'Diámetro' } as Record<CadDimensionKind,string>)[dimension.kind]} (mm)
                <input type="number" min="0.001" step="any" defaultValue={getCadDimensionValue(document,dimension)} key={dimension.id+'-'+cadDimensionLabel(document,dimension)} onBlur={event => editDimension(dimension.id,event.target.value)} style={{display:'block',width:'100%',padding:7,boxSizing:'border-box'}}/><button type="button" onClick={() => { try { commit(deleteCadDimension(document,dimension.id)); } catch { /* Validación defensiva */ } }} style={{marginTop:4}}>Eliminar cota</button>
              </label>)}
              {selected.type === 'line' && !(document.dimensions ?? []).some(d => d.shapeId === selected.id && d.kind === 'line-length') && <button onClick={() => addDimension('line-length')}>Añadir cota de longitud</button>}
              {selected.type === 'rect' && <>
                {!(document.dimensions ?? []).some(d => d.shapeId === selected.id && d.kind === 'rect-width') && <button onClick={() => addDimension('rect-width')}>Añadir cota de ancho</button>}
                {!(document.dimensions ?? []).some(d => d.shapeId === selected.id && d.kind === 'rect-height') && <button onClick={() => addDimension('rect-height')}>Añadir cota de alto</button>}
              </>}
              {selected.type === 'circle' && !(document.dimensions ?? []).some(d => d.shapeId === selected.id && d.kind === 'circle-diameter') && <button onClick={() => addDimension('circle-diameter')}>Añadir cota de diámetro</button>}
            </div>
            <p style={{fontSize:11,color:'#60718a',lineHeight:1.4}}>Las cotas están vinculadas a esta entidad. Al editar su valor, la geometría se modifica; al cambiar la geometría, la cota se recalcula.</p>
          </div>
          <button onClick={() => { try { commit(deleteCadShape(document, selected.id)); setSelectedId(null); } catch { /* Validación defensiva */ } }} style={{marginTop:12,width:'100%'}}>Eliminar entidad</button>
        </div> : <p style={{fontSize:13,color:'#60718a'}}>Selecciona una entidad para editar sus medidas.</p>}
        <hr style={{border:0,borderTop:'1px solid #e4ebf4',margin:'16px 0'}}/>
        <div style={{fontSize:13}}><b>Material:</b> {props.material}<br/><b>Espesor:</b> {props.thickness} mm</div>
        <p style={{fontSize:11,color:'#8a5a16',lineHeight:1.5}}>Comprueba cotas, calibración y tolerancias antes de usar cualquier archivo en fabricación. Este editor aún no genera código CNC.</p>
      </aside>
    </div>
  </main>;
}
